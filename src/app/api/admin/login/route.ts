import { adminConfigured, adminCookieName, cookieOptions, createToken, loginAllowed, resetLoginAttempts, verifyPassword } from "@/lib/auth";
import { bad, clientIp, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!adminConfigured()) {
    return bad("Configura ADMIN_PASSWORD (mínimo 8 caracteres) para usar el panel.", 503);
  }

  const ip = clientIp(request);
  const limit = loginAllowed(ip);
  if (!limit.ok) {
    return json(
      { error: "Demasiados intentos. Espera antes de volver a intentar." },
      429,
      { "retry-after": String(limit.retryAfter) },
    );
  }

  let body: { password?: string };
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  if (!body.password || typeof body.password !== "string" || !verifyPassword(body.password)) {
    return bad("Contraseña incorrecta.", 401);
  }

  resetLoginAttempts(ip);
  const { token, maxAge } = createToken();
  await logAudit(request, "login", "admin");
  const response = json({ ok: true });
  response.cookies.set(adminCookieName(), token, cookieOptions(maxAge));
  return response;
}
