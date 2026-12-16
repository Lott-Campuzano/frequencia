"use client";

import { useState } from "react";
import { TactileButton, TactileSwitch } from "@/design-system/primitives";
import type { Announcement, AnnouncementCategory } from "@/lib/types";
import { AdminSection, ConfirmButton, Field, Notice, adminFetch } from "./admin-ui";

type FormState = {
  title: string;
  summary: string;
  body: string;
  category: AnnouncementCategory;
  cta_label: string;
  cta_url: string;
  is_pinned: boolean;
  is_active: boolean;
};

const EMPTY: FormState = {
  title: "",
  summary: "",
  body: "",
  category: "aviso",
  cta_label: "",
  cta_url: "",
  is_pinned: false,
  is_active: true,
};

/**
 * Gestor de Anuncios del Panel de Administración (Sección 6.3).
 * Todo anuncio activo se renderiza en tiempo real en `/anuncios`.
 */
export function AdminAnnouncements({
  announcements,
  reload,
}: {
  announcements: Announcement[];
  reload: () => Promise<void>;
}) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function startEdit(item: Announcement) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      summary: item.summary,
      body: item.body,
      category: item.category,
      cta_label: item.cta_label ?? "",
      cta_url: item.cta_url ?? "",
      is_pinned: item.is_pinned,
      is_active: item.is_active,
    });
    setOk(null);
    setError(null);
  }

  function reset() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setOk(null);
    setError(null);
    try {
      const payload = {
        ...form,
        cta_label: form.cta_label.trim() || null,
        cta_url: form.cta_url.trim() || null,
      };
      if (editingId) {
        await adminFetch(`/api/admin/announcements/${encodeURIComponent(editingId)}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setOk("Anuncio actualizado en /anuncios.");
      } else {
        await adminFetch("/api/admin/announcements", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setOk("Anuncio publicado en /anuncios.");
      }
      reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el anuncio.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError(null);
    try {
      await adminFetch(`/api/admin/announcements/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (editingId === id) reset();
      setOk("Anuncio eliminado.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <AdminSection
        title={editingId ? "Editar anuncio" : "Nuevo anuncio para /anuncios"}
        description="Publica avisos, eventos culturales, convocatorias o comunicados visibles directamente en la pantalla de Anuncios."
      >
        {ok ? <Notice tone="ok">{ok}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}

        <form onSubmit={submit} className="mt-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Field label="Título">
                <input
                  className="field"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  required
                />
              </Field>
            </div>
            <Field label="Categoría">
              <select
                className="field"
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as AnnouncementCategory }))
                }
              >
                <option value="aviso">Aviso</option>
                <option value="evento">Evento</option>
                <option value="convocatoria">Convocatoria</option>
                <option value="patrocinio">Patrocinio</option>
                <option value="comunidad">Comunidad</option>
              </select>
            </Field>
          </div>

          <Field label="Resumen corto">
            <input
              className="field"
              value={form.summary}
              onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
              required
            />
          </Field>

          <Field label="Detalle completo">
            <textarea
              className="field min-h-24"
              value={form.body}
              onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
              required
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Botón CTA (opcional)">
              <input
                className="field"
                value={form.cta_label}
                onChange={(e) => setForm((p) => ({ ...p, cta_label: e.target.value }))}
                placeholder="ej. Ver detalles"
              />
            </Field>
            <Field label="URL destino CTA (opcional)">
              <input
                className="field"
                value={form.cta_url}
                onChange={(e) => setForm((p) => ({ ...p, cta_url: e.target.value }))}
                placeholder="https://... o /participa"
              />
            </Field>
          </div>

          <div className="grid gap-3 rounded-xl border border-line bg-surface-2/40 p-3 sm:grid-cols-2">
            <TactileSwitch
              checked={form.is_pinned}
              onChange={(v) => setForm((p) => ({ ...p, is_pinned: v }))}
              label="Destacar arriba"
            />
            <TactileSwitch
              checked={form.is_active}
              onChange={(v) => setForm((p) => ({ ...p, is_active: v }))}
              label="Visible públicamente"
            />
          </div>

          <div className="flex gap-2">
            <TactileButton type="submit" variant="signal" disabled={busy}>
              {busy ? "Guardando…" : editingId ? "Guardar cambios" : "Publicar anuncio"}
            </TactileButton>
            {editingId ? (
              <TactileButton type="button" variant="ghost" onClick={reset}>
                Cancelar
              </TactileButton>
            ) : null}
          </div>
        </form>
      </AdminSection>

      <AdminSection title={`Anuncios registrados (${announcements.length})`}>
        <div className="divide-y divide-line">
          {announcements.length === 0 ? (
            <p className="py-4 text-sm text-muted">No hay anuncios creados todavía.</p>
          ) : (
            announcements.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-paper">{item.title}</span>
                    <span className="pill text-[10px] uppercase">{item.category}</span>
                    {!item.is_active ? (
                      <span className="pill text-[10px] text-muted">Oculto</span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-muted">{item.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  <TactileButton size="sm" onClick={() => startEdit(item)}>
                    Editar
                  </TactileButton>
                  <ConfirmButton
                    label="Borrar"
                    confirmLabel="¿Seguro?"
                    busy={busy}
                    onConfirm={() => void remove(item.id)}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </AdminSection>
    </div>
  );
}
