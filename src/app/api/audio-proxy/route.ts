/**
 * Proxy de audio *same-origin* (`GET/HEAD /api/audio-proxy?songId=<uuid>`).
 *
 * Por qué existe:
 * - El reproductor usa `crossOrigin="anonymous"` para conectar `<audio>` al `AnalyserNode`
 *   del espectrograma (Web Audio API). Si un bucket de Cloudflare R2 no tiene política
 *   CORS o la canción está en Google Drive / Dropbox / OneDrive, el navegador bloquea
 *   la reproducción directa.
 *
 * Por qué recibe solo `songId` (UUID) y nunca una URL libre:
 * - Evita convertir la app en un proxy abierto (SSRF). Solo transmite URLs previamente
 *   guardadas por un administrador en la tabla `songs`, y valida contra IPs privadas
 *   tanto la URL normalizada como el destino final tras redirecciones HTTP.
 *
 * Cómo y cuándo opera:
 * - Reenvía la cabecera `Range` y devuelve `206 Partial Content` + `Content-Length` +
 *   `Content-Range` + `Content-Type` corregido (`application/octet-stream` → `audio/mpeg`),
 *   permitiendo que la duración y el *seek* funcionen en cualquier navegador.
 * - Rechaza respuestas `text/html` con HTTP `422` para avisar si un enlace de Drive
 *   no es público en lugar de enviar HTML al `<audio>`.
 */
import {
  inferAudioMime,
  isSafePublicAudioUrl,
  normalizeExternalAudioUrl,
} from "@/lib/audio-meta";
import { getSongById } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function handleProxy(request: Request, method: "GET" | "HEAD"): Promise<Response> {
  const url = new URL(request.url);
  const songId = url.searchParams.get("songId")?.trim() ?? "";
  if (!UUID_RE.test(songId)) {
    return Response.json({ error: "songId inválido." }, { status: 400 });
  }

  const song = await getSongById(songId);
  if (!song || !song.file_url) {
    return Response.json({ error: "Canción no encontrada." }, { status: 404 });
  }

  // Archivos locales servidos desde public/
  if (song.file_url.startsWith("/")) {
    return Response.redirect(new URL(song.file_url, url.origin), 302);
  }

  // Normaliza enlaces compartidos de Google Drive, Dropbox, OneDrive, GitHub, R2, etc.
  const norm = normalizeExternalAudioUrl(song.file_url);
  const upstreamUrl = isSafePublicAudioUrl(norm.url);
  if (!upstreamUrl) {
    return Response.json({ error: "URL de audio no permitida." }, { status: 400 });
  }

  const forwardHeaders: Record<string, string> = {
    "user-agent": "LaFrequencia/2.4",
  };
  const range = request.headers.get("range");
  if (range) forwardHeaders.range = range;

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl.toString(), {
      method,
      headers: forwardHeaders,
      redirect: "follow",
      signal: AbortSignal.timeout(25000),
      cache: "no-store",
    });
  } catch {
    return Response.json(
      { error: `No se pudo conectar con ${norm.provider} para leer el audio.` },
      { status: 502 },
    );
  }

  // Protección SSRF también sobre el destino final tras redirecciones
  if (upstream.url && !isSafePublicAudioUrl(upstream.url)) {
    return Response.json({ error: "Redirección de audio no permitida." }, { status: 400 });
  }

  if (!upstream.ok && upstream.status !== 206) {
    return Response.json(
      {
        error: `${norm.provider} respondió HTTP ${upstream.status}.`,
        upstreamStatus: upstream.status,
      },
      { status: upstream.status === 404 ? 404 : upstream.status === 403 ? 403 : 502 },
    );
  }

  const rawType = (upstream.headers.get("content-type") ?? "").toLowerCase();
  if (rawType.includes("text/html")) {
    return Response.json(
      {
        error:
          norm.provider === "Google Drive"
            ? "Google Drive devolvió HTML en lugar de audio. Verifica que el archivo sea público ('Cualquier persona con el enlace')."
            : `${norm.provider} devolvió una página HTML en lugar del archivo de audio directo.`,
      },
      { status: 422 },
    );
  }

  const contentType = inferAudioMime(
    upstream.url || upstreamUrl.toString(),
    upstream.headers.get("content-type"),
  );
  const headers = new Headers();
  headers.set("content-type", contentType);
  headers.set("accept-ranges", upstream.headers.get("accept-ranges") || "bytes");
  headers.set("cache-control", "public, max-age=3600");
  headers.set("x-content-type-options", "nosniff");

  const contentLength = upstream.headers.get("content-length");
  if (contentLength) headers.set("content-length", contentLength);

  const contentRange = upstream.headers.get("content-range");
  if (contentRange) headers.set("content-range", contentRange);

  const etag = upstream.headers.get("etag");
  if (etag) headers.set("etag", etag);

  const lastModified = upstream.headers.get("last-modified");
  if (lastModified) headers.set("last-modified", lastModified);

  return new Response(method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    headers,
  });
}

/**
 * Proxy de audio same-origin seguro (solo reproduce canciones registradas por UUID en DB).
 * Soporta Cloudflare R2, Google Drive, Dropbox, OneDrive, GitHub, Supabase Storage y URLs
 * directas; resuelve CORS, normaliza enlaces compartidos y preserva Range/206 + Content-Length
 * para que la duración, el seek y el espectrograma funcionen siempre.
 */
export async function GET(request: Request) {
  return handleProxy(request, "GET");
}

export async function HEAD(request: Request) {
  return handleProxy(request, "HEAD");
}
