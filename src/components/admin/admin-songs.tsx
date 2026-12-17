"use client";

/**
 * Panel de ingesta ultrarrápida y catálogo musical de `/admin` (v3.1.0).
 *
 * Controles obligatorios de Sección 6:
 * 1. Zona 1 (Audio): "arrastra tu audio o pega link de Drive / R2 / OneDrive / GitHub"
 *    con drag-and-drop real, detección de duración y transcodificación segura OPUS/HLS.
 * 2. Zona 2 (Portada): "arrastra tu portada o pega link" con sanitización WebP 800/200px
 *    (SVG estrictamente prohibido) y vista previa inmediata del `cover-200.webp` generado.
 * 3. Lista de procesamiento: nombre, formato original, peso original -> peso optimizado,
 *    tiempo de conversión y estado `"listo para radio"`.
 */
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

type ProcessingJob = {
  id: string;
  kind: "audio" | "cover";
  name: string;
  originalFormat: string;
  originalBytes: number;
  optimizedBytes: number;
  conversionMs: number;
  status: "procesando" | "listo para radio" | "error";
  preview200Url?: string | null;
  error?: string | null;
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

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDurationMs(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`;
}

function extFromNameOrUrl(input: string, fallback: string): string {
  const clean = input.split("?")[0].split("#")[0];
  const match = clean.match(/\.([a-z0-9]{2,5})$/i);
  return match ? match[1].toUpperCase() : fallback;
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
  const [audioDragOver, setAudioDragOver] = useState(false);
  const [coverDragOver, setCoverDragOver] = useState(false);
  const [coverPreview200, setCoverPreview200] = useState<string | null>(null);
  const [pipelineMeta, setPipelineMeta] = useState<Record<string, unknown>>({});
  const [jobs, setJobs] = useState<ProcessingJob[]>([]);
  const [busy, setBusy] = useState(false);
  const [probing, setProbing] = useState(false);
  const [ingestingCover, setIngestingCover] = useState(false);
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
    setCoverPreview200(null);
    setPipelineMeta({});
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
    setCoverPreview200(song.cover_200_url ?? song.cover_800_url ?? song.cover_url ?? null);
    setPipelineMeta({});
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
    if (!form.title) {
      update("title", selected.name.replace(/\.[^.]+$/, "").slice(0, 140));
    }
    try {
      const url = URL.createObjectURL(selected);
      void probeBrowserDuration(url).then((dur) => {
        if (dur) {
          update("duration_sec", String(dur));
          setProbeInfo({
            ok: true,
            text: `Audio listo para transcodificar (${extFromNameOrUrl(selected.name, "AUDIO")} · ${formatBytes(selected.size)} · ${mmss(dur)})`,
          });
        }
        URL.revokeObjectURL(url);
      });
    } catch {
      /* duración manual */
    }
  }

  function pickCoverFile(selected: File | null) {
    if (selected && /\.svg$/i.test(selected.name)) {
      setError("Formato .svg estrictamente prohibido en portadas por seguridad anti-XSS.");
      return;
    }
    setCoverFile(selected);
    if (!selected) return;
    setError(null);
    try {
      const preview = URL.createObjectURL(selected);
      setCoverPreview200(preview);
    } catch {
      /* ignorar */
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

  async function ingestExternalToOpus() {
    const raw = form.file_url.trim();
    if (!/^https?:\/\//i.test(raw)) return;
    setProbing(true);
    setError(null);
    setProbeInfo(null);

    const jobId = `job-audio-${Date.now()}`;
    const started = performance.now();
    const label = form.title.trim() || raw.split("/").pop()?.split("?")[0] || "Audio externo";
    const fmt = extFromNameOrUrl(raw, "URL");
    setJobs((prev) => [
      {
        id: jobId,
        kind: "audio",
        name: label,
        originalFormat: fmt,
        originalBytes: 0,
        optimizedBytes: 0,
        conversionMs: 0,
        status: "procesando",
      },
      ...prev,
    ]);

    try {
      const res = await adminFetch<{
        ok: boolean;
        opus128Url?: string;
        opus96Url?: string | null;
        hlsUrl?: string | null;
        waveformUrl?: string | null;
        masterPath?: string | null;
        durationSec?: number;
        originalBytes?: number;
        servedBytes?: number;
        sha256?: string;
      }>("/api/admin/ingest", {
        method: "POST",
        body: JSON.stringify({ url: raw, kind: "audio" }),
      });
      const elapsed = Math.round(performance.now() - started);
      if (res.opus128Url) {
        lastProbedUrlRef.current = res.opus128Url;
        update("file_url", res.opus128Url);
      }
      if (res.durationSec) {
        update("duration_sec", String(res.durationSec));
      }
      setPipelineMeta((prev) => ({
        ...prev,
        opus_128_url: res.opus128Url ?? null,
        opus_96_url: res.opus96Url ?? null,
        hls_url: res.hlsUrl ?? null,
        waveform_url: res.waveformUrl ?? null,
        master_storage_path: res.masterPath ?? null,
        original_bytes: res.originalBytes ?? null,
        served_bytes: res.servedBytes ?? null,
        media_sha256: res.sha256 ?? null,
        transcode_status: "ready",
      }));
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? {
                ...j,
                originalBytes: res.originalBytes ?? 0,
                optimizedBytes: res.servedBytes ?? 0,
                conversionMs: elapsed,
                status: "listo para radio",
              }
            : j,
        ),
      );
      setProbeInfo({
        ok: true,
        text: `Listo para radio: ${formatBytes(res.originalBytes)} -> ${formatBytes(res.servedBytes)} en ${formatDurationMs(elapsed)}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo procesar el enlace externo.";
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: "error", error: msg } : j)),
      );
      setProbeInfo({ ok: false, text: msg });
    } finally {
      setProbing(false);
    }
  }

  async function ingestExternalCover() {
    const raw = form.cover_url.trim();
    if (!/^https?:\/\//i.test(raw)) return;
    if (/\.svg(\?|$)/i.test(raw)) {
      setError("Las portadas en formato .svg están prohibidas.");
      return;
    }
    setIngestingCover(true);
    setError(null);

    const jobId = `job-cover-${Date.now()}`;
    const started = performance.now();
    const label = raw.split("/").pop()?.split("?")[0] || "Portada externa";
    setJobs((prev) => [
      {
        id: jobId,
        kind: "cover",
        name: label,
        originalFormat: extFromNameOrUrl(raw, "IMG"),
        originalBytes: 0,
        optimizedBytes: 0,
        conversionMs: 0,
        status: "procesando",
      },
      ...prev,
    ]);

    try {
      const res = await adminFetch<{
        ok: boolean;
        cover800Url?: string;
        cover200Url?: string;
        originalBytes?: number;
        servedBytes?: number;
      }>("/api/admin/ingest", {
        method: "POST",
        body: JSON.stringify({ url: raw, kind: "cover" }),
      });
      const elapsed = Math.round(performance.now() - started);
      const url800 = res.cover800Url ?? raw;
      const url200 = res.cover200Url ?? url800;
      update("cover_url", url800);
      setCoverPreview200(url200);
      setPipelineMeta((prev) => ({
        ...prev,
        cover_800_url: url800,
        cover_200_url: url200,
      }));
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? {
                ...j,
                originalBytes: res.originalBytes ?? 0,
                optimizedBytes: res.servedBytes ?? 0,
                conversionMs: elapsed,
                preview200Url: url200,
                status: "listo para radio",
              }
            : j,
        ),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo convertir la portada a WebP.";
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: "error", error: msg } : j)),
      );
      setError(msg);
    } finally {
      setIngestingCover(false);
    }
  }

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
      let extraPipeline: Record<string, unknown> = { ...pipelineMeta };

      if (file) {
        const jobId = `up-audio-${Date.now()}`;
        const started = performance.now();
        setJobs((prev) => [
          {
            id: jobId,
            kind: "audio",
            name: form.title.trim() || file.name,
            originalFormat: extFromNameOrUrl(file.name, "AUDIO"),
            originalBytes: file.size,
            optimizedBytes: 0,
            conversionMs: 0,
            status: "procesando",
          },
          ...prev,
        ]);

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
        const elapsed = Math.round(performance.now() - started);
        fileUrl = uploaded.url;
        extraPipeline = {
          ...extraPipeline,
          opus_128_url: uploaded.opus128Url ?? null,
          opus_96_url: uploaded.opus96Url ?? null,
          hls_url: uploaded.hlsUrl ?? null,
          waveform_url: uploaded.waveformUrl ?? null,
          master_storage_path: uploaded.masterPath ?? null,
          original_bytes: uploaded.originalBytes ?? file.size,
          served_bytes: uploaded.servedBytes ?? null,
          media_sha256: uploaded.sha256 ?? null,
          transcode_status: uploaded.transcoded ? "ready" : "queued",
        };
        if (uploaded.durationSec && (!form.duration_sec || Number(form.duration_sec) < 1)) {
          extraPipeline.duration_sec = uploaded.durationSec;
        }
        setJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  originalBytes: uploaded.originalBytes ?? file.size,
                  optimizedBytes: uploaded.servedBytes ?? 0,
                  conversionMs: elapsed,
                  status: "listo para radio",
                }
              : j,
          ),
        );
      }

      if (coverFile) {
        const jobId = `up-cover-${Date.now()}`;
        const started = performance.now();
        setJobs((prev) => [
          {
            id: jobId,
            kind: "cover",
            name: coverFile.name,
            originalFormat: extFromNameOrUrl(coverFile.name, "IMG"),
            originalBytes: coverFile.size,
            optimizedBytes: 0,
            conversionMs: 0,
            status: "procesando",
          },
          ...prev,
        ]);

        const imgBody = new FormData();
        imgBody.append("file", coverFile);
        imgBody.append("folder", "covers");
        const uploadedImg = await adminFetch<{
          url: string;
          cover800Url?: string | null;
          cover200Url?: string | null;
          originalBytes?: number;
          servedBytes?: number;
        }>("/api/admin/upload-image", {
          method: "POST",
          body: imgBody,
        });
        const elapsed = Math.round(performance.now() - started);
        coverUrl = uploadedImg.url;
        const preview200 = uploadedImg.cover200Url ?? uploadedImg.url;
        setCoverPreview200(preview200);
        extraPipeline = {
          ...extraPipeline,
          cover_800_url: uploadedImg.cover800Url ?? uploadedImg.url,
          cover_200_url: preview200,
        };
        setJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  originalBytes: uploadedImg.originalBytes ?? coverFile.size,
                  optimizedBytes: uploadedImg.servedBytes ?? 0,
                  conversionMs: elapsed,
                  preview200Url: preview200,
                  status: "listo para radio",
                }
              : j,
          ),
        );
      }

      if (!fileUrl) throw new Error("Arrastra un archivo de audio o pega una URL pública.");

      const parsedDuration = Number(form.duration_sec);
      const payload = {
        artist_id: form.artist_id,
        title: form.title,
        genre: form.genre,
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
        setOk(`Canción lista para radio: ${form.title}.`);
      }

      reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la canción.");
    } finally {
      setBusy(false);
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
        title={editing ? "Editar canción" : "Ingesta ultrarrápida (<800 ms)"}
        description="Cuarentena aislada, validación Magic Bytes, anti-SSRF y transcodificación automática a OPUS 128k/96k + HLS + WebP 800/200 px. Nunca se sirve el archivo original."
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
              hint="Detección automática por archivo o enlace."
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

          {/* Dos zonas obligatorias de ingesta (Sección 6) */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Zona 1: Audio */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setAudioDragOver(true);
              }}
              onDragLeave={() => setAudioDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setAudioDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) pickFile(dropped);
              }}
              className={`space-y-3 rounded-xl border-2 border-dashed p-4 transition-colors ${
                audioDragOver
                  ? "border-signal bg-signal/10"
                  : "border-line-strong bg-surface-2/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-paper">
                    Arrastra tu audio o pega link de Drive / R2 / OneDrive / GitHub
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Permitidos: .mp3, .wav, .ogg, .flac (máx. 200 MB · normalizado -14 LUFS)
                  </p>
                </div>
                <UploadIcon className="h-5 w-5 shrink-0 text-signal" />
              </div>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-2.5 text-xs font-medium text-paper transition-colors hover:border-signal">
                <span className="truncate">
                  {file ? `Archivo seleccionado: ${file.name} (${formatBytes(file.size)})` : "Seleccionar archivo de audio…"}
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".mp3,.wav,.ogg,.flac,audio/mpeg,audio/wav,audio/ogg,audio/flac"
                  className="sr-only"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <input
                  className="field min-w-[180px] flex-1"
                  value={form.file_url}
                  onChange={(e) => update("file_url", e.target.value)}
                  placeholder="Pega link de Drive / R2 / OneDrive / GitHub"
                  maxLength={1000}
                />
                <button
                  type="button"
                  onClick={() => void probeExternalUrl()}
                  disabled={probing || !/^https?:\/\//i.test(form.file_url.trim())}
                  className="btn btn-ghost shrink-0 px-2.5 text-xs"
                >
                  {probing ? "Leyendo…" : "Detectar"}
                </button>
                <button
                  type="button"
                  onClick={() => void ingestExternalToOpus()}
                  disabled={probing || !/^https?:\/\//i.test(form.file_url.trim())}
                  className="btn btn-signal shrink-0 px-2.5 text-xs"
                  title="Resolver enlace, validar Magic Bytes y convertir a OPUS/HLS"
                >
                  Convertir OPUS/HLS
                </button>
              </div>

              {probeInfo ? (
                <p className={`font-mono text-[11px] ${probeInfo.ok ? "text-signal" : "text-live"}`}>
                  {probeInfo.ok ? "✓ " : "✗ "}
                  {probeInfo.text}
                </p>
              ) : null}
            </div>

            {/* Zona 2: Portada + Vista previa WebP 200px */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setCoverDragOver(true);
              }}
              onDragLeave={() => setCoverDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setCoverDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) pickCoverFile(dropped);
              }}
              className={`space-y-3 rounded-xl border-2 border-dashed p-4 transition-colors ${
                coverDragOver
                  ? "border-signal bg-signal/10"
                  : "border-line-strong bg-surface-2/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-paper">
                    Arrastra tu portada o pega link
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    JPG, PNG o WebP (máx. 10 MB · SVG prohibido · salida cover-800.webp y cover-200.webp)
                  </p>
                </div>
                <UploadIcon className="h-5 w-5 shrink-0 text-signal" />
              </div>

              <div className="flex items-center gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
                  {coverPreview200 ? (
                    <img
                      src={coverPreview200}
                      alt="Vista previa portada WebP 200px"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center font-mono text-[10px] text-muted">
                      200px
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <label className="flex cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-paper transition-colors hover:border-signal">
                    <span className="truncate">
                      {coverFile ? coverFile.name : "Seleccionar portada (JPG/PNG/WebP)…"}
                    </span>
                    <input
                      ref={coverRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => pickCoverFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  <div className="flex gap-2">
                    <input
                      className="field min-w-0 flex-1"
                      value={form.cover_url}
                      onChange={(e) => update("cover_url", e.target.value)}
                      placeholder="Pega link de portada (Drive / R2 / GitHub / URL)"
                      maxLength={1000}
                    />
                    <button
                      type="button"
                      onClick={() => void ingestExternalCover()}
                      disabled={ingestingCover || !/^https?:\/\//i.test(form.cover_url.trim())}
                      className="btn btn-ghost shrink-0 px-2.5 text-xs"
                    >
                      {ingestingCover ? "WebP…" : "Sanitizar WebP"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-signal" disabled={busy}>
              <PlusIcon className="h-4 w-4" />
              {busy ? "Procesando y guardando…" : editing ? "Guardar cambios" : "Agregar a la radio"}
            </button>
            {editing ? (
              <button type="button" className="btn btn-ghost" onClick={reset}>
                Cancelar edición
              </button>
            ) : null}
          </div>
        </form>
      </AdminSection>

      {/* Lista en vivo de procesamiento (nombre, formato original, peso original -> optimizado, tiempo, listo para radio) */}
      {jobs.length > 0 ? (
        <AdminSection
          title="Lista de procesamiento de medios"
          description="Seguimiento en vivo de conversión OPUS/HLS y sanitización WebP."
        >
          <div className="overflow-x-auto">
            <table className="admin-table w-full">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Formato</th>
                  <th>Peso original → optimizado</th>
                  <th>Tiempo</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="font-medium text-paper">
                      <div className="flex items-center gap-2">
                        {job.preview200Url ? (
                          <img
                            src={job.preview200Url}
                            alt={`Miniatura ${job.name}`}
                            className="h-8 w-8 shrink-0 rounded border border-line object-cover"
                          />
                        ) : null}
                        <span className="truncate max-w-[160px]">{job.name}</span>
                      </div>
                    </td>
                    <td className="font-mono text-xs text-muted">{job.originalFormat}</td>
                    <td className="whitespace-nowrap font-mono text-xs text-paper">
                      {formatBytes(job.originalBytes)} → {formatBytes(job.optimizedBytes)}
                    </td>
                    <td className="whitespace-nowrap font-mono text-xs text-muted">
                      {formatDurationMs(job.conversionMs)}
                    </td>
                    <td>
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                          job.status === "listo para radio"
                            ? "bg-signal/15 text-signal"
                            : job.status === "error"
                              ? "bg-live/15 text-live"
                              : "bg-surface-2 text-muted"
                        }`}
                      >
                        {job.status}
                      </span>
                      {job.error ? (
                        <p className="mt-1 text-[11px] text-live">{job.error}</p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AdminSection>
      ) : null}

      <AdminSection
        title={`Canciones (${songs.length})`}
        description="Edita metadatos sin resubir el audio. Las miniaturas muestran el WebP 200px generado."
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
          <table className="admin-table min-w-[760px]">
            <thead>
              <tr>
                <th>Portada</th>
                <th>Título</th>
                <th>Artista</th>
                <th>Optimización</th>
                <th>Duración</th>
                <th>Plays</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-muted">
                    Sin canciones todavía.
                  </td>
                </tr>
              ) : (
                sorted.map((song) => {
                  const thumb = song.cover_200_url || song.cover_800_url || song.cover_url;
                  const optimized = Boolean(song.opus_128_url || song.hls_url);
                  return (
                    <tr key={song.id}>
                      <td>
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={`Portada ${song.title}`}
                            loading="lazy"
                            className="h-9 w-9 rounded border border-line object-cover"
                          />
                        ) : (
                          <span className="inline-grid h-9 w-9 place-items-center rounded border border-line bg-surface-2 font-mono text-[10px] text-muted">
                            —
                          </span>
                        )}
                      </td>
                      <td className="font-medium text-paper">
                        <div>{song.title}</div>
                        <div className="font-mono text-[10px] text-signal">{song.genre}</div>
                      </td>
                      <td className="text-muted">{song.artist?.name ?? "—"}</td>
                      <td className="font-mono text-[11px]">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 ${
                            optimized ? "bg-signal/15 text-signal" : "bg-surface-2 text-muted"
                          }`}
                        >
                          {optimized ? "listo para radio" : "enlace directo"}
                        </span>
                        {song.original_bytes && song.served_bytes ? (
                          <div className="mt-0.5 text-[10px] text-muted">
                            {formatBytes(song.original_bytes)} → {formatBytes(song.served_bytes)}
                          </div>
                        ) : null}
                      </td>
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </AdminSection>
    </div>
  );
}
