import { generateLocutorBiography } from "@/lib/ai";
import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { sanitizePlainText } from "@/lib/sanitize";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * Redacta o expande con OpenAI la historia completa de un locutor para `Nosotros`
 * (origen, vocación, nacimiento de la radio en llamada, recuerdo compartido y sueños).
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: {
    name?: string;
    fullName?: string;
    career?: string;
    hometown?: string;
    genreFocus?: string;
    personality?: string;
    gender?: "m" | "f" | "n";
  };
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const name = sanitizePlainText(body.name ?? "", 80);
  if (!name) return bad("Falta el nombre del locutor.");

  const bio = await generateLocutorBiography({
    name,
    fullName: sanitizePlainText(body.fullName ?? name, 120),
    career: sanitizePlainText(body.career ?? "", 140),
    hometown: sanitizePlainText(body.hometown ?? "", 140),
    genreFocus: sanitizePlainText(body.genreFocus ?? "Música independiente", 200),
    personality: sanitizePlainText(body.personality ?? "", 1000),
    gender: body.gender === "f" || body.gender === "n" ? body.gender : "m",
  });

  return json(bio);
}
