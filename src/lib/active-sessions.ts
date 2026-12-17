/**
 * Control estricto de sesiones activas de oyentes y depuración anti sesiones fantasma (v3.1.0).
 *
 * Regla operativa (Sección 3.2):
 * - La música corre 24/7 según el bloque del locutor activo.
 * - Solo cuando existe al menos **1 sesión activa de oyente** se generan, disparan o
 *   reproducen cortinas, transiciones e intervenciones de locutores.
 * - Si no hay sesiones activas, la generación de voz/guiones permanece **en pausa**
 *   para ahorrar recursos de OpenAI, ElevenLabs y ancho de banda.
 * - Para impedir "sesiones fantasma", toda sesión sin latido (`heartbeat`) reciente
 *   (> `ACTIVE_SESSION_TTL_MS` = 45 s) o marcada como `ended` (vía `sendBeacon` al
 *   cerrar pestaña/navegador) deja de contar de inmediato y se depura.
 */
import { mutateDB, readDB } from "./local-store";
import { serverSupabase } from "./supabase";
import type { ActiveSessionStatus, ListeningSession } from "./types";

/** Ventana máxima sin latido antes de considerar desconectada una sesión (45 s). */
export const ACTIVE_SESSION_TTL_MS = 45_000;
/** Ventana de purga física para filas expiradas/fantasma (3 minutos). */
export const GHOST_PURGE_TTL_MS = 3 * 60_000;

type MemSession = {
  lastSeenMs: number;
  state: string;
};

const globalPresence = globalThis as unknown as {
  __fqActiveSessions?: Map<string, MemSession>;
};

function memMap(): Map<string, MemSession> {
  if (!globalPresence.__fqActiveSessions) {
    globalPresence.__fqActiveSessions = new Map();
  }
  return globalPresence.__fqActiveSessions;
}

function pruneMem(now = Date.now()): void {
  const map = memMap();
  for (const [id, entry] of map) {
    if (entry.state === "ended" || now - entry.lastSeenMs > ACTIVE_SESSION_TTL_MS) {
      map.delete(id);
    }
  }
  // Tope defensivo contra abuso de memoria bajo DDoS
  if (map.size > 5000) {
    const oldest = [...map.entries()].sort((a, b) => a[1].lastSeenMs - b[1].lastSeenMs);
    for (const [id] of oldest.slice(0, map.size - 3500)) {
      map.delete(id);
    }
  }
}

/** Registra o renueva una sesión activa de oyente (reemplaza latidos anteriores). */
export async function registerActiveSession(session: ListeningSession): Promise<void> {
  const now = Date.now();
  const map = memMap();
  if (session.state === "ended") {
    map.delete(session.session_id);
  } else {
    map.set(session.session_id, { lastSeenMs: now, state: session.state });
  }
  pruneMem(now);

  const client = serverSupabase();
  if (!client) {
    await mutateDB((db) => {
      db.listening_sessions = db.listening_sessions.filter(
        (s) =>
          s.session_id !== session.session_id &&
          s.state !== "ended" &&
          now - new Date(s.last_heartbeat).getTime() <= GHOST_PURGE_TTL_MS,
      );
      if (session.state !== "ended") {
        db.listening_sessions.push(session);
      }
    });
    return;
  }

  if (session.state === "ended") {
    await client.from("listening_sessions").delete().eq("session_id", session.session_id);
    return;
  }

  await client.from("listening_sessions").upsert(session, { onConflict: "session_id" });
}

/** Cierra inmediatamente una sesión al desconectarse/cerrar el navegador (`sendBeacon`). */
export async function closeActiveSession(sessionId: string): Promise<void> {
  if (!sessionId) return;
  memMap().delete(sessionId);

  const client = serverSupabase();
  if (!client) {
    await mutateDB((db) => {
      db.listening_sessions = db.listening_sessions.filter((s) => s.session_id !== sessionId);
    });
    return;
  }

  await client.from("listening_sessions").delete().eq("session_id", sessionId);
}

/** Purga sesiones fantasma inactivas o cerradas en memoria y almacenamiento. */
export async function purgeGhostSessions(now = Date.now()): Promise<number> {
  pruneMem(now);
  const cutoffIso = new Date(now - GHOST_PURGE_TTL_MS).toISOString();

  const client = serverSupabase();
  if (!client) {
    let removed = 0;
    await mutateDB((db) => {
      const before = db.listening_sessions.length;
      db.listening_sessions = db.listening_sessions.filter(
        (s) =>
          s.state !== "ended" &&
          new Date(s.last_heartbeat).getTime() >= now - GHOST_PURGE_TTL_MS,
      );
      removed = before - db.listening_sessions.length;
    });
    return removed;
  }

  const { data } = await client
    .from("listening_sessions")
    .delete()
    .or(`last_heartbeat.lt.${cutoffIso},state.eq.ended`)
    .select("session_id");
  return (data ?? []).length;
}

/**
 * Consulta cuántas sesiones activas reales existen dentro de la ventana `ACTIVE_SESSION_TTL_MS`.
 * Si `activeListeners === 0`, la estación entra en pausa de generación de intervenciones.
 */
export async function getActiveSessionStatus(now = Date.now()): Promise<ActiveSessionStatus> {
  pruneMem(now);
  const memCount = memMap().size;
  const cutoffIso = new Date(now - ACTIVE_SESSION_TTL_MS).toISOString();

  let dbCount = 0;
  const client = serverSupabase();
  if (!client) {
    dbCount = await readDB((db) =>
      db.listening_sessions.filter(
        (s) =>
          s.state !== "ended" &&
          now - new Date(s.last_heartbeat).getTime() <= ACTIVE_SESSION_TTL_MS,
      ).length,
    );
  } else {
    try {
      const { count } = await client
        .from("listening_sessions")
        .select("session_id", { count: "exact", head: true })
        .neq("state", "ended")
        .gte("last_heartbeat", cutoffIso);
      dbCount = count ?? 0;
    } catch {
      dbCount = memCount;
    }
  }

  const activeListeners = Math.max(memCount, dbCount);
  return {
    activeListeners,
    hasActiveListeners: activeListeners > 0,
    stationPaused: activeListeners === 0,
    sessionTtlSec: Math.round(ACTIVE_SESSION_TTL_MS / 1000),
    checkedAt: new Date(now).toISOString(),
  };
}

/** Limpia el caché en memoria (exclusivamente para pruebas unitarias). */
export function resetActiveSessionsForTest(): void {
  memMap().clear();
}
