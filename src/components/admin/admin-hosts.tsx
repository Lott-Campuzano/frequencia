"use client";

import { useRef, useState } from "react";
import type { Host, SegmentResult } from "@/lib/types";
import { MicIcon, UploadIcon } from "@/components/icons";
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
    photo_url: host.photo_url ?? "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [segment, setSegment] = useState<SegmentResult | null>(null);
  const photoRef = useRef<HTMLInputElement | null>(null);

  const demoVoice = form.elevenlabs_voice_id.startsWith("REEMPLAZAR");
  const previewSrc = form.photo_url.trim() || `/hosts/${host.id}-square.jpg`;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      let photoUrl = form.photo_url.trim();
      if (photoFile) {
        const body = new FormData();
        body.append("file", photoFile);
        body.append("folder", "hosts");
        const uploaded = await adminFetch<{ url: string }>("/api/admin/upload-image", {
          method: "POST",
          body,
        });
        photoUrl = uploaded.url;
        setForm((prev) => ({ ...prev, photo_url: photoUrl }));
        setPhotoFile(null);
        if (photoRef.current) photoRef.current.value = "";
      }

      await adminFetch(`/api/admin/hosts/${host.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          genre_focus: form.genre_focus,
          catchphrase: form.catchphrase,
          block_hours: form.block_hours,
          elevenlabs_voice_id: form.elevenlabs_voice_id,
          personality_prompt: form.personality_prompt,
          photo_url: photoUrl || null,
          voice_settings: {
            stability: Number(form.stability),
            style_exaggeration: Number(form.style_exaggeration),
          },
        }),
      });
      setOk("Locutor actualizado. El próximo segmento ya usa esta configuración.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el locutor.");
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
    <form onSubmit={save} className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-3">
          <img
            src={previewSrc}
            alt={`Foto de ${host.name}`}
            className="h-11 w-11 rounded-lg border border-line object-cover"
          />
          <div>
            <p className="font-semibold text-paper">{host.name}</p>
            <p className="font-mono text-[11px] text-muted">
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
            Pon aquí el Voice ID real de ElevenLabs cuando lo tengas.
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

        <div className="grid gap-3 lg:grid-cols-2">
          <Field
            label="Fotografía del locutor (subir JPG/PNG/WebP)"
            hint="Aparece en el reproductor cuando el locutor está hablando."
          >
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line-strong px-3 py-2.5 text-sm text-muted transition-colors hover:border-signal hover:text-paper">
              <UploadIcon className="h-4 w-4 text-signal" />
              <span className="truncate">
                {photoFile ? photoFile.name : "Subir fotografía del locutor…"}
              </span>
              <input
                ref={photoRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </Field>

          <Field label="O URL directa de fotografía (opcional)">
            <input
              className="field"
              value={form.photo_url}
              onChange={(e) => setForm((f) => ({ ...f, photo_url: e.target.value }))}
              placeholder="https://…/locutor.jpg (vacío = ilustración por defecto)"
              maxLength={1000}
            />
          </Field>
        </div>

        <Field label="Voice ID de ElevenLabs" hint="Un ID fijo por locutor.">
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
          hint="Se lee desde la base en cada generación; aplica al siguiente segmento."
        >
          <textarea
            className="field min-h-28 resize-y"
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
          <button type="submit" className="btn btn-signal" disabled={busy}>
            {busy ? "Guardando…" : "Guardar locutor"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={testSegment}
            disabled={testing}
          >
            <MicIcon className="h-4 w-4" />
            {testing ? "Generando…" : "Generar segmento de prueba"}
          </button>
        </div>

        {segment ? (
          <div className="rounded-lg border border-acid/40 bg-surface-2/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-paper">Segmento · {segment.hostName}</p>
              <span
                className={`pill ${
                  segment.mode === "live" ? "border-acid/50 text-acid" : "border-signal/50 text-signal"
                }`}
              >
                {segment.mode === "live" ? "Voz real" : "Modo demo"}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-paper-dim">{segment.text}</p>
            {segment.notice ? (
              <p className="mt-2 rounded border border-signal/40 bg-signal/10 px-2.5 py-1.5 font-mono text-[11px] text-signal">
                {segment.notice}
              </p>
            ) : null}
            {segment.audioUrl ? (
              <audio controls src={segment.audioUrl} className="mt-3 w-full">
                Tu navegador no soporta audio.
              </audio>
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
      title="Locutores"
      description="Personalidad, Voice ID de ElevenLabs y fotografía que aparece en el reproductor cuando hablan."
    >
      <div className="space-y-4">
        {hosts.map((host) => (
          <HostEditor key={host.id} host={host} reload={reload} />
        ))}
      </div>
    </AdminSection>
  );
}
