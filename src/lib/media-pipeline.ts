/**
 * Pipeline de ingesta, cuarentena, sanitización activa y transcodificación
 * ultrarrápida (<800ms) para audios y portadas de La Freqüencia (v3.0.0).
 *
 * Regla absoluta:
 * - JAMÁS servir el archivo original (`.wav`, `.flac`, `.mp3`, `.jpg`, `.png`) al reproductor.
 * - Todo archivo pasa primero por cuarentena aislada (`/uploads/quarantine/`),
 *   se archiva en privado (`/storage/masters/` o bucket privado `masters_private`)
 *   y únicamente las salidas reconstruidas desde cero por `ffmpeg` se publican
 *   en `/public/audio/` (`audio_public`) o `/public/covers/` (`covers_public`).
 *
 * Salidas obligatorias:
 * - Audio Web: OPUS 128k VBR (`-af loudnorm=I=-14:TP=-1:LRA=11`, sin video/datos/subtítulos/metadatos).
 * - Audio Móvil / red lenta: OPUS 96k (`-af loudnorm=I=-14:TP=-1:LRA=11`).
 * - Audio Safari/iOS (HLS): AAC 128k en chunks de 6s con primer chunk de 2s (`output.m3u8` + `segment_%03d.ts`).
 * - Espectrómetro ligero: `waveform.json` precalculado (160 barras normalizadas 0..1).
 * - Portadas: `cover-800.webp` (800x800, Q82) y `cover-200.webp` (200x200, Q82) sin EXIF.
 * - Watchdog estricto: cualquier proceso `ffmpeg` que supere 120s o falle se mata con SIGKILL,
 *   se borra la cuarentena y se registra en `media_security_logs` como `malicious_killed`.
 */
import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import {
  recordMediaSecurityLog,
  validateMediaBuffer,
  type SniffedMedia,
} from "./media-security";
import { serverSupabase } from "./supabase";

const execFileAsync = promisify(execFile);

export const FFMPEG_TIMEOUT_MS = 120_000;
export const QUARANTINE_ROOT = path.join(process.cwd(), "uploads", "quarantine");
export const MASTERS_ROOT = path.join(process.cwd(), "storage", "masters");
export const PUBLIC_AUDIO_ROOT = path.join(process.cwd(), "public", "audio");
export const PUBLIC_COVERS_ROOT = path.join(process.cwd(), "public", "covers");

export type AudioPipelineResult = {
  ok: true;
  assetId: string;
  sha256: string;
  durationSec: number;
  originalBytes: number;
  servedBytes: number;
  opus128Url: string;
  opus96Url: string;
  hlsUrl: string;
  waveformUrl: string;
  masterPath: string;
  transcodeMs: number;
};

export type CoverPipelineResult = {
  ok: true;
  assetId: string;
  sha256: string;
  originalBytes: number;
  servedBytes: number;
  cover800Url: string;
  cover200Url: string;
  masterPath: string;
  transcodeMs: number;
};

export type PipelineFailure = {
  ok: false;
  error: string;
  malicious?: boolean;
  sha256?: string;
};

/**
 * Comprueba si `ffmpeg` está disponible en el entorno actual (Docker / VPS / CI).
 */
export async function isFfmpegAvailable(): Promise<boolean> {
  try {
    await execFileAsync("ffmpeg", ["-version"], { timeout: 4000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Ejecuta `ffmpeg` con timeout duro de 120s. Si excede el límite o falla,
 * mata el proceso hijo con SIGKILL inmediatamente.
 */
export function runFfmpegSafe(args: string[], timeoutMs = FFMPEG_TIMEOUT_MS): Promise<{ stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-hide_banner", "-y", ...args], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    let killedByTimeout = false;

    const timer = setTimeout(() => {
      killedByTimeout = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 16_000) stderr += chunk.toString("utf8");
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (killedByTimeout) {
        reject(new Error(`Timeout de transcodificación (> ${Math.round(timeoutMs / 1000)}s): proceso eliminado.`));
        return;
      }
      if (code !== 0) {
        reject(new Error(`ffmpeg terminó con código ${code}: ${stderr.slice(-300)}`));
        return;
      }
      resolve({ stderr });
    });
  });
}

/**
 * Lee duración real en segundos mediante `ffprobe` (o 0 si no está disponible).
 */
export async function probeDurationFfprobe(filePath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        filePath,
      ],
      { timeout: 15_000 },
    );
    const val = Number.parseFloat(stdout.trim());
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
  } catch {
    return 0;
  }
}

/**
 * Genera un archivo `waveform.json` liviano (~1.2 KB) de 160 muestras normalizadas (0..1)
 * decodificando PCM mono a 4 kHz con `ffmpeg` en el servidor, para que el cliente dibuje
 * el espectrómetro instantáneamente sin descargar ni decodificar el audio completo.
 */
async function buildWaveformJson(inputPath: string, outputPath: string, bars = 160): Promise<number> {
  const pcmPath = `${outputPath}.pcm`;
  try {
    await runFfmpegSafe([
      "-i",
      inputPath,
      "-vn",
      "-dn",
      "-sn",
      "-ac",
      "1",
      "-ar",
      "4000",
      "-f",
      "s16le",
      pcmPath,
    ], 60_000);

    const raw = await fs.readFile(pcmPath);
    const sampleCount = Math.floor(raw.length / 2);
    const peaks: number[] = [];
    if (sampleCount > 0) {
      const bucket = Math.max(1, Math.floor(sampleCount / bars));
      let globalMax = 1;
      for (let i = 0; i < bars; i += 1) {
        const start = i * bucket;
        const end = Math.min(sampleCount, start + bucket);
        let peak = 0;
        for (let s = start; s < end; s += 1) {
          const val = Math.abs(raw.readInt16LE(s * 2));
          if (val > peak) peak = val;
        }
        peaks.push(peak);
        if (peak > globalMax) globalMax = peak;
      }
      const normalized = peaks.map((p) => Number((p / globalMax).toFixed(3)));
      const payload = JSON.stringify({
        version: 1,
        bars: normalized.length,
        peaks: normalized,
      });
      await fs.writeFile(outputPath, payload, "utf8");
      return Buffer.byteLength(payload, "utf8");
    }
  } finally {
    await fs.unlink(pcmPath).catch(() => undefined);
  }
  const fallback = JSON.stringify({ version: 1, bars, peaks: Array(bars).fill(0.25) });
  await fs.writeFile(outputPath, fallback, "utf8");
  return Buffer.byteLength(fallback, "utf8");
}

async function uploadToPublicBucket(
  bucket: "audio_public" | "covers_public",
  objectPath: string,
  filePath: string,
  contentType: string,
): Promise<string | null> {
  const client = serverSupabase();
  if (!client) return null;
  const buf = await fs.readFile(filePath);
  const { error } = await client.storage.from(bucket).upload(objectPath, buf, {
    contentType,
    cacheControl: "31536000",
    upsert: true,
  });
  if (error) return null;
  return client.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl;
}

async function archiveMasterPrivate(
  objectPath: string,
  buffer: Buffer,
  contentType: string,
): Promise<string> {
  const client = serverSupabase();
  if (client) {
    const { error } = await client.storage
      .from("masters_private")
      .upload(objectPath, buffer, { contentType, upsert: false });
    if (!error) return `supabase://masters_private/${objectPath}`;
  }
  await fs.mkdir(MASTERS_ROOT, { recursive: true });
  const localMaster = path.join(MASTERS_ROOT, path.basename(objectPath));
  await fs.writeFile(localMaster, buffer);
  return `/storage/masters/${path.basename(objectPath)}`;
}

/**
 * Ejecuta el pipeline completo de audio:
 * 1) Validación estricta Magic Bytes + Anti-malware.
 * 2) Cuarentena aislada en `/uploads/quarantine/<id>`.
 * 3) Transcodificación `ffmpeg` a OPUS 128k VBR, OPUS 96k, HLS 6s (init 2s) + `-14 LUFS` + `waveform.json`.
 * 4) Archivo maestro guardado en privado (`masters_private` / `/storage/masters/`).
 * 5) Publicación EXCLUSIVA de `.opus`, `.m3u8`, `.ts` y `waveform.json` en `audio_public` / `/public/audio/`.
 * 6) Borrado inmediato de cuarentena en éxito o fallo.
 */
export async function processAudioPipeline(params: {
  buffer: Buffer;
  filename: string;
  ip: string;
  sourceUrl?: string | null;
  requireExtensionMatch?: boolean;
}): Promise<AudioPipelineResult | PipelineFailure> {
  const startedAt = Date.now();
  const validation = validateMediaBuffer({
    buffer: params.buffer,
    filename: params.filename,
    kind: "audio",
    requireExtensionMatch: params.requireExtensionMatch ?? true,
  });

  if (!validation.ok) {
    await recordMediaSecurityLog({
      ip: params.ip,
      sha256: validation.sha256,
      media_type: "audio",
      original_filename: params.filename,
      source_url: params.sourceUrl ?? null,
      validation_result: "rejected",
      rejection_reason: validation.reason,
      original_bytes: params.buffer.length,
    });
    return { ok: false, error: validation.reason, malicious: validation.malicious, sha256: validation.sha256 };
  }

  const assetId = randomUUID();
  const quarantineDir = path.join(QUARANTINE_ROOT, assetId);
  const quarantineInput = path.join(quarantineDir, `input${validation.sniffed.ext}`);
  const outDir = path.join(PUBLIC_AUDIO_ROOT, assetId);

  try {
    await fs.mkdir(quarantineDir, { recursive: true });
    await fs.writeFile(quarantineInput, params.buffer);

    if (!(await isFfmpegAvailable())) {
      return {
        ok: false,
        error:
          "ffmpeg no está disponible en este runtime. Configura MEDIA_WORKER_URL o ejecuta el worker de ingesta en Docker/VPS para transcodificar a OPUS/HLS.",
        sha256: validation.sha256,
      };
    }

    await fs.mkdir(outDir, { recursive: true });
    const opus128Path = path.join(outDir, "output.opus");
    const opus96Path = path.join(outDir, "output-96.opus");
    const hlsPlaylistPath = path.join(outDir, "output.m3u8");
    const hlsSegPattern = path.join(outDir, "segment_%03d.ts");
    const waveformPath = path.join(outDir, "waveform.json");

    // 1) OPUS 128k VBR + Loudnorm -14 LUFS (sin streams extra ni metadatos)
    await runFfmpegSafe([
      "-i",
      quarantineInput,
      "-vn",
      "-dn",
      "-sn",
      "-map_metadata",
      "-1",
      "-map_chapters",
      "-1",
      "-af",
      "loudnorm=I=-14:TP=-1:LRA=11",
      "-c:a",
      "libopus",
      "-b:a",
      "128k",
      "-vbr",
      "on",
      "-application",
      "audio",
      opus128Path,
    ]);

    // 2) OPUS 96k (red lenta / móvil)
    await runFfmpegSafe([
      "-i",
      quarantineInput,
      "-vn",
      "-dn",
      "-sn",
      "-map_metadata",
      "-1",
      "-map_chapters",
      "-1",
      "-af",
      "loudnorm=I=-14:TP=-1:LRA=11",
      "-c:a",
      "libopus",
      "-b:a",
      "96k",
      opus96Path,
    ]);

    // 3) HLS Safari/iOS: AAC 128k, primer segmento de 2s y chunks posteriores de 6s
    await runFfmpegSafe([
      "-i",
      quarantineInput,
      "-vn",
      "-dn",
      "-sn",
      "-map_metadata",
      "-1",
      "-af",
      "loudnorm=I=-14:TP=-1:LRA=11",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-f",
      "hls",
      "-hls_init_time",
      "2",
      "-hls_time",
      "6",
      "-hls_playlist_type",
      "vod",
      "-hls_segment_filename",
      hlsSegPattern,
      hlsPlaylistPath,
    ]);

    // 4) Waveform JSON precalculado + duración real
    await buildWaveformJson(opus128Path, waveformPath, 160);
    const durationSec = (await probeDurationFfprobe(opus128Path)) || 1;
    const opus128Stat = await fs.stat(opus128Path);

    // 5) Archiva maestro en almacenamiento PRIVADO (nunca servible por URL pública)
    const masterPath = await archiveMasterPrivate(
      `audio/${assetId}${validation.sniffed.ext}`,
      params.buffer,
      validation.sniffed.mime,
    );

    // 6) Sube salidas sanitizadas a Supabase Storage (`audio_public`) si está activo
    let opus128Url = `/audio/${assetId}/output.opus`;
    let opus96Url = `/audio/${assetId}/output-96.opus`;
    let hlsUrl = `/audio/${assetId}/output.m3u8`;
    let waveformUrl = `/audio/${assetId}/waveform.json`;

    const remote128 = await uploadToPublicBucket(
      "audio_public",
      `${assetId}/output.opus`,
      opus128Path,
      "audio/ogg",
    );
    if (remote128) {
      opus128Url = remote128;
      const remote96 = await uploadToPublicBucket(
        "audio_public",
        `${assetId}/output-96.opus`,
        opus96Path,
        "audio/ogg",
      );
      if (remote96) opus96Url = remote96;

      const remoteWave = await uploadToPublicBucket(
        "audio_public",
        `${assetId}/waveform.json`,
        waveformPath,
        "application/json",
      );
      if (remoteWave) waveformUrl = remoteWave;

      // Sube todos los segmentos .ts y el playlist .m3u8
      const entries = await fs.readdir(outDir);
      for (const file of entries) {
        if (file.endsWith(".ts")) {
          await uploadToPublicBucket(
            "audio_public",
            `${assetId}/${file}`,
            path.join(outDir, file),
            "video/mp2t",
          );
        }
      }
      const remoteHls = await uploadToPublicBucket(
        "audio_public",
        `${assetId}/output.m3u8`,
        hlsPlaylistPath,
        "application/vnd.apple.mpegurl",
      );
      if (remoteHls) hlsUrl = remoteHls;
    }

    await recordMediaSecurityLog({
      ip: params.ip,
      sha256: validation.sha256,
      media_type: "audio",
      original_filename: validation.cleanFilename,
      source_url: params.sourceUrl ?? null,
      validation_result: "accepted",
      original_bytes: params.buffer.length,
      served_bytes: opus128Stat.size,
    });

    return {
      ok: true,
      assetId,
      sha256: validation.sha256,
      durationSec,
      originalBytes: params.buffer.length,
      servedBytes: opus128Stat.size,
      opus128Url,
      opus96Url,
      hlsUrl,
      waveformUrl,
      masterPath,
      transcodeMs: Date.now() - startedAt,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Error de transcodificación ffmpeg.";
    await fs.rm(outDir, { recursive: true, force: true }).catch(() => undefined);
    await recordMediaSecurityLog({
      ip: params.ip,
      sha256: validation.sha256,
      media_type: "audio",
      original_filename: validation.cleanFilename,
      source_url: params.sourceUrl ?? null,
      validation_result: "malicious_killed",
      rejection_reason: reason,
      original_bytes: params.buffer.length,
    });
    return { ok: false, error: reason, malicious: true, sha256: validation.sha256 };
  } finally {
    // Cuarentena SIEMPRE eliminada al terminar (éxito o fallo)
    await fs.rm(quarantineDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/**
 * Pipeline obligatorio de portadas (Sección 3.3):
 * - Valida Magic Bytes estrictos (JPG/PNG/WebP; rechaza SVG/GIF/BMP/EXE).
 * - Re-encodea SIEMPRE con `ffmpeg` a `cover-800.webp` y `cover-200.webp` (Q82, sin EXIF),
 *   aplastando transparencias PNG sobre fondo `#141414` limpio.
 * - Archiva original en privado; publica únicamente los `.webp`.
 */
export async function processCoverPipeline(params: {
  buffer: Buffer;
  filename: string;
  ip: string;
  sourceUrl?: string | null;
  requireExtensionMatch?: boolean;
}): Promise<CoverPipelineResult | PipelineFailure> {
  const startedAt = Date.now();
  const validation = validateMediaBuffer({
    buffer: params.buffer,
    filename: params.filename,
    kind: "cover",
    requireExtensionMatch: params.requireExtensionMatch ?? true,
  });

  if (!validation.ok) {
    await recordMediaSecurityLog({
      ip: params.ip,
      sha256: validation.sha256,
      media_type: "cover",
      original_filename: params.filename,
      source_url: params.sourceUrl ?? null,
      validation_result: "rejected",
      rejection_reason: validation.reason,
      original_bytes: params.buffer.length,
    });
    return { ok: false, error: validation.reason, malicious: validation.malicious, sha256: validation.sha256 };
  }

  const assetId = randomUUID();
  const quarantineDir = path.join(QUARANTINE_ROOT, assetId);
  const quarantineInput = path.join(quarantineDir, `cover${validation.sniffed.ext}`);
  const outDir = path.join(PUBLIC_COVERS_ROOT, assetId);

  try {
    await fs.mkdir(quarantineDir, { recursive: true });
    await fs.writeFile(quarantineInput, params.buffer);

    if (!(await isFfmpegAvailable())) {
      return {
        ok: false,
        error:
          "ffmpeg no está disponible en este runtime para re-encodear la portada a WebP. Usa el worker de ingesta en Docker/VPS.",
        sha256: validation.sha256,
      };
    }

    await fs.mkdir(outDir, { recursive: true });
    const webp800Path = path.join(outDir, "cover-800.webp");
    const webp200Path = path.join(outDir, "cover-200.webp");

    // Re-encode 800x800 WebP Q82 sin EXIF y fondo sólido limpio para PNG con alfa
    await runFfmpegSafe([
      "-i",
      quarantineInput,
      "-vf",
      "format=rgba,scale=800:800:force_original_aspect_ratio=decrease,pad=800:800:(ow-iw)/2:(oh-ih)/2:color=#141414",
      "-c:v",
      "libwebp",
      "-q:v",
      "82",
      "-map_metadata",
      "-1",
      "-frames:v",
      "1",
      webp800Path,
    ]);

    // Miniatura 200x200 WebP Q82
    await runFfmpegSafe([
      "-i",
      quarantineInput,
      "-vf",
      "format=rgba,scale=200:200:force_original_aspect_ratio=decrease,pad=200:200:(ow-iw)/2:(oh-ih)/2:color=#141414",
      "-c:v",
      "libwebp",
      "-q:v",
      "82",
      "-map_metadata",
      "-1",
      "-frames:v",
      "1",
      webp200Path,
    ]);

    const stat800 = await fs.stat(webp800Path);
    const masterPath = await archiveMasterPrivate(
      `covers/${assetId}${validation.sniffed.ext}`,
      params.buffer,
      validation.sniffed.mime,
    );

    let cover800Url = `/api/media/covers/${assetId}/cover-800.webp`;
    let cover200Url = `/api/media/covers/${assetId}/cover-200.webp`;

    const remote800 = await uploadToPublicBucket(
      "covers_public",
      `${assetId}/cover-800.webp`,
      webp800Path,
      "image/webp",
    );
    const remote200 = await uploadToPublicBucket(
      "covers_public",
      `${assetId}/cover-200.webp`,
      webp200Path,
      "image/webp",
    );
    if (remote800) cover800Url = remote800;
    if (remote200) cover200Url = remote200;

    await recordMediaSecurityLog({
      ip: params.ip,
      sha256: validation.sha256,
      media_type: "cover",
      original_filename: validation.cleanFilename,
      source_url: params.sourceUrl ?? null,
      validation_result: "accepted",
      original_bytes: params.buffer.length,
      served_bytes: stat800.size,
    });

    return {
      ok: true,
      assetId,
      sha256: validation.sha256,
      originalBytes: params.buffer.length,
      servedBytes: stat800.size,
      cover800Url,
      cover200Url,
      masterPath,
      transcodeMs: Date.now() - startedAt,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Error de re-encode de portada.";
    await fs.rm(outDir, { recursive: true, force: true }).catch(() => undefined);
    await recordMediaSecurityLog({
      ip: params.ip,
      sha256: validation.sha256,
      media_type: "cover",
      original_filename: validation.cleanFilename,
      source_url: params.sourceUrl ?? null,
      validation_result: "malicious_killed",
      rejection_reason: reason,
      original_bytes: params.buffer.length,
    });
    return { ok: false, error: reason, malicious: true, sha256: validation.sha256 };
  } finally {
    await fs.rm(quarantineDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export type { SniffedMedia };
