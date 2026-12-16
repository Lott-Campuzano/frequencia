/**
 * Seguridad anti-malware, validación por Magic Bytes, resolutor de enlaces
 * externos y protección Anti-SSRF para audios y portadas (Secciones 3.1 – 3.4).
 *
 * Reglas obligatorias aplicadas:
 * 1. Audio permitido: ÚNICAMENTE `.mp3`, `.wav`, `.ogg`, `.flac` (rechaza `.mp4`, `.webm`, `.exe`, `.zip`, etc.).
 * 2. Portadas permitidas: ÚNICAMENTE `.jpg`, `.jpeg`, `.png`, `.webp` (rechaza `.svg`, `.gif`, `.bmp` y ejecutables renombrados).
 * 3. Validación binaria por Magic Bytes reales (primeros 16+ bytes) + bloqueo de firmas peligrosas
 *    (`MZ`, `<html`, `<?php`, `#!/bin`, `<script`, `<svg`, `%PDF`, `PK\x03\x04`) y dobles extensiones.
 * 4. Resolutor obligatorio de enlaces externos: Google Drive, OneDrive público, GitHub (blob/releases),
 *    Cloudflare R2 y URL directa `audio/*` (<200 MB) o imagen (<10 MB).
 * 5. Anti-SSRF: bloquea `localhost`, `127.x`, `10.x`, `192.168.x`, `172.16-31.x`, `169.254.169.254`,
 *    `metadata.google.internal`, `.internal`, máx. 3 redirecciones validando cada salto.
 * 6. Auditoría: cada intento registra IP, SHA-256 original, tipo, resultado y motivo sin conservar archivos maliciosos.
 */
import { createHash } from "node:crypto";
import { validateSafeFilename } from "./sanitize";
import { serverSupabase } from "./supabase";

export const MAX_AUDIO_BYTES = 200 * 1024 * 1024; // 200 MB
export const MAX_COVER_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_COVER_DIMENSION = 5000;
export const MAX_REDIRECTS = 3;

export type MediaKind = "audio" | "cover" | "locutor_photo";
export type SourceKind = "upload" | "gdrive" | "onedrive" | "github" | "r2" | "direct";

export type SniffedMedia = {
  ext: ".mp3" | ".wav" | ".flac" | ".ogg" | ".jpg" | ".png" | ".webp";
  mime: string;
  kind: "audio" | "cover";
};

export type MediaValidationResult =
  | {
      ok: true;
      sniffed: SniffedMedia;
      sha256: string;
      cleanFilename: string;
      bytes: number;
      dimensions?: { width: number; height: number } | null;
    }
  | {
      ok: false;
      sha256: string;
      reason: string;
      malicious?: boolean;
    };

export type ResolvedMediaLink =
  | {
      ok: true;
      url: string;
      sourceKind: SourceKind;
      needsRange: boolean;
    }
  | {
      ok: false;
      reason: string;
    };

const DANGEROUS_PREFIXES = [
  "MZ", // PE/EXE Windows
  "\x7fELF", // ELF Linux executable
  "<html",
  "<!doctype",
  "<?php",
  "#!/bin",
  "#!/usr",
  "<script",
  "<svg",
  "<?xml",
  "%PDF",
  "PK\x03\x04", // ZIP/APK/JAR/DOCX
  "Rar!",
  "\x1f\x8b", // GZIP
];

const AUDIO_EXT_TO_CANONICAL: Record<string, SniffedMedia["ext"]> = {
  ".mp3": ".mp3",
  ".wav": ".wav",
  ".flac": ".flac",
  ".ogg": ".ogg",
};

const COVER_EXT_TO_CANONICAL: Record<string, SniffedMedia["ext"]> = {
  ".jpg": ".jpg",
  ".jpeg": ".jpg",
  ".png": ".png",
  ".webp": ".webp",
};

export function sha256Hex(buffer: Buffer | Uint8Array): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function hasDangerousSignature(buffer: Buffer): string | null {
  const headBinary = buffer.subarray(0, 64).toString("latin1");
  const headLower = headBinary.trimStart().toLowerCase();
  for (const sig of DANGEROUS_PREFIXES) {
    const lowerSig = sig.toLowerCase();
    if (headBinary.startsWith(sig) || headLower.startsWith(lowerSig)) {
      return `Firma binaria peligrosa o no multimedia detectada (${sig.replace(/[^\x20-\x7e]/g, "HEX")}).`;
    }
  }
  // Detecta SVG/script embebido aunque venga renombrado como .jpg/.png
  const probe512 = buffer.subarray(0, Math.min(512, buffer.length)).toString("utf8").toLowerCase();
  if (/<svg[\s>]|<script[\s>]|<!doctype\s+svg|<\?php/i.test(probe512)) {
    return "Contenido SVG/HTML/script detectado dentro del archivo (rechazado por XSS/anti-malware).";
  }
  return null;
}

/**
 * Inspecciona los primeros 16+ bytes reales del archivo para audio permitido.
 * Formatos permitidos estrictos: MP3, WAV, FLAC, OGG.
 */
export function sniffStrictAudio(buffer: Buffer): SniffedMedia | null {
  if (buffer.length < 16) return null;
  const ascii = (s: number, e: number) => buffer.subarray(s, e).toString("latin1");

  // MP3: ID3 o cabecera MPEG sync (FF FB / FF F3 / FF F2 / FF FA)
  if (
    ascii(0, 3) === "ID3" ||
    (buffer[0] === 0xff &&
      (buffer[1] === 0xfb || buffer[1] === 0xf3 || buffer[1] === 0xf2 || buffer[1] === 0xfa))
  ) {
    return { ext: ".mp3", mime: "audio/mpeg", kind: "audio" };
  }
  // WAV: RIFF....WAVE
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") {
    return { ext: ".wav", mime: "audio/wav", kind: "audio" };
  }
  // FLAC: fLaC
  if (ascii(0, 4) === "fLaC") {
    return { ext: ".flac", mime: "audio/flac", kind: "audio" };
  }
  // OGG: OggS
  if (ascii(0, 4) === "OggS") {
    return { ext: ".ogg", mime: "audio/ogg", kind: "audio" };
  }
  return null;
}

/**
 * Inspecciona los primeros 16+ bytes reales del archivo para portadas permitidas.
 * Formatos permitidos estrictos: JPG, PNG, WEBP. Prohibidos: SVG, GIF, BMP, EXE.
 */
export function sniffStrictCover(buffer: Buffer): SniffedMedia | null {
  if (buffer.length < 16) return null;
  const ascii = (s: number, e: number) => buffer.subarray(s, e).toString("latin1");

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg", kind: "cover" };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: ".png", mime: "image/png", kind: "cover" };
  }
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") {
    return { ext: ".webp", mime: "image/webp", kind: "cover" };
  }
  return null;
}

/**
 * Extrae dimensiones reales de PNG, JPEG o WebP sin ejecutar binarios externos
 * para rechazar bombas de píxeles (> 5000x5000 px) antes de invocar `ffmpeg`.
 */
export function readImageDimensions(
  buffer: Buffer,
  ext: ".jpg" | ".png" | ".webp",
): { width: number; height: number } | null {
  try {
    if (ext === ".png" && buffer.length >= 24) {
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
    }
    if (ext === ".webp" && buffer.length >= 30) {
      const chunk = buffer.subarray(12, 16).toString("latin1");
      if (chunk === "VP8X" && buffer.length >= 30) {
        const w = 1 + buffer.readUIntLE(24, 3);
        const h = 1 + buffer.readUIntLE(27, 3);
        return { width: w, height: h };
      }
      if (chunk === "VP8 " && buffer.length >= 30) {
        return {
          width: buffer.readUInt16LE(26) & 0x3fff,
          height: buffer.readUInt16LE(28) & 0x3fff,
        };
      }
      if (chunk === "VP8L" && buffer.length >= 25) {
        const bits = buffer.readUInt32LE(21);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
    }
    if (ext === ".jpg") {
      let offset = 2;
      while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1];
        const size = buffer.readUInt16BE(offset + 2);
        if (
          marker === 0xc0 ||
          marker === 0xc1 ||
          marker === 0xc2 ||
          marker === 0xc3
        ) {
          return {
            height: buffer.readUInt16BE(offset + 5),
            width: buffer.readUInt16BE(offset + 7),
          };
        }
        if (size < 2) break;
        offset += 2 + size;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Validación anti-malware completa de un buffer recibido (subida o descarga externa).
 */
export function validateMediaBuffer(params: {
  buffer: Buffer;
  filename: string;
  kind: "audio" | "cover";
  requireExtensionMatch?: boolean;
}): MediaValidationResult {
  const { buffer, filename, kind, requireExtensionMatch = true } = params;
  const sha256 = sha256Hex(buffer);

  if (buffer.length < 16) {
    return { ok: false, sha256, reason: "Archivo vacío o corrupto (< 16 bytes)." };
  }
  const maxBytes = kind === "audio" ? MAX_AUDIO_BYTES : MAX_COVER_BYTES;
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      sha256,
      reason: `El archivo excede el máximo permitido (${kind === "audio" ? "200 MB" : "10 MB"}).`,
    };
  }

  const nameCheck = validateSafeFilename(filename);
  if (!nameCheck.ok) {
    return { ok: false, sha256, reason: nameCheck.reason, malicious: true };
  }

  const danger = hasDangerousSignature(buffer);
  if (danger) {
    return { ok: false, sha256, reason: danger, malicious: true };
  }

  const sniffed = kind === "audio" ? sniffStrictAudio(buffer) : sniffStrictCover(buffer);
  if (!sniffed) {
    return {
      ok: false,
      sha256,
      reason:
        kind === "audio"
          ? "Formato de audio no permitido o firma binaria inválida. Solo se aceptan .mp3, .wav, .ogg y .flac."
          : "Formato de portada no permitido o firma binaria inválida. Solo se aceptan .jpg, .jpeg, .png y .webp (SVG/GIF/BMP prohibidos).",
      malicious: true,
    };
  }

  if (requireExtensionMatch) {
    const lower = nameCheck.clean.toLowerCase();
    const dot = lower.lastIndexOf(".");
    const rawExt = dot >= 0 ? lower.slice(dot) : "";
    const map = kind === "audio" ? AUDIO_EXT_TO_CANONICAL : COVER_EXT_TO_CANONICAL;
    const expectedCanonical = map[rawExt];
    if (!expectedCanonical) {
      return {
        ok: false,
        sha256,
        reason: `Extensión '${rawExt || "desconocida"}' no permitida para ${kind}.`,
        malicious: true,
      };
    }
    if (expectedCanonical !== sniffed.ext) {
      return {
        ok: false,
        sha256,
        reason: `La firma binaria real (${sniffed.ext}) no coincide con la extensión declarada (${rawExt}).`,
        malicious: true,
      };
    }
  }

  let dimensions: { width: number; height: number } | null = null;
  if (kind === "cover") {
    dimensions = readImageDimensions(buffer, sniffed.ext as ".jpg" | ".png" | ".webp");
    if (
      dimensions &&
      (dimensions.width > MAX_COVER_DIMENSION ||
        dimensions.height > MAX_COVER_DIMENSION ||
        dimensions.width < 16 ||
        dimensions.height < 16)
    ) {
      return {
        ok: false,
        sha256,
        reason: `Dimensiones fuera de rango (${dimensions.width}x${dimensions.height}px). Máximo permitido: ${MAX_COVER_DIMENSION}x${MAX_COVER_DIMENSION}px.`,
      };
    }
  }

  return {
    ok: true,
    sniffed,
    sha256,
    cleanFilename: nameCheck.clean,
    bytes: buffer.length,
    dimensions,
  };
}

/**
 * Validación Anti-SSRF estricta sobre cualquier URL antes de hacer fetch.
 * Bloquea loopback, redes privadas RFC1918, CGNAT, link-local, metadata cloud y `.internal`.
 */
export function assertSafeExternalUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: "URL externa malformada." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "Solo se permiten esquemas http:// y https://." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "URL con credenciales embebidas rechazada." };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::" ||
    host === "::1" ||
    host === "metadata.google.internal" ||
    host === "metadata" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".arpa")
  ) {
    return { ok: false, reason: `Destino interno bloqueado por protección Anti-SSRF (${host}).` };
  }

  // Bloquea IPv4 privadas, loopback, link-local (169.254.169.254) y CGNAT
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b, c, d] = ipv4.slice(1).map(Number);
    if (a > 255 || b > 255 || c > 255 || d > 255) {
      return { ok: false, reason: "Dirección IPv4 inválida." };
    }
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    ) {
      return { ok: false, reason: `Rango IP privado/interno bloqueado por Anti-SSRF (${host}).` };
    }
  }

  // Bloquea IPv4 en formato decimal/octal/hex (ej. http://2130706433/ o 0x7f000001)
  if (/^(0x[0-9a-f]+|\d+)$/i.test(host)) {
    return { ok: false, reason: "Host numérico ofuscado bloqueado por Anti-SSRF." };
  }

  // Bloquea rangos IPv6 locales (fc00::/7, fe80::/10, ::ffff:127.x / 10.x / 169.254.x)
  if (
    host.includes(":") &&
    (host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe8") ||
      host.startsWith("fe9") ||
      host.startsWith("fea") ||
      host.startsWith("feb") ||
      host.includes("::ffff:"))
  ) {
    return { ok: false, reason: "Rango IPv6 privado/link-local bloqueado por Anti-SSRF." };
  }

  return { ok: true, url: parsed };
}

/**
 * Resolutor obligatorio de enlaces externos (Sección 3.1 y 3.3).
 * Convierte enlaces compartidos de Google Drive, OneDrive, GitHub y R2 a URL
 * de descarga directa ANTES de intentar descargar o validar.
 */
export function resolveExternalMediaUrl(rawInput: string): ResolvedMediaLink {
  const safe = assertSafeExternalUrl(rawInput);
  if (!safe.ok) return safe;

  const url = safe.url;
  const host = url.hostname.toLowerCase();
  const pathname = url.pathname;

  // 1) Google Drive (/file/d/ID/view, /open?id=ID, /uc?id=ID)
  if (host === "drive.google.com" || host === "drive.usercontent.google.com") {
    const fileMatch = pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    const id = fileMatch?.[1] ?? url.searchParams.get("id");
    if (!id || !/^[a-zA-Z0-9_-]{10,}$/.test(id)) {
      return {
        ok: false,
        reason: "Enlace de Google Drive sin ID de archivo válido. Usa el enlace de compartir del archivo.",
      };
    }
    return {
      ok: true,
      url: `https://drive.google.com/uc?export=download&id=${id}`,
      sourceKind: "gdrive",
      needsRange: false,
    };
  }

  // 2) OneDrive público (onedrive.live.com / 1drv.ms)
  if (host === "onedrive.live.com" || host === "1drv.ms" || host.endsWith(".sharepoint.com")) {
    const normalized = new URL(url.toString());
    if (host === "onedrive.live.com" && !normalized.searchParams.has("download")) {
      normalized.searchParams.set("download", "1");
    }
    if (host.endsWith(".sharepoint.com") && !normalized.searchParams.has("download")) {
      normalized.searchParams.set("download", "1");
    }
    return {
      ok: true,
      url: normalized.toString(),
      sourceKind: "onedrive",
      needsRange: false,
    };
  }

  // 3) GitHub público (blob -> raw.githubusercontent.com, o releases/download)
  if (host === "github.com") {
    const blobMatch = pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
    if (blobMatch) {
      const [, owner, repo, rest] = blobMatch;
      return {
        ok: true,
        url: `https://raw.githubusercontent.com/${owner}/${repo}/${rest}`,
        sourceKind: "github",
        needsRange: true,
      };
    }
    if (/^\/[^/]+\/[^/]+\/releases\/download\/.+/.test(pathname)) {
      return {
        ok: true,
        url: url.toString(),
        sourceKind: "github",
        needsRange: true,
      };
    }
    return {
      ok: false,
      reason: "Usa un enlace directo a archivo de GitHub (/blob/... o /releases/download/...).",
    };
  }

  if (host === "raw.githubusercontent.com") {
    return { ok: true, url: url.toString(), sourceKind: "github", needsRange: true };
  }

  // 4) Cloudflare R2 (*.r2.dev o dominio personalizado)
  if (host.endsWith(".r2.dev") || host.includes("r2.cloudflarestorage.com")) {
    return { ok: true, url: url.toString(), sourceKind: "r2", needsRange: true };
  }

  // 5) URL directa genérica
  return { ok: true, url: url.toString(), sourceKind: "direct", needsRange: true };
}

/**
 * Descarga aislada con validación Anti-SSRF en cada redirección (máx. 3),
 * verificación estricta de Content-Type y tope duro de tamaño en streaming.
 */
export async function fetchIsolatedMedia(params: {
  rawUrl: string;
  kind: "audio" | "cover";
  timeoutMs?: number;
}): Promise<
  | {
      ok: true;
      buffer: Buffer;
      finalUrl: string;
      sourceKind: SourceKind;
      contentType: string;
      filename: string;
    }
  | { ok: false; reason: string; sourceKind?: SourceKind }
> {
  const { rawUrl, kind, timeoutMs = 45_000 } = params;
  const resolved = resolveExternalMediaUrl(rawUrl);
  if (!resolved.ok) return resolved;

  const maxBytes = kind === "audio" ? MAX_AUDIO_BYTES : MAX_COVER_BYTES;
  let currentUrl = resolved.url;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const safeCheck = assertSafeExternalUrl(currentUrl);
    if (!safeCheck.ok) return { ...safeCheck, sourceKind: resolved.sourceKind };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "LaFrequenciaMediaWorker/3.0",
          ...(resolved.needsRange ? { range: `bytes=0-${maxBytes - 1}` } : {}),
        },
      });
    } catch (err) {
      clearTimeout(timer);
      return {
        ok: false,
        sourceKind: resolved.sourceKind,
        reason:
          err instanceof Error && err.name === "AbortError"
            ? "Tiempo de espera agotado al descargar el enlace externo."
            : "No se pudo conectar con el servidor remoto.",
      };
    }

    if (res.status >= 300 && res.status < 400) {
      clearTimeout(timer);
      const location = res.headers.get("location");
      if (!location) {
        return { ok: false, sourceKind: resolved.sourceKind, reason: "Redirección sin destino válido." };
      }
      if (hop >= MAX_REDIRECTS) {
        return {
          ok: false,
          sourceKind: resolved.sourceKind,
          reason: "Se excedió el límite de 3 redirecciones permitidas.",
        };
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    if (res.status === 401 || res.status === 403) {
      clearTimeout(timer);
      return {
        ok: false,
        sourceKind: resolved.sourceKind,
        reason:
          resolved.sourceKind === "gdrive"
            ? "El Drive no es público"
            : "El link no es público",
      };
    }

    if (!res.ok && res.status !== 206) {
      clearTimeout(timer);
      return {
        ok: false,
        sourceKind: resolved.sourceKind,
        reason: `El servidor remoto respondió HTTP ${res.status}.`,
      };
    }

    const contentType = (res.headers.get("content-type") ?? "").toLowerCase().split(";")[0].trim();
    const contentLength = Number(res.headers.get("content-length") ?? 0);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      clearTimeout(timer);
      return {
        ok: false,
        sourceKind: resolved.sourceKind,
        reason: `El archivo remoto supera el límite de ${kind === "audio" ? "200 MB" : "10 MB"}.`,
      };
    }

    // Drive / OneDrive / GitHub privado devuelven HTML de inicio de sesión en lugar del binario
    if (contentType.includes("text/html") || contentType.includes("application/xhtml")) {
      clearTimeout(timer);
      return {
        ok: false,
        sourceKind: resolved.sourceKind,
        reason:
          resolved.sourceKind === "gdrive"
            ? "El Drive no es público"
            : "El link no es público",
      };
    }

    if (kind === "audio") {
      const validAudioCt =
        contentType.startsWith("audio/") ||
        contentType === "application/octet-stream" ||
        contentType === "binary/octet-stream" ||
        contentType === "";
      if (!validAudioCt) {
        clearTimeout(timer);
        return {
          ok: false,
          sourceKind: resolved.sourceKind,
          reason: `Content-Type no permitido para audio (${contentType}). Se requiere audio/*.`,
        };
      }
    } else {
      const validCoverCt =
        contentType === "image/jpeg" ||
        contentType === "image/png" ||
        contentType === "image/webp" ||
        contentType === "application/octet-stream";
      if (!validCoverCt) {
        clearTimeout(timer);
        return {
          ok: false,
          sourceKind: resolved.sourceKind,
          reason: `Content-Type no permitido para portada (${contentType}). Solo image/jpeg, image/png o image/webp.`,
        };
      }
    }

    // Lectura en streaming con tope estricto de bytes
    const chunks: Buffer[] = [];
    let total = 0;
    try {
      const reader = res.body?.getReader();
      if (!reader) {
        const ab = await res.arrayBuffer();
        total = ab.byteLength;
        if (total > maxBytes) {
          clearTimeout(timer);
          return { ok: false, sourceKind: resolved.sourceKind, reason: "Archivo remoto excede el límite." };
        }
        chunks.push(Buffer.from(ab));
      } else {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            total += value.byteLength;
            if (total > maxBytes) {
              await reader.cancel().catch(() => undefined);
              clearTimeout(timer);
              return {
                ok: false,
                sourceKind: resolved.sourceKind,
                reason: `El archivo remoto excedió el límite de ${kind === "audio" ? "200 MB" : "10 MB"}.`,
              };
            }
            chunks.push(Buffer.from(value));
          }
        }
      }
    } finally {
      clearTimeout(timer);
    }

    const buffer = Buffer.concat(chunks, total);
    const urlPath = new URL(currentUrl).pathname;
    const rawBase = decodeURIComponent(urlPath.split("/").pop() || "");
    const fallbackName = kind === "audio" ? "remote-audio.mp3" : "remote-cover.jpg";

    return {
      ok: true,
      buffer,
      finalUrl: currentUrl,
      sourceKind: resolved.sourceKind,
      contentType,
      filename: rawBase && rawBase.includes(".") ? rawBase : fallbackName,
    };
  }

  return { ok: false, sourceKind: resolved.sourceKind, reason: "Redirecciones agotadas." };
}

/**
 * Registra en Supabase (`public.media_security_logs`) cada validación de audio o portada
 * con IP, SHA-256 original, tipo, resultado y motivo de rechazo (sin conservar malware).
 */
export async function recordMediaSecurityLog(entry: {
  ip: string;
  sha256: string;
  media_type: MediaKind;
  original_filename?: string | null;
  source_url?: string | null;
  validation_result: "accepted" | "rejected" | "malicious_killed";
  rejection_reason?: string | null;
  original_bytes?: number | null;
  served_bytes?: number | null;
}): Promise<void> {
  const client = serverSupabase();
  if (!client) return;
  try {
    await client.from("media_security_logs").insert({
      ip: entry.ip.slice(0, 80),
      sha256: entry.sha256.slice(0, 128),
      media_type: entry.media_type,
      original_filename: entry.original_filename?.slice(0, 200) ?? null,
      source_url: entry.source_url?.slice(0, 500) ?? null,
      validation_result: entry.validation_result,
      rejection_reason: entry.rejection_reason?.slice(0, 400) ?? null,
      original_bytes: entry.original_bytes ?? null,
      served_bytes: entry.served_bytes ?? null,
    });
  } catch {
    /* logging best-effort */
  }
}
