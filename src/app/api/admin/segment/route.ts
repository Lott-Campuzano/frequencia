import { bad, guardAdmin, json } from "@/lib/api";
import { generateSegment, MissingBioError } from "@/lib/segment";
import { isHostId } from "@/lib/radio";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const url = new URL(request.url);
  const hostParam = url.searchParams.get("host") ?? "";
  const hostId = isHostId(hostParam) ? hostParam : undefined;

  try {
    const segment = await generateSegment({ hostId });
    return json(segment);
  } catch (error) {
    if (error instanceof MissingBioError) {
      return json({ error: error.message, code: "MISSING_BIO" }, 409);
    }
    return bad(error instanceof Error ? error.message : "No se pudo generar.", 500);
  }
}
