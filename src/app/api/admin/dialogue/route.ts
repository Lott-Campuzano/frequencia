import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { generateDialogue } from "@/lib/dialogue";
import { dialogueStatus } from "@/lib/locutors";
import { listLocutores } from "@/lib/repo";
import { dialogueRequestSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const locutores = await listLocutores(true);
  return json(dialogueStatus(locutores));
}

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: unknown = {};
  try {
    body = await readJson(request);
  } catch {
    body = {};
  }

  const parsed = dialogueRequestSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  try {
    const result = await generateDialogue({ ...parsed.data, bypassSessionCheck: true });
    await logAudit(
      request,
      "generate",
      "dialogue",
      result.id,
      `${result.tipo_bloque} (${result.mode})`,
    );
    return json(result);
  } catch (error) {
    return bad(error instanceof Error ? error.message : "No se pudo generar el diálogo.", 500);
  }
}
