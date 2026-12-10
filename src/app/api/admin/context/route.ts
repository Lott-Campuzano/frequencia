import { guardAdmin, json } from "@/lib/api";
import { refreshLocalContext } from "@/lib/local-context";
import { getLatestContext } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  return json({ context: await getLatestContext() });
}

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const result = await refreshLocalContext();
  return json(result);
}
