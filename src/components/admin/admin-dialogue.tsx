"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  DialogueLocutor,
  DialogueLocutorId,
  DialogueMode,
  DialogueResult,
  Host,
  HostId,
} from "@/lib/types";
import { AdminSection, Notice, adminFetch } from "./admin-ui";

type Status = {
  openai: boolean;
  localLlm: boolean;
  elevenlabs: boolean;
  locutors: DialogueLocutor[];
  missing: string[];
};

type LiveDiagCheck = { ok: boolean; ms: number; detail: string };
type LiveDiagnostics = {
  checkedAt: string;
  openai: LiveDiagCheck;
  elevenlabs: LiveDiagCheck;
  storage: LiveDiagCheck;
  voices: { id: string; name: string; voiceId: string; ok: boolean; detail: string }[];
  sampleAudioUrl: string | null;
  songs: { id: string; title: string; ok: boolean; status: number; contentType: string; cors: boolean }[];
};

const LOCUTOR_IDS: DialogueLocutorId[] = [
  "locutor_1",
  "locutor_2",
  "locutor_3",
  "locutor_4",
];

const HOSTS: { id: HostId; label: string }[] = [
  { id: "xander", label: "Xander" },
  { id: "sari", label: "Sari" },
  { id: "jai", label: "Jai" },
  { id: "bry", label: "Bry" },
];

function Flag({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] ${
        on ? "border-acid/50 text-acid" : "border-signal/60 text-signal"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export function AdminDialogue({ hosts }: { hosts: Host[] }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<DialogueMode>("rutina_libre");
  const [hostId, setHostId] = useState<HostId>(hosts[0]?.id ?? "xander");
  const [incoming, setIncoming] = useState<DialogueLocutorId>("locutor_1");
  const [outgoing, setOutgoing] = useState<DialogueLocutorId>("locutor_2");
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DialogueResult | null>(null);
  const [testingApis, setTestingApis] = useState(false);
  const [diag, setDiag] = useState<LiveDiagnostics | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const fresh = await adminFetch<Status>("/api/admin/dialogue");
      setStatus(fresh);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo leer el estado de las voces.");
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  async function runDiagnostics() {
    if (testingApis) return;
    setTestingApis(true);
    setError(null);
    try {
      const fresh = await adminFetch<LiveDiagnostics>("/api/admin/ai-test", { method: "POST" });
      setDiag(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo ejecutar la prueba de APIs.");
    } finally {
      setTestingApis(false);
    }
  }

  async function generate() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const payload =
        mode === "rutina_libre"
          ? { mode, hostId, topic: topic.trim() || undefined }
          : { mode, incoming, outgoing, topic: topic.trim() || undefined };
      const fresh = await adminFetch<DialogueResult>("/api/admin/dialogue", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setResult(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo generar el diálogo.");
    } finally {
      setBusy(false);
    }
  }

  const nameFor = (id: DialogueLocutorId) =>
    status?.locutors.find((locutor) => locutor.id === id)?.name ??
    result?.locutors.find((locutor) => locutor.id === id)?.name ??
    id;

  return (
    <div className="space-y-4">
      <AdminSection
        title="Locutores IA"
        description="Guiones de OpenAI y voces de ElevenLabs. Las claves viven solo en el servidor."
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Flag on={Boolean(status?.openai)} label="OpenAI" />
            <Flag on={Boolean(status?.localLlm)} label="LLM local" />
            <Flag on={Boolean(status?.elevenlabs)} label="ElevenLabs" />
            <button
              type="button"
              onClick={runDiagnostics}
              disabled={testingApis}
              className="btn min-h-7 px-2.5 py-1 text-xs"
            >
              {testingApis ? "Probando…" : "Probar APIs en vivo"}
            </button>
          </div>
        }
      >
        {error ? <Notice tone="error">{error}</Notice> : null}

        {diag ? (
          <div className="mb-4 space-y-2 rounded-lg border border-line bg-surface-2/50 p-3.5 text-xs">
            <p className="font-semibold text-paper">Diagnóstico en vivo</p>
            <div className="space-y-1.5 font-mono text-[11px]">
              <p className={diag.openai.ok ? "text-acid" : "text-live"}>
                [{diag.openai.ok ? "OK" : "ERROR"}] OpenAI ({diag.openai.ms} ms): {diag.openai.detail}
              </p>
              <p className={diag.elevenlabs.ok ? "text-acid" : "text-live"}>
                [{diag.elevenlabs.ok ? "OK" : "ERROR"}] ElevenLabs ({diag.elevenlabs.ms} ms):{" "}
                {diag.elevenlabs.detail}
              </p>
              <p className={diag.storage.ok ? "text-acid" : "text-live"}>
                [{diag.storage.ok ? "OK" : "ERROR"}] Storage ({diag.storage.ms} ms): {diag.storage.detail}
              </p>
            </div>

            {diag.voices.length > 0 ? (
              <div className="grid gap-1.5 border-t border-line pt-2 sm:grid-cols-2">
                {diag.voices.map((v) => (
                  <p
                    key={v.id}
                    className={`font-mono text-[10px] ${v.ok ? "text-paper-dim" : "text-live"}`}
                  >
                    {v.ok ? "✓" : "✗"} {v.name}: {v.detail}
                  </p>
                ))}
              </div>
            ) : null}

            {diag.sampleAudioUrl ? (
              <audio controls src={diag.sampleAudioUrl} className="mt-2 w-full" />
            ) : null}

            {diag.songs.length > 0 ? (
              <div className="border-t border-line pt-2 font-mono text-[10px] text-muted">
                <p className="mb-1 text-paper-dim">Canciones (Cloudflare R2 / CDN):</p>
                {diag.songs.map((s) => (
                  <p key={s.id} className={s.ok ? "text-paper-dim" : "text-live"}>
                    {s.ok ? "✓" : "✗"} {s.title} — HTTP {s.status} · {s.contentType} ·{" "}
                    {s.cors ? "CORS OK" : "sin CORS (usa proxy automático)"}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {status?.missing.length ? (
          <Notice tone="warn">
            Faltan variables: <span className="font-mono">{status.missing.join(", ")}</span>.
            El diálogo puede generarse igual en modo demo, sin voz real.
          </Notice>
        ) : null}

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(status?.locutors ?? []).map((locutor) => (
            <article
              key={locutor.id}
              className={`border p-3 ${
                locutor.voiceConfigured ? "border-line" : "border-signal/50"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="display text-2xl leading-none">{locutor.name}</p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                    {locutor.id}
                  </p>
                </div>
                <span
                  className={`font-mono text-[9px] uppercase tracking-[0.12em] ${
                    locutor.voiceConfigured ? "text-acid" : "text-signal"
                  }`}
                >
                  {locutor.voiceConfigured ? "Voz lista" : "Sin Voice ID"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">{locutor.personality}</p>
              <p className="mt-2 break-all border-t border-line pt-2 font-mono text-[10px] text-paper/70">
                {locutor.voiceConfigured ? locutor.voiceId : "—"}
              </p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                stability {locutor.stability.toFixed(2)} · similarity{" "}
                {locutor.similarityBoost.toFixed(2)} · style {locutor.style.toFixed(2)} · vel{" "}
                {(locutor.speed ?? 1).toFixed(2)}x
              </p>
            </article>
          ))}
        </div>

        {status ? (
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Variables: <span className="font-mono">OPENAI_API_KEY</span>,{" "}
            <span className="font-mono">ELEVENLABS_API_KEY</span>,{" "}
            <span className="font-mono">VOICE_ID_LOCUTOR_1</span> y{" "}
            <span className="font-mono">VOICE_ID_LOCUTOR_2</span> (obligatorias);{" "}
            <span className="font-mono">VOICE_ID_LOCUTOR_3</span> y{" "}
            <span className="font-mono">VOICE_ID_LOCUTOR_4</span> caen al Voice ID del
            host si faltan.
          </p>
        ) : null}
      </AdminSection>

      <AdminSection
        title="Probar un corte"
        description="Genera el guion y el audio. Consume cuota real de OpenAI y ElevenLabs."
      >
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Modo del corte">
          {(
            [
              { id: "rutina_libre", label: "Rutina libre" },
              { id: "interrupcion_cambio", label: "Interrupción de cambio" },
            ] as { id: DialogueMode; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              data-active={mode === item.id}
              className="tab-btn min-h-8 px-2.5 py-1 text-[10px]"
              onClick={() => setMode(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {mode === "rutina_libre" ? (
            <label className="block">
              <span className="label mb-1.5 block">Locutor base</span>
              <select
                className="field"
                value={hostId}
                onChange={(event) => setHostId(event.target.value as HostId)}
              >
                {HOSTS.map((host) => (
                  <option key={host.id} value={host.id}>
                    {host.label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              <label className="block">
                <span className="label mb-1.5 block">Entra</span>
                <select
                  className="field"
                  value={incoming}
                  onChange={(event) => setIncoming(event.target.value as DialogueLocutorId)}
                >
                  {LOCUTOR_IDS.map((id) => (
                    <option key={id} value={id}>
                      {nameFor(id)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Sale</span>
                <select
                  className="field"
                  value={outgoing}
                  onChange={(event) => setOutgoing(event.target.value as DialogueLocutorId)}
                >
                  {LOCUTOR_IDS.map((id) => (
                    <option key={id} value={id}>
                      {nameFor(id)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          <label className="block">
            <span className="label mb-1.5 block">Tema (opcional)</span>
            <input
              className="field"
              value={topic}
              maxLength={120}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="la peor cita de su vida"
            />
          </label>
        </div>

        <button
          type="button"
          className="btn btn-acid mt-3"
          onClick={() => void generate()}
          disabled={busy}
        >
          {busy ? "Generando guion y audio…" : "Generar corte"}
        </button>

        {result ? (
          <div className="mt-4 border-t border-line pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`pill ${
                  result.mode === "live" ? "border-acid/50 text-acid" : "border-signal/60 text-signal"
                }`}
              >
                {result.mode === "live" ? "Audio real" : "Demo"}
              </span>
              <span className="pill border-line text-muted">{result.tipo_bloque}</span>
              <span className="pill border-line text-muted">guion: {result.provider}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                {result.duration_sec}s · {result.turns.length} turnos
              </span>
            </div>

            {result.notice ? (
              <div className="mt-3">
                <Notice tone="warn">{result.notice}</Notice>
              </div>
            ) : null}

            {result.audioUrl ? (
              <audio className="mt-3 w-full" controls preload="none" src={result.audioUrl}>
                Tu navegador no reproduce audio.
              </audio>
            ) : null}

            <ol className="mt-3 space-y-2">
              {result.turns.map((turn, index) => (
                <li key={`${turn.locutor_id}-${index}`} className="border border-line p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-acid">
                      {nameFor(turn.locutor_id)}
                    </p>
                    <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                      pausa {turn.pausa_previa_ms}ms
                      {turn.duration_sec != null ? ` · ${turn.duration_sec}s` : ""}
                    </p>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-paper/85">{turn.texto_tts}</p>
                  {turn.audio_url ? (
                    <audio className="mt-2 w-full" controls preload="none" src={turn.audio_url} />
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </AdminSection>
    </div>
  );
}
