import { bad, clientIp, tooMany } from "@/lib/api";
import { inferAudioMime, normalizeExternalAudioUrl } from "@/lib/audio-meta";
import { assertSafeExternalUrl, MAX_REDIRECTS } from "@/lib/media-security";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { getSong } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SECURITY_MEDIA_HEADERS = {
  "x-content-type-options": "nosniff",
  "content-disposition": "inline",
  "accept-ranges": "bytes",
  "content-security-policy": "default-src 'self'; img-src 'self' https:; media-src 'self' https:",
};

/**
 * Proxy same-origin ultrarrápido y seguro para streaming de audio (Secciones 3.1 – 3.4).
 *
 * - Solo sirve canciones registradas por UUID en la base de datos (cero SSRF abierto).
 * - Regla absoluta: cuando existen salidas transcodificadas (`opus_128_url`, `opus_96_url`
 *   o `hls_url`), SIEMPRE sirve esas variantes optimizadas y JAMÁS el archivo maestro original.
 * - Soporta Adaptive Bitrate (`?quality=low` o cabecera `Save-Data: on` → 96k; red normal → 128k).
 * - Soporta Range Requests (`206 Partial Content`) y `Cache-Control: public, max-age=31536000, immutable`
 *   para chunks/archivos sanitizados.
 */
async function handleProxy(request: Request, method: "GET" | "HEAD") {
  const limit = rateLimit(
    `pub:proxy:${clientIp(request)}`,
    RATE_LIMIT_POLICIES.audioProxy.limit,
    RATE_LIMIT_POLICIES.audioProxy.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  const reqUrl = new URL(request.url);
  const songId = (reqUrl.searchParams.get("songId") ?? "").trim();
  if (!songId || songId.length > 80) return bad("Falta songId válido.");

  const song = await getSong(songId);
  if (!song) return bad("Canción no encontrada.", 404);

  const quality = reqUrl.searchParams.get("quality");
  const saveData = request.headers.get("save-data") === "on";
  const format = reqUrl.searchParams.get("format");

  // Prioriza SIEMPRE las salidas sanitizadas (OPUS 96k/128k o HLS .m3u8)
  const chosenUrl =
    format === "hls" && song.hls_url
      ? song.hls_url
      : (quality === "low" || saveData) && song.opus_96_url
        ? song.opus_96_url
        : song.opus_128_url || song.hls_url || song.file_url;

  const isSanitizedOutput = Boolean(
    chosenUrl === song.opus_128_url || chosenUrl === song.opus_96_url || chosenUrl === song.hls_url,
  );

  // Si es una ruta local relativa, redirige al asset estático con cabeceras seguras
  if (chosenUrl.startsWith("/")) {
    return Response.redirect(new URL(chosenUrl, reqUrl.origin), 307);
  }

  const normalized = normalizeExternalAudioUrl(chosenUrl);
  let targetUrl = normalized.url;
  const range = request.headers.get("range");
  let upstream: Response | null = null;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const safe = assertSafeExternalUrl(targetUrl);
    if (!safe.ok) return bad(safe.reason, 403);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const res = await fetch(targetUrl, {
        method,
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "LaFrequenciaStream/3.0",
          ...(range ? { range } : {}),
        },
      });
      clearTimeout(timer);

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) return bad("Redirección sin destino.", 502);
        targetUrl = new URL(loc, targetUrl).toString();
        continue;
      }
      upstream = res;
      break;
    } catch {
      clearTimeout(timer);
      return bad("No se pudo conectar con el origen del audio.", 502);
    }
  }

  if (!upstream) return bad("Demasiadas redirecciones al leer el audio.", 502);

  if (upstream.status === 401 || upstream.status === 403) {
    return bad(normalized.provider === "gdrive" ? "El Drive no es público" : "El link no es público", 403);
  }
  if (!upstream.ok && upstream.status !== 206) {
    return bad(`El archivo remoto respondió HTTP ${upstream.status}.`, upstream.status);
  }

  const upstreamCt = (upstream.headers.get("content-type") ?? "").toLowerCase();
  if (upstreamCt.includes("text/html") || upstreamCt.includes("application/xhtml")) {
    return bad(normalized.provider === "gdrive" ? "El Drive no es público" : "El link no es público", 422);
  }

  const fixedContentType = chosenUrl.endsWith(".opus")
    ? "audio/ogg"
    : chosenUrl.endsWith(".m3u8")
      ? "application/vnd.apple.mpegurl"
      : inferAudioMime(targetUrl, upstreamCt);

  const headers = new Headers(SECURITY_MEDIA_HEADERS);
  headers.set("content-type", fixedContentType);
  headers.set(
    "cache-control",
    isSanitizedOutput
      ? "public, max-age=31536000, immutable"
      : "public, max-age=3600, stale-while-revalidate=86400",
  );
  headers.set("access-control-allow-origin", reqUrl.origin);

  for (const key of ["content-length", "content-range", "etag", "last-modified"]) {
    const val = upstream.headers.get(key);
    if (val) headers.set(key, val);
  }

  return new Response(method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    headers,
  });
}

export async function GET(request: Request) {
  return handleProxy(request, "GET");
}

export async function HEAD(request: Request) {
  return handleProxy(request, "HEAD");
}
