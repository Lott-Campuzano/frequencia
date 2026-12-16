"use client";

import Link from "next/link";
import { useState } from "react";

type State = "idle" | "sending" | "sent" | "error";

/**
 * Formulario simple de dedicatorias conectado a POST /api/messages (Supabase: public.messages).
 */
export function ListenerMessageForm() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;

    setState("sending");
    setError(null);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          message: message.trim(),
          website,
          source: "portada",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "No se pudo enviar el mensaje.");
        setState("error");
        return;
      }
      setState("sent");
      setName("");
      setMessage("");
    } catch {
      setError("Sin conexión. Intenta de nuevo.");
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div className="panel flex flex-col justify-between gap-4 p-4 sm:p-5" role="status">
        <div>
          <p className="text-sm font-semibold text-acid">Dedicatoria enviada</p>
          <p className="mt-1 text-sm text-muted">
            Quedó guardada para el siguiente corte de voz (sujeta a revisión).
          </p>
        </div>
        <button
          type="button"
          className="btn self-start"
          onClick={() => setState("idle")}
        >
          Mandar otra
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="panel p-4 sm:p-5"
      aria-label="Mandar una dedicatoria"
    >
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-paper">Manda un saludo o pide una rola</h2>
        <span className="font-mono text-[11px] text-muted">{message.length}/500</span>
      </div>

      <div className="space-y-3">
        <input
          id="listener-name"
          aria-label="Tu nombre o alias (opcional)"
          className="field"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          autoComplete="nickname"
          placeholder="Tu nombre o alias (opcional)"
        />

        <textarea
          id="listener-message"
          aria-label="Mensaje para los locutores en llamada"
          className="field min-h-20 resize-y"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={500}
          minLength={5}
          required
          placeholder="Escribe tu saludo o dedicatoria para que la lean al aire…"
        />

        {/* Honeypot anti-bots */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="listener-website">No llenar</label>
          <input
            id="listener-website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </div>
      </div>

      {error ? (
        <p className="mt-2.5 text-xs text-live" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Al enviar aceptas el{" "}
          <Link href="/legal/aviso-de-privacidad" className="underline hover:text-paper">
            aviso de privacidad
          </Link>
          .
        </p>
        <button
          type="submit"
          className="btn btn-signal"
          disabled={state === "sending" || message.trim().length < 5}
        >
          {state === "sending" ? "Enviando…" : "Enviar"}
        </button>
      </div>
    </form>
  );
}
