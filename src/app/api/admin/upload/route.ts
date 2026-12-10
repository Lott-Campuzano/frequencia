import { bad, guardAdmin, json } from "@/lib/api";
import { storeSongAudio } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return bad("Se esperaba multipart/form-data.");
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return bad("Falta el archivo de audio.");

  const result = await storeSongAudio(file);
  if ("error" in result) return bad(result.error);
  return json(result, 201);
}
