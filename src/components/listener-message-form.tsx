"use client";

import Link from "next/link";
import { useState } from "react";

type State = "idle" | "sending" | "sent" | "error";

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
        setError(data.error ?? "No se pudo mandar el mensaje.");
        setState("error");
        return;
      }
      setState("sent");
      setName("");
      setMessage("");
    } catch {
      setError("Sin conexión con la cabina. Intenta otra vez.");
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div className="flex h-full min-h-52 flex-col justify-between border border-acid/40 bg-surface p-5">
        <div>
          <p className="meta text-acid">Recibido</p>
          <p className="display mt-3 text-4xl leading-[0.9]">
            Ya está en la cabina<span className="text-signal">.</span>
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
            Se lee en el siguiente corte, si pasa la moderación. No es una promesa
            de salir al aire: la cabina decide.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost mt-5 self-start"
          onClick={() => setState("idle")}
        >
          Mandar otro mensaje
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="flex h-full flex-col border border-line bg-surface p-5"
      aria-label="Mandar una dedicatoria a la cabina"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="meta">Buzón de la cabina</p>
          <h3 className="display mt-2 text-[clamp(2rem,4vw,3rem)] leading-[0.84]">
            Dedicatorias<span className="text-signal">.</span>
          </h3>
        </div>
        <span className="pill shrink-0 border-acid/40 text-acid">Moderado</span>
      </div>

      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        Un saludo, una rola que pidas o un mensaje para alguien del barrio. Los
        locutores lo leen si les late.
      </p>

      <div className="mt-4 space-y-3">
        <div>
          <label className="label" htmlFor="listener-name">
            Tu nombre o alias <span className="normal-case tracking-normal">(opcional)</span>
          </label>
          <input
            id="listener-name"
            className="field mt-1.5"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            autoComplete="nickname"
            placeholder="Sin nombre también vale"
          />
        </div>

        <div>
          <label className="label" htmlFor="listener-message">
            Mensaje
          </label>
          <textarea
            id="listener-message"
            className="field mt-1.5 min-h-24 resize-y"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={500}
            minLength={5}
            required
            placeholder="Oite, ponle algo para la banda de San José Tenería…"
          />
          <p className="mt-1 text-right font-mono text-[10px] text-muted">
            {message.length}/500
          </p>
        </div>

        {/* Honeypot */}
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
        <p className="mt-3 border border-live/50 bg-live/5 px-3 py-2 text-xs text-live">
          {error}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="max-w-[26ch] text-[11px] leading-relaxed text-muted">
          Al mandarlo aceptas el{" "}
          <Link
            href="/legal/aviso-de-privacidad"
            className="text-paper underline underline-offset-2"
          >
            aviso de privacidad
          </Link>
          .
        </p>
        <button
          type="submit"
          className="btn btn-acid"
          disabled={state === "sending" || message.trim().length < 5}
        >
          {state === "sending" ? "Mandando…" : "Mandar a cabina"}
        </button>
      </div>
    </form>
  );
}
