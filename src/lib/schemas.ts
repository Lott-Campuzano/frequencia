/**
 * Esquemas de validación estricta Zod con sanitización anti-XSS, anti-phishing
 * y terminología 100 % unificada (`Locutor` / `Locutores`).
 */
import { z } from "zod";
import { sanitizePlainText, sanitizeSafeUrl } from "./sanitize";
import {
  DIALOGUE_MODES,
  MESSAGE_STATUSES,
  MODERATION_CATEGORIES,
} from "./types";

const cleanText = (max: number) =>
  z
    .string()
    .transform((v) => sanitizePlainText(v, max));

const requiredText = (min: number, max: number, msg: string) =>
  cleanText(max).refine((v) => v.length >= min, msg);

const optionalCleanText = (max: number) =>
  z
    .string()
    .optional()
    .default("")
    .transform((v) => {
      const clean = sanitizePlainText(v, max);
      return clean.length > 0 ? clean : null;
    });

const safeMediaUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((value) => {
    if (value === "") return true;
    const check = sanitizeSafeUrl(value, { allowRelative: true, allowHttp: true });
    return check.ok;
  }, "URL inválida o bloqueada por seguridad (usa https:// o ruta interna segura).");

const optionalMediaUrl = safeMediaUrl
  .nullable()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

export const artistSchema = z.object({
  name: requiredText(1, 120, "El nombre es obligatorio"),
  city: requiredText(1, 80, "La ciudad es obligatoria"),
  state: requiredText(1, 80, "El estado es obligatorio"),
  genre: requiredText(1, 80, "El género es obligatorio"),
  bio_short: z
    .string()
    .nullable()
    .optional()
    .transform((v) => {
      if (!v) return null;
      const clean = sanitizePlainText(v, 400);
      return clean.length > 0 ? clean : null;
    }),
  instagram: z
    .string()
    .nullable()
    .optional()
    .transform((v) => {
      if (!v) return null;
      const clean = sanitizePlainText(v, 80).replace(/^@+/, "");
      return clean.length > 0 ? clean : null;
    }),
  is_active: z.boolean().optional().default(true),
});

export const artistPatchSchema = artistSchema.partial();

export const songSchema = z.object({
  artist_id: z.string().uuid("Artista inválido"),
  title: requiredText(1, 160, "El título es obligatorio"),
  file_url: safeMediaUrl.refine((v) => v.length > 0, "Falta el archivo o enlace de audio"),
  cover_url: optionalMediaUrl,
  opus_128_url: optionalMediaUrl,
  opus_96_url: optionalMediaUrl,
  hls_url: optionalMediaUrl,
  waveform_url: optionalMediaUrl,
  cover_800_url: optionalMediaUrl,
  cover_200_url: optionalMediaUrl,
  master_storage_path: z.string().trim().max(500).nullable().optional(),
  original_bytes: z.coerce.number().int().min(0).nullable().optional(),
  served_bytes: z.coerce.number().int().min(0).nullable().optional(),
  media_sha256: z.string().trim().max(128).nullable().optional(),
  transcode_status: z.enum(["queued", "processing", "ready", "failed"]).optional(),
  duration_sec: z.coerce.number().int().min(0).max(60 * 60 * 3).optional().default(0),
  genre: requiredText(1, 80, "El género es obligatorio"),
});

export const songPatchSchema = songSchema.partial();

export const locutorVoiceSettingsSchema = z.object({
  stability: z.coerce.number().min(0).max(1),
  style_exaggeration: z.coerce.number().min(0).max(1),
  similarity_boost: z.coerce.number().min(0).max(1).optional().default(0.78),
  speed: z.coerce.number().min(0.7).max(1.2).optional().default(1.0),
  use_speaker_boost: z.boolean().optional().default(true),
});

export const locutorCreateSchema = z.object({
  id: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9_-]{1,39}$/, "ID inválido: usa letras minúsculas, números o guiones (2–40 caracteres)."),
  name: requiredText(1, 80, "El nombre corto o apodo es obligatorio"),
  full_name: cleanText(120).optional().default(""),
  career: cleanText(140).optional().default(""),
  hometown: cleanText(140).optional().default(""),
  gender: z.enum(["m", "f", "n"]).optional().default("m"),
  genre_focus: requiredText(1, 200, "Define los géneros musicales"),
  personality_prompt: requiredText(20, 4000, "El prompt de personalidad debe tener al menos 20 caracteres"),
  elevenlabs_voice_id: z.string().trim().max(120).optional().default(""),
  voice_settings: locutorVoiceSettingsSchema.optional().default({
    stability: 0.48,
    style_exaggeration: 0.12,
    similarity_boost: 0.78,
    speed: 1.0,
    use_speaker_boost: true,
  }),
  catchphrase: requiredText(1, 140, "La frase característica es obligatoria"),
  block_hours: requiredText(1, 60, "Define el horario del bloque"),
  photo_url: optionalMediaUrl,
  gallery_urls: z.array(safeMediaUrl).max(8).optional().default([]),
  sketch_url: optionalMediaUrl,
  bio_short: cleanText(600).optional().default(""),
  bio_long: cleanText(6000).optional().default(""),
  story_origin: cleanText(2000).optional().default(""),
  story_turning_point: cleanText(2000).optional().default(""),
  story_radio_birth: cleanText(2000).optional().default(""),
  story_shared_memory: cleanText(2000).optional().default(""),
  story_dreams: cleanText(2000).optional().default(""),
  badge_color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color hexadecimal inválido (ej. #FF6B00)")
    .optional()
    .default("#FF6B00"),
  badge_symbol: requiredText(1, 12, "Sigla inválida").optional().default("FQ"),
  is_active: z.boolean().optional().default(true),
  is_permanent: z.boolean().optional().default(false),
  sort_order: z.coerce.number().int().min(1).max(999).optional().default(50),
});

export const locutorPatchSchema = locutorCreateSchema.omit({ id: true }).partial();

export const sponsorSchema = z.object({
  name: requiredText(1, 120, "Nombre obligatorio"),
  block: requiredText(1, 40, "Bloque obligatorio"),
  message_text: requiredText(1, 400, "Mensaje obligatorio"),
  is_active: z.boolean().optional().default(true),
});

export const sponsorPatchSchema = sponsorSchema.partial();

export const announcementSchema = z.object({
  title: requiredText(3, 160, "El título debe tener al menos 3 caracteres"),
  summary: requiredText(5, 500, "El resumen debe tener al menos 5 caracteres"),
  body: requiredText(5, 4000, "El contenido debe tener al menos 5 caracteres"),
  category: z.enum(["aviso", "evento", "convocatoria", "patrocinio", "comunidad"]).default("aviso"),
  cta_label: optionalCleanText(60),
  cta_url: optionalMediaUrl,
  is_pinned: z.boolean().optional().default(false),
  is_active: z.boolean().optional().default(true),
  starts_at: z.string().datetime().nullable().optional().default(null),
  ends_at: z.string().datetime().nullable().optional().default(null),
});

export const announcementPatchSchema = announcementSchema.partial();

export const moderationTermSchema = z.object({
  term: requiredText(2, 120, "El término debe tener al menos 2 caracteres"),
  category: z.enum(MODERATION_CATEGORIES).default("general"),
  scope: z.enum(["all", "dedication", "business"]).default("all"),
  notes: optionalCleanText(300),
  is_active: z.boolean().optional().default(true),
});

export const moderationTermPatchSchema = moderationTermSchema.partial();

export const emergencyPatchSchema = z.object({
  voice_ai_enabled: z.boolean().optional(),
  dedications_enabled: z.boolean().optional(),
  submissions_enabled: z.boolean().optional(),
  ingest_enabled: z.boolean().optional(),
  maintenance_mode: z.boolean().optional(),
  emergency_banner: z
    .string()
    .nullable()
    .optional()
    .transform((v) => {
      if (v === null || v === undefined) return v;
      const clean = sanitizePlainText(v, 300);
      return clean.length > 0 ? clean : null;
    }),
});

export const segmentSchema = z.object({
  locutorId: z.string().trim().min(1).max(40).optional(),
  nextSongId: z.string().max(80).optional(),
  previousSongId: z.string().max(80).optional(),
  sessionId: z.string().trim().min(8).max(80).optional(),
});

export const dialogueRequestSchema = z.object({
  mode: z.enum(DIALOGUE_MODES).default("rutina_libre"),
  locutorId: z.string().trim().min(1).max(40).optional(),
  incoming: z.string().trim().min(1).max(40).optional(),
  outgoing: z.string().trim().min(1).max(40).optional(),
  nextSongId: z.string().max(80).optional(),
  previousSongId: z.string().max(80).optional(),
  topic: cleanText(120).optional(),
  sessionId: z.string().trim().min(8).max(80).optional(),
});

export const dialogueScriptSchema = z.object({
  tipo_bloque: z.enum(DIALOGUE_MODES),
  turnos: z
    .array(
      z.object({
        locutor_id: z.string().trim().min(1).max(40),
        texto_tts: requiredText(2, 700, "Texto vacío"),
        pausa_previa_ms: z.number().int().min(-200).max(700),
        efecto_ambiente: z
          .enum(["desk_drop", "signal_glitch", "dog_bark", "home_interruption"])
          .nullable()
          .optional(),
      }),
    )
    .min(2)
    .max(16),
});

export const messageSchema = z.object({
  name: optionalCleanText(60),
  message: requiredText(5, 500, "Escribe un mensaje de entre 5 y 500 caracteres"),
  website: z.string().max(200).optional().default(""),
  source: optionalCleanText(60),
});

export const messageStatusSchema = z.object({
  status: z.enum(MESSAGE_STATUSES),
});

export const heartbeatSchema = z.object({
  sessionId: z.string().trim().min(8).max(80),
  city: cleanText(80).optional(),
  currentBlock: cleanText(80).optional(),
  currentArtist: cleanText(120).optional(),
  locutorId: cleanText(40).optional(),
  locutorName: cleanText(80).optional(),
  genre: cleanText(80).optional(),
  section: cleanText(60).optional(),
  topic: cleanText(120).optional(),
  durationDeltaSec: z.coerce.number().int().min(0).max(120).optional(),
  state: z.enum(["playing", "paused", "idle", "ended"]).optional(),
  songId: z.string().max(80).optional(),
  event: z.enum(["heartbeat", "song_start", "pause", "page_view", "session_end"]).optional(),
});

export const submissionSchema = z.object({
  kind: z.enum(["artist", "sponsor", "talent"]),
  name: requiredText(2, 120, "Escribe tu nombre o el de tu proyecto"),
  email: z.string().trim().email("Escribe un correo válido").max(160),
  phone: optionalCleanText(40),
  city: optionalCleanText(80),
  links: z
    .string()
    .optional()
    .default("")
    .transform((v) => {
      const clean = sanitizePlainText(v, 300);
      return clean.length > 0 ? clean : null;
    }),
  message: requiredText(10, 2000, "Cuéntanos un poco más (mínimo 10 caracteres)"),
  consent: z
    .boolean()
    .refine((value) => value === true, "Debes aceptar el aviso de privacidad para continuar."),
  website: z.string().max(200).optional().default(""),
  source: optionalCleanText(60),
});

export const submissionStatusSchema = z.object({
  status: z.enum(["new", "reviewing", "accepted", "rejected"]),
});

export const ingestExternalUrlSchema = z.object({
  url: z.string().trim().min(8).max(1000),
  songId: z.string().uuid().optional(),
});

export function zodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Datos inválidos.";
}
