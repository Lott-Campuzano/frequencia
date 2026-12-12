/**
 * Conexión de servidor con Supabase y detección automática del modo de datos (`supabase` | `local`).
 *
 * Por qué existe este módulo separado de `supabase-browser.ts`:
 * - Mantiene `SUPABASE_SERVICE_ROLE_KEY` estrictamente del lado del servidor (API routes
 *   y Server Components), donde se valida cada operación con Zod, cookie de admin y rate limit.
 * - Desactiva `persistSession` y `autoRefreshToken` porque el servidor no mantiene sesiones
 *   de usuario de Supabase Auth, evitando timers o fugas de estado en funciones serverless.
 * - Reutiliza un único cliente en memoria (`cached`) para aprovechar el pool HTTP interno.
 *
 * Cuándo se usa:
 * - En `src/lib/repo.ts`, `src/lib/storage.ts` y `/api/health` (`connectorStatus()`).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cached: SupabaseClient | null = null;

/**
 * Lee la URL de Supabase desde el entorno del servidor (acepta tanto
 * SUPABASE_URL como NEXT_PUBLIC_SUPABASE_URL para evitar errores de config).
 */
export function supabaseUrl(): string | null {
  const raw = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function supabaseConfigured(): boolean {
  return Boolean(supabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

/**
 * Cliente de servidor para API routes y Server Components.
 * Usa service_role únicamente en el servidor; jamás se importa en el navegador.
 */
export function serverSupabase(): SupabaseClient | null {
  if (!supabaseConfigured()) return null;
  if (cached) return cached;
  cached = createClient(
    supabaseUrl() as string,
    (process.env.SUPABASE_SERVICE_ROLE_KEY as string).trim(),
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

/**
 * Resumen seguro del estado de los conectores (sin exponer secretos).
 * Útil para /api/health y el diagnóstico del panel /admin.
 */
export function connectorStatus() {
  return {
    supabaseServer: supabaseConfigured(),
    supabaseBrowser: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
    ),
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    localLlm: Boolean(process.env.LOCAL_LLM_URL?.trim()),
    elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
    resend: Boolean(process.env.RESEND_API_KEY?.trim() && process.env.SUBMISSIONS_EMAIL?.trim()),
  };
}
