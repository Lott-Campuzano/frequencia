/**
 * Perfiles dinámicos de locutores para diálogos y generación de voz (v3.0.0).
 *
 * Soporta tanto a los 4 locutores fundadores (Xander, Sari, Jai, Bry) como a
 * cualquier locutor invitado (temporal o permanente) creado desde `/admin`.
 */
import type {
  DialogueLocutor,
  DialogueLocutorId,
  Locutor,
  LocutorId,
} from "./types";

const CORE_DIALOGUE_MAP: Record<string, DialogueLocutorId> = {
  xander: "locutor_1",
  sari: "locutor_2",
  jai: "locutor_3",
  bry: "locutor_4",
};

const CORE_ENV_KEYS: Record<string, string> = {
  locutor_1: "VOICE_ID_LOCUTOR_1",
  locutor_2: "VOICE_ID_LOCUTOR_2",
  locutor_3: "VOICE_ID_LOCUTOR_3",
  locutor_4: "VOICE_ID_LOCUTOR_4",
};

export const DIALOGUE_VOICE_SETTINGS = {
  stability: 0.55,
  similarity_boost: 0.75,
  style_exaggeration: 0.12,
  speed: 1.0,
  use_speaker_boost: true,
} as const;

export function dialogueIdForLocutor(locutorId: LocutorId): DialogueLocutorId {
  return CORE_DIALOGUE_MAP[locutorId] ?? locutorId;
}

export function locutorIdFromDialogueId(dialogueId: DialogueLocutorId): LocutorId {
  for (const [locutorId, dId] of Object.entries(CORE_DIALOGUE_MAP)) {
    if (dId === dialogueId) return locutorId;
  }
  return dialogueId;
}

export function isUsableVoiceId(value: string | null | undefined): boolean {
  const trimmed = (value ?? "").trim();
  return Boolean(trimmed) && !/^(REEMPLAZAR|TU_|CAMBIAR|VOICE_ID)/i.test(trimmed);
}

/**
 * Construye los perfiles listos para el guionista y ElevenLabs a partir de los
 * locutores activos de la base de datos.
 */
export function buildDialogueLocutors(locutores: Locutor[]): DialogueLocutor[] {
  const active = locutores.filter((l) => l.is_active !== false);
  const source = active.length ? active : locutores;

  return source.map((locutor) => {
    const dId = dialogueIdForLocutor(locutor.id);
    const dbVoice = (locutor.elevenlabs_voice_id ?? "").trim();
    const envKey = CORE_ENV_KEYS[dId];
    const envVoice = envKey ? (process.env[envKey] ?? "").trim() : "";
    const voiceId = isUsableVoiceId(dbVoice)
      ? dbVoice
      : isUsableVoiceId(envVoice)
        ? envVoice
        : dbVoice || envVoice;

    return {
      id: dId,
      locutorId: locutor.id,
      name: locutor.name,
      gender: locutor.gender ?? (locutor.id === "sari" ? "f" : "m"),
      role: `${locutor.genre_focus} (${locutor.block_hours})`,
      personality: locutor.personality_prompt.trim().slice(0, 440),
      voiceId,
      voiceSettings: {
        stability: locutor.voice_settings?.stability ?? DIALOGUE_VOICE_SETTINGS.stability,
        style_exaggeration:
          locutor.voice_settings?.style_exaggeration ?? DIALOGUE_VOICE_SETTINGS.style_exaggeration,
        similarity_boost:
          locutor.voice_settings?.similarity_boost ?? DIALOGUE_VOICE_SETTINGS.similarity_boost,
        speed: locutor.voice_settings?.speed ?? DIALOGUE_VOICE_SETTINGS.speed,
        use_speaker_boost:
          locutor.voice_settings?.use_speaker_boost ?? DIALOGUE_VOICE_SETTINGS.use_speaker_boost,
      },
    };
  });
}

export function selectDialogueLocutors(
  ids: DialogueLocutorId[],
  locutores: Locutor[],
): DialogueLocutor[] {
  const all = buildDialogueLocutors(locutores);
  return ids
    .map((id) => all.find((item) => item.id === id || item.locutorId === id))
    .filter((item): item is DialogueLocutor => Boolean(item));
}

export type DialogueStatus = {
  openai: boolean;
  localLlm: boolean;
  elevenlabs: boolean;
  locutors: Array<DialogueLocutor & { voiceConfigured: boolean }>;
  missing: string[];
};

export function dialogueStatus(locutores: Locutor[] = []): DialogueStatus {
  const built = buildDialogueLocutors(locutores).map((l) => ({
    ...l,
    voiceConfigured: isUsableVoiceId(l.voiceId),
  }));
  const openai = Boolean(process.env.OPENAI_API_KEY?.trim());
  const localLlm = Boolean(process.env.LOCAL_LLM_URL?.trim());
  const elevenlabs = Boolean(process.env.ELEVENLABS_API_KEY?.trim());
  const missing: string[] = [];

  if (!openai && !localLlm) missing.push("OPENAI_API_KEY");
  if (!elevenlabs) missing.push("ELEVENLABS_API_KEY");
  if (!built.some((l) => l.voiceConfigured)) missing.push("ELEVENLABS_VOICE_ID");

  return { openai, localLlm, elevenlabs, locutors: built, missing };
}
