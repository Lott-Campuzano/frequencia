"use client";

import { useState } from "react";
import type { Artist } from "@/lib/types";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { AdminSection, ConfirmButton, Field, Notice, adminFetch } from "./admin-ui";

type FormState = {
  name: string;
  city: string;
  state: string;
  genre: string;
  bio_short: string;
  instagram: string;
  is_active: boolean;
};

const EMPTY: FormState = {
  name: "",
  city: "",
  state: "Estado de México",
  genre: "",
  bio_short: "",
  instagram: "",
  is_active: true,
};

export function AdminArtists({
  artists,
  reload,
}: {
  artists: Artist[];
  reload: () => Promise<void>;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function reset() {
    setForm(EMPTY);
    setEditing(null);
    setError(null);
  }

  function startEdit(artist: Artist) {
    setEditing(artist.id);
    setError(null);
    setOk(null);
    setForm({
      name: artist.name,
      city: artist.city,
      state: artist.state,
      genre: artist.genre,
      bio_short: artist.bio_short ?? "",
      instagram: artist.instagram ?? "",
      is_active: artist.is_active,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const payload = {
        ...form,
        bio_short: form.bio_short.trim() || null,
        instagram: form.instagram.trim() || null,
      };
      if (editing) {
        await adminFetch(`/api/admin/artists/${editing}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setOk(`Artista actualizado: ${form.name}.`);
      } else {
        await adminFetch("/api/admin/artists", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setOk(`Artista creado: ${form.name}.`);
      }
      setForm(EMPTY);
      setEditing(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el artista.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    setOk(null);
    try {
      const res = await adminFetch<{ deletedSongs?: number; deletedFiles?: number }>(
        `/api/admin/artists/${id}`,
        { method: "DELETE" },
      );
      if (editing === id) reset();
      setOk(
        `Artista eliminado en cascada (${res.deletedSongs ?? 0} canciones y ${res.deletedFiles ?? 0} archivos borrados).`,
      );
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar el artista.");
    }
  }

  return (
    <div className="space-y-4">
      <AdminSection
        title={editing ? "Editar artista" : "Nuevo artista"}
        description="La bio corta permite que el locutor presente al artista al aire sin inventar datos. Eliminar un artista borra toda su discografía y archivos en cascada."
      >
        <form onSubmit={submit} className="space-y-4">
          {error ? <Notice tone="error">{error}</Notice> : null}
          {ok ? <Notice tone="ok">{ok}</Notice> : null}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Nombre artístico">
              <input
                className="field"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                required
                maxLength={120}
              />
            </Field>
            <Field label="Ciudad">
              <input
                className="field"
                value={form.city}
                onChange={(e) => update("city", e.target.value)}
                required
                maxLength={80}
              />
            </Field>
            <Field label="Estado">
              <input
                className="field"
                value={form.state}
                onChange={(e) => update("state", e.target.value)}
                required
                maxLength={80}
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
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <Field
              label={`Bio corta (${form.bio_short.length}/400)`}
              hint="Sin bio, el segmento de voz se bloquea con el mensaje “Falta bio_short”."
              className="lg:col-span-2"
            >
              <textarea
                className="field min-h-24 resize-y"
                value={form.bio_short}
                onChange={(e) => update("bio_short", e.target.value)}
                maxLength={400}
                placeholder="Una o dos frases reales: de dónde es, cómo graba, qué le importa."
              />
            </Field>
            <div className="space-y-3">
              <Field label="Instagram" hint="Opcional. Solo el usuario, sin URL.">
                <input
                  className="field"
                  value={form.instagram}
                  onChange={(e) => update("instagram", e.target.value)}
                  maxLength={80}
                  placeholder="@artista"
                />
              </Field>
              <label className="flex items-center gap-2 border border-line px-3 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => update("is_active", e.target.checked)}
                  className="h-4 w-4 accent-[var(--acid)]"
                />
                Activo en la rotación
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-acid" disabled={busy}>
              <PlusIcon className="h-4 w-4" />
              {busy ? "Guardando…" : editing ? "Guardar cambios" : "Crear artista"}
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
        title={`Artistas (${artists.length})`}
        description="Los artistas inactivos no entran a la cola ni cuentan para la programación."
      >
        <div className="overflow-x-auto">
          <table className="admin-table min-w-[760px]">
            <thead>
              <tr>
                <th>Artista</th>
                <th>Ciudad</th>
                <th>Género</th>
                <th>Bio</th>
                <th>Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {artists.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-muted">
                    Sin artistas todavía.
                  </td>
                </tr>
              ) : (
                artists.map((artist) => (
                  <tr key={artist.id}>
                    <td>
                      <p className="text-paper">{artist.name}</p>
                      <p className="font-mono text-[10px] text-muted">
                        {artist.instagram ?? "sin instagram"}
                      </p>
                    </td>
                    <td className="text-muted">
                      {artist.city}, {artist.state}
                    </td>
                    <td className="font-mono text-[11px] uppercase tracking-[0.1em] text-signal">
                      {artist.genre}
                    </td>
                    <td className="max-w-[260px]">
                      {artist.bio_short ? (
                        <span className="line-clamp-2 text-muted">{artist.bio_short}</span>
                      ) : (
                        <span className="text-signal">Falta bio_short</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`pill ${
                          artist.is_active ? "border-acid/50 text-acid" : "text-muted"
                        }`}
                      >
                        {artist.is_active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn btn-ghost px-2.5 py-1.5 text-[10px]"
                          onClick={() => startEdit(artist)}
                        >
                          Editar
                        </button>
                        <ConfirmButton onConfirm={() => remove(artist.id)}>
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
