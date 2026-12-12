/**
 * Capa de almacenamiento de archivos binarios (voces MP3, canciones e imágenes).
 *
 * Por qué existe esta capa separada:
 * - Permite que la misma app corra en producción con Supabase Storage y en desarrollo
 *   o Docker sin claves usando el filesystem local (`public/voice`, `public/uploads`),
 *   sin que los endpoints ni componentes tengan que distinguir entre ambos modos.
 * - En `storeVoiceAudioDetailed` subimos explícitamente un Node `Buffer` en lugar de
 *   `Blob` porque en Node 22 + Vercel pasar un `Blob` al SDK de Supabase Storage
 *   provocaba subidas fallidas sin error claro al guardar clips de ElevenLabs.
 * - Todas las subidas de usuarios verifican *magic bytes* reales del archivo (nunca
 *   confían en la extensión ni en el `Content-Type` del navegador) y rechazan SVG
 *   para evitar XSS almacenado.
 *
 * Cuándo se usa:
 * - `storeVoiceAudioDetailed`: tras sintetizar voz en `src/lib/ai.ts`, `src/lib/dialogue.ts`
 *   y en el diagnóstico `POST /api/admin/ai-test`.
 * - `storeSongAudio` / `storeImageFile`: desde `/api/admin/upload` y `/api/admin/upload-image`.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { serverSupabase } from "./supabase";

const VOICE_BUCKET = process.env.SUPABASE_VOICE_BUCKET || "voice_segments";
const MUSIC_BUCKET = process.env.SUPABASE_MUSIC_BUCKET || "songs";
const MEDIA_BUCKET = process.env.SUPABASE_MEDIA_BUCKET || "media";

type SniffedFile = { ext: string; mime: string };

/**
 * Verifica el contenido real del audio (magic bytes), no la extensión ni el
 * Content-Type que envía el navegador.
 */
function sniffAudio(buffer: Buffer): SniffedFile | null {
  if (buffer.length < 12) return null;
  const ascii = (start: number, end: number) => buffer.subarray(start, end).toString("latin1");

  if (ascii(0, 3) === "ID3") return { ext: ".mp3", mime: "audio/mpeg" };

  if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) {
    // ADTS AAC usa layer 00; MP3 usa 01/10/11.
    const layer = (buffer[1] >> 1) & 0x03;
    return layer === 0
      ? { ext: ".aac", mime: "audio/aac" }
      : { ext: ".mp3", mime: "audio/mpeg" };
  }

  if (ascii(0, 4) === "fLaC") return { ext: ".flac", mime: "audio/flac" };
  if (ascii(0, 4) === "OggS") return { ext: ".ogg", mime: "audio/ogg" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") {
    return { ext: ".wav", mime: "audio/wav" };
  }
  if (ascii(4, 8) === "ftyp") return { ext: ".m4a", mime: "audio/mp4" };

  return null;
}

/**
 * Verifica magic bytes reales de imágenes permitidas (JPEG, PNG, WebP).
 * No aceptamos SVG por subida para evitar XSS almacenado.
 */
function sniffImage(buffer: Buffer): SniffedFile | null {
  if (buffer.length < 12) return null;
  const ascii = (start: number, end: number) => buffer.subarray(start, end).toString("latin1");

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: ".png", mime: "image/png" };
  }
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") {
    return { ext: ".webp", mime: "image/webp" };
  }
  return null;
}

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

export async function storeSongAudio(
  file: File,
): Promise<{ url: string; bytes: number } | { error: string }> {
  const maxBytes = 40 * 1024 * 1024;
  if (file.size <= 0) return { error: "Archivo vacío." };
  if (file.size > maxBytes) return { error: "El archivo supera 40 MB." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffAudio(buffer);
  if (!sniffed) {
    return {
      error: "El contenido no parece audio. Usa mp3, wav, m4a, ogg, flac o aac.",
    };
  }

  const id = randomUUID();
  const filename = `${id}${sniffed.ext}`;
  const client = serverSupabase();

  if (client) {
    const { error } = await client.storage
      .from(MUSIC_BUCKET)
      .upload(filename, buffer, {
        contentType: sniffed.mime,
        upsert: false,
      });
    if (!error) {
      return {
        url: client.storage.from(MUSIC_BUCKET).getPublicUrl(filename).data.publicUrl,
        bytes: file.size,
      };
    }
  }

  try {
    const dir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, filename), buffer);
    return { url: `/uploads/${filename}`, bytes: file.size };
  } catch {
    return { error: "No se pudo guardar el audio." };
  }
}

export async function storeImageFile(
  file: File,
  folder: "covers" | "hosts" = "covers",
): Promise<{ url: string; bytes: number } | { error: string }> {
  const maxBytes = 5 * 1024 * 1024;
  if (file.size <= 0) return { error: "Imagen vacía." };
  if (file.size > maxBytes) return { error: "La imagen supera 5 MB." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImage(buffer);
  if (!sniffed) {
    return { error: "Formato no permitido. Usa JPG, PNG o WebP." };
  }

  const id = randomUUID();
  const objectPath = `${folder}/${id}${sniffed.ext}`;
  const client = serverSupabase();

  if (client) {
    const { error } = await client.storage
      .from(MEDIA_BUCKET)
      .upload(objectPath, buffer, {
        contentType: sniffed.mime,
        upsert: false,
      });
    if (!error) {
      return {
        url: client.storage.from(MEDIA_BUCKET).getPublicUrl(objectPath).data.publicUrl,
        bytes: file.size,
      };
    }
  }

  try {
    const dir = path.join(process.cwd(), "public", "uploads", folder);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, `${id}${sniffed.ext}`), buffer);
    return { url: `/uploads/${folder}/${id}${sniffed.ext}`, bytes: file.size };
  } catch {
    return { error: "No se pudo guardar la imagen." };
  }
}
