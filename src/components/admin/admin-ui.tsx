"use client";

import type { ReactNode } from "react";

export function AdminSection({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-paper">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-paper-dim">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] leading-relaxed text-muted">{hint}</span> : null}
    </label>
  );
}

export function Stat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <div className="panel p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1.5 text-2xl font-bold ${accent ? "text-acid" : "text-paper"}`}>{value}</p>
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "warn" | "error" | "ok";
  children: ReactNode;
}) {
  const styles = {
    info: "border-line bg-surface-2/60 text-muted",
    warn: "border-signal/50 bg-signal/5 text-signal",
    error: "border-live/50 bg-live/5 text-live",
    ok: "border-acid/50 bg-acid/5 text-acid",
  }[tone];
  return <div className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${styles}`}>{children}</div>;
}

export function ConfirmButton({
  onConfirm,
  children,
  label,
  confirmLabel,
  confirmText,
  busy = false,
  className = "",
}: {
  onConfirm: () => void;
  children?: ReactNode;
  label?: string;
  confirmLabel?: string;
  confirmText?: string;
  busy?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={busy}
      className={`btn btn-ghost min-h-8 px-2.5 py-1 text-xs ${className}`}
      onClick={() => {
        const promptMsg =
          confirmText ?? confirmLabel ?? "¿Seguro? Esta acción no se puede deshacer.";
        if (window.confirm(promptMsg)) onConfirm();
      }}
    >
      {children ?? label ?? "Eliminar"}
    </button>
  );
}

export async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body && !(init.body instanceof FormData) ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`);
  return data as T;
}

export function ModeBadge({ mode }: { mode: "supabase" | "local" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] ${
        mode === "supabase" ? "border-acid/50 text-acid" : "border-signal/50 text-signal"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {mode === "supabase" ? "Supabase" : "Store local"}
    </span>
  );
}
