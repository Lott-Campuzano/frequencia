/**
 * Capa de desacoplamiento, circuit breakers, timeouts y degradación elegante.
 *
 * Por qué existe:
 * - Si un módulo o servicio externo (OpenAI, ElevenLabs, RSS, Open-Meteo,
 *   moderación externa o Supabase temporal) falla o excede su tiempo límite,
 *   la radio principal y la reproducción de música siguen operando sin tumbar
 *   el sitio ni congelar el navegador.
 *
 * Cómo funciona:
 * - Cada dependencia externa mantiene un estado independiente (`closed` → `open`
 *   tras `failureThreshold` fallos consecutivos → `half-open` tras `cooldownMs`).
 * - Cuando un circuito está abierto, las llamadas devuelven el `fallback` en <1 ms
 *   en lugar de acumular sockets bloqueados.
 */

export type CircuitState = "closed" | "open" | "half-open";

export type CircuitSnapshot = {
  service: string;
  state: CircuitState;
  failures: number;
  openedUntil: number | null;
  lastError: string | null;
};

type CircuitEntry = {
  failures: number;
  openedUntil: number | null;
  lastError: string | null;
};

const circuits = new Map<string, CircuitEntry>();

const DEFAULT_FAILURE_THRESHOLD = 3;
const DEFAULT_COOLDOWN_MS = 45_000;

export function getCircuitSnapshot(service: string): CircuitSnapshot {
  const entry = circuits.get(service);
  const now = Date.now();
  if (!entry) {
    return { service, state: "closed", failures: 0, openedUntil: null, lastError: null };
  }
  if (entry.openedUntil && entry.openedUntil > now) {
    return {
      service,
      state: "open",
      failures: entry.failures,
      openedUntil: entry.openedUntil,
      lastError: entry.lastError,
    };
  }
  return {
    service,
    state: entry.openedUntil ? "half-open" : "closed",
    failures: entry.failures,
    openedUntil: entry.openedUntil,
    lastError: entry.lastError,
  };
}

export function listCircuitSnapshots(): CircuitSnapshot[] {
  return [...circuits.keys()].map((service) => getCircuitSnapshot(service));
}

export function resetCircuit(service: string): void {
  circuits.delete(service);
}

export function recordSuccess(service: string): void {
  circuits.delete(service);
}

export function recordFailure(
  service: string,
  error: unknown,
  failureThreshold = DEFAULT_FAILURE_THRESHOLD,
  cooldownMs = DEFAULT_COOLDOWN_MS,
): void {
  const current = circuits.get(service) ?? { failures: 0, openedUntil: null, lastError: null };
  current.failures += 1;
  current.lastError = error instanceof Error ? error.message.slice(0, 160) : String(error).slice(0, 160);
  if (current.failures >= failureThreshold) {
    current.openedUntil = Date.now() + cooldownMs;
  }
  circuits.set(service, current);
}

/**
 * Envuelve una promesa con timeout duro para evitar peticiones colgadas.
 */
export async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout (${timeoutMs}ms) en ${label}`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Ejecuta una operación desacoplada con circuit breaker, timeout y fallback seguro.
 */
export async function withResilience<T>(options: {
  service: string;
  timeoutMs?: number;
  failureThreshold?: number;
  cooldownMs?: number;
  operation: () => Promise<T>;
  fallback: (reason: string) => T | Promise<T>;
}): Promise<{ value: T; degraded: boolean; reason: string | null }> {
  const {
    service,
    timeoutMs = 8000,
    failureThreshold = DEFAULT_FAILURE_THRESHOLD,
    cooldownMs = DEFAULT_COOLDOWN_MS,
    operation,
    fallback,
  } = options;

  const snap = getCircuitSnapshot(service);
  if (snap.state === "open") {
    const reason = `Circuito abierto para ${service} (${snap.lastError ?? "degradación preventiva"}).`;
    return { value: await fallback(reason), degraded: true, reason };
  }

  try {
    const value = await withTimeout(operation(), timeoutMs, service);
    recordSuccess(service);
    return { value, degraded: false, reason: null };
  } catch (err) {
    recordFailure(service, err, failureThreshold, cooldownMs);
    const reason = err instanceof Error ? err.message : `Fallo en ${service}`;
    return { value: await fallback(reason), degraded: true, reason };
  }
}
