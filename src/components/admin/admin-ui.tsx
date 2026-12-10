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
    <section className="border border-line bg-surface">
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="display text-2xl leading-none">{title}</h2>
          {description ? <p className="mt-1 text-xs text-muted">{description}</p> : null}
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
      <span className="label mb-1.5 block">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[10px] leading-relaxed text-muted">{hint}</span> : null}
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
    <div className="border border-line bg-surface-2 p-4">
      <p className="label">{label}</p>
      <p className={`display mt-2 text-4xl leading-none ${accent ? "text-acid" : ""}`}>{value}</p>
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
    info: "border-line text-muted",
    warn: "border-signal/50 text-signal",
    error: "border-live/50 text-live",
    ok: "border-acid/50 text-acid",
  }[tone];
  return <div className={`border bg-ink/40 px-3 py-2 text-xs leading-relaxed ${styles}`}>{children}</div>;
}

export function ConfirmButton({
  onConfirm,
  children,
  className = "",
}: {
  onConfirm: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`btn btn-ghost px-2.5 py-1.5 text-[10px] ${className}`}
      onClick={() => {
        if (window.confirm("¿Seguro? Esta acción no se puede deshacer.")) onConfirm();
      }}
    >
      {children}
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
      className={`inline-flex items-center gap-1.5 border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] ${
        mode === "supabase" ? "border-acid/50 text-acid" : "border-signal/50 text-signal"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {mode === "supabase" ? "Supabase" : "Store local"}
    </span>
  );
}
