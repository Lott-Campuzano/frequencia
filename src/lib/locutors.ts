import type {
  DialogueLocutor,
  DialogueLocutorId,
  Host,
  HostId,
} from "./types";

/**
 * Mapeo entre los 4 hosts de la estación (`xander`, `sari`, `jai`, `bry`) y sus
 * identidades de diálogo (`locutor_1`..`locutor_4`), incluyendo género gramatical,
 * personalidad efectiva y los 5 parámetros de ElevenLabs.
 *
 * Por qué tiene prioridad la base de datos sobre las variables de entorno:
 * - En despliegues previos, dejar un placeholder en `.env` (como `REEMPLAZAR_VOZ_*`)
 *   sobrescribía el Voice ID real editado desde `/admin`, y los diálogos ignoraban el
 *   `personality_prompt` y los controles de voz guardados en Supabase.
 * - Ahora `dialogueLocutors()` prioriza siempre el Voice ID válido y los `voice_settings`
 *   guardados en Supabase (`/admin → Locutores`); solo usa `VOICE_ID_LOCUTOR_1..4`
 *   como respaldo cuando la DB no tiene un Voice ID utilizable.
 *
 * Cuándo se usa:
 * - Antes de generar guiones o audio en `src/lib/dialogue.ts`, en `/api/dialogue`
 *   (para validar si las voces están listas antes de gastar tokens de OpenAI) y en `/admin`.
 */
export const HOST_TO_LOCUTOR: Record<HostId, DialogueLocutorId> = {
  xander: "locutor_1",
  sari: "locutor_2",
  jai: "locutor_3",
  bry: "locutor_4",
};

export const LOCUTOR_TO_HOST: Record<DialogueLocutorId, HostId> = {
  locutor_1: "xander",
  locutor_2: "sari",
  locutor_3: "jai",
  locutor_4: "bry",
};

type LocutorProfile = {
  name: string;
  gender: "hombre" | "mujer";
  hostId: HostId;
  personality: string;
};

const PROFILES: Record<DialogueLocutorId, LocutorProfile> = {
  locutor_1: {
    name: "Xander",
    gender: "hombre",
    hostId: "xander",
    personality:
      "Ingeniería en Sistemas en el TESVG, de San José Chalmita. Relajado, despistado, llega tarde y deja cables hechos bola, pero es súper entusiasta. Ama Linux, el EDM, los videojuegos y las historias detrás de su desarrollo, las películas y series de ciencia ficción/cyberpunk, y las noticias de programación y software; comparte su punto de vista y por qué le fascinan esas historias con humor familiar.",
  },
  locutor_2: {
    name: "Sari",
    gender: "mujer",
    hostId: "sari",
    personality:
      "Ingeniería Industrial en el TESVG, de Colonia Ixtapita. Cálida, directa, organizada y con humor familiar; siempre trae café mexicano extra y le tira bromas sanas a Xander cuando se distrae. Comparte su opinión apasionada sobre café de especialidad, deportes de contacto, anime, arte expresionista, estilo vintage y música folk/regional.",
  },
  locutor_3: {
    name: "Jai",
    gender: "hombre",
    hostId: "jai",
    personality:
      "Ingeniería Electrónica en el TESVG, de San José Tenería. Tranquilo y apasionado del arte visual con enfoque retro: animación tradicional 2D y stop-motion, cine, ilustración, serigrafía, eventos de cine y animación en México, rock, audio y robots sumo. Comparte por qué le conmueven esas obras y remata con humor seco y amable.",
  },
  locutor_4: {
    name: "Bry",
    gender: "hombre",
    hostId: "bry",
    personality:
      "Ingeniería en Innovación Agrícola en el TESVG, de Zacanguillo. Directo, honesto y tranquilo; fan del urbano, las plantas, la fauna mexicana, los jardines botánicos, el muralismo floral y el arte digital en Linux. Comparte su punto de vista conectando la naturaleza y el arte urbano con comparaciones ingeniosas y aptas para toda la familia.",
  },
};

/**
 * Ajustes por defecto balanceados para que la voz suene natural y conversacional.
 * ElevenLabs recomienda mantener `speed` en 1.0 y `style` bajo (<= 0.20) para evitar
 * voces aceleradas, agudas o con artefactos sintéticos en `eleven_multilingual_v2`.
 */
export const DIALOGUE_VOICE_SETTINGS = {
  stability: 0.55,
  similarityBoost: 0.75,
  style: 0.12,
  speed: 1.0,
  useSpeakerBoost: true,
} as const;

const ENV_KEYS: Record<DialogueLocutorId, string> = {
  locutor_1: "VOICE_ID_LOCUTOR_1",
  locutor_2: "VOICE_ID_LOCUTOR_2",
  locutor_3: "VOICE_ID_LOCUTOR_3",
  locutor_4: "VOICE_ID_LOCUTOR_4",
};

export function locutorForHost(hostId: HostId): DialogueLocutorId {
  return HOST_TO_LOCUTOR[hostId];
}

export function isDialogueLocutorId(value: string): value is DialogueLocutorId {
  return value in PROFILES;
}

function envVoiceId(id: DialogueLocutorId): string {
  return (process.env[ENV_KEYS[id]] ?? "").trim();
}

export function isUsableVoiceId(value: string | null | undefined): boolean {
  const trimmed = (value ?? "").trim();
  return Boolean(trimmed) && !/^(REEMPLAZAR|TU_|CAMBIAR|VOICE_ID)/i.test(trimmed);
}

/**
 * Construye los perfiles con la voz y parámetros efectivos desde Supabase (/admin)
 * para que cualquier cambio en personalidad, stability, similarity, style, speed o
 * speaker boost surta efecto de inmediato también en los diálogos de dos locutores.
 */
export function dialogueLocutors(hosts: Host[] = []): DialogueLocutor[] {
  return (Object.keys(PROFILES) as DialogueLocutorId[]).map((id) => {
    const profile = PROFILES[id];
    const host = hosts.find((item) => item.id === profile.hostId);
    const hostVoice = (host?.elevenlabs_voice_id ?? "").trim();
    const envVoice = envVoiceId(id);
    const voiceId = isUsableVoiceId(hostVoice)
      ? hostVoice
      : isUsableVoiceId(envVoice)
        ? envVoice
        : hostVoice || envVoice;
    const vs = host?.voice_settings;
    return {
      id,
      name: profile.name,
      gender: profile.gender,
      voiceId,
      stability: vs?.stability ?? DIALOGUE_VOICE_SETTINGS.stability,
      similarityBoost: vs?.similarity_boost ?? DIALOGUE_VOICE_SETTINGS.similarityBoost,
      style: vs?.style_exaggeration ?? DIALOGUE_VOICE_SETTINGS.style,
      speed: vs?.speed ?? DIALOGUE_VOICE_SETTINGS.speed,
      useSpeakerBoost: vs?.use_speaker_boost ?? DIALOGUE_VOICE_SETTINGS.useSpeakerBoost,
      voiceConfigured: isUsableVoiceId(voiceId),
      personality: host?.personality_prompt?.trim()
        ? host.personality_prompt.trim().slice(0, 420)
        : profile.personality,
    };
  });
}

export function locutorsFor(
  ids: DialogueLocutorId[],
  hosts: Host[] = [],
): DialogueLocutor[] {
  const all = dialogueLocutors(hosts);
  return ids
    .map((id) => all.find((locutor) => locutor.id === id))
    .filter((locutor): locutor is DialogueLocutor => Boolean(locutor));
}

export type DialogueStatus = {
  openai: boolean;
  localLlm: boolean;
  elevenlabs: boolean;
  locutors: DialogueLocutor[];
  missing: string[];
};

export function dialogueStatus(hosts: Host[] = []): DialogueStatus {
  const locutors = dialogueLocutors(hosts);
  const openai = Boolean(process.env.OPENAI_API_KEY?.trim());
  const localLlm = Boolean(process.env.LOCAL_LLM_URL?.trim());
  const elevenlabs = Boolean(process.env.ELEVENLABS_API_KEY?.trim());
  const missing: string[] = [];

  if (!openai && !localLlm) missing.push("OPENAI_API_KEY");
  if (!elevenlabs) missing.push("ELEVENLABS_API_KEY");
  if (!locutors[0]?.voiceConfigured) missing.push("VOICE_ID_LOCUTOR_1");
  if (!locutors[1]?.voiceConfigured) missing.push("VOICE_ID_LOCUTOR_2");

  return { openai, localLlm, elevenlabs, locutors, missing };
}
