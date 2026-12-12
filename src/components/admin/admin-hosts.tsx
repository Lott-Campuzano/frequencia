"use client";

import { useRef, useState } from "react";
import type { Host, SegmentResult } from "@/lib/types";
import { MicIcon, UploadIcon } from "@/components/icons";
import { AdminSection, Field, Notice, adminFetch } from "./admin-ui";

const VOICE_PRESETS = [
  {
    label: "Compas natural (recomendado)",
    stability: 0.55,
    similarity_boost: 0.75,
    style_exaggeration: 0.12,
    speed: 1.0,
    use_speaker_boost: true,
  },
  {
    label: "Tranquilo / nocturno",
    stability: 0.65,
    similarity_boost: 0.75,
    style_exaggeration: 0.08,
    speed: 0.96,
    use_speaker_boost: true,
  },
  {
    label: "Más energía",
    stability: 0.48,
    similarity_boost: 0.75,
    style_exaggeration: 0.2,
    speed: 1.03,
    use_speaker_boost: true,
  },
] as const;

function HostEditor({ host, reload }: { host: Host; reload: () => Promise<void> }) {
  const [form, setForm] = useState({
    genre_focus: host.genre_focus,
    catchphrase: host.catchphrase,
    block_hours: host.block_hours,
    elevenlabs_voice_id: host.elevenlabs_voice_id,
    personality_prompt: host.personality_prompt,
    stability: host.voice_settings.stability,
    similarity_boost: host.voice_settings.similarity_boost ?? 0.75,
    style_exaggeration: host.voice_settings.style_exaggeration,
    speed: host.voice_settings.speed ?? 1.0,
    use_speaker_boost: host.voice_settings.use_speaker_boost ?? true,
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

  function applyPreset(preset: (typeof VOICE_PRESETS)[number]) {
    setForm((f) => ({
      ...f,
      stability: preset.stability,
      similarity_boost: preset.similarity_boost,
      style_exaggeration: preset.style_exaggeration,
      speed: preset.speed,
      use_speaker_boost: preset.use_speaker_boost,
    }));
  }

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
            similarity_boost: Number(form.similarity_boost),
            style_exaggeration: Number(form.style_exaggeration),
            speed: Number(form.speed),
            use_speaker_boost: Boolean(form.use_speaker_boost),
          },
        }),
      });
      setOk("Locutor actualizado. El próximo segmento y diálogo ya usan estos parámetros.");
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
          hint="Se lee desde Supabase en cada segmento y diálogo; aplica al guardar."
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

        <div className="space-y-3 rounded-lg border border-line bg-surface-2/40 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-paper">Parámetros de voz (ElevenLabs)</p>
            <div className="flex flex-wrap gap-1.5">
              {VOICE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="btn btn-ghost min-h-7 px-2.5 py-0.5 text-[11px]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={`Estabilidad (Stability) · ${Number(form.stability).toFixed(2)}`}
              hint="0.45–0.65 suena más humano; muy bajo se distorsiona y muy alto suena plano."
            >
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
            <Field
              label={`Exageración de estilo (Style) · ${Number(form.style_exaggeration).toFixed(2)}`}
              hint="Déjalo bajo (0.10–0.25) para evitar entonación teatral o robótica."
            >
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
            <Field
              label={`Similitud (Similarity boost) · ${Number(form.similarity_boost).toFixed(2)}`}
              hint="Fidelidad al timbre original de la voz (recomendado 0.70–0.80)."
            >
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={form.similarity_boost}
                onChange={(e) =>
                  setForm((f) => ({ ...f, similarity_boost: Number(e.target.value) }))
                }
                className="input-range w-full"
              />
            </Field>
            <Field
              label={`Velocidad (Speed) · ${Number(form.speed).toFixed(2)}x`}
              hint="1.00x es lo más natural (0.70–1.20). Arriba de 1.08x puede acelerar o agudizar la voz."
            >
              <input
                type="range"
                min={0.7}
                max={1.2}
                step={0.02}
                value={form.speed}
                onChange={(e) => setForm((f) => ({ ...f, speed: Number(e.target.value) }))}
                className="input-range w-full"
              />
            </Field>
          </div>

          {Number(form.style_exaggeration) > 0.35 ||
          Number(form.stability) < 0.4 ||
          Number(form.speed) > 1.08 ? (
            <Notice tone="warn">
              Estos valores (style alto, estabilidad muy baja o velocidad &gt; 1.08x) pueden volver
              la voz sintética o acelerada en ElevenLabs. Usa &ldquo;Compas natural&rdquo; como base.
            </Notice>
          ) : null}

          <label className="flex cursor-pointer items-center gap-2 text-xs text-paper-dim">
            <input
              type="checkbox"
              checked={form.use_speaker_boost}
              onChange={(e) => setForm((f) => ({ ...f, use_speaker_boost: e.target.checked }))}
              className="h-4 w-4 accent-[var(--signal)]"
            />
            <span>
              Realce de voz (Speaker boost) — desactívalo si notas la voz metálica o muy procesada.
            </span>
          </label>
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
