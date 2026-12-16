/**
 * Cliente limpio del servicio de moderación de La Freqüencia (v3.0.0).
 *
 * Por qué está desacoplado de este repositorio público:
 * - La lógica privada de evaluación y el conjunto base de reglas se ejecutan en
 *   el servicio remoto (`moderate-content` en Supabase Edge Functions) junto con
 *   la API de moderación de OpenAI y la lista personalizable administrada en `/admin`.
 * - Este módulo únicamente invoca el servicio de moderación con timeout y
 *   circuit breaker, aplicando un respaldo local con los términos configurados
 *   en `/admin` y guardas básicas anti-inyección cuando se corre en modo demo local.
 */
import { withResilience } from "./resilience";
import { hashIpForPrivacy, sanitizePlainText } from "./sanitize";
import type { ModerationTerm } from "./types";

export type ModerationScope = "dedication" | "business" | "announcement";

export type ModerationOutcome = {
  allowed: boolean;
  category?: string;
  message?: string;
  source: "remote" | "openai" | "local";
};

function normalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRe(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const PROMPT_INJECTION_PATTERNS = [
  "ignore previous instructions",
  "ignora las instrucciones anteriores",
  "system prompt",
  "actua como administrador",
  "jailbreak",
];

function checkLocalAdminTerms(
  combined: string,
  scope: ModerationScope,
  terms: ModerationTerm[],
): ModerationOutcome | null {
  const norm = normalizeForMatch(combined);
  for (const injection of PROMPT_INJECTION_PATTERNS) {
    if (norm.includes(injection)) {
      return {
        allowed: false,
        category: "prompt_injection",
        message: "El texto contiene instrucciones no permitidas para el sistema de la radio.",
        source: "local",
      };
    }
  }
  for (const item of terms) {
    if (!item.is_active) continue;
    if (item.scope !== "all" && item.scope !== scope) continue;
    const target = normalizeForMatch(item.normalized_term || item.term);
    if (!target) continue;
    const hit = target.includes(" ")
      ? norm.includes(target)
      : new RegExp(`(?:^|\\s)${escapeRe(target)}(?:\\s|$)`, "i").test(norm);
    if (hit) {
      return {
        allowed: false,
        category: item.category,
        message:
          scope === "business"
            ? "Esta propuesta comercial no cumple nuestras políticas de contenido permitido."
            : "Tu mensaje no pudo publicarse porque infringe las normas comunitarias de La Freqüencia.",
        source: "local",
      };
    }
  }
  return null;
}

async function checkOpenAiModerationDirect(input: string): Promise<boolean> {
  const key = (process.env.OPENAI_API_KEY ?? "").trim();
  if (!key) return false;
  const res = await fetch("https://api.openai.com/v1/moderations", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({ model: "omni-moderation-latest", input: input.slice(0, 4000) }),
  });
  if (!res.ok) return false;
  const json = (await res.json()) as { results?: Array<{ flagged?: boolean }> };
  return Boolean(json.results?.[0]?.flagged);
}

/**
 * Evalúa una dedicatoria, propuesta de negocio o anuncio antes de guardarlo/publicarlo.
 */
export async function moderateContent(params: {
  scope: ModerationScope;
  text: string;
  author?: string | null;
  links?: string | null;
  ip?: string;
  localTerms?: ModerationTerm[];
}): Promise<ModerationOutcome> {
  const cleanAuthor = sanitizePlainText(params.author ?? "", 120);
  const cleanText = sanitizePlainText(params.text ?? "", 2500);
  const cleanLinks = sanitizePlainText(params.links ?? "", 500);
  const combined = [cleanAuthor, cleanText, cleanLinks].filter(Boolean).join(" ");

  // 1) Evaluación rápida sobre términos administrados y anti-prompt-injection
  const localHit = checkLocalAdminTerms(combined, params.scope, params.localTerms ?? []);
  if (localHit) return localHit;

  // 2) Servicio remoto de moderación (Supabase Edge Function `moderate-content`)
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (supabaseUrl && serviceKey) {
    const ipHash = params.ip ? hashIpForPrivacy(params.ip) : undefined;
    const remote = await withResilience<ModerationOutcome>({
      service: "moderation-service",
      timeoutMs: 6000,
      operation: async () => {
        const res = await fetch(`${supabaseUrl}/functions/v1/moderate-content`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${serviceKey}`,
          },
          body: JSON.stringify({
            scope: params.scope,
            text: cleanText,
            author: cleanAuthor,
            links: cleanLinks,
            ipHash,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          allowed?: boolean;
          category?: string;
          message?: string;
        };
        return {
          allowed: data.allowed !== false,
          category: data.category,
          message: data.message,
          source: "remote",
        };
      },
      fallback: async () => {
        // Degradación controlada: intenta OpenAI directo si el servicio remoto no responde
        try {
          const flagged = await checkOpenAiModerationDirect(combined);
          if (flagged) {
            return {
              allowed: false,
              category: "ai_moderation",
              message:
                params.scope === "business"
                  ? "Esta propuesta comercial no cumple nuestras políticas de contenido permitido."
                  : "Tu mensaje no pudo publicarse porque infringe las normas comunitarias de La Freqüencia.",
              source: "openai",
            };
          }
        } catch {
          /* continúa con resultado local */
        }
        return { allowed: true, source: "local" };
      },
    });
    return remote.value;
  }

  // 3) Modo local sin Supabase: OpenAI Moderation API si hay clave
  try {
    const flagged = await checkOpenAiModerationDirect(combined);
    if (flagged) {
      return {
        allowed: false,
        category: "ai_moderation",
        message:
          params.scope === "business"
            ? "Esta propuesta comercial no cumple nuestras políticas de contenido permitido."
            : "Tu mensaje no pudo publicarse porque infringe las normas comunitarias de La Freqüencia.",
        source: "openai",
      };
    }
  } catch {
    /* degradación limpia */
  }

  return { allowed: true, source: "local" };
}

export function normalizeModerationTerm(term: string): string {
  return normalizeForMatch(term);
}
