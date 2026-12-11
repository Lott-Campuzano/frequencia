"use client";

import { useState } from "react";
import type { ListenerMessage, MessageStatus } from "@/lib/types";
import { AdminSection, ConfirmButton, Notice, adminFetch } from "./admin-ui";

const LABEL: Record<MessageStatus, string> = {
  pending: "Pendiente",
  read: "Leído",
  archived: "Archivado",
};

const STYLE: Record<MessageStatus, string> = {
  pending: "border-signal/60 text-signal",
  read: "border-acid/60 text-acid",
  archived: "border-paper/30 text-muted",
};

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminMessages({
  messages,
  reload,
}: {
  messages: ListenerMessage[];
  reload: () => Promise<void>;
}) {
  const [filter, setFilter] = useState<"all" | MessageStatus>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = filter === "all" ? messages : messages.filter((m) => m.status === filter);
  const pending = messages.filter((m) => m.status === "pending").length;

  async function setStatus(id: string, status: MessageStatus) {
    setBusyId(id);
    setError(null);
    try {
      await adminFetch(`/api/admin/messages/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el mensaje.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await adminFetch(`/api/admin/messages/${id}`, { method: "DELETE" });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar el mensaje.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminSection
      title="Dedicatorias"
      description="El siguiente mensaje pendiente se intenta leer en el corte de voz. Requiere la migración 0004."
      actions={
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: "pending", label: "Pendientes" },
              { id: "read", label: "Leídos" },
              { id: "archived", label: "Archivados" },
              { id: "all", label: "Todos" },
            ] as { id: "all" | MessageStatus; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              data-active={filter === item.id}
              className="tab-btn min-h-8 px-2.5 py-1 text-[10px]"
              onClick={() => setFilter(item.id)}
            >
              {item.label}
              {item.id === "pending" && pending > 0 ? (
                <span className="ml-1 font-mono text-[9px] text-signal">{pending}</span>
              ) : null}
            </button>
          ))}
        </div>
      }
    >
      {error ? <Notice tone="error">{error}</Notice> : null}

      {visible.length === 0 ? (
        <p className="text-sm text-muted">
          {filter === "pending" ? "No hay dedicatorias pendientes." : "Sin mensajes aquí."}
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {visible.map((message) => (
            <li key={message.id} className="border border-line p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`pill ${STYLE[message.status]}`}>{LABEL[message.status]}</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    {formatDate(message.created_at)}
                  </span>
                  <span className="font-mono text-[10px] text-muted">
                    {message.name ?? "anónimo"}
                    {message.source ? ` · ${message.source}` : ""}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    className="field min-h-8 w-auto py-1 text-[11px]"
                    value={message.status}
                    disabled={busyId === message.id}
                    onChange={(event) =>
                      void setStatus(message.id, event.target.value as MessageStatus)
                    }
                    aria-label={`Estado del mensaje de ${message.name ?? "anónimo"}`}
                  >
                    {(Object.keys(LABEL) as MessageStatus[]).map((status) => (
                      <option key={status} value={status}>
                        {LABEL[status]}
                      </option>
                    ))}
                  </select>
                  <ConfirmButton
                    onConfirm={() => void remove(message.id)}
                    className="text-live"
                  >
                    Borrar
                  </ConfirmButton>
                </div>
              </div>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-paper/85">
                {message.message}
              </p>

              <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                ID {message.id} · IP {message.ip ?? "—"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </AdminSection>
  );
}
