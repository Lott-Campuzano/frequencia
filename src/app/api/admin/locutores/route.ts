import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { createLocutor, listLocutores } from "@/lib/repo";
import { locutorCreateSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const locutores = await listLocutores(true);
  return json({ locutores });
}

/**
 * Crea un nuevo locutor (temporal o permanente) con todos los atributos de los
 * locutores principales: historia, personalidad, voz, foto y distintivo.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = locutorCreateSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  try {
    const created = await createLocutor(parsed.data);
    await logAudit(
      request,
      "create",
      "locutor",
      created.id,
      `${created.name} (${created.is_permanent ? "permanente" : "temporal"})`,
    );
    return json(created, 201);
  } catch (err) {
    return bad(err instanceof Error ? err.message : "No se pudo crear el locutor.", 400);
  }
}
