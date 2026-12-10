"use client";

import { useState } from "react";
import type { Host, SegmentResult } from "@/lib/types";
import { MicIcon } from "@/components/icons";
import { AdminSection, Field, Notice, adminFetch } from "./admin-ui";

function HostEditor({ host, reload }: { host: Host; reload: () => Promise<void> }) {
  const [form, setForm] = useState({
    genre_focus: host.genre_focus,
    catchphrase: host.catchphrase,
    block_hours: host.block_hours,
    elevenlabs_voice_id: host.elevenlabs_voice_id,
    personality_prompt: host.personality_prompt,
    stability: host.voice_settings.stability,
    style_exaggeration: host.voice_settings.style_exaggeration,
  });
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [segment, setSegment] = useState<SegmentResult | null>(null);

  const demoVoice = form.elevenlabs_voice_id.startsWith("REEMPLAZAR");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await adminFetch(`/api/admin/hosts/${host.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          genre_focus: form.genre_focus,
          catchphrase: form.catchphrase,
          block_hours: form.block_hours,
          elevenlabs_voice_id: form.elevenlabs_voice_id,
          personality_prompt: form.personality_prompt,
          voice_settings: {
            stability: Number(form.stability),
            style_exaggeration: Number(form.style_exaggeration),
          },
        }),
      });
      setOk("Host actualizado. El próximo segmento ya usa esta personalidad.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el host.");
    } finally {
      setBusy(false);
    }
  }

  async function testSegment() {
    setTesting(true);
    setError(null);
    setSegment(null);
    try {
      const result = await adminFetch<SegmentResult>(`/api/admin/segment?host=${host.id}`, {
        method: "POST",
      });
      setSegment(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo generar el segmento.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <form onSubmit={save} className="border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center border border-signal font-mono text-xs text-signal">
            {host.id.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className="display text-2xl leading-none">{host.name}</p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              {form.block_hours} · {host.id}
            </p>
          </div>
        </div>
        <span
          className={`pill ${demoVoice ? "border-signal/60 text-signal" : "border-acid/50 text-acid"}`}
        >
          {demoVoice ? "Voz demo" : "Voz ElevenLabs"}
        </span>
      </div>

      <div className="space-y-4 p-4">
        {error ? <Notice tone="error">{error}</Notice> : null}
        {ok ? <Notice tone="ok">{ok}</Notice> : null}
        {demoVoice ? (
          <Notice tone="warn">
            El ID de voz sigue en <code className="font-mono">REEMPLAZAR_VOZ_{host.id.toUpperCase()}</code>.
            Mientras no pongas el ID real de ElevenLabs, el segmento suena con la cortinilla de la
            estación y se marca como demo.
          </Notice>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Enfoque musical">
            <input
              className="field"
              value={form.genre_focus}
              onChange={(e) => setForm((f) => ({ ...f, genre_focus: e.target.value }))}
              required
              maxLength={160}
            />
          </Field>
          <Field label="Muletilla">
            <input
              className="field"
              value={form.catchphrase}
              onChange={(e) => setForm((f) => ({ ...f, catchphrase: e.target.value }))}
              required
              maxLength={80}
            />
          </Field>
          <Field label="Bloque horario">
            <input
              className="field"
              value={form.block_hours}
              onChange={(e) => setForm((f) => ({ ...f, block_hours: e.target.value }))}
              required
              maxLength={40}
            />
          </Field>
        </div>

        <Field label="Voice ID de ElevenLabs" hint="Se usa tal cual en la API. Un ID por host, fijo.">
          <input
            className="field font-mono text-xs"
            value={form.elevenlabs_voice_id}
            onChange={(e) => setForm((f) => ({ ...f, elevenlabs_voice_id: e.target.value }))}
            required
            maxLength={120}
          />
        </Field>

        <Field
          label={`Personalidad (${form.personality_prompt.length}/4000)`}
          hint="Describe tono, obsesiones y relación con los otros hosts. Los cambios aplican al siguiente segmento."
        >
          <textarea
            className="field min-h-32 resize-y"
            value={form.personality_prompt}
            onChange={(e) => setForm((f) => ({ ...f, personality_prompt: e.target.value }))}
            required
            minLength={20}
            maxLength={4000}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Stability · ${Number(form.stability).toFixed(2)}`}>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={form.stability}
              onChange={(e) => setForm((f) => ({ ...f, stability: Number(e.target.value) }))}
              className="input-range w-full"
            />
          </Field>
          <Field label={`Style exaggeration · ${Number(form.style_exaggeration).toFixed(2)}`}>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={form.style_exaggeration}
              onChange={(e) =>
                setForm((f) => ({ ...f, style_exaggeration: Number(e.target.value) }))
              }
              className="input-range w-full"
            />
          </Field>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-acid" disabled={busy}>
            {busy ? "Guardando…" : "Guardar host"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={testSegment}
            disabled={testing}
          >
            <MicIcon className="h-4 w-4" />
            {testing ? "Generando…" : "Generar segmento de prueba"}
          </button>
        </div>

        {segment ? (
          <div className="border border-acid/40 bg-ink/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="label">Segmento generado · {segment.hostName}</p>
              <span
                className={`pill ${
                  segment.mode === "live" ? "border-acid/50 text-acid" : "border-signal/50 text-signal"
                }`}
              >
                {segment.mode === "live" ? "Voz real" : "Modo demo"}
              </span>
            </div>
            <p className="mt-2 text-pretty text-sm leading-relaxed text-paper/85">{segment.text}</p>
            {segment.audioUrl ? (
              <audio controls src={segment.audioUrl} className="mt-3 w-full">
                Tu navegador no soporta audio.
              </audio>
            ) : null}
            {segment.mode === "demo" ? (
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                La voz real no se generó: falta la clave de ElevenLabs o el Voice ID. El guion sí
                viene del modelo (o del modo demo local).
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </form>
  );
}

export function AdminHosts({
  hosts,
  reload,
}: {
  hosts: Host[];
  reload: () => Promise<void>;
}) {
  return (
    <AdminSection
      title="Hosts"
      description="Cuatro voces fijas. La personalidad se inyecta al prompt; el horario decide quién está al aire."
    >
      <div className="space-y-4">
        {hosts.map((host) => (
          <HostEditor key={host.id} host={host} reload={reload} />
        ))}
      </div>
    </AdminSection>
  );
}
