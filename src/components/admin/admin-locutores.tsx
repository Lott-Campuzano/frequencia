"use client";

import { useState } from "react";
import { LocutorSealBadge, TactileButton, TactileSwitch } from "@/design-system/primitives";
import type { Locutor } from "@/lib/types";
import { PlusIcon, TrashIcon, UploadIcon } from "@/components/icons";
import { AdminSection, ConfirmButton, Field, Notice, adminFetch } from "./admin-ui";

type LocutorForm = {
  id: string;
  name: string;
  full_name: string;
  career: string;
  hometown: string;
  gender: "m" | "f" | "n";
  genre_focus: string;
  block_hours: string;
  catchphrase: string;
  personality_prompt: string;
  elevenlabs_voice_id: string;
  stability: number;
  style_exaggeration: number;
  similarity_boost: number;
  speed: number;
  use_speaker_boost: boolean;
  photo_url: string;
  badge_color: string;
  badge_symbol: string;
  bio_short: string;
  bio_long: string;
  story_origin: string;
  story_turning_point: string;
  story_radio_birth: string;
  story_shared_memory: string;
  story_dreams: string;
  is_active: boolean;
  is_permanent: boolean;
};

const EMPTY_FORM: LocutorForm = {
  id: "",
  name: "",
  full_name: "",
  career: "",
  hometown: "",
  gender: "m",
  genre_focus: "Indie, Alternativo",
  block_hours: "Invitado",
  catchphrase: "Conectado desde casa compartiendo buena música.",
  personality_prompt:
    "Locutor invitado conectado por videollamada desde casa. Tono mexicano cercano y 100 % familiar (cero groserías), comparte su opinión sobre música y cultura.",
  elevenlabs_voice_id: "",
  stability: 0.55,
  style_exaggeration: 0.12,
  similarity_boost: 0.78,
  speed: 1.0,
  use_speaker_boost: true,
  photo_url: "",
  badge_color: "#FF6B00",
  badge_symbol: "INV",
  bio_short: "",
  bio_long: "",
  story_origin: "",
  story_turning_point: "",
  story_radio_birth: "",
  story_shared_memory: "",
  story_dreams: "",
  is_active: true,
  is_permanent: false,
};

function toForm(loc: Locutor): LocutorForm {
  return {
    id: loc.id,
    name: loc.name,
    full_name: loc.full_name || "",
    career: loc.career || "",
    hometown: loc.hometown || "",
    gender: loc.gender ?? "m",
    genre_focus: loc.genre_focus,
    block_hours: loc.block_hours,
    catchphrase: loc.catchphrase,
    personality_prompt: loc.personality_prompt,
    elevenlabs_voice_id: loc.elevenlabs_voice_id || "",
    stability: loc.voice_settings?.stability ?? 0.55,
    style_exaggeration: loc.voice_settings?.style_exaggeration ?? 0.12,
    similarity_boost: loc.voice_settings?.similarity_boost ?? 0.78,
    speed: loc.voice_settings?.speed ?? 1.0,
    use_speaker_boost: loc.voice_settings?.use_speaker_boost ?? true,
    photo_url: loc.photo_url || "",
    badge_color: loc.badge_color || "#FF6B00",
    badge_symbol: loc.badge_symbol || loc.name.slice(0, 3).toUpperCase(),
    bio_short: loc.bio_short || "",
    bio_long: loc.bio_long || "",
    story_origin: loc.story_origin || "",
    story_turning_point: loc.story_turning_point || "",
    story_radio_birth: loc.story_radio_birth || "",
    story_shared_memory: loc.story_shared_memory || "",
    story_dreams: loc.story_dreams || "",
    is_active: loc.is_active !== false,
    is_permanent: loc.is_permanent !== false,
  };
}

/**
 * Gestión dinámica de Locutores (fundadores, invitados de eventos y permanentes):
 * - Permite crear, editar, redactar biografía con OpenAI, subir foto validada,
 *   activar/desactivar sin perder configuración o eliminar definitivamente.
 */
export function AdminLocutores({
  locutores,
  reload,
}: {
  locutores: Locutor[];
  reload: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<LocutorForm>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [generatingBio, setGeneratingBio] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof LocutorForm>(key: K, value: LocutorForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function startCreate() {
    setCreating(true);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setOk(null);
  }

  function startEdit(loc: Locutor) {
    setCreating(false);
    setEditingId(loc.id);
    setForm(toForm(loc));
    setError(null);
    setOk(null);
  }

  function cancel() {
    setCreating(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function toggleActive(loc: Locutor, nextActive: boolean) {
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await adminFetch(`/api/admin/locutores/${encodeURIComponent(loc.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: nextActive }),
      });
      setOk(`${loc.name} ${nextActive ? "activado en la programación" : "desactivado temporalmente"}.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado.");
    } finally {
      setBusy(false);
    }
  }

  async function removeLocutor(loc: Locutor) {
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await adminFetch(`/api/admin/locutores/${encodeURIComponent(loc.id)}`, {
        method: "DELETE",
      });
      if (editingId === loc.id) cancel();
      setOk(`Locutor "${loc.name}" eliminado definitivamente.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar el locutor.");
    } finally {
      setBusy(false);
    }
  }

  async function generateBioWithOpenAi() {
    if (!form.name.trim()) {
      setError("Escribe primero el nombre del locutor para generar su historia.");
      return;
    }
    setGeneratingBio(true);
    setError(null);
    try {
      const bio = await adminFetch<{
        bio_short: string;
        bio_long: string;
        story_origin: string;
        story_turning_point: string;
        story_radio_birth: string;
        story_shared_memory: string;
        story_dreams: string;
        mode: "live" | "demo";
      }>("/api/admin/locutores/generate-bio", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          fullName: form.full_name || form.name,
          career: form.career,
          hometown: form.hometown,
          genreFocus: form.genre_focus,
          personality: form.personality_prompt,
          gender: form.gender,
        }),
      });
      setForm((prev) => ({
        ...prev,
        bio_short: bio.bio_short,
        bio_long: bio.bio_long,
        story_origin: bio.story_origin,
        story_turning_point: bio.story_turning_point,
        story_radio_birth: bio.story_radio_birth,
        story_shared_memory: bio.story_shared_memory,
        story_dreams: bio.story_dreams,
      }));
      setOk(
        bio.mode === "live"
          ? "Historia redactada con OpenAI. Revisa y guarda los cambios."
          : "Historia generada en modo local (configura OPENAI_API_KEY para redacción IA).",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo generar la historia.");
    } finally {
      setGeneratingBio(false);
    }
  }

  async function uploadPhoto(file: File | null) {
    if (!file) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "locutores");
      const res = await fetch("/api/admin/upload-image", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error ?? "No se pudo subir la foto.");
      set("photo_url", json.url);
      setOk("Foto subida y validada (Magic Bytes OK). Guarda para aplicar.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error subiendo imagen.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    const payload = {
      ...(creating ? { id: form.id.trim().toLowerCase() } : {}),
      name: form.name,
      full_name: form.full_name,
      career: form.career,
      hometown: form.hometown,
      gender: form.gender,
      genre_focus: form.genre_focus,
      block_hours: form.block_hours,
      catchphrase: form.catchphrase,
      personality_prompt: form.personality_prompt,
      elevenlabs_voice_id: form.elevenlabs_voice_id,
      voice_settings: {
        stability: form.stability,
        style_exaggeration: form.style_exaggeration,
        similarity_boost: form.similarity_boost,
        speed: form.speed,
        use_speaker_boost: form.use_speaker_boost,
      },
      photo_url: form.photo_url || null,
      badge_color: form.badge_color,
      badge_symbol: form.badge_symbol,
      bio_short: form.bio_short,
      bio_long: form.bio_long,
      story_origin: form.story_origin,
      story_turning_point: form.story_turning_point,
      story_radio_birth: form.story_radio_birth,
      story_shared_memory: form.story_shared_memory,
      story_dreams: form.story_dreams,
      is_active: form.is_active,
      is_permanent: form.is_permanent,
    };

    try {
      if (creating) {
        await adminFetch("/api/admin/locutores", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setOk(`Locutor "${form.name}" creado correctamente.`);
      } else if (editingId) {
        await adminFetch(`/api/admin/locutores/${encodeURIComponent(editingId)}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setOk(`Cambios guardados para ${form.name}.`);
      }
      cancel();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron guardar los cambios.");
    } finally {
      setBusy(false);
    }
  }

  const voiceWarning =
    form.style_exaggeration > 0.35 || form.stability < 0.4 || form.speed > 1.08;

  return (
    <div className="space-y-4">
      <AdminSection
        title="Gestión dinámica de Locutores"
        description="Crea locutores invitados (eventos culturales, deportes, amigos) o permanentes, actívalos/desactívalos sin perder su perfil o elimínalos definitivamente."
        actions={
          <TactileButton size="sm" variant="signal" onClick={startCreate}>
            <PlusIcon className="h-3.5 w-3.5" /> Nuevo locutor
          </TactileButton>
        }
      >
        {ok ? <Notice tone="ok">{ok}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}

        <div className="mt-3 divide-y divide-line">
          {locutores.map((loc) => (
            <div key={loc.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={loc.photo_url || `/locutores/${loc.id}-square.jpg`}
                  alt={loc.name}
                  className="h-12 w-12 rounded-xl border border-line object-cover object-top"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-paper">
                      {loc.full_name ? `${loc.full_name} (${loc.name})` : loc.name}
                    </span>
                    <LocutorSealBadge
                      symbol={loc.badge_symbol}
                      color={loc.badge_color}
                      name={loc.name}
                      active={loc.is_active}
                      isPermanent={loc.is_permanent}
                      compact
                    />
                    <span className="pill text-[10px]">
                      {loc.is_permanent ? "Permanente" : "Temporal"}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted">
                    {loc.block_hours} · {loc.genre_focus}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <TactileSwitch
                  checked={loc.is_active}
                  onChange={(next) => void toggleActive(loc, next)}
                  label={loc.is_active ? "Activo" : "Apagado"}
                  disabled={busy}
                />
                <TactileButton size="sm" onClick={() => startEdit(loc)}>
                  Editar
                </TactileButton>
                <ConfirmButton
                  label="Eliminar"
                  confirmLabel="¿Confirmar?"
                  busy={busy}
                  onConfirm={() => void removeLocutor(loc)}
                />
              </div>
            </div>
          ))}
        </div>
      </AdminSection>

      {creating || editingId ? (
        <AdminSection
          title={creating ? "Crear nuevo locutor" : `Editando a ${form.name}`}
          description="Asigna historia completa, personalidad, voz de ElevenLabs, foto y tipo (temporal o permanente)."
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {creating ? (
                <Field label="ID único (slug)">
                  <input
                    className="field"
                    value={form.id}
                    onChange={(e) => set("id", e.target.value)}
                    placeholder="ej. fer-invitado"
                    required
                  />
                </Field>
              ) : null}
              <Field label="Apodo / Nombre al aire">
                <input
                  className="field"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  required
                />
              </Field>
              <Field label="Nombre completo">
                <input
                  className="field"
                  value={form.full_name}
                  onChange={(e) => set("full_name", e.target.value)}
                />
              </Field>
              <Field label="Género gramatical">
                <select
                  className="field"
                  value={form.gender}
                  onChange={(e) => set("gender", e.target.value as "m" | "f" | "n")}
                >
                  <option value="m">Masculino</option>
                  <option value="f">Femenino</option>
                  <option value="n">Neutro</option>
                </select>
              </Field>
              <Field label="Carrera / Actividad">
                <input
                  className="field"
                  value={form.career}
                  onChange={(e) => set("career", e.target.value)}
                />
              </Field>
              <Field label="Lugar de origen">
                <input
                  className="field"
                  value={form.hometown}
                  onChange={(e) => set("hometown", e.target.value)}
                />
              </Field>
              <Field label="Géneros musicales">
                <input
                  className="field"
                  value={form.genre_focus}
                  onChange={(e) => set("genre_focus", e.target.value)}
                  required
                />
              </Field>
              <Field label="Horario del bloque">
                <input
                  className="field"
                  value={form.block_hours}
                  onChange={(e) => set("block_hours", e.target.value)}
                  required
                />
              </Field>
              <Field label="Siglas distintivo (2-4)">
                <input
                  className="field"
                  maxLength={6}
                  value={form.badge_symbol}
                  onChange={(e) => set("badge_symbol", e.target.value.toUpperCase())}
                />
              </Field>
              <Field label="Color distintivo">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.badge_color}
                    onChange={(e) => set("badge_color", e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-line"
                  />
                  <input
                    className="field font-mono text-xs"
                    value={form.badge_color}
                    onChange={(e) => set("badge_color", e.target.value)}
                  />
                </div>
              </Field>
            </div>

            <div className="grid gap-3 rounded-xl border border-line bg-surface-2/40 p-3 sm:grid-cols-2">
              <TactileSwitch
                checked={form.is_permanent}
                onChange={(v) => set("is_permanent", v)}
                label={form.is_permanent ? "Locutor Permanente" : "Locutor Temporal / Invitado"}
                description="Puedes cambiar de temporal a permanente si el público lo adopta."
              />
              <TactileSwitch
                checked={form.is_active}
                onChange={(v) => set("is_active", v)}
                label="Activo en la estación"
                description="Si lo apagas conserva toda su historia y voz para volver después."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Frase característica">
                <input
                  className="field"
                  value={form.catchphrase}
                  onChange={(e) => set("catchphrase", e.target.value)}
                  required
                />
              </Field>
              <Field label="Voice ID de ElevenLabs">
                <input
                  className="field font-mono text-xs"
                  value={form.elevenlabs_voice_id}
                  onChange={(e) => set("elevenlabs_voice_id", e.target.value)}
                  placeholder="ID de voz en ElevenLabs"
                />
              </Field>
            </div>

            <Field label="Prompt de personalidad (llamada desde casa, tono familiar)">
              <textarea
                className="field min-h-24"
                value={form.personality_prompt}
                onChange={(e) => set("personality_prompt", e.target.value)}
                required
              />
            </Field>

            {/* Foto del locutor */}
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <Field label="URL de foto (Supabase Storage o /locutores/)">
                  <input
                    className="field"
                    value={form.photo_url}
                    onChange={(e) => set("photo_url", e.target.value)}
                    placeholder="https://... o /locutores/..."
                  />
                </Field>
              </div>
              <div className="flex items-end sm:col-span-4">
                <label className="fq-tactile-btn w-full cursor-pointer text-xs">
                  <UploadIcon className="h-3.5 w-3.5" />
                  {uploadingPhoto ? "Subiendo…" : "Subir JPG/PNG/WebP"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void uploadPhoto(e.target.files?.[0] ?? null)}
                    disabled={uploadingPhoto}
                  />
                </label>
              </div>
            </div>

            {/* Parámetros de voz ElevenLabs + Presets seguros */}
            <div className="space-y-3 rounded-xl border border-line bg-surface-2/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-paper">
                  Parámetros de voz ElevenLabs
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    className="btn min-h-7 px-2 text-[11px]"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        stability: 0.55,
                        style_exaggeration: 0.12,
                        similarity_boost: 0.78,
                        speed: 1.0,
                      }))
                    }
                  >
                    Natural (recomendado)
                  </button>
                  <button
                    type="button"
                    className="btn min-h-7 px-2 text-[11px]"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        stability: 0.68,
                        style_exaggeration: 0.08,
                        similarity_boost: 0.75,
                        speed: 0.97,
                      }))
                    }
                  >
                    Nocturno / sereno
                  </button>
                </div>
              </div>
              {voiceWarning ? (
                <Notice tone="warn">
                  Aviso: valores de <code>style &gt; 0.35</code>, <code>stability &lt; 0.40</code> o{" "}
                  <code>speed &gt; 1.08</code> pueden provocar voz sintética o acelerada.
                </Notice>
              ) : null}
              <div className="grid gap-3 sm:grid-cols-4">
                <Field label={`Estabilidad (${form.stability.toFixed(2)})`}>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={form.stability}
                    onChange={(e) => set("stability", Number(e.target.value))}
                    className="input-range w-full"
                  />
                </Field>
                <Field label={`Estilo (${form.style_exaggeration.toFixed(2)})`}>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={form.style_exaggeration}
                    onChange={(e) => set("style_exaggeration", Number(e.target.value))}
                    className="input-range w-full"
                  />
                </Field>
                <Field label={`Similitud (${form.similarity_boost.toFixed(2)})`}>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={form.similarity_boost}
                    onChange={(e) => set("similarity_boost", Number(e.target.value))}
                    className="input-range w-full"
                  />
                </Field>
                <Field label={`Velocidad (${form.speed.toFixed(2)}x)`}>
                  <input
                    type="range"
                    min={0.7}
                    max={1.2}
                    step={0.01}
                    value={form.speed}
                    onChange={(e) => set("speed", Number(e.target.value))}
                    className="input-range w-full"
                  />
                </Field>
              </div>
            </div>

            {/* Historia para página Nosotros */}
            <div className="space-y-3 rounded-xl border border-line bg-surface-2/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-paper">
                  Historia y biografía (sección Nosotros)
                </p>
                <TactileButton
                  type="button"
                  size="sm"
                  onClick={() => void generateBioWithOpenAi()}
                  disabled={generatingBio}
                >
                  {generatingBio ? "Redactando…" : "Redactar historia con OpenAI"}
                </TactileButton>
              </div>
              <Field label="Biografía completa">
                <textarea
                  className="field min-h-20"
                  value={form.bio_long}
                  onChange={(e) => set("bio_long", e.target.value)}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Dónde creció">
                  <textarea
                    className="field min-h-16"
                    value={form.story_origin}
                    onChange={(e) => set("story_origin", e.target.value)}
                  />
                </Field>
                <Field label="Qué lo marcó para elegir su carrera">
                  <textarea
                    className="field min-h-16"
                    value={form.story_turning_point}
                    onChange={(e) => set("story_turning_point", e.target.value)}
                  />
                </Field>
                <Field label="Cómo nació la radio entre amigos">
                  <textarea
                    className="field min-h-16"
                    value={form.story_radio_birth}
                    onChange={(e) => set("story_radio_birth", e.target.value)}
                  />
                </Field>
                <Field label="Recuerdo valioso compartido">
                  <textarea
                    className="field min-h-16"
                    value={form.story_shared_memory}
                    onChange={(e) => set("story_shared_memory", e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Sueños, aspiraciones y metas a futuro">
                <textarea
                  className="field min-h-16"
                  value={form.story_dreams}
                  onChange={(e) => set("story_dreams", e.target.value)}
                />
              </Field>
            </div>

            <div className="flex flex-wrap gap-2">
              <TactileButton type="submit" variant="signal" disabled={busy}>
                {busy ? "Guardando…" : creating ? "Crear locutor" : "Guardar cambios"}
              </TactileButton>
              <TactileButton type="button" variant="ghost" onClick={cancel}>
                Cancelar
              </TactileButton>
            </div>
          </form>
        </AdminSection>
      ) : null}
    </div>
  );
}
