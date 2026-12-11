"use client";

import { useState } from "react";
import type { Submission, SubmissionStatus } from "@/lib/types";
import { AdminSection, ConfirmButton, Notice, adminFetch } from "./admin-ui";

const STATUS_LABEL: Record<SubmissionStatus, string> = {
  new: "Nueva",
  reviewing: "En revisión",
  accepted: "Aceptada",
  rejected: "Rechazada",
};

const STATUS_STYLE: Record<SubmissionStatus, string> = {
  new: "border-signal/60 text-signal",
  reviewing: "border-paper/40 text-paper",
  accepted: "border-acid/60 text-acid",
  rejected: "border-live/60 text-live",
};

const KIND_LABEL: Record<Submission["kind"], string> = {
  artist: "Artista",
  sponsor: "Patrocinio",
  talent: "Talento",
};

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: "America/Mexico_City",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const FILTERS: { id: "all" | SubmissionStatus; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "new", label: "Nuevas" },
  { id: "reviewing", label: "En revisión" },
  { id: "accepted", label: "Aceptadas" },
  { id: "rejected", label: "Rechazadas" },
];

export function AdminSubmissions({
  submissions,
  reload,
}: {
  submissions: Submission[];
  reload: () => Promise<void>;
}) {
  const [filter, setFilter] = useState<"all" | SubmissionStatus>("new");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = filter === "all" ? submissions : submissions.filter((s) => s.status === filter);
  const newCount = submissions.filter((s) => s.status === "new").length;

  async function setStatus(id: string, status: SubmissionStatus) {
    setBusyId(id);
    setError(null);
    try {
      await adminFetch(`/api/admin/submissions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar la solicitud.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await adminFetch(`/api/admin/submissions/${id}`, { method: "DELETE" });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar la solicitud.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminSection
      title="Solicitudes"
      description="Mensajes de artistas y patrocinios. Requiere la migración 0003 en Supabase."
      actions={
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((item) => (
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
              {item.id === "new" && newCount > 0 ? (
                <span className="ml-1 font-mono text-[9px] text-signal">{newCount}</span>
              ) : null}
            </button>
          ))}
        </div>
      }
    >
      {error ? <Notice tone="error">{error}</Notice> : null}

      {visible.length === 0 ? (
        <p className="text-sm text-muted">
          {filter === "new"
            ? "No hay solicitudes nuevas."
            : "No hay solicitudes en este estado."}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {visible.map((submission) => {
            const open = openId === submission.id;
            return (
              <li key={submission.id} className="py-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => setOpenId(open ? null : submission.id)}
                    aria-expanded={open}
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className={`pill ${STATUS_STYLE[submission.status]}`}>
                        {STATUS_LABEL[submission.status]}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                        {KIND_LABEL[submission.kind]}
                      </span>
                      <span className="font-mono text-[10px] text-muted">
                        {formatDate(submission.created_at)}
                      </span>
                    </span>
                    <span className="mt-1.5 block truncate text-sm font-medium text-paper">
                      {submission.name}
                    </span>
                    <span className="block truncate font-mono text-[11px] text-muted">
                      {submission.email}
                      {submission.city ? ` · ${submission.city}` : ""}
                    </span>
                  </button>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <select
                      className="field min-h-8 w-auto py-1 text-[11px]"
                      value={submission.status}
                      disabled={busyId === submission.id}
                      onChange={(event) =>
                        void setStatus(submission.id, event.target.value as SubmissionStatus)
                      }
                      aria-label={`Estado de la solicitud de ${submission.name}`}
                    >
                      {(Object.keys(STATUS_LABEL) as SubmissionStatus[]).map((status) => (
                        <option key={status} value={status}>
                          {STATUS_LABEL[status]}
                        </option>
                      ))}
                    </select>
                    <ConfirmButton
                      onConfirm={() => void remove(submission.id)}
                      className="text-live"
                    >
                      Borrar
                    </ConfirmButton>
                  </div>
                </div>

                {open ? (
                  <div className="mt-3 border border-line bg-ink/40 p-3">
                    <dl className="grid gap-2 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="meta">Correo</dt>
                        <dd className="mt-0.5 break-all">
                          <a
                            href={`mailto:${submission.email}`}
                            className="text-paper underline underline-offset-2"
                          >
                            {submission.email}
                          </a>
                        </dd>
                      </div>
                      <div>
                        <dt className="meta">Teléfono</dt>
                        <dd className="mt-0.5 text-paper/85">{submission.phone ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="meta">Ciudad</dt>
                        <dd className="mt-0.5 text-paper/85">{submission.city ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="meta">Origen</dt>
                        <dd className="mt-0.5 font-mono text-[11px] text-muted">
                          {submission.source ?? "sitio"}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="meta">Enlaces</dt>
                        <dd className="mt-0.5 break-all text-paper/85">
                          {submission.links ?? "—"}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-3 border-t border-line pt-3">
                      <p className="meta">Mensaje</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-paper/85">
                        {submission.message}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                      <a className="btn btn-ghost min-h-8 py-1 text-[10px]" href={`mailto:${submission.email}`}>
                        Responder por correo
                      </a>
                      <span className="font-mono text-[10px] text-muted">ID {submission.id}</span>
                      <span className="font-mono text-[10px] text-muted">
                        IP {submission.ip ?? "—"}
                      </span>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </AdminSection>
  );
}
