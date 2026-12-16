/**
 * Almacenamiento multimedia endurecido (v3.0.0) con validación anti-malware
 * obligatoria por Magic Bytes, aislamiento de maestros/cuarentena y borrado
 * en cascada al eliminar artistas o canciones.
 */
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  MAX_AUDIO_BYTES,
  MAX_COVER_BYTES,
  recordMediaSecurityLog,
  validateMediaBuffer,
} from "./media-security";
import {
  isFfmpegAvailable,
  processAudioPipeline,
  processCoverPipeline,
} from "./media-pipeline";
import { serverSupabase } from "./supabase";

const VOICE_BUCKET = "voice_segments";
const MUSIC_BUCKET = "songs";
const MEDIA_BUCKET = "media";
const LOCUTORES_BUCKET = "locutores";

export type StoreVoiceResult = {
  url: string | null;
  error: string | null;
};

export async function storeVoiceAudioDetailed(
  bytes: ArrayBuffer | Uint8Array,
): Promise<StoreVoiceResult> {
  const id = randomUUID();
  const client = serverSupabase();
  const buffer =
    bytes instanceof Uint8Array
      ? Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      : Buffer.from(bytes);

  let storageError: string | null = null;
  if (client) {
    const objectPath = `${new Date().toISOString().slice(0, 10)}/${id}.mp3`;
    const { error } = await client.storage
      .from(VOICE_BUCKET)
      .upload(objectPath, buffer, { contentType: "audio/mpeg", upsert: false });
    if (!error) {
      return {
        url: client.storage.from(VOICE_BUCKET).getPublicUrl(objectPath).data.publicUrl,
        error: null,
      };
    }
    storageError = `Supabase Storage (${VOICE_BUCKET}): ${error.message}`;
    console.error("storeVoiceAudio upload failed:", storageError);
  }

  try {
    const dir = path.join(process.cwd(), "public", "voice");
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${id}.mp3`);
    await fs.writeFile(file, buffer);
    return { url: `/voice/${id}.mp3`, error: null };
  } catch (err) {
    const fsMsg = err instanceof Error ? err.message : "filesystem no escribible";
    return {
      url: null,
      error: storageError ?? `No se pudo guardar el audio local (${fsMsg}).`,
    };
  }
}

export async function storeVoiceAudio(bytes: ArrayBuffer | Uint8Array): Promise<string | null> {
  const result = await storeVoiceAudioDetailed(bytes);
  return result.url;
}

export type StoredSongMedia = {
  url: string;
  opus128Url?: string | null;
  opus96Url?: string | null;
  hlsUrl?: string | null;
  waveformUrl?: string | null;
  masterPath?: string | null;
  durationSec?: number;
  bytes: number;
  originalBytes: number;
  servedBytes: number;
  sha256: string;
  transcoded: boolean;
};

/**
 * Ingesta segura de audio:
 * 1) Verifica Magic Bytes estrictos (MP3/WAV/OGG/FLAC), prohíbe dobles extensiones y binarios peligrosos.
 * 2) Si `ffmpeg` está disponible (Docker/VPS/CI), ejecuta el pipeline completo de cuarentena,
 *    maestro privado y transcodificación a OPUS 128k/96k + HLS + waveform JSON.
 * 3) En entornos serverless sin `ffmpeg`, guarda en almacenamiento privado/verificado y marca
 *    el estado para que el worker de transcodificación lo convierta.
 */
export async function storeSongAudio(
  file: File,
  ip = "local",
): Promise<StoredSongMedia | { error: string }> {
  if (file.size <= 0) return { error: "Archivo vacío." };
  if (file.size > MAX_AUDIO_BYTES) return { error: "El archivo supera el límite de 200 MB." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const validation = validateMediaBuffer({
    buffer,
    filename: file.name || "audio.mp3",
    kind: "audio",
    requireExtensionMatch: true,
  });

  if (!validation.ok) {
    await recordMediaSecurityLog({
      ip,
      sha256: validation.sha256,
      media_type: "audio",
      original_filename: file.name,
      validation_result: "rejected",
      rejection_reason: validation.reason,
      original_bytes: buffer.length,
    });
    return { error: validation.reason };
  }

  if (await isFfmpegAvailable()) {
    const result = await processAudioPipeline({
      buffer,
      filename: validation.cleanFilename,
      ip,
      requireExtensionMatch: true,
    });
    if (!result.ok) return { error: result.error };
    return {
      url: result.opus128Url,
      opus128Url: result.opus128Url,
      opus96Url: result.opus96Url,
      hlsUrl: result.hlsUrl,
      waveformUrl: result.waveformUrl,
      masterPath: result.masterPath,
      durationSec: result.durationSec,
      bytes: result.servedBytes,
      originalBytes: result.originalBytes,
      servedBytes: result.servedBytes,
      sha256: result.sha256,
      transcoded: true,
    };
  }

  // Entorno serverless sin ffmpeg local: valida estrictamente y registra auditoría
  const id = randomUUID();
  const filename = `${id}${validation.sniffed.ext}`;
  const client = serverSupabase();

  if (client) {
    const { error } = await client.storage.from(MUSIC_BUCKET).upload(filename, buffer, {
      contentType: validation.sniffed.mime,
      cacheControl: "31536000",
      upsert: false,
    });
    if (!error) {
      await recordMediaSecurityLog({
        ip,
        sha256: validation.sha256,
        media_type: "audio",
        original_filename: validation.cleanFilename,
        validation_result: "accepted",
        original_bytes: buffer.length,
        served_bytes: buffer.length,
      });
      return {
        url: client.storage.from(MUSIC_BUCKET).getPublicUrl(filename).data.publicUrl,
        bytes: buffer.length,
        originalBytes: buffer.length,
        servedBytes: buffer.length,
        sha256: validation.sha256,
        transcoded: false,
      };
    }
  }

  try {
    const dir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, filename), buffer);
    return {
      url: `/uploads/${filename}`,
      bytes: buffer.length,
      originalBytes: buffer.length,
      servedBytes: buffer.length,
      sha256: validation.sha256,
      transcoded: false,
    };
  } catch {
    return { error: "No se pudo guardar el audio." };
  }
}

export type StoredCoverMedia = {
  url: string;
  cover800Url?: string | null;
  cover200Url?: string | null;
  bytes: number;
  originalBytes: number;
  servedBytes: number;
  sha256: string;
  transcoded: boolean;
};

/**
 * Ingesta segura de imágenes (portadas y fotos de locutores).
 * Rechaza terminantemente SVG/GIF/BMP/dobles extensiones y re-encodea a WebP 800/200
 * sin EXIF cuando `ffmpeg` está disponible.
 */
export async function storeImageFile(
  file: File,
  folder: "covers" | "locutores" = "covers",
  ip = "local",
): Promise<StoredCoverMedia | { error: string }> {
  if (file.size <= 0) return { error: "Imagen vacía." };
  if (file.size > MAX_COVER_BYTES) return { error: "La imagen supera el límite de 10 MB." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const validation = validateMediaBuffer({
    buffer,
    filename: file.name || "cover.jpg",
    kind: "cover",
    requireExtensionMatch: true,
  });

  if (!validation.ok) {
    await recordMediaSecurityLog({
      ip,
      sha256: validation.sha256,
      media_type: folder === "locutores" ? "locutor_photo" : "cover",
      original_filename: file.name,
      validation_result: "rejected",
      rejection_reason: validation.reason,
      original_bytes: buffer.length,
    });
    return { error: validation.reason };
  }

  if (folder === "covers" && (await isFfmpegAvailable())) {
    const result = await processCoverPipeline({
      buffer,
      filename: validation.cleanFilename,
      ip,
      requireExtensionMatch: true,
    });
    if (!result.ok) return { error: result.error };
    return {
      url: result.cover800Url,
      cover800Url: result.cover800Url,
      cover200Url: result.cover200Url,
      bytes: result.servedBytes,
      originalBytes: result.originalBytes,
      servedBytes: result.servedBytes,
      sha256: result.sha256,
      transcoded: true,
    };
  }

  const id = randomUUID();
  const targetBucket = folder === "locutores" ? LOCUTORES_BUCKET : MEDIA_BUCKET;
  const objectPath = `${folder}/${id}${validation.sniffed.ext}`;
  const client = serverSupabase();

  if (client) {
    const { error } = await client.storage.from(targetBucket).upload(objectPath, buffer, {
      contentType: validation.sniffed.mime,
      cacheControl: "31536000",
      upsert: false,
    });
    if (!error) {
      await recordMediaSecurityLog({
        ip,
        sha256: validation.sha256,
        media_type: folder === "locutores" ? "locutor_photo" : "cover",
        original_filename: validation.cleanFilename,
        validation_result: "accepted",
        original_bytes: buffer.length,
        served_bytes: buffer.length,
      });
      return {
        url: client.storage.from(targetBucket).getPublicUrl(objectPath).data.publicUrl,
        bytes: buffer.length,
        originalBytes: buffer.length,
        servedBytes: buffer.length,
        sha256: validation.sha256,
        transcoded: false,
      };
    }
  }

  try {
    const dir = path.join(process.cwd(), "public", "uploads", folder);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, `${id}${validation.sniffed.ext}`), buffer);
    return {
      url: `/uploads/${folder}/${id}${validation.sniffed.ext}`,
      bytes: buffer.length,
      originalBytes: buffer.length,
      servedBytes: buffer.length,
      sha256: validation.sha256,
      transcoded: false,
    };
  } catch {
    return { error: "No se pudo guardar la imagen." };
  }
}

/**
 * Elimina de forma segura objetos asociados en Supabase Storage o disco local
 * (usado en la eliminación en cascada por artista o al borrar una canción).
 */
export async function deleteStorageMediaUrls(urls: Array<string | null | undefined>): Promise<number> {
  const unique = [...new Set(urls.filter((u): u is string => Boolean(u && u.trim())))];
  if (!unique.length) return 0;

  let removed = 0;
  const client = serverSupabase();
  const byBucket = new Map<string, string[]>();

  for (const raw of unique) {
    // 1) Formato interno `supabase://bucket/path`
    if (raw.startsWith("supabase://")) {
      const rest = raw.slice("supabase://".length);
      const slash = rest.indexOf("/");
      if (slash > 0) {
        const bucket = rest.slice(0, slash);
        const objPath = rest.slice(slash + 1);
        byBucket.set(bucket, [...(byBucket.get(bucket) ?? []), objPath]);
      }
      continue;
    }

    // 2) URL pública de Supabase Storage `/storage/v1/object/public/<bucket>/<path>`
    const sbMatch = raw.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
    if (sbMatch) {
      const bucket = decodeURIComponent(sbMatch[1]);
      const objPath = decodeURIComponent(sbMatch[2].split("?")[0]);
      byBucket.set(bucket, [...(byBucket.get(bucket) ?? []), objPath]);
      continue;
    }

    // 3) Archivos locales generados bajo `/uploads/`, `/audio/<uuid>/`, `/covers/<uuid>/` o `/storage/masters/`
    if (
      raw.startsWith("/uploads/") ||
      raw.startsWith("/storage/masters/") ||
      /^\/(audio|covers)\/[0-9a-f-]{36}\//.test(raw)
    ) {
      const safeRel = raw.replace(/^\/+/, "");
      if (!safeRel.includes("..")) {
        const baseDir = raw.startsWith("/storage/")
          ? process.cwd()
          : path.join(process.cwd(), "public");
        const abs = path.join(baseDir, safeRel);
        try {
          await fs.unlink(abs);
          removed += 1;
        } catch {
          /* ya borrado o inexistente */
        }
      }
    }
  }

  if (client && byBucket.size > 0) {
    for (const [bucket, paths] of byBucket) {
      const { error } = await client.storage.from(bucket).remove(paths);
      if (!error) removed += paths.length;
    }
  }

  return removed;
}
