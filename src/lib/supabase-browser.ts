"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

/**
 * Conector opcional para el navegador (clave pública anon / publishable).
 *
 * Todas las escrituras de formularios (dedicatorias, artistas, patrocinios)
 * pasan por los route handlers de Next.js (/api/messages, /api/submissions)
 * para aplicar rate limiting, honeypot y validación Zod en servidor.
 *
 * Este cliente queda listo para lecturas públicas o suscripciones Realtime
 * (por ejemplo, escuchar cambios en canciones o mensajes aprobados) cuando
 * configures NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.
 */
export function browserSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  if (browserClient) return browserClient;
  browserClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return browserClient;
}
