import { guardAdmin, json } from "@/lib/api";
import { getAdminData } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const data = await getAdminData();
  return json(data);
}
