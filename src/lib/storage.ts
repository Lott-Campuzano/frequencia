import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { serverSupabase } from "./supabase";

const VOICE_BUCKET = process.env.SUPABASE_VOICE_BUCKET || "voice_segments";
const MUSIC_BUCKET = process.env.SUPABASE_MUSIC_BUCKET || "songs";

function safeExt(name: string, fallback: string): string {
  const ext = path.extname(name).toLowerCase().replace(/[^a-z0-9.]/g, "");
  return ext && ext.length <= 6 ? ext : fallback;
}

export async function storeVoiceAudio(bytes: ArrayBuffer): Promise<string | null> {
  const id = randomUUID();
  const client = serverSupabase();

  if (client) {
    const objectPath = `${new Date().toISOString().slice(0, 10)}/${id}.mp3`;
    const { error } = await client.storage
      .from(VOICE_BUCKET)
      .upload(objectPath, bytes, { contentType: "audio/mpeg", upsert: false });
    if (!error) {
      return client.storage.from(VOICE_BUCKET).getPublicUrl(objectPath).data.publicUrl;
    }
  }

  try {
    const dir = path.join(process.cwd(), "public", "voice");
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${id}.mp3`);
    await fs.writeFile(file, Buffer.from(bytes));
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

  const allowed = [".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac"];
  const ext = safeExt(file.name, "");
  if (!allowed.includes(ext)) {
    return { error: "Formato no permitido. Usa mp3, wav, m4a, ogg, flac o aac." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  const filename = `${id}${ext}`;
  const client = serverSupabase();

  if (client) {
    const { error } = await client.storage
      .from(MUSIC_BUCKET)
      .upload(filename, buffer, {
        contentType: file.type || "audio/mpeg",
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
