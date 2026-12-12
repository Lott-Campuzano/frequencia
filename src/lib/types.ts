export const HOST_IDS = ["xander", "sari", "jai", "bry"] as const;
export type HostId = (typeof HOST_IDS)[number];

export type VoiceSettings = {
  stability: number;
  style_exaggeration: number;
  similarity_boost?: number;
  speed?: number;
  use_speaker_boost?: boolean;
};

export type Host = {
  id: HostId;
  name: string;
  genre_focus: string;
  personality_prompt: string;
  elevenlabs_voice_id: string;
  voice_settings: VoiceSettings;
  catchphrase: string;
  block_hours: string;
  photo_url?: string | null;
};

/** Datos de host seguros para el cliente: sin Voice IDs ni prompts internos. */
export type HostSummary = Pick<
  Host,
  "id" | "name" | "genre_focus" | "catchphrase" | "block_hours" | "photo_url"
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
  file_url: string;
  cover_url?: string | null;
  duration_sec: number;
  plays_count: number;
  genre: string;
  created_at: string;
};

export type SongWithArtist = Song & { artist: Artist | null };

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
};

export type VoiceSegment = {
  id: string;
  host_id: HostId;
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
  state: string;
  city: string | null;
  current_block: string | null;
  current_artist: string | null;
};

export type ArtistStat = {
  artist: string;
  plays: number;
  avg_listeners_during_song: number;
  retention_percent: number;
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

export const SUBMISSION_KINDS = ["artist", "sponsor", "talent"] as const;
export type SubmissionKind = (typeof SUBMISSION_KINDS)[number];

export const SUBMISSION_STATUSES = ["new", "reviewing", "accepted", "rejected"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

/**
 * Solicitud enviada desde los formularios públicos (artistas, patrocinios o talento).
 * Se guarda en Supabase o en el store local y, si hay Resend configurado,
 * se avisa por correo al equipo. Nunca se publica automáticamente.
 */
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

export type RadioBlock = {
  host: Host;
  key: "manana" | "tarde" | "atardecer" | "noche";
  label: string;
  starts: string;
  ends: string;
};

/** Bloque tal como viaja al navegador: sin prompts ni Voice IDs del host. */
export type PublicBlock = Omit<RadioBlock, "host"> & { host: HostSummary };

export type QueueItem =
  | {
      type: "song";
      id: string;
      song: SongWithArtist;
    }
  | {
      type: "voice";
      id: string;
      hostId: HostId;
      nextSongId: string;
      previousSongId: string;
    };

export type SegmentResult = {
  id: string;
  host: HostId;
  hostName: string;
  text: string;
  audioUrl: string | null;
  mode: "live" | "demo";
  sponsor: string | null;
  missingBio?: boolean;
  notice?: string | null;
};

/* ------------------------- LOCUTORES DINÁMICOS ------------------------- */

export const DIALOGUE_LOCUTOR_IDS = [
  "locutor_1",
  "locutor_2",
  "locutor_3",
  "locutor_4",
] as const;
export type DialogueLocutorId = (typeof DIALOGUE_LOCUTOR_IDS)[number];

export const DIALOGUE_MODES = ["rutina_libre", "interrupcion_cambio"] as const;
export type DialogueMode = (typeof DIALOGUE_MODES)[number];

/** Un turno hablado ya optimizado para TTS. */
export type DialogueTurn = {
  locutor_id: DialogueLocutorId;
  /** Texto con risas fonéticas, pausas y guiones; sin acotaciones tipo [se ríe]. */
  texto_tts: string;
  /** Silencio antes del turno. Negativo = se recorta el inicio para interrumpir. */
  pausa_previa_ms: number;
  /** Clip individual del turno, útil para revisar risas y cortes en el panel. */
  audio_url?: string | null;
  duration_sec?: number;
};

/** Salida estructurada que devuelve OpenAI. */
export type DialogueScript = {
  tipo_bloque: DialogueMode;
  turnos: DialogueTurn[];
};

export type DialogueLocutor = {
  id: DialogueLocutorId;
  name: string;
  gender: "hombre" | "mujer";
  voiceId: string;
  stability: number;
  similarityBoost: number;
  style: number;
  speed: number;
  useSpeakerBoost: boolean;
  voiceConfigured: boolean;
  /** Descripción corta para el panel; se sincroniza con la personalidad en /admin. */
  personality: string;
};

export type DialogueResult = {
  id: string;
  tipo_bloque: DialogueMode;
  /** live = audio real de ElevenLabs; demo = cortinilla de la estación. */
  mode: "live" | "demo";
  /** live = guion generado por modelo; demo = guion local de respaldo. */
  script_mode: "live" | "demo";
  provider: "openai" | "lmstudio" | "demo";
  audioUrl: string | null;
  duration_sec: number;
  text: string;
  turns: DialogueTurn[];
  locutors: DialogueLocutor[];
  incoming: DialogueLocutorId | null;
  outgoing: DialogueLocutorId | null;
  notice: string | null;
};

/* ------------------------- MENSAJES DE OYENTES ------------------------- */

export const MESSAGE_STATUSES = ["pending", "read", "archived"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

/**
 * Dedicatoria o mensaje que un oyente manda a la cabina. Se modera en el panel
 * y los locutores pueden leerla en voz alta en el siguiente corte.
 */
export type ListenerMessage = {
  id: string;
  created_at: string;
  name: string | null;
  message: string;
  status: MessageStatus;
  source: string | null;
  ip: string | null;
};

export const HOST_TOPIC_CATEGORIES = [
  "interest",
  "hometown",
  "daily_life",
  "weather",
] as const;
export type HostTopicCategory = (typeof HOST_TOPIC_CATEGORIES)[number];

/** Tema real o viñeta contextual por locutor (noticias, anime, Reddit, origen, clima). */
export type HostTopic = {
  id: string;
  host_id: HostId;
  category: HostTopicCategory;
  source: string;
  title_key: string;
  title: string;
  summary: string;
  url: string | null;
  fetched_at: string;
  used_count: number;
  last_used_at: string | null;
};

export type AdminData = {
  hosts: Host[];
  artists: Artist[];
  songs: SongWithArtist[];
  sponsors: Sponsor[];
  context: LocalContext | null;
  stats: ArtistStat[];
  segments: VoiceSegment[];
  sessions: { active: number; totalToday: number; cities: { city: string; count: number }[] };
  audit: AdminAudit[];
  submissions: Submission[];
  messages: ListenerMessage[];
  mode: "supabase" | "local";
};
