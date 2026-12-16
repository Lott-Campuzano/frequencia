"use client";

import { useEffect, useRef, useState } from "react";
import type { Artist, SongWithArtist } from "@/lib/types";
import { PlusIcon, RefreshIcon, TrashIcon, UploadIcon } from "@/components/icons";
import { AdminSection, ConfirmButton, Field, Notice, adminFetch } from "./admin-ui";

type FormState = {
  artist_id: string;
  title: string;
  genre: string;
  duration_sec: string;
  file_url: string;
  cover_url: string;
};

type ProbeResponse = {
  ok: boolean;
  normalizedUrl: string;
  provider: string;
  durationSec: number | null;
  contentType: string | null;
  bytes: number | null;
  format: string | null;
  error: string | null;
};

type SyncResponse = {
  total: number;
  updated: number;
  failed: number;
};

const EMPTY: FormState = {
  artist_id: "",
  title: "",
  genre: "",
  duration_sec: "",
  file_url: "",
  cover_url: "",
};

function mmss(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "--:--";
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function AdminSongs({
  songs,
  artists,
  reload,
}: {
  songs: SongWithArtist[];
  artists: Artist[];
  reload: () => Promise<void>;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [probing, setProbing] = useState(false);
  const [probeInfo, setProbeInfo] = useState<{ ok: boolean; text: string } | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);
  const lastProbedUrlRef = useRef<string>("");

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function reset() {
    setForm(EMPTY);
    setEditing(null);
    setFile(null);
    setCoverFile(null);
    setProbeInfo(null);
    setError(null);
    lastProbedUrlRef.current = "";
    if (fileRef.current) fileRef.current.value = "";
    if (coverRef.current) coverRef.current.value = "";
  }

  function startEdit(song: SongWithArtist) {
    setEditing(song.id);
    setError(null);
    setOk(null);
    setProbeInfo(null);
    setFile(null);
    setCoverFile(null);
    lastProbedUrlRef.current = song.file_url;
    setForm({
      artist_id: song.artist_id,
      title: song.title,
      genre: song.genre,
      duration_sec: String(song.duration_sec),
      file_url: song.file_url,
      cover_url: song.cover_url ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function probeBrowserDuration(src: string): Promise<number | null> {
    return new Promise((resolve) => {
      try {
        const audio = new Audio();
        audio.preload = "metadata";
        const timeout = window.setTimeout(() => {
          audio.src = "";
          resolve(null);
        }, 7000);
        audio.addEventListener(
          "loadedmetadata",
          () => {
            window.clearTimeout(timeout);
            const dur =
              Number.isFinite(audio.duration) && audio.duration >= 1
                ? Math.round(audio.duration)
                : null;
            audio.src = "";
            resolve(dur);
          },
          { once: true },
        );
        audio.addEventListener(
          "error",
          () => {
            window.clearTimeout(timeout);
            resolve(null);
          },
          { once: true },
        );
        audio.src = src;
      } catch {
        resolve(null);
      }
    });
  }

  function pickFile(selected: File | null) {
    setFile(selected);
    setProbeInfo(null);
    if (!selected) return;
    try {
      const url = URL.createObjectURL(selected);
      void probeBrowserDuration(url).then((dur) => {
        if (dur) {
          update("duration_sec", String(dur));
          setProbeInfo({ ok: true, text: `Duración detectada del archivo: ${mmss(dur)}` });
        }
        URL.revokeObjectURL(url);
      });
    } catch {
      /* duración manual */
    }
  }

  async function probeExternalUrl(targetUrl?: string) {
    const raw = (targetUrl ?? form.file_url).trim();
    if (!/^https?:\/\//i.test(raw)) return;

    setProbing(true);
    setProbeInfo(null);
    lastProbedUrlRef.current = raw;

    try {
      const res = await fetch("/api/admin/probe-audio", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: raw }),
      });
      const data = (await res.json()) as ProbeResponse & { error?: string };

      if (!data.ok) {
        setProbeInfo({
          ok: false,
          text: data.error || "No se pudo verificar el enlace de audio.",
        });
        return;
      }

      if (data.normalizedUrl && data.normalizedUrl !== raw) {
        lastProbedUrlRef.current = data.normalizedUrl;
        update("file_url", data.normalizedUrl);
      }

      let detected = data.durationSec;
      if (!detected) {
        detected = await probeBrowserDuration(data.normalizedUrl || raw);
      }

      if (detected) {
        update("duration_sec", String(detected));
        const normalizedNote =
          data.normalizedUrl && data.normalizedUrl !== raw ? " (enlace normalizado)" : "";
        setProbeInfo({
          ok: true,
          text: `Detectada: ${mmss(detected)} · ${data.format ?? "Audio"} · ${data.provider}${normalizedNote}`,
        });
      } else {
        setProbeInfo({
          ok: true,
          text: `Enlace válido en ${data.provider}; si no aparece la duración, se ajustará al reproducir.`,
        });
      }
    } catch {
      setProbeInfo({
        ok: false,
        text: "No se pudo consultar el enlace ahora. Al guardar se volverá a intentar.",
      });
    } finally {
      setProbing(false);
    }
  }

  // Detecta automáticamente duración y normaliza enlaces al pegar una URL externa (R2, Drive, Dropbox, etc.)
  useEffect(() => {
    const trimmed = form.file_url.trim();
    if (!/^https?:\/\/.+\..+/i.test(trimmed)) return;
    if (trimmed === lastProbedUrlRef.current) return;
    const timer = window.setTimeout(() => {
      void probeExternalUrl(trimmed);
    }, 650);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.file_url]);

  async function syncAllDurations() {
    if (syncingAll) return;
    setSyncingAll(true);
    setError(null);
    setOk(null);
    try {
      const res = await adminFetch<SyncResponse>("/api/admin/songs/sync-durations", {
        method: "POST",
      });
      setOk(
        `Duraciones sincronizadas: ${res.updated} actualizadas de ${res.total} enlaces externos${
          res.failed > 0 ? ` (${res.failed} con aviso)` : ""
        }.`,
      );
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron sincronizar las duraciones.");
    } finally {
      setSyncingAll(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      let fileUrl = form.file_url.trim();
      let coverUrl = form.cover_url.trim();
      let extraPipeline: Record<string, unknown> = {};

      if (file) {
        const body = new FormData();
        body.append("file", file);
        const uploaded = await adminFetch<{
          url: string;
          opus128Url?: string | null;
          opus96Url?: string | null;
          hlsUrl?: string | null;
          waveformUrl?: string | null;
          masterPath?: string | null;
          durationSec?: number;
          originalBytes?: number;
          servedBytes?: number;
          sha256?: string;
          transcoded?: boolean;
        }>("/api/admin/upload", {
          method: "POST",
          body,
        });
        fileUrl = uploaded.url;
        extraPipeline = {
          ...extraPipeline,
          opus_128_url: uploaded.opus128Url ?? null,
          opus_96_url: uploaded.opus96Url ?? null,
          hls_url: uploaded.hlsUrl ?? null,
          waveform_url: uploaded.waveformUrl ?? null,
          master_storage_path: uploaded.masterPath ?? null,
          original_bytes: uploaded.originalBytes ?? null,
          served_bytes: uploaded.servedBytes ?? null,
          media_sha256: uploaded.sha256 ?? null,
          transcode_status: uploaded.transcoded ? "ready" : "queued",
        };
        if (uploaded.durationSec && (!form.duration_sec || Number(form.duration_sec) < 1)) {
          extraPipeline.duration_sec = uploaded.durationSec;
        }
      }

      if (coverFile) {
        const imgBody = new FormData();
        imgBody.append("file", coverFile);
        imgBody.append("folder", "covers");
        const uploadedImg = await adminFetch<{
          url: string;
          cover800Url?: string | null;
          cover200Url?: string | null;
        }>("/api/admin/upload-image", {
          method: "POST",
          body: imgBody,
        });
        coverUrl = uploadedImg.url;
        extraPipeline = {
          ...extraPipeline,
          cover_800_url: uploadedImg.cover800Url ?? uploadedImg.url,
          cover_200_url: uploadedImg.cover200Url ?? uploadedImg.url,
        };
      }

      if (!fileUrl) throw new Error("Sube un archivo de audio o pega una URL.");

      const parsedDuration = Number(form.duration_sec);
      const payload = {
        artist_id: form.artist_id,
        title: form.title,
        genre: form.genre,
        // Si se deja vacío (0), el backend detecta la duración real automáticamente desde el enlace.
        duration_sec:
          Number.isFinite(parsedDuration) && parsedDuration > 0
            ? Math.round(parsedDuration)
            : typeof extraPipeline.duration_sec === "number"
              ? extraPipeline.duration_sec
              : 0,
        file_url: fileUrl,
        cover_url: coverUrl || null,
        ...extraPipeline,
      };

      if (editing) {
        await adminFetch(`/api/admin/songs/${editing}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setOk(`Canción actualizada: ${form.title}.`);
      } else {
        await adminFetch("/api/admin/songs", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setOk(`Canción creada: ${form.title}.`);
      }

      reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la canción.");
    } finally {
      setBusy(false);
    }
  }

  async function ingestExternalToOpus() {
    const raw = form.file_url.trim();
    if (!/^https?:\/\//i.test(raw)) return;
    setProbing(true);
    setError(null);
    setProbeInfo(null);
    try {
      const res = await adminFetch<{
        ok: boolean;
        opus128Url?: string;
        durationSec?: number;
        originalBytes?: number;
        servedBytes?: number;
      }>("/api/admin/ingest", {
        method: "POST",
        body: JSON.stringify({ url: raw, kind: "audio" }),
      });
      if (res.opus128Url) {
        lastProbedUrlRef.current = res.opus128Url;
        update("file_url", res.opus128Url);
      }
      if (res.durationSec) {
        update("duration_sec", String(res.durationSec));
      }
      setProbeInfo({
        ok: true,
        text: `Ingesta OPUS/HLS lista (${Math.round((res.originalBytes ?? 0) / 1024)} KB -> ${Math.round((res.servedBytes ?? 0) / 1024)} KB).`,
      });
    } catch (err) {
      setProbeInfo({
        ok: false,
        text: err instanceof Error ? err.message : "No se pudo procesar el enlace externo.",
      });
    } finally {
      setProbing(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await adminFetch(`/api/admin/songs/${id}`, { method: "DELETE" });
      if (editing === id) reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar la canción.");
    }
  }

  const sorted = [...songs].sort((a, b) => a.title.localeCompare(b.title, "es"));

  return (
    <div className="space-y-4">
      <AdminSection
        title={editing ? "Editar canción" : "Subir canción"}
        description="Subida directa permitida únicamente en MP3, WAV, OGG o FLAC (máx. 200 MB, validado por Magic Bytes y transcodificado a OPUS/HLS) o enlaces públicos de Cloudflare R2, Google Drive, OneDrive, GitHub o URL directa de audio."
      >
        <form onSubmit={submit} className="space-y-4">
          {error ? <Notice tone="error">{error}</Notice> : null}
          {ok ? <Notice tone="ok">{ok}</Notice> : null}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Artista">
              <select
                className="field"
                value={form.artist_id}
                onChange={(e) => update("artist_id", e.target.value)}
                required
              >
                <option value="">Elige un artista…</option>
                {artists.map((artist) => (
                  <option key={artist.id} value={artist.id}>
                    {artist.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Título">
              <input
                className="field"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                required
                maxLength={160}
              />
            </Field>
            <Field label="Género">
              <input
                className="field"
                value={form.genre}
                onChange={(e) => update("genre", e.target.value)}
                required
                maxLength={80}
              />
            </Field>
            <Field
              label="Duración (segundos)"
              hint="Se detecta automáticamente al elegir archivo o pegar URL."
            >
              <input
                type="number"
                min={1}
                max={10800}
                className="field"
                value={form.duration_sec}
                onChange={(e) => update("duration_sec", e.target.value)}
                placeholder={probing ? "Detectando…" : "Automático"}
              />
            </Field>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Field
              label={editing ? "Reemplazar audio (opcional)" : "Archivo de audio (.mp3, .wav, .ogg, .flac)"}
              hint={
                editing
                  ? "Si no eliges archivo, se conserva el audio actual y solo se actualizan los metadatos."
                  : "Otros formatos (.mp4, .webm, .exe, .zip) se rechazan automáticamente."
              }
            >
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line-strong px-3 py-4 text-sm text-muted transition-colors hover:border-signal hover:text-paper">
                <UploadIcon className="h-4 w-4 text-signal" />
                <span className="truncate">{file ? file.name : "Elegir archivo de audio…"}</span>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".mp3,.wav,.ogg,.flac,audio/mpeg,audio/wav,audio/ogg,audio/flac"
                  className="sr-only"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </Field>

            <Field
              label="O URL directa / compartida del audio"
              hint="Cloudflare R2, Google Drive (público), OneDrive (público), GitHub (público) o enlace directo audio/*."
            >
              <div className="flex flex-wrap gap-2">
                <input
                  className="field min-w-[200px] flex-1"
                  value={form.file_url}
                  onChange={(e) => update("file_url", e.target.value)}
                  placeholder="https://…r2.dev/rola.mp3 o enlace público de Drive/OneDrive/GitHub"
                  maxLength={1000}
                />
                <button
                  type="button"
                  onClick={() => void probeExternalUrl()}
                  disabled={probing || !/^https?:\/\//i.test(form.file_url.trim())}
                  className="btn btn-ghost shrink-0 px-3 text-xs"
                  title="Normalizar enlace y detectar duración"
                >
                  {probing ? "Leyendo…" : "Detectar"}
                </button>
                <button
                  type="button"
                  onClick={() => void ingestExternalToOpus()}
                  disabled={probing || !/^https?:\/\//i.test(form.file_url.trim())}
                  className="btn btn-ghost shrink-0 px-3 text-xs"
                  title="Descargar en worker aislado, validar Magic Bytes y convertir a OPUS/HLS"
                >
                  OPUS/HLS
                </button>
              </div>
              {probeInfo ? (
                <p
                  className={`mt-1.5 font-mono text-[11px] ${
                    probeInfo.ok ? "text-acid" : "text-live"
                  }`}
                >
                  {probeInfo.ok ? "✓ " : "✗ "}
                  {probeInfo.text}
                </p>
              ) : null}
            </Field>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Field
              label="Carátula opcional (JPG, PNG o WebP, máx. 10 MB — SVG prohibido)"
              hint="Se sanitiza sin EXIF y se convierte automáticamente a WebP 800×800 y 200×200."
            >
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line-strong px-3 py-3 text-sm text-muted transition-colors hover:border-signal hover:text-paper">
                <UploadIcon className="h-4 w-4 text-acid" />
                <span className="truncate">
                  {coverFile ? coverFile.name : "Subir imagen de carátula…"}
                </span>
                <input
                  ref={coverRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </Field>

            <Field label="O URL directa de carátula (JPG/PNG/WebP — SVG bloqueado)">
              <input
                className="field"
                value={form.cover_url}
                onChange={(e) => update("cover_url", e.target.value)}
                placeholder="https://…/portada.webp"
                maxLength={1000}
              />
            </Field>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-signal" disabled={busy}>
              <PlusIcon className="h-4 w-4" />
              {busy ? "Guardando…" : editing ? "Guardar cambios" : "Agregar canción"}
            </button>
            {editing ? (
              <button type="button" className="btn btn-ghost" onClick={reset}>
                Cancelar edición
              </button>
            ) : null}
          </div>
        </form>
      </AdminSection>

      <AdminSection
        title={`Canciones (${songs.length})`}
        description="Cada play se cuenta al iniciar la canción (candado de 3 minutos por sesión)."
        actions={
          <button
            type="button"
            className="btn btn-ghost min-h-8 px-3 py-1 text-xs"
            onClick={() => void syncAllDurations()}
            disabled={syncingAll || songs.length === 0}
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${syncingAll ? "animate-spin" : ""}`} />
            {syncingAll ? "Sincronizando…" : "Sincronizar duraciones"}
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="admin-table min-w-[720px]">
            <thead>
              <tr>
                <th>Título</th>
                <th>Artista</th>
                <th>Género</th>
                <th>Duración</th>
                <th>Plays</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-muted">
                    Sin canciones todavía.
                  </td>
                </tr>
              ) : (
                sorted.map((song) => (
                  <tr key={song.id}>
                    <td className="font-medium text-paper">{song.title}</td>
                    <td className="text-muted">{song.artist?.name ?? "—"}</td>
                    <td className="font-mono text-xs text-signal">{song.genre}</td>
                    <td className="font-mono text-xs text-muted">{mmss(song.duration_sec)}</td>
                    <td className="font-mono text-xs text-paper">
                      {song.plays_count.toLocaleString("es-MX")}
                    </td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn btn-ghost min-h-8 px-2.5 py-1 text-xs"
                          onClick={() => startEdit(song)}
                        >
                          Editar
                        </button>
                        <ConfirmButton onConfirm={() => remove(song.id)}>
                          <TrashIcon className="h-3.5 w-3.5" />
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminSection>
    </div>
  );
}
