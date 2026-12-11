"use client";

import { useState } from "react";

export function AdminLogin({ configured }: { configured: boolean }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "No se pudo entrar.");
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="shell flex min-h-[60vh] items-center justify-center py-12">
      <div className="w-full max-w-md border border-line bg-surface p-6">
        <p className="meta">Acceso restringido</p>
        <h1 className="display mt-3 text-6xl leading-[0.8]">
          Panel de<br />
          <span className="text-signal">control</span>
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Administra artistas, canciones, locutores, patrocinios y el contexto local de
          La Frequencia.
        </p>

        {!configured ? (
          <div className="mt-5 border border-signal/50 bg-signal/5 p-3 text-xs leading-relaxed text-signal">
            Falta <code className="font-mono">ADMIN_PASSWORD</code> (mínimo 8 caracteres) en
            el entorno. Configúrala y reinicia la app para habilitar el panel.
          </div>
        ) : null}

        <form onSubmit={submit} className="mt-5 space-y-3">
          <label className="block">
            <span className="label mb-1.5 block">Contraseña de administración</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="field"
              autoComplete="current-password"
              required
              disabled={!configured}
            />
          </label>
          {error ? (
            <p className="border border-live/50 px-3 py-2 text-xs text-live" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="btn btn-signal w-full" disabled={loading || !configured}>
            {loading ? "Entrando…" : "Entrar al panel"}
          </button>
        </form>

        <p className="mt-4 font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted">
          La cookie es HttpOnly y SameSite=Lax. Los intentos se limitan por IP.
        </p>
      </div>
    </div>
  );
}
