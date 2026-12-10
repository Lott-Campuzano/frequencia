export const HOST_IDS = ["xander", "sari", "jai", "bry"] as const;
export type HostId = (typeof HOST_IDS)[number];

export type VoiceSettings = {
  stability: number;
  style_exaggeration: number;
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
};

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

export type RadioBlock = {
  host: Host;
  key: "manana" | "tarde" | "atardecer" | "noche";
  label: string;
  starts: string;
  ends: string;
};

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
  mode: "supabase" | "local";
};
