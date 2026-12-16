/**
 * Normalización de enlaces externos de audio y detección de duración vía HTTP Range.
 *
 * Por qué existe:
 * - Muchas canciones en una radio comunitaria viven fuera de Supabase Storage
 *   (Cloudflare R2, Google Drive, Dropbox, OneDrive, GitHub o S3) para ahorrar espacio
 *   y costos de egress. Esos enlaces suelen venir en formato "compartido" (no directo),
 *   a veces carecen de cabeceras CORS o devuelven una página HTML si faltan permisos.
 * - Además, en entornos serverless como Vercel no hay `ffmpeg` preinstalado y descargar
 *   archivos completos de 8–15 MB solo para leer su duración agotaría tiempo y ancho de banda.
 *
 * Cómo funciona:
 * 1. `normalizeExternalAudioUrl` traduce enlaces compartidos a URLs directas y marca
 *    si el proveedor requiere pasar por el proxy `/api/audio-proxy`.
 * 2. `isSafePublicAudioUrl` bloquea direcciones privadas/internas (protección SSRF),
 *    tanto en la URL original como en el destino final tras redirecciones.
 * 3. `probeRemoteAudio` descarga únicamente los primeros 128 KB vía `Range: bytes=0-131071`
 *    y parsea cabeceras binarias (MP3 CBR/VBR Xing/VBRI, WAV, FLAC, M4A/MP4 y OGG).
 *    Si detecta una carátula ID3v2 mayor a 131 KB, salta exactamente al fin del tag;
 *    si detecta un OGG o un M4A con átomo `moov` al final, pide los últimos 128 KB.
 *
 * Cuándo se usa:
 * - Al pegar un enlace en `/admin → Canciones` (`POST /api/admin/probe-audio`).
 * - Al guardar o sincronizar el catálogo (`POST /api/admin/songs/sync-durations`).
 * - En la auto-curación verificada del reproductor (`POST /api/songs/duration`).
 * - En el proxy *same-origin* (`GET/HEAD /api/audio-proxy`).
 *
 * Se mantiene como módulo puro sin dependencias externas para poder ejecutarse en
 * Next.js/Vercel y probarse directamente con Node 22 en `scripts/unit-tests.mjs`.
 */

export type NormalizedAudioUrl = {
  url: string;
  provider: string;
  changed: boolean;
  requiresProxy: boolean;
};

export type AudioProbeResult = {
  ok: boolean;
  normalizedUrl: string;
  provider: string;
  durationSec: number | null;
  contentType: string | null;
  bytes: number | null;
  format: string | null;
  error: string | null;
};

const EXT_MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".opus": "audio/ogg",
  ".m4a": "audio/mp4",
  ".mp4": "audio/mp4",
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".webm": "audio/webm",
};

export function inferAudioMime(url: string, upstreamType: string | null): string {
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

/**
 * Valida que una URL externa sea pública HTTP(S) y no apunte a direcciones
 * privadas o de red local (protección SSRF).
 */
export function isSafePublicAudioUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (
      !host ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host === "::" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
      /^f[cd][0-9a-f]{2}:/i.test(host) ||
      /^fe[89ab][0-9a-f]:/i.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Convierte enlaces compartidos de Google Drive, Dropbox, OneDrive y GitHub
 * en URLs directas descargables/reproducibles, y detecta el proveedor.
 */
export function normalizeExternalAudioUrl(raw: string): NormalizedAudioUrl {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("/")) {
    return { url: trimmed, provider: "Local", changed: false, requiresProxy: false };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { url: trimmed, provider: "Enlace", changed: false, requiresProxy: false };
  }

  const host = parsed.hostname.toLowerCase();

  // 1. Google Drive:
  //    - https://drive.google.com/file/d/<ID>/view?usp=sharing
  //    - https://drive.google.com/open?id=<ID>
  //    - https://drive.google.com/uc?id=<ID>&export=download
  //    - https://drive.usercontent.google.com/download?id=<ID>&export=download
  if (host === "drive.google.com" || host === "docs.google.com" || host === "drive.usercontent.google.com") {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    const id = fileMatch?.[1] || parsed.searchParams.get("id");
    if (id && /^[a-zA-Z0-9_-]{10,}$/.test(id)) {
      const direct = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;
      return {
        url: direct,
        provider: "Google Drive",
        changed: direct !== trimmed,
        requiresProxy: true,
      };
    }
    return { url: parsed.toString(), provider: "Google Drive", changed: false, requiresProxy: true };
  }

  // 2. Dropbox:
  //    - https://www.dropbox.com/s/<hash>/<file>.mp3?dl=0
  //    - https://www.dropbox.com/scl/fi/<id>/<file>.mp3?rlkey=...&st=...&dl=0
  if (host === "dropbox.com" || host === "www.dropbox.com") {
    const next = new URL(parsed.toString());
    next.searchParams.delete("dl");
    next.searchParams.set("raw", "1");
    const direct = next.toString();
    return {
      url: direct,
      provider: "Dropbox",
      changed: direct !== trimmed,
      requiresProxy: true,
    };
  }
  if (host.endsWith("dropboxusercontent.com")) {
    return { url: parsed.toString(), provider: "Dropbox", changed: false, requiresProxy: true };
  }

  // 3. OneDrive / SharePoint:
  if (host === "onedrive.live.com" || host === "1drv.ms" || host.endsWith(".sharepoint.com")) {
    const next = new URL(parsed.toString());
    if (host === "onedrive.live.com" && next.pathname.startsWith("/redir")) {
      next.pathname = "/download";
    }
    if (host !== "1drv.ms" && !next.searchParams.has("download")) {
      next.searchParams.set("download", "1");
    }
    const direct = next.toString();
    return {
      url: direct,
      provider: "OneDrive",
      changed: direct !== trimmed,
      requiresProxy: true,
    };
  }

  // 4. GitHub blob -> raw.githubusercontent.com
  if (host === "github.com") {
    const m = parsed.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
    if (m) {
      const direct = `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
      return {
        url: direct,
        provider: "GitHub",
        changed: direct !== trimmed,
        requiresProxy: false,
      };
    }
  }

  // 5. Proveedores directos comunes
  if (host.endsWith(".r2.dev") || host.includes("r2.cloudflarestorage.com")) {
    return { url: parsed.toString(), provider: "Cloudflare R2", changed: false, requiresProxy: false };
  }
  if (host.endsWith(".supabase.co") || host.endsWith(".supabase.in")) {
    return { url: parsed.toString(), provider: "Supabase Storage", changed: false, requiresProxy: false };
  }
  if (host.includes("archive.org")) {
    return { url: parsed.toString(), provider: "Internet Archive", changed: false, requiresProxy: false };
  }
  if (host.includes("amazonaws.com")) {
    return { url: parsed.toString(), provider: "Amazon S3", changed: false, requiresProxy: false };
  }

  return { url: parsed.toString(), provider: host, changed: false, requiresProxy: false };
}

/** Devuelve true si conviene ir directo al proxy same-origin en el navegador (evita fallos CORS). */
export function shouldPreferAudioProxy(rawUrl: string): boolean {
  return normalizeExternalAudioUrl(rawUrl).requiresProxy;
}

/* ========================= PARSERS BINARIOS DE DURACIÓN ========================= */

function readU32BE(b: Uint8Array, o: number): number {
  return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
}
function readU32LE(b: Uint8Array, o: number): number {
  return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
}
function ascii(b: Uint8Array, start: number, len: number): string {
  if (start < 0 || start + len > b.length) return "";
  let s = "";
  for (let i = 0; i < len; i += 1) s += String.fromCharCode(b[start + i]);
  return s;
}

/* ----- 1. WAV (RIFF....WAVE) ----- */
function parseWavDuration(b: Uint8Array): { durationSec: number; format: string } | null {
  if (b.length < 44 || ascii(b, 0, 4) !== "RIFF" || ascii(b, 8, 4) !== "WAVE") return null;
  let byteRate = 0;
  let dataSize = 0;
  let offset = 12;

  while (offset + 8 <= b.length) {
    const id = ascii(b, offset, 4);
    const size = readU32LE(b, offset + 4);
    if (id === "fmt " && offset + 16 <= b.length) {
      byteRate = readU32LE(b, offset + 16);
    } else if (id === "data") {
      dataSize = size;
      break;
    }
    const step = 8 + size + (size % 2);
    if (step <= 8) break;
    offset += step;
  }

  if (byteRate > 0 && dataSize > 0) {
    return { durationSec: dataSize / byteRate, format: "WAV" };
  }
  return null;
}

/* ----- 2. FLAC (fLaC + STREAMINFO) ----- */
function parseFlacDuration(b: Uint8Array): { durationSec: number; format: string } | null {
  if (b.length < 42 || ascii(b, 0, 4) !== "fLaC") return null;
  // Primer metadata block debe ser STREAMINFO (tipo 0, longitud 34)
  const blockType = b[4] & 0x7f;
  const blockLen = (b[5] << 16) | (b[6] << 8) | b[7];
  if (blockType !== 0 || blockLen < 34 || 8 + 34 > b.length) return null;

  // STREAMINFO empieza en offset 8; sampleRate (20 bits) + channels (3) + bps (5) + totalSamples (36)
  // están en bytes [10..17] relativos al inicio del payload STREAMINFO (= bytes 18..25 del archivo).
  const p = 18;
  const sampleRate = (b[p] << 12) | (b[p + 1] << 4) | (b[p + 2] >>> 4);
  const totalSamplesHi = b[p + 3] & 0x0f;
  const totalSamplesLo = readU32BE(b, p + 4);
  const totalSamples = totalSamplesHi * 4294967296 + totalSamplesLo;

  if (sampleRate > 0 && totalSamples > 0) {
    return { durationSec: totalSamples / sampleRate, format: "FLAC" };
  }
  return null;
}

/* ----- 3. MP4 / M4A (mvhd box inside moov) ----- */
function findMvhdDuration(b: Uint8Array, start = 0, end = b.length): number | null {
  let offset = start;
  while (offset + 8 <= end) {
    let size = readU32BE(b, offset);
    const type = ascii(b, offset + 4, 4);
    let headerSize = 8;
    if (size === 1 && offset + 16 <= end) {
      const hi = readU32BE(b, offset + 8);
      const lo = readU32BE(b, offset + 12);
      size = hi * 4294967296 + lo;
      headerSize = 16;
    } else if (size === 0) {
      size = end - offset;
    }
    if (size < headerSize || offset + size > end + 8) {
      // Si el átomo moov está truncado al final del buffer parcial, aún podemos entrar
      if (type === "moov") {
        const inner = findMvhdDuration(b, offset + headerSize, end);
        if (inner) return inner;
      }
      break;
    }

    const boxEnd = Math.min(end, offset + size);
    if (type === "moov") {
      const inner = findMvhdDuration(b, offset + headerSize, boxEnd);
      if (inner) return inner;
    } else if (type === "mvhd") {
      const payload = offset + headerSize;
      if (payload + 20 <= boxEnd) {
        const version = b[payload];
        if (version === 0 && payload + 20 <= boxEnd) {
          const timescale = readU32BE(b, payload + 12);
          const duration = readU32BE(b, payload + 16);
          if (timescale > 0 && duration > 0) return duration / timescale;
        } else if (version === 1 && payload + 32 <= boxEnd) {
          const timescale = readU32BE(b, payload + 20);
          const hi = readU32BE(b, payload + 24);
          const lo = readU32BE(b, payload + 28);
          const duration = hi * 4294967296 + lo;
          if (timescale > 0 && duration > 0) return duration / timescale;
        }
      }
    }
    offset += size;
  }
  return null;
}

function parseMp4Duration(
  head: Uint8Array,
  tail?: Uint8Array | null,
): { durationSec: number; format: string } | null {
  const isMp4 = head.length >= 12 && ascii(head, 4, 4) === "ftyp";
  if (!isMp4) return null;

  const fromHead = findMvhdDuration(head);
  if (fromHead && fromHead > 0) return { durationSec: fromHead, format: "M4A/MP4" };

  // Muchos M4A tienen el átomo `moov` al final del archivo: escaneamos `mvhd` en la cola
  if (tail && tail.length >= 32) {
    for (let i = 0; i + 28 <= tail.length; i += 1) {
      if (tail[i] === 0x6d && tail[i + 1] === 0x76 && tail[i + 2] === 0x68 && tail[i + 3] === 0x64) {
        if (i >= 4) {
          const found = findMvhdDuration(tail, i - 4, tail.length);
          if (found && found > 0) return { durationSec: found, format: "M4A/MP4" };
        }
      }
    }
  }
  return null;
}

/* ----- 4. OGG (Vorbis / Opus) ----- */
function parseOggSampleRate(head: Uint8Array): { sampleRate: number; codec: string } | null {
  if (head.length < 36 || ascii(head, 0, 4) !== "OggS") return null;
  // Buscar firma OpusHead o \x01vorbis en los primeros 512 bytes
  const limit = Math.min(head.length, 512);
  for (let i = 0; i + 16 <= limit; i += 1) {
    if (ascii(head, i, 8) === "OpusHead") {
      // Granule position de Opus siempre cuenta muestras a 48000 Hz según RFC 7845.
      return { sampleRate: 48000, codec: "OGG/Opus" };
    }
    if (head[i] === 0x01 && ascii(head, i + 1, 6) === "vorbis" && i + 16 <= head.length) {
      const sr = readU32LE(head, i + 12);
      if (sr > 0) return { sampleRate: sr, codec: "OGG/Vorbis" };
    }
  }
  return null;
}

function parseOggLastGranule(buf: Uint8Array): number | null {
  let lastGranule: number | null = null;
  for (let i = 0; i + 14 <= buf.length; i += 1) {
    if (buf[i] === 0x4f && buf[i + 1] === 0x67 && buf[i + 2] === 0x67 && buf[i + 3] === 0x53) {
      const lo = readU32LE(buf, i + 6);
      const hi = readU32LE(buf, i + 10);
      // 0xFFFFFFFFFFFFFFFF significa página sin posición final
      if (!(hi === 0xffffffff && lo === 0xffffffff)) {
        const g = hi * 4294967296 + lo;
        if (g > 0) lastGranule = g;
      }
    }
  }
  return lastGranule;
}

function parseOggDuration(
  head: Uint8Array,
  tail?: Uint8Array | null,
): { durationSec: number; format: string } | null {
  const info = parseOggSampleRate(head);
  if (!info) return null;
  const granule = (tail ? parseOggLastGranule(tail) : null) ?? parseOggLastGranule(head);
  if (granule && granule > 0) {
    return { durationSec: granule / info.sampleRate, format: info.codec };
  }
  return null;
}

/* ----- 5. MP3 (MPEG 1/2/2.5 Layer I/II/III — CBR + VBR Xing/Info/VBRI) ----- */
const MPEG_SR: Record<number, number[]> = {
  3: [44100, 48000, 32000], // MPEG 1
  2: [22050, 24000, 16000], // MPEG 2
  0: [11025, 12000, 8000], // MPEG 2.5
};

const MPEG1_L1 = [0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448];
const MPEG1_L2 = [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384];
const MPEG1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const MPEG2_L1 = [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256];
const MPEG2_L23 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];

type MpegFrame = {
  offset: number;
  length: number;
  version: number; // 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5
  layer: number; // 3 = L1, 2 = L2, 1 = L3
  bitrateKbps: number;
  sampleRate: number;
  samplesPerFrame: number;
  channelMode: number;
};

function parseMpegFrame(b: Uint8Array, o: number): MpegFrame | null {
  if (o + 4 > b.length) return null;
  if (b[o] !== 0xff || (b[o + 1] & 0xe0) !== 0xe0) return null;

  const version = (b[o + 1] >> 3) & 0x03;
  const layer = (b[o + 1] >> 1) & 0x03;
  if (version === 1 || layer === 0) return null;

  const brIdx = (b[o + 2] >> 4) & 0x0f;
  const srIdx = (b[o + 2] >> 2) & 0x03;
  const padding = (b[o + 2] >> 1) & 0x01;
  const channelMode = (b[o + 3] >> 6) & 0x03;
  if (brIdx === 0 || brIdx === 15 || srIdx === 3) return null;

  const sampleRate = MPEG_SR[version]?.[srIdx];
  if (!sampleRate) return null;

  let bitrateKbps = 0;
  if (version === 3) {
    bitrateKbps = layer === 3 ? MPEG1_L1[brIdx] : layer === 2 ? MPEG1_L2[brIdx] : MPEG1_L3[brIdx];
  } else {
    bitrateKbps = layer === 3 ? MPEG2_L1[brIdx] : MPEG2_L23[brIdx];
  }
  if (!bitrateKbps) return null;

  const samplesPerFrame = layer === 3 ? 384 : layer === 2 ? 1152 : version === 3 ? 1152 : 576;
  const length =
    layer === 3
      ? Math.floor(((12 * bitrateKbps * 1000) / sampleRate + padding) * 4)
      : Math.floor(((samplesPerFrame / 8) * bitrateKbps * 1000) / sampleRate + padding);

  if (length < 16) return null;
  return {
    offset: o,
    length,
    version,
    layer,
    bitrateKbps,
    sampleRate,
    samplesPerFrame,
    channelMode,
  };
}

function skipId3v2(b: Uint8Array): number {
  let offset = 0;
  while (offset + 10 <= b.length && ascii(b, offset, 3) === "ID3") {
    const flags = b[offset + 5];
    const size =
      ((b[offset + 6] & 0x7f) << 21) |
      ((b[offset + 7] & 0x7f) << 14) |
      ((b[offset + 8] & 0x7f) << 7) |
      (b[offset + 9] & 0x7f);
    const footer = flags & 0x10 ? 10 : 0;
    offset += 10 + size + footer;
  }
  return offset;
}

function parseMp3Duration(
  b: Uint8Array,
  totalBytes?: number,
): { durationSec: number; format: string } | null {
  const id3End = skipId3v2(b);
  if (id3End >= b.length) return null;

  // Buscar el primer frame sincronizado válido (verificando que le siga un segundo frame válido)
  let first: MpegFrame | null = null;
  const scanLimit = Math.min(b.length - 4, id3End + 16384);
  for (let i = id3End; i < scanLimit; i += 1) {
    const candidate = parseMpegFrame(b, i);
    if (!candidate) continue;
    const nextPos = candidate.offset + candidate.length;
    if (nextPos + 4 <= b.length) {
      const second = parseMpegFrame(b, nextPos);
      if (second && second.version === candidate.version && second.layer === candidate.layer) {
        first = candidate;
        break;
      }
    } else if (totalBytes && totalBytes <= b.length) {
      first = candidate;
      break;
    }
  }
  if (!first) return null;

  // 1) Comprobar cabecera VBR Xing / Info dentro del primer frame
  const isMono = first.channelMode === 3;
  const sideInfo = first.version === 3 ? (isMono ? 17 : 32) : isMono ? 9 : 17;
  const xingPos = first.offset + 4 + sideInfo;
  if (xingPos + 12 <= b.length) {
    const tag = ascii(b, xingPos, 4);
    if (tag === "Xing" || tag === "Info") {
      const flags = readU32BE(b, xingPos + 4);
      if (flags & 0x01) {
        const frames = readU32BE(b, xingPos + 8);
        if (frames > 0) {
          return {
            durationSec: (frames * first.samplesPerFrame) / first.sampleRate,
            format: tag === "Xing" ? "MP3 (VBR)" : "MP3",
          };
        }
      }
    }
  }

  // 2) Comprobar cabecera VBRI (Fraunhofer VBR) en offset +36
  const vbriPos = first.offset + 4 + 32;
  if (vbriPos + 18 <= b.length && ascii(b, vbriPos, 4) === "VBRI") {
    const frames = readU32BE(b, vbriPos + 14);
    if (frames > 0) {
      return {
        durationSec: (frames * first.samplesPerFrame) / first.sampleRate,
        format: "MP3 (VBRI)",
      };
    }
  }

  // 3) Si recibimos el archivo completo, sumar exactamente cada frame
  const hasFullFile = totalBytes == null || b.length >= totalBytes;
  let pos = first.offset;
  let frameCount = 0;
  let totalSec = 0;
  let totalBitrate = 0;

  while (pos + 4 <= b.length) {
    const frame = parseMpegFrame(b, pos);
    if (!frame) break;
    frameCount += 1;
    totalSec += frame.samplesPerFrame / frame.sampleRate;
    totalBitrate += frame.bitrateKbps;
    pos += frame.length;
    if (!hasFullFile && frameCount >= 80) break;
  }

  if (hasFullFile && frameCount > 0 && totalSec > 0.2) {
    return { durationSec: totalSec, format: "MP3" };
  }

  // 4) Archivo parcial vía Range: estimar con tamaño real de audio y bitrate medio
  if (totalBytes && totalBytes > first.offset && frameCount > 0) {
    const avgKbps = totalBitrate / frameCount;
    const audioBytes = Math.max(0, totalBytes - first.offset);
    const durationSec = (audioBytes * 8) / (avgKbps * 1000);
    if (Number.isFinite(durationSec) && durationSec > 0) {
      return { durationSec, format: "MP3" };
    }
  }

  return null;
}

/**
 * Extrae duración real (en segundos) desde el encabezado binario de un audio
 * (MP3 CBR/VBR, WAV, FLAC, M4A/MP4, OGG Vorbis/Opus).
 */
export function parseAudioDurationFromBuffer(
  head: Uint8Array,
  options?: { totalBytes?: number; tail?: Uint8Array | null },
): { durationSec: number; format: string } | null {
  if (!head || head.length < 16) return null;

  const wav = parseWavDuration(head);
  if (wav) return wav;

  const flac = parseFlacDuration(head);
  if (flac) return flac;

  const mp4 = parseMp4Duration(head, options?.tail);
  if (mp4) return mp4;

  const ogg = parseOggDuration(head, options?.tail);
  if (ogg) return ogg;

  const mp3 = parseMp3Duration(head, options?.totalBytes);
  if (mp3) return mp3;

  return null;
}

function parseContentRangeTotal(header: string | null): number | null {
  if (!header) return null;
  const m = header.match(/bytes\s+\d+-\d+\/(\d+)/i);
  if (!m) return null;
  const total = Number(m[1]);
  return Number.isFinite(total) && total > 0 ? total : null;
}

/**
 * Inspecciona un enlace externo de audio (R2, Google Drive, Dropbox, OneDrive,
 * GitHub, S3 o cualquier URL directa) usando HTTP Range para detectar duración
 * real y validar que entregue audio y no una página HTML de acceso denegado.
 */
export async function probeRemoteAudio(
  rawUrl: string,
  options?: { allowPrivate?: boolean },
): Promise<AudioProbeResult> {
  const norm = normalizeExternalAudioUrl(rawUrl);
  if (!norm.url || norm.url.startsWith("/")) {
    return {
      ok: false,
      normalizedUrl: norm.url,
      provider: norm.provider,
      durationSec: null,
      contentType: null,
      bytes: null,
      format: null,
      error: "Solo se pueden inspeccionar URLs externas http:// o https://.",
    };
  }

  let parsed: URL | null = null;
  if (options?.allowPrivate) {
    try {
      parsed = new URL(norm.url);
    } catch {
      parsed = null;
    }
  } else {
    parsed = isSafePublicAudioUrl(norm.url);
  }

  if (!parsed) {
    return {
      ok: false,
      normalizedUrl: norm.url,
      provider: norm.provider,
      durationSec: null,
      contentType: null,
      bytes: null,
      format: null,
      error: "URL de audio inválida o no permitida.",
    };
  }

  const headers = {
    "user-agent": "LaFrequencia/2.4",
    range: "bytes=0-131071",
  };

  let res: Response;
  try {
    res = await fetch(parsed.toString(), {
      method: "GET",
      headers,
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
  } catch (err) {
    return {
      ok: false,
      normalizedUrl: norm.url,
      provider: norm.provider,
      durationSec: null,
      contentType: null,
      bytes: null,
      format: null,
      error: `No se pudo conectar con ${norm.provider}: ${err instanceof Error ? err.message : "error de red"}`,
    };
  }

  // Verificar que un redirect no haya apuntado a red privada
  if (!options?.allowPrivate && res.url && !isSafePublicAudioUrl(res.url)) {
    return {
      ok: false,
      normalizedUrl: norm.url,
      provider: norm.provider,
      durationSec: null,
      contentType: null,
      bytes: null,
      format: null,
      error: "La redirección apunta a una dirección no permitida.",
    };
  }

  if (!res.ok && res.status !== 206) {
    const hint =
      res.status === 404
        ? "Archivo no encontrado (HTTP 404). Revisa el enlace."
        : res.status === 403
          ? norm.provider === "gdrive"
            ? "El Drive no es público"
            : "El link no es público"
          : `El servidor respondió HTTP ${res.status}.`;
    return {
      ok: false,
      normalizedUrl: norm.url,
      provider: norm.provider,
      durationSec: null,
      contentType: res.headers.get("content-type"),
      bytes: null,
      format: null,
      error: hint,
    };
  }

  const rawType = (res.headers.get("content-type") ?? "").toLowerCase();
  if (rawType.includes("text/html")) {
    return {
      ok: false,
      normalizedUrl: norm.url,
      provider: norm.provider,
      durationSec: null,
      contentType: rawType,
      bytes: null,
      format: null,
      error:
        norm.provider === "Google Drive"
          ? "Google Drive devolvió una página HTML en vez de audio. Cambia el permiso del archivo a 'Cualquier persona con el enlace'."
          : `El enlace de ${norm.provider} devolvió una página web (HTML) y no el archivo de audio directo.`,
    };
  }

  // Leer como máximo 256 KB si el servidor ignoró Range y mandó 200 completo
  const maxHead = 262144;
  let head: Uint8Array;
  if (res.body) {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let collected = 0;
    try {
      while (collected < maxHead) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        const remaining = maxHead - collected;
        chunks.push(value.byteLength > remaining ? value.subarray(0, remaining) : value);
        collected += Math.min(value.byteLength, remaining);
      }
      await reader.cancel().catch(() => undefined);
    } catch {
      /* partial read ok */
    }
    head = new Uint8Array(collected);
    let off = 0;
    for (const c of chunks) {
      head.set(c, off);
      off += c.byteLength;
    }
  } else {
    head = new Uint8Array(await res.arrayBuffer());
  }

  // Detectar HTML incluso cuando el servidor no mandó content-type text/html
  const headText = ascii(head, 0, Math.min(64, head.length)).trimStart().toLowerCase();
  if (headText.startsWith("<!doctype") || headText.startsWith("<html")) {
    return {
      ok: false,
      normalizedUrl: norm.url,
      provider: norm.provider,
      durationSec: null,
      contentType: "text/html",
      bytes: null,
      format: null,
      error:
        norm.provider === "gdrive"
          ? "El Drive no es público"
          : "El link no es público",
    };
  }

  const rangeTotal = parseContentRangeTotal(res.headers.get("content-range"));
  const contentLenHeader = Number(res.headers.get("content-length") ?? 0);
  let totalBytes: number | null =
    rangeTotal ??
    (res.status === 200 && Number.isFinite(contentLenHeader) && contentLenHeader > 0
      ? contentLenHeader
      : null);

  // Si un servidor devolvió 206 sin total o 200 chunked sin Content-Length, intentar HEAD
  if (!totalBytes) {
    try {
      const headRes = await fetch(parsed.toString(), {
        method: "HEAD",
        headers: { "user-agent": "LaFrequencia/2.4" },
        redirect: "follow",
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      const len = Number(headRes.headers.get("content-length") ?? 0);
      if (Number.isFinite(len) && len > 0) totalBytes = len;
    } catch {
      /* opcional */
    }
  }

  let parsedMeta = parseAudioDurationFromBuffer(head, {
    totalBytes: totalBytes ?? undefined,
  });

  // Si es OGG o M4A con `moov` al final y conocemos el tamaño, pedimos los últimos 128 KB
  const needsTail =
    !parsedMeta &&
    totalBytes &&
    totalBytes > head.length &&
    (ascii(head, 0, 4) === "OggS" || ascii(head, 4, 4) === "ftyp");

  if (needsTail && totalBytes) {
    const tailStart = Math.max(0, totalBytes - 131072);
    try {
      const tailRes = await fetch(parsed.toString(), {
        method: "GET",
        headers: {
          "user-agent": "LaFrequencia/2.4",
          range: `bytes=${tailStart}-${totalBytes - 1}`,
        },
        redirect: "follow",
        signal: AbortSignal.timeout(10000),
        cache: "no-store",
      });
      if (tailRes.ok || tailRes.status === 206) {
        const tail = new Uint8Array(await tailRes.arrayBuffer());
        parsedMeta = parseAudioDurationFromBuffer(head, { totalBytes, tail });
      }
    } catch {
      /* opcional */
    }
  }

  // Fallback MP3 si tenía una carátula ID3v2 gigante (>131 KB) al principio del archivo:
  // saltar exactamente al final del tag ID3v2 y leer 64 KB de frames MPEG.
  if (!parsedMeta && ascii(head, 0, 3) === "ID3") {
    const id3End = skipId3v2(head);
    if (id3End >= head.length && (!totalBytes || id3End < totalBytes)) {
      try {
        const frameRes = await fetch(parsed.toString(), {
          method: "GET",
          headers: {
            "user-agent": "LaFrequencia/2.4",
            range: `bytes=${id3End}-${id3End + 65535}`,
          },
          redirect: "follow",
          signal: AbortSignal.timeout(10000),
          cache: "no-store",
        });
        if (frameRes.ok || frameRes.status === 206) {
          const frameBytes = new Uint8Array(await frameRes.arrayBuffer());
          const audioTotal = totalBytes ? Math.max(0, totalBytes - id3End) : undefined;
          parsedMeta = parseMp3Duration(frameBytes, audioTotal);
        }
      } catch {
        /* opcional */
      }
    }
  }

  const durationSec =
    parsedMeta && Number.isFinite(parsedMeta.durationSec) && parsedMeta.durationSec >= 1
      ? Math.min(10800, Math.round(parsedMeta.durationSec))
      : null;

  return {
    ok: true,
    normalizedUrl: norm.url,
    provider: norm.provider,
    durationSec,
    contentType: inferAudioMime(norm.url, res.headers.get("content-type")),
    bytes: totalBytes,
    format: parsedMeta?.format ?? null,
    error: null,
  };
}
