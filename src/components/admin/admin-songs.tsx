"use client";

import { useRef, useState } from "react";
import type { Artist, SongWithArtist } from "@/lib/types";
import { PlusIcon, TrashIcon, UploadIcon } from "@/components/icons";
import { AdminSection, ConfirmButton, Field, Notice, adminFetch } from "./admin-ui";

type FormState = {
  artist_id: string;
  title: string;
  genre: string;
  duration_sec: string;
  file_url: string;
  cover_url: string;
};

const EMPTY: FormState = {
  artist_id: "",
  title: "",
  genre: "",
  duration_sec: "30",
  file_url: "",
  cover_url: "",
};

function mmss(seconds: number): string {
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
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function reset() {
    setForm(EMPTY);
    setEditing(null);
    setFile(null);
    setCoverFile(null);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
    if (coverRef.current) coverRef.current.value = "";
  }

  function startEdit(song: SongWithArtist) {
    setEditing(song.id);
    setError(null);
    setOk(null);
    setFile(null);
    setCoverFile(null);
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

  function pickFile(selected: File | null) {
    setFile(selected);
    if (!selected) return;
    try {
      const url = URL.createObjectURL(selected);
      const audio = new Audio();
      audio.preload = "metadata";
      audio.src = url;
      audio.addEventListener(
        "loadedmetadata",
        () => {
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            update("duration_sec", String(Math.round(audio.duration)));
          }
          URL.revokeObjectURL(url);
        },
        { once: true },
      );
    } catch {
      /* duración manual */
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      let fileUrl = form.file_url;
      let coverUrl = form.cover_url.trim();

      if (file) {
        const body = new FormData();
        body.append("file", file);
        const uploaded = await adminFetch<{ url: string }>("/api/admin/upload", {
          method: "POST",
          body,
        });
        fileUrl = uploaded.url;
      }

      if (coverFile) {
        const imgBody = new FormData();
        imgBody.append("file", coverFile);
        imgBody.append("folder", "covers");
        const uploadedImg = await adminFetch<{ url: string }>("/api/admin/upload-image", {
          method: "POST",
          body: imgBody,
        });
        coverUrl = uploadedImg.url;
      }

      if (!fileUrl) throw new Error("Sube un archivo de audio o pega una URL.");

      const payload = {
        artist_id: form.artist_id,
        title: form.title,
        genre: form.genre,
        duration_sec: Number(form.duration_sec) || 30,
        file_url: fileUrl,
        cover_url: coverUrl || null,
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
        description="MP3, WAV, M4A, OGG, FLAC o AAC hasta 40 MB (o URL de Cloudflare R2). Si no subes carátula, el reproductor genera una automáticamente."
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
            <Field label="Duración (segundos)" hint="Se calcula sola al elegir el audio.">
              <input
                type="number"
                min={1}
                max={10800}
                className="field"
                value={form.duration_sec}
                onChange={(e) => update("duration_sec", e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Field
              label={editing ? "Reemplazar audio (opcional)" : "Archivo de audio"}
              hint={editing ? "Si no eliges archivo, se conserva el audio actual." : undefined}
            >
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line-strong px-3 py-4 text-sm text-muted transition-colors hover:border-signal hover:text-paper">
                <UploadIcon className="h-4 w-4 text-signal" />
                <span className="truncate">{file ? file.name : "Elegir archivo de audio…"}</span>
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac"
                  className="sr-only"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </Field>

            <Field
              label="O URL directa del audio"
              hint="Ideal para Cloudflare R2 o Supabase Storage."
            >
              <input
                className="field"
                value={form.file_url}
                onChange={(e) => update("file_url", e.target.value)}
                placeholder="https://musica.tudominio.com/cancion.mp3"
                maxLength={1000}
              />
            </Field>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Field
              label="Carátula opcional (JPG, PNG o WebP, máx. 5 MB)"
              hint="Si queda vacío, el reproductor genera una carátula automática."
            >
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line-strong px-3 py-3 text-sm text-muted transition-colors hover:border-signal hover:text-paper">
                <UploadIcon className="h-4 w-4 text-acid" />
                <span className="truncate">
                  {coverFile ? coverFile.name : "Subir imagen de carátula…"}
                </span>
                <input
                  ref={coverRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </Field>

            <Field label="O URL directa de carátula (opcional)">
              <input
                className="field"
                value={form.cover_url}
                onChange={(e) => update("cover_url", e.target.value)}
                placeholder="https://…/portada.jpg"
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
