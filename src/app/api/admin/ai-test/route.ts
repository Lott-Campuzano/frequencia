import { guardAdmin, json } from "@/lib/api";
import { activeElevenLabsModel, requestElevenLabsMp3 } from "@/lib/elevenlabs";
import { buildDialogueLocutors, isUsableVoiceId } from "@/lib/locutors";
import { listLocutores, listSongs } from "@/lib/repo";
import { storeVoiceAudioDetailed } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const [locutores, songs] = await Promise.all([listLocutores(true), listSongs(false)]);
  const openaiKey = (process.env.OPENAI_API_KEY ?? "").trim();
  const elevenKey = (process.env.ELEVENLABS_API_KEY ?? "").trim();

  let openaiOk = false;
  let openaiDetail = "Sin OPENAI_API_KEY";
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          max_tokens: 24,
          messages: [{ role: "user", content: "Di solamente: Señal en llamada lista." }],
        }),
      });
      openaiOk = res.ok;
      openaiDetail = res.ok ? "OpenAI respondió correctamente." : `HTTP ${res.status}`;
    } catch (err) {
      openaiDetail = err instanceof Error ? err.message : "Error de red";
    }
  }

  const built = buildDialogueLocutors(locutores);
  const voiceChecks = await Promise.all(
    built.slice(0, 4).map(async (loc) => {
      if (!elevenKey || !isUsableVoiceId(loc.voiceId)) {
        return {
          locutorId: loc.locutorId,
          name: loc.name,
          ok: false,
          detail: "Falta ELEVENLABS_API_KEY o Voice ID.",
          audioUrl: null as string | null,
        };
      }
      const tts = await requestElevenLabsMp3({
        apiKey: elevenKey,
        voiceId: loc.voiceId,
        modelId: activeElevenLabsModel(),
        text: `Hola, aquí ${loc.name} probando micrófono desde casa en La Freqüencia.`,
        stability: loc.voiceSettings.stability,
        similarityBoost: loc.voiceSettings.similarity_boost,
        style: loc.voiceSettings.style_exaggeration,
        speed: loc.voiceSettings.speed,
        useSpeakerBoost: loc.voiceSettings.use_speaker_boost,
      });
      if (!tts.bytes) {
        return {
          locutorId: loc.locutorId,
          name: loc.name,
          ok: false,
          detail: tts.error ?? "Sin audio de ElevenLabs.",
          audioUrl: null,
        };
      }
      const stored = await storeVoiceAudioDetailed(tts.bytes);
      return {
        locutorId: loc.locutorId,
        name: loc.name,
        ok: Boolean(stored.url),
        detail: stored.url ? "Síntesis y Storage OK." : stored.error ?? "No se pudo subir.",
        audioUrl: stored.url,
      };
    }),
  );

  return json({
    openai: { ok: openaiOk, detail: openaiDetail },
    elevenlabs: {
      configured: Boolean(elevenKey),
      model: activeElevenLabsModel(),
      voices: voiceChecks,
    },
    catalogSongs: songs.length,
  });
}
