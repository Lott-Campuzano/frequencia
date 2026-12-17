/**
 * Tipos de dominio centrales de La Freqüencia (v3.0.0).
 *
 * Convención estricta de terminología:
 * - En toda la aplicación, APIs, base de datos y documentación usamos siempre
 *   `Locutor` / `Locutores` (nunca `Host` / `Hosts`).
 */

export type LocutorId = string;
export type CoreLocutorId = "xander" | "sari" | "jai" | "bry";

export type LocutorVoiceSettings = {
  /** Estabilidad de la voz en ElevenLabs (0.0 – 1.0). */
  stability: number;
  /** Exageración de estilo (0.0 – 1.0; mantener <= 0.25 para evitar voz robótica). */
  style_exaggeration: number;
  /** Similitud con la voz original (0.0 – 1.0). */
  similarity_boost?: number;
  /** Velocidad de habla en ElevenLabs (0.70 – 1.20; 1.00 = natural). */
  speed?: number;
  /** Refuerzo de claridad de timbre en modelos v2. */
  use_speaker_boost?: boolean;
};

export type Locutor = {
  id: LocutorId;
  name: string;
  full_name: string;
  career: string;
  hometown: string;
  gender: "m" | "f" | "n";
  genre_focus: string;
  personality_prompt: string;
  elevenlabs_voice_id: string;
  voice_settings: LocutorVoiceSettings;
  catchphrase: string;
  block_hours: string;
  photo_url?: string | null;
  gallery_urls?: string[];
  sketch_url?: string | null;
  bio_short?: string;
  bio_long?: string;
  story_origin?: string;
  story_turning_point?: string;
  story_radio_birth?: string;
  story_shared_memory?: string;
  story_dreams?: string;
  /** Color propio del distintivo visual del locutor (no altera el tema global). */
  badge_color: string;
  /** Siglas cortas (2-4 caracteres) del sello/distintivo del locutor. */
  badge_symbol: string;
  is_active: boolean;
  is_permanent: boolean;
  is_core?: boolean;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
};

export type LocutorSummary = Pick<
  Locutor,
  | "id"
  | "name"
  | "full_name"
  | "genre_focus"
  | "catchphrase"
  | "block_hours"
  | "photo_url"
  | "badge_color"
  | "badge_symbol"
  | "is_active"
  | "is_permanent"
  | "gender"
>;

export type Artist = {
  id: string;
  name: string;
  city: string;
  state: string;
  genre: string;
  bio_short: string | null;
  instagram: string | null;
  is_active: boolean;
  created_at: string;
};

export type Song = {
  id: string;
  artist_id: string;
  title: string;
  /** Enlace maestro o resuelto (nunca se sirve original si existe salida transcodificada). */
  file_url: string;
  cover_url?: string | null;
  /** Salidas optimizadas del pipeline <800ms (OPUS 128k/96k, HLS .m3u8, waveform JSON, WebP). */
  opus_128_url?: string | null;
  opus_96_url?: string | null;
  hls_url?: string | null;
  waveform_url?: string | null;
  cover_800_url?: string | null;
  cover_200_url?: string | null;
  master_storage_path?: string | null;
  original_bytes?: number | null;
  served_bytes?: number | null;
  media_sha256?: string | null;
  transcode_status?: "queued" | "processing" | "ready" | "failed";
  duration_sec: number;
  plays_count: number;
  genre: string;
  created_at: string;
};

export type SongWithArtist = Song & {
  artist: Artist | null;
};

export type LocalContext = {
  id: number;
  created_at: string;
  weather_temp: number | null;
  weather_condition: string | null;
  weather_tip: string | null;
  local_news: string | null;
  local_event: string | null;
  city_focus: string;
  source: "open-meteo+rss" | "cache" | "mock";
};

export type Sponsor = {
  id: string;
  name: string;
  block: string;
  message_text: string;
  is_active: boolean;
  created_at: string;
};

export type AnnouncementCategory =
  | "aviso"
  | "evento"
  | "convocatoria"
  | "patrocinio"
  | "comunidad";

export type Announcement = {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: AnnouncementCategory;
  cta_label: string | null;
  cta_url: string | null;
  is_pinned: boolean;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ArtistStat = {
  artist: string;
  plays: number;
  avg_listeners_during_song: number;
  retention_percent: number;
  updated_at: string;
};

export type VoiceSegment = {
  id: string;
  locutor_id: LocutorId;
  text_generated: string;
  audio_url: string | null;
  artist_id: string | null;
  local_context_id: number | null;
  created_at: string;
  mode: "live" | "demo";
};

export type ListeningSession = {
  session_id: string;
  last_heartbeat: string;
  state: "playing" | "paused" | "idle" | "ended";
  city: string | null;
  current_block: string | null;
  current_artist: string | null;
};

export type AdminAudit = {
  id: string;
  created_at: string;
  action: string;
  entity: string;
  entity_id: string | null;
  detail: string | null;
  ip: string | null;
};

export type SubmissionKind = "artist" | "sponsor" | "talent";
export type SubmissionStatus = "new" | "reviewing" | "accepted" | "rejected";

export type Submission = {
  id: string;
  created_at: string;
  kind: SubmissionKind;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  links: string | null;
  message: string;
  status: SubmissionStatus;
  source: string | null;
  ip: string | null;
};

export type BlockInfo = {
  id: LocutorId;
  label: string;
  hours: string;
  locutor: Locutor;
  startsAtHour: number;
  endsAtHour: number;
};

export type PublicBlock = {
  id: LocutorId;
  label: string;
  hours: string;
  startsAtHour: number;
  endsAtHour: number;
  locutor: LocutorSummary;
};

export type QueueItem =
  | { type: "song"; id: string; song: SongWithArtist }
  | {
      type: "voice";
      id: string;
      locutorId: LocutorId;
      nextSongId: string;
      previousSongId?: string;
    };

export type VoiceClipKind = "reusable" | "news" | "transition" | "curtain";

export type VoiceClipPoolEntry = {
  id: string;
  r2_key: string;
  public_url: string;
  storage_backend: "r2" | "supabase" | "local";
  clip_kind: VoiceClipKind;
  locutor_id: LocutorId;
  secondary_locutor_id: LocutorId | null;
  script_text: string;
  script_hash: string;
  ambient_effect: DomesticSfxKind | null;
  duration_sec: number;
  bytes: number;
  play_count: number;
  last_played_at: string | null;
  created_at: string;
  expires_at: string;
};

export type R2PoolStats = {
  publicBaseUrl: string;
  r2WriteConfigured: boolean;
  totalClips: number;
  reusableClips: number;
  newsClips: number;
  expiredClips: number;
  totalBytes: number;
  maxBytes: number;
  usagePercent: number;
  reusableTtlDays: number;
  newsTtlHours: number;
};

export type ActiveSessionStatus = {
  activeListeners: number;
  hasActiveListeners: boolean;
  stationPaused: boolean;
  sessionTtlSec: number;
  checkedAt: string;
};

export type SegmentResult = {
  id: string;
  locutor: LocutorId;
  locutorName: string;
  text: string;
  audioUrl: string | null;
  mode: "live" | "demo";
  sponsor: string | null;
  ambientEffect?: DomesticSfxKind | null;
  pausedIdle?: boolean;
  recycled?: boolean;
  clipId?: string | null;
  storageBackend?: "r2" | "supabase" | "local";
};

/* ----------------------- LOCUTORES DINÁMICOS / DIÁLOGO ----------------------- */

export const DIALOGUE_LOCUTOR_IDS = [
  "locutor_1",
  "locutor_2",
  "locutor_3",
  "locutor_4",
] as const;

export type DialogueLocutorId = (typeof DIALOGUE_LOCUTOR_IDS)[number] | string;

export const DIALOGUE_MODES = ["rutina_libre", "interrupcion_cambio"] as const;
export type DialogueMode = (typeof DIALOGUE_MODES)[number];

export type DomesticSfxKind =
  | "desk_drop"
  | "signal_glitch"
  | "dog_bark"
  | "home_interruption";

export type DialogueLocutor = {
  id: DialogueLocutorId;
  locutorId: LocutorId;
  name: string;
  gender: "m" | "f" | "n";
  role: string;
  personality: string;
  voiceId: string;
  voiceSettings: LocutorVoiceSettings;
};

export type DialogueTurn = {
  locutor_id: DialogueLocutorId;
  texto_tts: string;
  /** Milisegundos de pausa antes de entrar (-200 a 700). */
  pausa_previa_ms: number;
  /** Efecto doméstico opcional antes o durante el turno (llamada desde casa). */
  efecto_ambiente?: DomesticSfxKind | null;
};

export type DialogueScript = {
  tipo_bloque: DialogueMode;
  turnos: DialogueTurn[];
};

export type DialogueResult = {
  id: string;
  tipo_bloque: DialogueMode;
  mode: "live" | "demo";
  script_mode: "live" | "demo";
  provider: "openai" | "lmstudio" | "demo";
  audioUrl: string | null;
  duration_sec: number;
  text: string;
  turns: DialogueTurn[];
  locutors: DialogueLocutor[];
  incoming: DialogueLocutorId | null;
  outgoing: DialogueLocutorId | null;
  ambientEffects?: DomesticSfxKind[];
  notice: string | null;
  pausedIdle?: boolean;
  recycled?: boolean;
  clipId?: string | null;
  storageBackend?: "r2" | "supabase" | "local";
};

/* ------------------------- MENSAJES DE OYENTES ------------------------- */

export const MESSAGE_STATUSES = ["pending", "read", "archived"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export type ListenerMessage = {
  id: string;
  created_at: string;
  name: string | null;
  message: string;
  status: MessageStatus;
  source: string | null;
  ip: string | null;
};

/* --------------------- TEMAS REALES POR LOCUTOR ---------------------- */

export const LOCUTOR_TOPIC_CATEGORIES = [
  "interest",
  "hometown",
  "daily_life",
  "weather",
] as const;
export type LocutorTopicCategory = (typeof LOCUTOR_TOPIC_CATEGORIES)[number];

export type LocutorTopic = {
  id: string;
  locutor_id: LocutorId;
  category: LocutorTopicCategory;
  source: string;
  title_key: string;
  title: string;
  summary: string;
  url: string | null;
  fetched_at: string;
  used_count: number;
  last_used_at: string | null;
};

/* --------------------- MODERACIÓN, REWIND Y SEGURIDAD ---------------------- */

export const MODERATION_CATEGORIES = [
  "general",
  "profanity",
  "hate",
  "restricted_name",
  "business_gambling",
  "business_scam",
  "business_illegal",
  "business_harmful",
] as const;
export type ModerationCategory = (typeof MODERATION_CATEGORIES)[number];

export type ModerationScope = "all" | "dedication" | "business";

export type ModerationTerm = {
  id: string;
  term: string;
  normalized_term: string;
  category: ModerationCategory;
  scope: ModerationScope;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ModerationLog = {
  id: string;
  scope: "dedication" | "business" | "announcement";
  decision: "allowed" | "blocked" | "flagged";
  reason: string;
  ip_hash: string | null;
  source: string | null;
  created_at: string;
};

export type MediaSecurityLog = {
  id: string;
  ip: string;
  sha256: string;
  media_type: "audio" | "cover" | "locutor_photo";
  original_filename: string | null;
  source_url: string | null;
  validation_result: "accepted" | "rejected" | "malicious_killed";
  rejection_reason: string | null;
  original_bytes: number | null;
  served_bytes: number | null;
  created_at: string;
};

export type EmergencyState = {
  id: number;
  voice_ai_enabled: boolean;
  dedications_enabled: boolean;
  submissions_enabled: boolean;
  ingest_enabled: boolean;
  maintenance_mode: boolean;
  emergency_banner: string | null;
  updated_at: string;
  updated_by_ip: string | null;
};

export type RewindSummary = {
  ipFingerprint: string;
  totalSeconds: number;
  totalMinutes: number;
  totalEvents: number;
  topLocutor: { id: string; name: string; seconds: number; sharePercent: number } | null;
  locutorsBreakdown: { id: string; name: string; seconds: number; sharePercent: number }[];
  topGenres: { name: string; count: number; seconds: number }[];
  topSections: { name: string; count: number; seconds: number }[];
  topTopics: { name: string; count: number }[];
  firstSeenAt: string | null;
  lastSeenAt: string | null;
};

export type AdminData = {
  locutores: Locutor[];
  artists: Artist[];
  songs: SongWithArtist[];
  sponsors: Sponsor[];
  announcements: Announcement[];
  moderationTerms: ModerationTerm[];
  moderationLogs: ModerationLog[];
  mediaSecurityLogs: MediaSecurityLog[];
  emergency: EmergencyState;
  context: LocalContext | null;
  stats: ArtistStat[];
  segments: VoiceSegment[];
  sessions: { active: number; totalToday: number; cities: { city: string; count: number }[] };
  audit: AdminAudit[];
  submissions: Submission[];
  messages: ListenerMessage[];
  mode: "supabase" | "local";
};
