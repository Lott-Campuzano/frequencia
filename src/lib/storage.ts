import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { serverSupabase } from "./supabase";

const VOICE_BUCKET = process.env.SUPABASE_VOICE_BUCKET || "voice_segments";
const MUSIC_BUCKET = process.env.SUPABASE_MUSIC_BUCKET || "songs";

type SniffedAudio = { ext: string; mime: string };

/**
 * Verifica el contenido real del archivo, no la extensión ni el MIME que manda
 * el navegador. Un .mp3 que en realidad es HTML se rechaza aquí.
 */
function sniffAudio(buffer: Buffer): SniffedAudio | null {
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

export async function storeVoiceAudio(bytes: ArrayBuffer | Uint8Array): Promise<string | null> {
  const id = randomUUID();
  const client = serverSupabase();

  if (client) {
    const objectPath = `${new Date().toISOString().slice(0, 10)}/${id}.mp3`;
    const payload = new Blob([bytes], { type: "audio/mpeg" });
    const { error } = await client.storage
      .from(VOICE_BUCKET)
      .upload(objectPath, payload, { contentType: "audio/mpeg", upsert: false });
    if (!error) {
      return client.storage.from(VOICE_BUCKET).getPublicUrl(objectPath).data.publicUrl;
    }
  }

  try {
    const dir = path.join(process.cwd(), "public", "voice");
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${id}.mp3`);
    await fs.writeFile(file, bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
    return `/voice/${id}.mp3`;
  } catch {
    return null;
  }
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
