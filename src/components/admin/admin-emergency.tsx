"use client";

import { useEffect, useState } from "react";
import { TactileButton, TactileSwitch } from "@/design-system/primitives";
import type { ActiveSessionStatus, EmergencyState, R2PoolStats } from "@/lib/types";
import { AdminSection, Field, Notice, adminFetch } from "./admin-ui";

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Panel operativo de Protocolos de Emergencia, Kill Switches y Cuota Cloudflare R2 (3 GB) +
 * Sesiones Activas (Secciones 3 y 8).
 */
export function AdminEmergency({
  emergency,
  reload,
}: {
  emergency: EmergencyState;
  reload: () => Promise<void>;
}) {
  const [banner, setBanner] = useState(emergency.emergency_banner ?? "");
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [r2Stats, setR2Stats] = useState<R2PoolStats | null>(null);
  const [sessions, setSessions] = useState<ActiveSessionStatus | null>(null);
  const [r2Busy, setR2Busy] = useState(false);
  const [r2Msg, setR2Msg] = useState<string | null>(null);

  async function loadR2Status() {
    try {
      const data = await adminFetch<{ r2: R2PoolStats; sessions: ActiveSessionStatus }>(
        "/api/admin/r2-cleanup",
      );
      setR2Stats(data.r2);
      setSessions(data.sessions);
    } catch {
      /* panel degradable */
    }
  }

  useEffect(() => {
    void loadR2Status();
  }, []);

  async function runR2Cleanup() {
    setR2Busy(true);
    setR2Msg(null);
    try {
      const res = await adminFetch<{
        cleanup: { expiredRemoved: number; quotaRemoved: number; freedBytes: number };
        ghostSessionsPurged: number;
        r2: R2PoolStats;
        sessions: ActiveSessionStatus;
      }>("/api/admin/r2-cleanup", { method: "POST" });
      setR2Stats(res.r2);
      setSessions(res.sessions);
      setR2Msg(
        `Depuración completada: ${res.cleanup.expiredRemoved} expirados TTL, ${res.cleanup.quotaRemoved} por cuota 3 GB (${formatMb(res.cleanup.freedBytes)} liberados) y ${res.ghostSessionsPurged} sesiones fantasma eliminadas.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo ejecutar la depuración R2.");
    } finally {
      setR2Busy(false);
    }
  }

  async function patch(update: Partial<EmergencyState>) {
    setBusy(true);
    setOk(null);
    setError(null);
    try {
      await adminFetch("/api/admin/emergency", {
        method: "PATCH",
        body: JSON.stringify(update),
      });
      setOk("Estado de emergencia actualizado inmediatamente.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el estado.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <AdminSection
        title="Protocolos de emergencia y Kill Switches"
        description="Controles de contención inmediata ante caída de APIs, picos DDoS o incidentes de contenido. La música continúa operando 24/7 incluso si se apagan módulos secundarios."
      >
        {ok ? <Notice tone="ok">{ok}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}

        <div className="mt-4 space-y-4">
          <TactileSwitch
            checked={emergency.voice_ai_enabled}
            onChange={(v) => void patch({ voice_ai_enabled: v })}
            label="Síntesis de voz IA (OpenAI / ElevenLabs)"
            description="Si falla o hay abuso de cuota, apágalo para pasar a modo música continua sin errores."
            disabled={busy}
          />
          <TactileSwitch
            checked={emergency.dedications_enabled}
            onChange={(v) => void patch({ dedications_enabled: v })}
            label="Buzón público de dedicatorias"
            description="Pausa la recepción de mensajes si detectas spam coordinado."
            disabled={busy}
          />
          <TactileSwitch
            checked={emergency.submissions_enabled}
            onChange={(v) => void patch({ submissions_enabled: v })}
            label="Formularios de artistas, patrocinios y talento"
            description="Cierra temporalmente los envíos públicos externos."
            disabled={busy}
          />
          <TactileSwitch
            checked={emergency.ingest_enabled}
            onChange={(v) => void patch({ ingest_enabled: v })}
            label="Ingesta de archivos multimedia (audios y portadas)"
            description="Detiene subidas y procesamiento ffmpeg ante incidentes de seguridad."
            disabled={busy}
          />
          <TactileSwitch
            checked={emergency.maintenance_mode}
            onChange={(v) => void patch({ maintenance_mode: v })}
            label="Modo contingencia global (solo lectura + música)"
            description="Congela escrituras públicas y voz IA manteniendo el reproductor en línea."
            disabled={busy}
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void patch({ emergency_banner: banner.trim() || null });
          }}
          className="mt-6 space-y-3 border-t border-line pt-4"
        >
          <Field label="Aviso visible sobre el reproductor (vacío para ocultar)">
            <input
              className="field"
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              placeholder="Ej. Estamos actualizando la señal: la música sigue sonando con normalidad."
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <TactileButton type="submit" variant="signal" size="sm" disabled={busy}>
              Guardar aviso
            </TactileButton>
            <TactileButton
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setBanner("");
                void patch({ emergency_banner: null });
              }}
            >
              Quitar aviso
            </TactileButton>
          </div>
        </form>
      </AdminSection>

      {/* Monitor operativo de Cloudflare R2 (tope 3 GB + TTL 30d/24h) y Sesiones Activas */}
      <AdminSection
        title="Pool Cloudflare R2 (tope 3 GB) y Sesiones Activas"
        description="Clips reciclables de locutores (30 días), noticias frescas (24 horas) y pausa automática de voz sin oyentes activos."
        actions={
          <TactileButton
            type="button"
            size="sm"
            variant="signal"
            disabled={r2Busy}
            onClick={() => void runR2Cleanup()}
          >
            {r2Busy ? "Depurando…" : "Depurar TTL / 3 GB y sesiones fantasma"}
          </TactileButton>
        }
      >
        {r2Msg ? <Notice tone="ok">{r2Msg}</Notice> : null}

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-line bg-surface-2/50 p-3.5">
            <p className="font-mono text-[11px] uppercase text-muted">Uso del pool R2</p>
            <p className="mt-1 font-display text-2xl font-bold text-paper">
              {r2Stats ? `${r2Stats.usagePercent}%` : "—"}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-muted">
              {r2Stats ? `${formatMb(r2Stats.totalBytes)} / 3072 MB` : "Cargando…"}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface-2/50 p-3.5">
            <p className="font-mono text-[11px] uppercase text-muted">Clips en pool</p>
            <p className="mt-1 font-display text-2xl font-bold text-paper">
              {r2Stats ? r2Stats.totalClips : "—"}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-muted">
              {r2Stats
                ? `${r2Stats.reusableClips} reutilizables (30d) · ${r2Stats.newsClips} noticias (24h)`
                : "—"}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface-2/50 p-3.5">
            <p className="font-mono text-[11px] uppercase text-muted">Sesiones activas</p>
            <p className="mt-1 font-display text-2xl font-bold text-paper">
              {sessions ? sessions.activeListeners : "—"}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-muted">
              {sessions
                ? sessions.stationPaused
                  ? "Voz pausada (sin oyentes)"
                  : `Voz activa · TTL ${sessions.sessionTtlSec}s`
                : "—"}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface-2/50 p-3.5">
            <p className="font-mono text-[11px] uppercase text-muted">Bucket R2 público</p>
            <p className="mt-1 truncate font-mono text-xs text-signal">
              {r2Stats?.publicBaseUrl ?? "—"}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted">
              Escritura R2: {r2Stats?.r2WriteConfigured ? "Activa (SigV4)" : "Respaldo Supabase/Local"}
            </p>
          </div>
        </div>
      </AdminSection>
    </div>
  );
}
