import type {
  DialogueLocutor,
  DialogueLocutorId,
  Host,
  HostId,
} from "./types";

/**
 * Los cuatro locutores sintéticos de La Frequencia también existen como voces
 * dinámicas. Cada host del panel tiene su equivalente en el sistema de diálogo.
 *
 * `VOICE_ID_LOCUTOR_1` y `VOICE_ID_LOCUTOR_2` son las obligatorias. Las voces 3
 * y 4 son opcionales: si faltan, se reutiliza el Voice ID del host en Supabase.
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
  hostId: HostId;
  personality: string;
};

const PROFILES: Record<DialogueLocutorId, LocutorProfile> = {
  locutor_1: {
    name: "Xander",
    hostId: "xander",
    personality:
      "Veintitantos, desmadroso, llega tarde y se ríe de sus propios errores. Habla rápido, interrumpe y exagera. Es el que empieza las anécdotas y el que se quiebra de risa primero. Quiere mucho a Sari aunque la traiga de bajada.",
  },
  locutor_2: {
    name: "Sari",
    hostId: "sari",
    personality:
      "Veintitantos, la más ordenada del grupo pero igual de payasa. Tiene carrilla seca, se ríe feo y le encanta corregir a Xander. Cuenta las anécdotas con lujo de detalle hasta que ella misma se pierde y se ríe.",
  },
  locutor_3: {
    name: "Jai",
    hostId: "jai",
    personality:
      "Veintitantos, friki y obsesivo con los datos. Mete referencias de videojuegos, anime y cine. Cuando se emociona habla encimado y se ríe con una risa nerviosa muy contagiosa.",
  },
  locutor_4: {
    name: "Bry",
    hostId: "bry",
    personality:
      "Veintitantos, directo y sin filtro. Le gustan las plantas y los animales y todo lo compara con la biología. Tiene una risa grave y explosiva que aparece cuando menos se espera.",
  },
};

/** Ajustes fijos pedidos para las voces: máxima expresividad y risas. */
export const DIALOGUE_VOICE_SETTINGS = {
  stability: 0.35,
  similarityBoost: 0.75,
  style: 0.6,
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
 * Construye los perfiles con la voz efectiva: prioriza el Voice ID real
 * guardado en Supabase (/admin) para que los cambios en el panel surtan efecto
 * al instante y ningún placeholder en variables de entorno los sobreescriba;
 * si no hay voz en DB, usa `VOICE_ID_LOCUTOR_1..4` del entorno.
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
    return {
      id,
      name: profile.name,
      voiceId,
      stability: host?.voice_settings.stability ?? DIALOGUE_VOICE_SETTINGS.stability,
      similarityBoost: DIALOGUE_VOICE_SETTINGS.similarityBoost,
      style: host?.voice_settings.style_exaggeration ?? DIALOGUE_VOICE_SETTINGS.style,
      voiceConfigured: isUsableVoiceId(voiceId),
      personality: profile.personality,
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
