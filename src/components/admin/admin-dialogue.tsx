"use client";

import { useCallback, useEffect, useState } from "react";
import { TactileButton } from "@/design-system/primitives";
import type {
  DialogueLocutor,
  DialogueMode,
  DialogueResult,
  Locutor,
  LocutorId,
} from "@/lib/types";
import { AdminSection, Notice, adminFetch } from "./admin-ui";

type Status = {
  openai: boolean;
  localLlm: boolean;
  elevenlabs: boolean;
  locutors: Array<DialogueLocutor & { voiceConfigured: boolean }>;
  missing: string[];
};

type AiTestReport = {
  openai: { ok: boolean; detail: string };
  elevenlabs: {
    configured: boolean;
    model: string;
    voices: Array<{
      locutorId: string;
      name: string;
      ok: boolean;
      detail: string;
      audioUrl: string | null;
    }>;
  };
  catalogSongs: number;
};

/**
 * Laboratorio de Locutores IA: genera diálogos de prueba en llamada desde casa,
 * refresca temas reales por locutor y verifica en vivo OpenAI + ElevenLabs + Storage.
 */
export function AdminDialogue({ locutores }: { locutores: Locutor[] }) {
  const activeLocutores = locutores.filter((l) => l.is_active !== false);
  const [status, setStatus] = useState<Status | null>(null);
  const [mode, setMode] = useState<DialogueMode>("rutina_libre");
  const [locutorId, setLocutorId] = useState<LocutorId>(activeLocutores[0]?.id ?? "xander");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshingTopics, setRefreshingTopics] = useState(false);
  const [testingApis, setTestingApis] = useState(false);
  const [result, setResult] = useState<DialogueResult | null>(null);
  const [diag, setDiag] = useState<AiTestReport | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const data = await adminFetch<Status>("/api/admin/dialogue");
      setStatus(data);
    } catch {
      /* ignorar */
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  async function generate() {
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const data = await adminFetch<DialogueResult>("/api/admin/dialogue", {
        method: "POST",
        body: JSON.stringify({
          mode,
          locutorId,
          topic: topic.trim() || undefined,
        }),
      });
      setResult(data);
      setOk(`Diálogo generado (${data.mode} · ${data.turns.length} turnos).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo generar el diálogo.");
    } finally {
      setBusy(false);
    }
  }

  async function refreshTopics() {
    setRefreshingTopics(true);
    setError(null);
    setOk(null);
    try {
      const res = await adminFetch<{ results: Array<{ locutorId: string; fetched: number }> }>(
        "/api/admin/topics",
        { method: "POST", body: JSON.stringify({}) },
      );
      const total = res.results.reduce((s, r) => s + r.fetched, 0);
      setOk(`Temas actualizados para los locutores (${total} entradas recientes).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron actualizar los temas.");
    } finally {
      setRefreshingTopics(false);
    }
  }

  async function runLiveDiagnostics() {
    setTestingApis(true);
    setError(null);
    try {
      const report = await adminFetch<AiTestReport>("/api/admin/ai-test", { method: "POST" });
      setDiag(report);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error ejecutando diagnóstico en vivo.");
    } finally {
      setTestingApis(false);
    }
  }

  return (
    <div className="space-y-4">
      <AdminSection
        title="Locutores IA — Prueba de llamadas, temas y APIs"
        description="Genera un diálogo real entre locutores conectados en llamada desde casa, actualiza temas culturales/noticias de México o valida OpenAI + ElevenLabs."
        actions={
          <div className="flex flex-wrap gap-2">
            <TactileButton size="sm" onClick={() => void refreshTopics()} disabled={refreshingTopics}>
              {refreshingTopics ? "Actualizando…" : "Actualizar temas"}
            </TactileButton>
            <TactileButton size="sm" onClick={() => void runLiveDiagnostics()} disabled={testingApis}>
              {testingApis ? "Probando…" : "Probar APIs en vivo"}
            </TactileButton>
          </div>
        }
      >
        {ok ? <Notice tone="ok">{ok}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}
        {status?.missing.length ? (
          <div className="mt-2">
            <Notice tone="warn">Variables pendientes: {status.missing.join(", ")}</Notice>
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-paper-dim">Modo de bloque</span>
            <select
              className="field"
              value={mode}
              onChange={(e) => setMode(e.target.value as DialogueMode)}
            >
              <option value="rutina_libre">Rutina libre (45–75 s)</option>
              <option value="interrupcion_cambio">Cambio de locutor en llamada (14–24 s)</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-paper-dim">Locutor principal</span>
            <select
              className="field"
              value={locutorId}
              onChange={(e) => setLocutorId(e.target.value)}
            >
              {activeLocutores.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.block_hours})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-paper-dim">Tema opcional</span>
            <input
              className="field"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ej. Festival Pixelatl en México"
            />
          </label>
        </div>

        <div className="mt-4">
          <TactileButton variant="signal" onClick={() => void generate()} disabled={busy}>
            {busy ? "Generando llamada…" : "Generar diálogo de prueba"}
          </TactileButton>
        </div>

        {result ? (
          <div className="mt-5 space-y-3 rounded-xl border border-line bg-surface-2/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono uppercase text-signal">
                {result.tipo_bloque} · {result.mode} ({result.provider})
              </span>
              <span className="font-mono text-muted">{result.duration_sec}s</span>
            </div>
            {result.audioUrl ? (
              <audio controls src={result.audioUrl} className="w-full" />
            ) : null}
            <pre className="whitespace-pre-wrap text-xs leading-relaxed text-paper-dim">
              {result.text}
            </pre>
          </div>
        ) : null}

        {diag ? (
          <div className="mt-5 space-y-2 rounded-xl border border-line bg-surface-2/40 p-4 text-xs">
            <p className="font-semibold text-paper">
              OpenAI: {diag.openai.ok ? "OK" : "Error"} — {diag.openai.detail}
            </p>
            <p className="text-muted">
              ElevenLabs ({diag.elevenlabs.model}) · Canciones en catálogo: {diag.catalogSongs}
            </p>
            <ul className="space-y-1.5 pt-1">
              {diag.elevenlabs.voices.map((v) => (
                <li key={v.locutorId} className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-paper">{v.name}:</span>
                  <span className={v.ok ? "text-acid" : "text-live"}>{v.detail}</span>
                  {v.audioUrl ? <audio controls src={v.audioUrl} className="h-7" /> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </AdminSection>
    </div>
  );
}
