import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "./auth";

export function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return NextResponse.json(data, {
    status,
    headers: { "cache-control": "no-store", ...headers },
  });
}

export function bad(message: string, status = 400, extra?: Record<string, unknown>) {
  return json({ error: message, ...extra }, status);
}

export async function guardAdmin(request: Request): Promise<Response | null> {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);
  if (!(await isAdmin())) return bad("No autorizado.", 401);
  return null;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

export async function readJson<T>(request: Request): Promise<T> {
  const text = await request.text();
  if (text.length > 200_000) throw new Error("Cuerpo demasiado grande.");
  return JSON.parse(text) as T;
}
