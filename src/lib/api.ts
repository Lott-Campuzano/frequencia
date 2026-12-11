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
  const raw = forwarded
    ? forwarded.split(",")[0].trim()
    : (request.headers.get("x-real-ip") ?? "local");
  // No confiamos en un header arbitrariamente largo ni con caracteres raros.
  return raw.slice(0, 64).replace(/[^0-9a-fA-F:.\-]/g, "") || "local";
}

export async function readJson<T>(request: Request): Promise<T> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > 200_000) {
    throw new Error("Cuerpo demasiado grande.");
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType && !contentType.toLowerCase().includes("application/json")) {
    throw new Error("Se esperaba application/json.");
  }
  const text = await request.text();
  if (!text.trim()) throw new Error("Cuerpo vacío.");
  if (text.length > 200_000) throw new Error("Cuerpo demasiado grande.");
  return JSON.parse(text) as T;
}

export function tooMany(retryAfter: number) {
  return json(
    { error: "Demasiadas peticiones. Espera un momento." },
    429,
    { "retry-after": String(retryAfter) },
  );
}
