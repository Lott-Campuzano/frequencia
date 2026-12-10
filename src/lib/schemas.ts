import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);

export const artistSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio").max(120),
  city: text(80).min(1, "La ciudad es obligatoria"),
  state: text(80).min(1, "El estado es obligatorio"),
  genre: text(80).min(1, "El género es obligatorio"),
  bio_short: z
    .string()
    .trim()
    .max(400, "La bio no puede pasar de 400 caracteres")
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  instagram: z
    .string()
    .trim()
    .max(80)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  is_active: z.boolean().optional().default(true),
});

export const artistPatchSchema = artistSchema.partial();

export const songSchema = z.object({
  artist_id: z.string().uuid("Artista inválido"),
  title: z.string().trim().min(1, "El título es obligatorio").max(160),
  file_url: z.string().trim().min(1, "Falta el archivo").max(1000),
  duration_sec: z.coerce.number().int().min(1).max(60 * 60 * 3),
  genre: z.string().trim().min(1, "El género es obligatorio").max(80),
});

export const songPatchSchema = songSchema.partial();

export const hostSchema = z.object({
  personality_prompt: z.string().trim().min(20).max(4000),
  elevenlabs_voice_id: z.string().trim().max(120),
  voice_settings: z.object({
    stability: z.coerce.number().min(0).max(1),
    style_exaggeration: z.coerce.number().min(0).max(1),
  }),
  genre_focus: z.string().trim().min(1).max(160),
  catchphrase: z.string().trim().min(1).max(80),
  block_hours: z.string().trim().min(1).max(40),
});

export const hostPatchSchema = hostSchema.partial();

export const sponsorSchema = z.object({
  name: z.string().trim().min(1).max(120),
  block: z.string().trim().min(1).max(40),
  message_text: z.string().trim().min(1).max(400),
  is_active: z.boolean().optional().default(true),
});

export const sponsorPatchSchema = sponsorSchema.partial();

export const segmentSchema = z.object({
  hostId: z.enum(["xander", "sari", "jai", "bry"]).optional(),
  nextSongId: z.string().max(80).optional(),
  previousSongId: z.string().max(80).optional(),
});

export const heartbeatSchema = z.object({
  sessionId: z.string().trim().min(8).max(80),
  city: z.string().trim().max(80).optional(),
  currentBlock: z.string().trim().max(80).optional(),
  currentArtist: z.string().trim().max(120).optional(),
  state: z.enum(["playing", "paused", "idle"]).optional(),
  songId: z.string().max(80).optional(),
  event: z.enum(["heartbeat", "song_start", "pause"]).optional(),
});

export function zodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Datos inválidos.";
}
