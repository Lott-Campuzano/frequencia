/**
 * Generación de texto e historias vía OpenAI (con degradación elegante a modo demo).
 *
 * Incluye:
 * - `generateMonologueText`: intervenciones individuales de locutor (25–35 s).
 * - `generateLocutorBiography`: redacción con OpenAI de biografías profundas para
 *   `Nosotros` y para nuevos locutores creados en `/admin → Locutores`.
 */
import { withResilience } from "./resilience";
import { sanitizePlainText } from "./sanitize";

const DEFAULT_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

export async function generateMonologueText(
  system: string,
  user: string,
  fallback: string,
): Promise<{ text: string; mode: "live" | "demo" }> {
  const apiKey = (process.env.OPENAI_API_KEY ?? "").trim();
  if (!apiKey) return { text: fallback, mode: "demo" };

  const result = await withResilience<{ text: string; mode: "live" | "demo" }>({
    service: "openai-monologue",
    timeoutMs: 14_000,
    operation: async () => {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: DEFAULT_MODEL,
          temperature: 0.85,
          max_tokens: 360,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const raw = json.choices?.[0]?.message?.content?.trim();
      if (!raw) throw new Error("Respuesta vacía de OpenAI");
      return { text: sanitizePlainText(raw, 950), mode: "live" };
    },
    fallback: () => ({ text: fallback, mode: "demo" }),
  });

  return result.value;
}

export type GeneratedBiography = {
  bio_short: string;
  bio_long: string;
  story_origin: string;
  story_turning_point: string;
  story_radio_birth: string;
  story_shared_memory: string;
  story_dreams: string;
  mode: "live" | "demo";
};

/**
 * Redacta con OpenAI una biografía profunda, carismática y con identidad propia
 * para la página `Nosotros` o para un nuevo locutor invitado/permanente.
 */
export async function generateLocutorBiography(input: {
  name: string;
  fullName: string;
  career: string;
  hometown: string;
  genreFocus: string;
  personality: string;
  gender: "m" | "f" | "n";
}): Promise<GeneratedBiography> {
  const apiKey = (process.env.OPENAI_API_KEY ?? "").trim();
  const fallback: GeneratedBiography = {
    bio_short: `${input.fullName || input.name} transmite en llamada desde ${input.hometown || "casa"} llevando ${input.genreFocus} con conversación cercana y familiar.`,
    bio_long: `${input.fullName || input.name} (${input.name}) se conecta a la llamada de La Freqüencia desde ${input.hometown || "su casa"} compartiendo ${input.genreFocus}. Estudia o se dedica a ${input.career || "proyectos creativos y comunitarios"} y aporta su voz auténtica a la estación.`,
    story_origin: `Creció en ${input.hometown || "una comunidad donde la música siempre acompañaba el día a día"}, rodeado de historias locales y curiosidad constante.`,
    story_turning_point: `Una experiencia cercana resolviendo un reto real en su entorno lo impulsó a elegir ${input.career || "su camino profesional"} para ayudar a más personas.`,
    story_radio_birth: `Se sumó al proyecto al descubrir la naturalidad de conversar por llamada desde casa con amigos mientras comparten talento independiente.`,
    story_shared_memory: `Recuerda con cariño las primeras transmisiones improvisadas por llamada en las que, entre fallas de internet y risas, descubrieron que la estación ya tenía alma propia.`,
    story_dreams: `Sueña con impulsar el talento independiente mexicano y construir proyectos creativos y accesibles junto a la comunidad de La Freqüencia.`,
    mode: "demo",
  };

  if (!apiKey) return fallback;

  const result = await withResilience<GeneratedBiography>({
    service: "openai-biography",
    timeoutMs: 18_000,
    operation: async () => {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: DEFAULT_MODEL,
          temperature: 0.8,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "Eres editor literario de La Freqüencia, una radio independiente conducida por amigos conectados por videollamada/audiollamada desde sus casas (NO existe cabina física). Redacta biografías profundas, cálidas, carismáticas y 100 % familiares en español mexicano. Devuelve exclusivamente un JSON con las llaves: bio_short, bio_long, story_origin, story_turning_point, story_radio_birth, story_shared_memory, story_dreams.",
            },
            {
              role: "user",
              content: JSON.stringify(input),
            },
          ],
        }),
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const parsed = JSON.parse(json.choices?.[0]?.message?.content ?? "{}") as Partial<GeneratedBiography>;
      return {
        bio_short: sanitizePlainText(parsed.bio_short || fallback.bio_short, 550),
        bio_long: sanitizePlainText(parsed.bio_long || fallback.bio_long, 4000),
        story_origin: sanitizePlainText(parsed.story_origin || fallback.story_origin, 1500),
        story_turning_point: sanitizePlainText(parsed.story_turning_point || fallback.story_turning_point, 1500),
        story_radio_birth: sanitizePlainText(parsed.story_radio_birth || fallback.story_radio_birth, 1500),
        story_shared_memory: sanitizePlainText(parsed.story_shared_memory || fallback.story_shared_memory, 1500),
        story_dreams: sanitizePlainText(parsed.story_dreams || fallback.story_dreams, 1500),
        mode: "live",
      };
    },
    fallback: () => fallback,
  });

  return result.value;
}
