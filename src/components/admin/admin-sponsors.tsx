"use client";

import { useState } from "react";
import type { Sponsor } from "@/lib/types";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { AdminSection, ConfirmButton, Field, Notice, adminFetch } from "./admin-ui";

const BLOCKS = ["Mañana", "Tarde", "Atardecer", "Noche"];

type FormState = {
  name: string;
  block: string;
  message_text: string;
  is_active: boolean;
};

const EMPTY: FormState = {
  name: "",
  block: "Mañana",
  message_text: "",
  is_active: true,
};

export function AdminSponsors({
  sponsors,
  reload,
}: {
  sponsors: Sponsor[];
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

  function startEdit(sponsor: Sponsor) {
    setEditing(sponsor.id);
    setError(null);
    setOk(null);
    setForm({
      name: sponsor.name,
      block: sponsor.block,
      message_text: sponsor.message_text,
      is_active: sponsor.is_active,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      if (editing) {
        await adminFetch(`/api/admin/sponsors/${editing}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
        setOk(`Patrocinador actualizado: ${form.name}.`);
      } else {
        await adminFetch("/api/admin/sponsors", {
          method: "POST",
          body: JSON.stringify(form),
        });
        setOk(`Patrocinador creado: ${form.name}.`);
      }
      reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el patrocinador.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await adminFetch(`/api/admin/sponsors/${id}`, { method: "DELETE" });
      if (editing === id) reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar el patrocinador.");
    }
  }

  async function toggle(sponsor: Sponsor) {
    setError(null);
    try {
      await adminFetch(`/api/admin/sponsors/${sponsor.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !sponsor.is_active }),
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado.");
    }
  }

  return (
    <div className="space-y-4">
      <AdminSection
        title={editing ? "Editar patrocinador" : "Nuevo patrocinador"}
        description="El locutor menciona al patrocinador del bloque una sola vez, de forma natural, dentro de su llamada."
      >
        <form onSubmit={submit} className="space-y-4">
          {error ? <Notice tone="error">{error}</Notice> : null}
          {ok ? <Notice tone="ok">{ok}</Notice> : null}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Nombre del negocio" className="lg:col-span-2">
              <input
                className="field"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                required
                maxLength={120}
              />
            </Field>
            <Field label="Bloque">
              <select
                className="field"
                value={form.block}
                onChange={(e) => update("block", e.target.value)}
              >
                {BLOCKS.map((block) => (
                  <option key={block} value={block}>
                    {block}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex items-end">
              <label className="flex h-11 w-full items-center gap-2 border border-line px-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => update("is_active", e.target.checked)}
                  className="h-4 w-4 accent-[var(--acid)]"
                />
                Activo
              </label>
            </div>
          </div>

          <Field
            label={`Mensaje (${form.message_text.length}/400)`}
            hint="Un dato concreto y útil: ubicación, horario, promoción. Nada de “el mejor de la zona”."
          >
            <textarea
              className="field min-h-20 resize-y"
              value={form.message_text}
              onChange={(e) => update("message_text", e.target.value)}
              required
              maxLength={400}
            />
          </Field>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-acid" disabled={busy}>
              <PlusIcon className="h-4 w-4" />
              {busy ? "Guardando…" : editing ? "Guardar cambios" : "Crear patrocinador"}
            </button>
            {editing ? (
              <button type="button" className="btn btn-ghost" onClick={reset}>
                Cancelar edición
              </button>
            ) : null}
          </div>
        </form>
      </AdminSection>

      <AdminSection title={`Patrocinadores (${sponsors.length})`}>
        <div className="overflow-x-auto">
          <table className="admin-table min-w-[680px]">
            <thead>
              <tr>
                <th>Negocio</th>
                <th>Bloque</th>
                <th>Mensaje</th>
                <th>Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sponsors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-muted">
                    Sin patrocinadores todavía.
                  </td>
                </tr>
              ) : (
                sponsors.map((sponsor) => (
                  <tr key={sponsor.id}>
                    <td className="text-paper">{sponsor.name}</td>
                    <td className="font-mono text-[11px] uppercase tracking-[0.1em] text-signal">
                      {sponsor.block}
                    </td>
                    <td className="max-w-[300px] text-muted">{sponsor.message_text}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => toggle(sponsor)}
                        className={`pill ${
                          sponsor.is_active ? "border-acid/50 text-acid" : "text-muted"
                        }`}
                        aria-label={`Marcar ${sponsor.name} como ${
                          sponsor.is_active ? "inactivo" : "activo"
                        }`}
                      >
                        {sponsor.is_active ? "Activo" : "Inactivo"}
                      </button>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          className="btn btn-ghost px-2.5 py-1.5 text-[10px]"
                          onClick={() => startEdit(sponsor)}
                        >
                          Editar
                        </button>
                        <ConfirmButton onConfirm={() => remove(sponsor.id)}>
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
