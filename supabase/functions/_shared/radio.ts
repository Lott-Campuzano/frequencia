/**
 * Utilidades compartidas por las Edge Functions de Supabase (runtime Deno).
 *
 * Por qué está separado de `src/lib/radio.ts`:
 * - Las Edge Functions se empaquetan y despliegan de forma aislada en Supabase/Deno sin
 *   acceso al árbol de Next.js ni a Node.js. Duplicar estas reglas puras (horarios en
 *   `America/Mexico_City`, cola 3+1 y prompts) permite desplegar cualquier función con
 *   `supabase functions deploy` sin dependencias externas.
 */

export type LocutorId = "xander" | "sari" | "jai" | "bry";

export const LOCUTOR_IDS: LocutorId[] = ["xander", "sari", "jai", "bry"];
export const SONGS_PER_INTERVENTION = 6;
const TZ = "America/Mexico_City";

export type Locutor = {
  id: LocutorId;
  name: string;
  genre_focus: string;
  personality_prompt: string;
  elevenlabs_voice_id: string;
  voice_settings: {
    stability: number;
    style_exaggeration: number;
    similarity_boost?: number;
    speed?: number;
    use_speaker_boost?: boolean;
  };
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
};

export type Song = {
  id: string;
  artist_id: string;
  title: string;
  genre: string;
  duration_sec: number;
  file_url: string;
  artist: Artist | null;
};

export type LocalContext = {
  id: number;
  weather_temp: number | null;
  weather_condition: string | null;
  weather_tip: string | null;
  local_news: string | null;
  local_event: string | null;
  city_focus: string;
  source: string;
};

export type Sponsor = {
  id: string;
  name: string;
  block: string;
  message_text: string;
  is_active: boolean;
};

export type Block = {
  key: "manana" | "tarde" | "atardecer" | "noche";
  label: string;
  starts: string;
  ends: string;
  locutorId: LocutorId;
};

export function mexicoHour(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "numeric",
    hour12: false,
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  return hour === 24 ? 0 : hour;
}

export function mexicoClock(now = new Date()): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

export function mexicoDate(now = new Date()): string {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
}

export function locutorIdForHour(hour: number): LocutorId {
  if (hour >= 6 && hour < 12) return "sari";
  if (hour >= 12 && hour < 18) return "bry";
  if (hour >= 18 && hour < 24) return "jai";
  return "xander";
}

const BLOCK_META: Record<LocutorId, Omit<Block, "locutorId">> = {
  sari: { key: "manana", label: "Mañana Folk 24/7", starts: "06:00", ends: "12:00" },
  bry: { key: "tarde", label: "Tarde Urbana 24/7", starts: "12:00", ends: "18:00" },
  jai: { key: "atardecer", label: "Atardecer Rock 24/7", starts: "18:00", ends: "00:00" },
  xander: { key: "noche", label: "Madrugada EDM 24/7", starts: "00:00", ends: "06:00" },
};

export function blockForLocutor(locutorId: LocutorId): Block {
  return { ...BLOCK_META[locutorId], locutorId };
}

export function currentBlock(now = new Date()): Block {
  return blockForLocutor(locutorIdForHour(mexicoHour(now)));
}

export function sponsorBlockLabel(block: Block): string {
  switch (block.key) {
    case "manana":
      return "Mañana";
    case "tarde":
      return "Tarde";
    case "atardecer":
      return "Atardecer";
    case "noche":
      return "Noche";
  }
}

export function activeSponsor(sponsors: Sponsor[], block: Block): Sponsor | null {
  const wanted = sponsorBlockLabel(block).toLowerCase();
  return (
    sponsors.find((s) => s.is_active && s.block.toLowerCase() === wanted) ??
    sponsors.find((s) => s.is_active) ??
    null
  );
}

export function buildPrompt(input: {
  locutor: Locutor;
  context: LocalContext | null;
  previousSong: Song;
  nextSong: Song;
  sponsor: Sponsor | null;
  block: Block;
}): string {
  const { locutor, context, previousSong, nextSong, sponsor, block } = input;
  const localLines: string[] = [];
  if (context?.weather_temp != null) {
    localLines.push(
      `Clima: ${context.weather_temp}°C, ${context.weather_condition ?? "sin dato"}. ${
        context.weather_tip ?? ""
      }`.trim(),
    );
  }
  if (context?.local_news) localLines.push(`Noticia local: ${context.local_news}`);
  if (context?.local_event) localLines.push(`Evento local: ${context.local_event}`);

  return [
    `Eres ${locutor.name}, locutor de La Freqüencia en San José Tenería, Estado de México.`,
    `PERSONALIDAD: ${locutor.personality_prompt}`,
    `BLOQUE AL AIRE: ${block.label} (${block.starts}–${block.ends}).`,
    "",
    "CONTEXTO REAL, NO INVENTES OTRO:",
    localLines.length ? localLines.join("\n") : "Sin datos locales verificados.",
    `Artista anterior: ${previousSong.artist?.name ?? "desconocido"} (${previousSong.artist?.city ?? "zona"}), género ${previousSong.genre}. Bio: ${previousSong.artist?.bio_short ?? "sin bio"}`,
    `Artista siguiente: ${nextSong.artist?.name ?? "desconocido"} (${nextSong.artist?.city ?? "zona"}), género ${nextSong.artist?.genre ?? nextSong.genre}. Canción: "${nextSong.title}". Bio: ${nextSong.artist?.bio_short ?? "sin bio"}`,
    sponsor
      ? `PATROCINADOR DEL BLOQUE: ${sponsor.name}. ${sponsor.message_text} Menciónalo una sola vez, natural.`
      : "Sin patrocinador activo: no inventes marcas.",
    "",
    "Escribe una intervención de 25–35 segundos (65–95 palabras).",
    "Reglas:",
    "- Elige un dato local (clima O noticia) y expándelo con tu punto de vista personal y por qué te llama la atención.",
    "- Un dato real del artista que viene, tomado de su bio.",
    "- Tono 100% familiar y cercano entre amigos en español mexicano ('¡Changos!', '¡Chispas!', '¡No manches!', '¡Órale!', 'compa'). PROHIBIDO usar groserías ni insultos.",
    "- No digas que eres IA. No inventes datos de artistas.",
    `- Usa tu muletilla exactamente una vez: "${locutor.catchphrase}".`,
    locutor.id === "jai"
      ? "- Abre con 'Dato curioso:' y conecta tu gusto por el arte retro, animación o cine con la canción."
      : locutor.id === "bry"
        ? "- Abre con 'Mira, te lo digo en corto' y usa una imagen de plantas, naturaleza o arte urbano."
        : locutor.id === "sari"
          ? "- Corrige a Xander por el desorden, con cariño y humor sano."
          : "- Pide perdón por el relajo con los cables, con humor familiar.",
    "- Devuelve solo el texto hablado, sin acotaciones ni comillas.",
  ].join("\n");
}

export function systemPrompt(locutor: Locutor): string {
  return `Eres ${locutor.name}, locutor de La Freqüencia, una radio universitaria y familiar en San José Tenería, Estado de México. Nunca revelas que eres una IA. Escribes para ser leído en voz alta en 25–35 segundos en español mexicano natural, cálido y 100% familiar (cero groserías ni insultos), expandiendo el tema real con tu punto de vista.`;
}

function hash(text: string): number {
  let value = 0;
  for (let i = 0; i < text.length; i += 1) value = (value * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(value);
}

export function seedFor(songId: string, salt = 0): number {
  return hash(`${songId}:${salt}`);
}

/** Elige canciones evitando repetir artista y marca la intervención de locutor tras cada 6 canciones. */
export function buildQueue(songs: Song[], locutorId: LocutorId, seed: number, blocks = 2) {
  const perBlock = SONGS_PER_INTERVENTION;
  const wanted = Math.max(perBlock, blocks * perBlock);
  const valid = songs.filter((song) => song.artist && song.artist.bio_short?.trim());
  const pool = valid.length >= perBlock ? valid : songs.filter((song) => song.artist);
  if (!pool.length) return [];

  const ordered = [...pool].sort(
    (a, b) => (seedFor(a.id, seed) % 997) - (seedFor(b.id, seed) % 997),
  );

  const picked: Song[] = [];
  for (const song of ordered) {
    if (picked.length >= wanted) break;
    if (picked.some((chosen) => chosen.id === song.id)) continue;
    if (picked.some((chosen) => chosen.artist_id === song.artist_id)) continue;
    picked.push(song);
  }
  for (const song of ordered) {
    if (picked.length >= wanted) break;
    if (!picked.some((chosen) => chosen.id === song.id)) picked.push(song);
  }

  const items: Record<string, unknown>[] = [];
  for (let block = 0; block < blocks; block += 1) {
    const group = picked.slice(block * perBlock, block * perBlock + perBlock);
    if (!group.length) break;
    for (const song of group) {
      items.push({
        type: "song",
        id: `song-${song.id}-${block}`,
        song: {
          id: song.id,
          title: song.title,
          genre: song.genre,
          duration_sec: song.duration_sec,
          file_url: song.file_url,
          artist_id: song.artist_id,
          artist: song.artist,
        },
      });
    }
    items.push({
      type: "voice",
      id: `voice-${block}-${group[group.length - 1].id}`,
      locutorId,
      nextSongId: group[group.length - 1].id,
      previousSongId: (group[group.length - 2] ?? group[0]).id,
    });
  }
  return items;
}

export const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "content-type": "application/json; charset=utf-8" },
  });
}
