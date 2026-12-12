import { z } from "zod";
import { DIALOGUE_LOCUTOR_IDS, DIALOGUE_MODES, MESSAGE_STATUSES } from "./types";

const text = (max: number) => z.string().trim().max(max);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .default("")
    .transform((value) => (value.length > 0 ? value : null));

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

const safeMediaUrl = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (value) =>
      value === "" ||
      value.startsWith("/") ||
      /^https?:\/\//i.test(value),
    "La URL debe empezar con https://, http:// o /",
  );

const optionalMediaUrl = safeMediaUrl
  .nullable()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

export const songSchema = z.object({
  artist_id: z.string().uuid("Artista inválido"),
  title: z.string().trim().min(1, "El título es obligatorio").max(160),
  file_url: safeMediaUrl.refine((v) => v.length > 0, "Falta el archivo"),
  cover_url: optionalMediaUrl,
  duration_sec: z.coerce.number().int().min(0).max(60 * 60 * 3).optional().default(0),
  genre: z.string().trim().min(1, "El género es obligatorio").max(80),
});

export const songPatchSchema = songSchema.partial();

export const hostSchema = z.object({
  personality_prompt: z.string().trim().min(20).max(4000),
  elevenlabs_voice_id: z.string().trim().max(120),
  voice_settings: z.object({
    stability: z.coerce.number().min(0).max(1),
    style_exaggeration: z.coerce.number().min(0).max(1),
    similarity_boost: z.coerce.number().min(0).max(1).optional().default(0.75),
    speed: z.coerce.number().min(0.7).max(1.2).optional().default(1.0),
    use_speaker_boost: z.boolean().optional().default(true),
  }),
  genre_focus: z.string().trim().min(1).max(160),
  catchphrase: z.string().trim().min(1).max(80),
  block_hours: z.string().trim().min(1).max(40),
  photo_url: optionalMediaUrl,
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

/* -------------------- LOCUTORES DINÁMICOS / DIÁLOGO -------------------- */

export const dialogueRequestSchema = z.object({
  mode: z.enum(DIALOGUE_MODES).default("rutina_libre"),
  hostId: z.enum(["xander", "sari", "jai", "bry"]).optional(),
  incoming: z.enum(DIALOGUE_LOCUTOR_IDS).optional(),
  outgoing: z.enum(DIALOGUE_LOCUTOR_IDS).optional(),
  nextSongId: z.string().max(80).optional(),
  previousSongId: z.string().max(80).optional(),
  topic: z.string().trim().max(120).optional(),
});

export const dialogueScriptSchema = z.object({
  tipo_bloque: z.enum(DIALOGUE_MODES),
  turnos: z
    .array(
      z.object({
        locutor_id: z.enum(DIALOGUE_LOCUTOR_IDS),
        texto_tts: z.string().trim().min(2).max(700),
        pausa_previa_ms: z.number().int().min(-200).max(700),
      }),
    )
    .min(2)
    .max(16),
});

/* ------------------------- MENSAJES DE OYENTES ------------------------- */

export const messageSchema = z.object({
  name: z
    .string()
    .trim()
    .max(60, "El nombre no puede pasar de 60 caracteres")
    .optional()
    .default("")
    .transform((value) => (value.length > 0 ? value : null)),
  message: z
    .string()
    .trim()
    .min(5, "Escribe un mensaje de al menos 5 caracteres")
    .max(500, "El mensaje no puede pasar de 500 caracteres"),
  // Honeypot: un humano no lo ve; si viene lleno, la ruta responde ok sin guardar.
  website: z.string().max(200).optional().default(""),
  source: optionalText(60),
});

export const messageStatusSchema = z.object({
  status: z.enum(MESSAGE_STATUSES),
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

export const submissionSchema = z.object({
  kind: z.enum(["artist", "sponsor", "talent"]),
  name: z.string().trim().min(2, "Escribe tu nombre o el de tu proyecto").max(120),
  email: z.string().trim().email("Escribe un correo válido").max(160),
  phone: optionalText(40),
  city: optionalText(80),
  links: optionalText(300),
  message: z
    .string()
    .trim()
    .min(10, "Cuéntanos un poco más (mínimo 10 caracteres)")
    .max(2000, "El mensaje no puede pasar de 2000 caracteres"),
  consent: z
    .boolean()
    .refine((value) => value === true, "Debes aceptar el aviso de privacidad para continuar."),
  // Honeypot: un humano no lo ve; si viene lleno, la ruta responde ok sin guardar.
  website: z.string().max(200).optional().default(""),
  source: optionalText(60),
});

export const submissionStatusSchema = z.object({
  status: z.enum(["new", "reviewing", "accepted", "rejected"]),
});

export function zodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Datos inválidos.";
}
