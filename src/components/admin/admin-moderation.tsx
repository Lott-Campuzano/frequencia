"use client";

import { useState } from "react";
import { TactileButton, TactileSwitch } from "@/design-system/primitives";
import type {
  MediaSecurityLog,
  ModerationCategory,
  ModerationLog,
  ModerationScope,
  ModerationTerm,
} from "@/lib/types";
import { AdminSection, ConfirmButton, Field, Notice, adminFetch } from "./admin-ui";

/**
 * Panel de Moderación Inteligente y Auditoría Anti-Malware (Sección 6.4 y 3.4).
 * Permite añadir, editar, activar/desactivar o eliminar palabras, nombres, apodos
 * o términos prohibidos en tiempo real.
 */
export function AdminModeration({
  terms,
  logs,
  mediaLogs,
  reload,
}: {
  terms: ModerationTerm[];
  logs: ModerationLog[];
  mediaLogs: MediaSecurityLog[];
  reload: () => Promise<void>;
}) {
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<ModerationCategory>("general");
  const [scope, setScope] = useState<ModerationScope>("all");
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function startEdit(item: ModerationTerm) {
    setEditingId(item.id);
    setTerm(item.term);
    setCategory(item.category);
    setScope(item.scope);
    setNotes(item.notes ?? "");
    setOk(null);
    setError(null);
  }

  function reset() {
    setEditingId(null);
    setTerm("");
    setCategory("general");
    setScope("all");
    setNotes("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setOk(null);
    setError(null);
    try {
      const payload = { term, category, scope, notes: notes.trim() || null };
      if (editingId) {
        await adminFetch(`/api/admin/moderation/terms/${encodeURIComponent(editingId)}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setOk("Término actualizado en tiempo real.");
      } else {
        await adminFetch("/api/admin/moderation/terms", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setOk("Término agregado a la lista de bloqueo en tiempo real.");
      }
      reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el término.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(item: ModerationTerm, next: boolean) {
    setBusy(true);
    try {
      await adminFetch(`/api/admin/moderation/terms/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: next }),
      });
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      await adminFetch(`/api/admin/moderation/terms/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (editingId === id) reset();
      setOk("Término eliminado.");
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
        title="Bot de moderación — Términos bloqueados en tiempo real"
        description="Añade, edita o elimina palabras, apodos o categorías restringidas. Se combinan en tiempo real con el servicio de moderación automática."
      >
        {ok ? <Notice tone="ok">{ok}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}

        <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <Field label="Palabra, nombre o frase">
              <input
                className="field"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Ej. apuesta garantizada"
                required
              />
            </Field>
          </div>
          <div className="sm:col-span-3">
            <Field label="Categoría">
              <select
                className="field"
                value={category}
                onChange={(e) => setCategory(e.target.value as ModerationCategory)}
              >
                <option value="general">General</option>
                <option value="profanity">Grosería / Insulto</option>
                <option value="hate">Discurso de odio</option>
                <option value="restricted_name">Nombre / Apodo restringido</option>
                <option value="business_gambling">Negocio: Apuestas</option>
                <option value="business_scam">Negocio: Estafa / Pirámide</option>
                <option value="business_illegal">Negocio: Actividad ilícita</option>
                <option value="business_harmful">Negocio: Sustancias nocivas</option>
              </select>
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Ámbito">
              <select
                className="field"
                value={scope}
                onChange={(e) => setScope(e.target.value as ModerationScope)}
              >
                <option value="all">Todo</option>
                <option value="dedication">Dedicatorias</option>
                <option value="business">Negocios</option>
              </select>
            </Field>
          </div>
          <div className="sm:col-span-3">
            <Field label="Nota interna">
              <input
                className="field"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Motivo breve"
              />
            </Field>
          </div>
          <div className="flex gap-2 sm:col-span-12">
            <TactileButton type="submit" variant="signal" size="sm" disabled={busy}>
              {busy ? "Guardando…" : editingId ? "Actualizar término" : "Añadir término"}
            </TactileButton>
            {editingId ? (
              <TactileButton type="button" variant="ghost" size="sm" onClick={reset}>
                Cancelar
              </TactileButton>
            ) : null}
          </div>
        </form>

        <div className="mt-4 divide-y divide-line">
          {terms.length === 0 ? (
            <p className="py-3 text-xs text-muted">
              Aún no has agregado términos manuales extra (las reglas automáticas del bot ya están activas).
            </p>
          ) : (
            terms.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <span className="font-medium text-paper">{item.term}</span>{" "}
                  <span className="pill text-[10px]">{item.category}</span>{" "}
                  <span className="pill text-[10px] text-muted">{item.scope}</span>
                  {item.notes ? <p className="text-xs text-muted">{item.notes}</p> : null}
                </div>
                <div className="flex items-center gap-2">
                  <TactileSwitch
                    checked={item.is_active}
                    onChange={(v) => void toggleActive(item, v)}
                    label="Activo"
                    disabled={busy}
                  />
                  <TactileButton size="sm" onClick={() => startEdit(item)}>
                    Editar
                  </TactileButton>
                  <ConfirmButton
                    label="Eliminar"
                    confirmLabel="¿Confirmar?"
                    busy={busy}
                    onConfirm={() => void remove(item.id)}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </AdminSection>

      <AdminSection
        title={`Bitácora del bot de moderación (${logs.length})`}
        description="Decisiones recientes sin almacenar texto sensible rechazado."
      >
        <div className="overflow-x-auto">
          <table className="admin-table min-w-[560px]">
            <thead>
              <tr>
                <th>Ámbito</th>
                <th>Decisión</th>
                <th>Motivo</th>
                <th>Origen</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-muted">Sin eventos recientes.</td>
                </tr>
              ) : (
                logs.slice(0, 20).map((row) => (
                  <tr key={row.id}>
                    <td className="font-mono text-xs">{row.scope}</td>
                    <td>
                      <span
                        className={`pill text-[10px] ${
                          row.decision === "blocked" ? "border-live text-live" : "text-paper"
                        }`}
                      >
                        {row.decision}
                      </span>
                    </td>
                    <td className="text-xs text-muted">{row.reason}</td>
                    <td className="font-mono text-[10px] text-muted">{row.source ?? "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AdminSection>

      <AdminSection
        title={`Auditoría anti-malware multimedia (${mediaLogs.length})`}
        description="Registro de IP, SHA-256 original, tipo de archivo y resultado de validación (Magic Bytes / Anti-SSRF / cuarentena)."
      >
        <div className="overflow-x-auto">
          <table className="admin-table min-w-[640px]">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Resultado</th>
                <th>SHA-256</th>
                <th>IP</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {mediaLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-muted">Sin validaciones multimedia registradas todavía.</td>
                </tr>
              ) : (
                mediaLogs.slice(0, 20).map((row) => (
                  <tr key={row.id}>
                    <td className="font-mono text-xs">{row.media_type}</td>
                    <td>
                      <span
                        className={`pill text-[10px] ${
                          row.validation_result === "accepted" ? "text-paper" : "border-live text-live"
                        }`}
                      >
                        {row.validation_result}
                      </span>
                    </td>
                    <td className="font-mono text-[10px] text-muted">{row.sha256.slice(0, 16)}…</td>
                    <td className="font-mono text-[10px] text-muted">{row.ip}</td>
                    <td className="max-w-[260px] truncate text-xs text-muted">
                      {row.rejection_reason ?? row.original_filename ?? "OK"}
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
