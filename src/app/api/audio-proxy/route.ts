import { getSongById } from "@/lib/repo";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EXT_MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".m4a": "audio/mp4",
  ".mp4": "audio/mp4",
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".webm": "audio/webm",
};

function inferAudioMime(url: string, upstreamType: string | null): string {
  const clean = (upstreamType ?? "").split(";")[0].trim().toLowerCase();
  if (clean.startsWith("audio/")) return clean;
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    for (const [ext, mime] of Object.entries(EXT_MIME)) {
      if (pathname.endsWith(ext)) return mime;
    }
  } catch {
    /* ignore */
  }
  return "audio/mpeg";
}

function isAllowedUpstream(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "[::1]" ||
      host.endsWith(".local") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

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

  const upstreamUrl = isAllowedUpstream(song.file_url);
  if (!upstreamUrl) {
    return Response.json({ error: "URL de audio no permitida." }, { status: 400 });
  }

  const forwardHeaders: Record<string, string> = {
    "user-agent": "LaFrequencia/2.3",
  };
  const range = request.headers.get("range");
  if (range) forwardHeaders.range = range;

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl.toString(), {
      method,
      headers: forwardHeaders,
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
  } catch {
    return Response.json(
      { error: "No se pudo conectar con el servidor del archivo de audio." },
      { status: 502 },
    );
  }

  if (!upstream.ok && upstream.status !== 206) {
    return Response.json(
      {
        error: `El servidor del audio respondió HTTP ${upstream.status}.`,
        upstreamStatus: upstream.status,
      },
      { status: upstream.status === 404 ? 404 : upstream.status === 403 ? 403 : 502 },
    );
  }

  const contentType = inferAudioMime(upstreamUrl.toString(), upstream.headers.get("content-type"));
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
 * Resuelve problemas de CORS en buckets Cloudflare R2/S3 externos y normaliza Content-Type
 * para que Web Audio API (espectrograma + crossfade) y Safari iOS funcionen siempre.
 */
export async function GET(request: Request) {
  return handleProxy(request, "GET");
}

export async function HEAD(request: Request) {
  return handleProxy(request, "HEAD");
}
