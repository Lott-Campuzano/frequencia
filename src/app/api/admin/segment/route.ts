import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { segmentSchema, zodMessage } from "@/lib/schemas";
import { generateSegment } from "@/lib/segment";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: unknown = {};
  try {
    body = await readJson(request);
  } catch {
    body = {};
  }

  const parsed = segmentSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  try {
    const result = await generateSegment({ ...parsed.data, bypassSessionCheck: true });
    await logAudit(request, "generate", "voice_segment", result.id, `${result.locutor} (${result.mode})`);
    return json(result);
  } catch (error) {
    return bad(error instanceof Error ? error.message : "No se pudo generar el segmento.", 500);
  }
}
