import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cached: SupabaseClient | null = null;

export function supabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Cliente de servidor. Usa la service role SOLO en route handlers / server
 * components. Nunca se importa desde un componente cliente.
 */
export function serverSupabase(): SupabaseClient | null {
  if (!supabaseConfigured()) return null;
  if (cached) return cached;
  cached = createClient(
    process.env.SUPABASE_URL as string,
    process.env.SUPABASE_SERVICE_ROLE_KEY as string,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { "x-application-name": "frequencia" } },
    },
  );
  return cached;
}

export function dataMode(): "supabase" | "local" {
  return supabaseConfigured() ? "supabase" : "local";
}
