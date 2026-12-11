"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, WarningIcon } from "./icons";

type Kind = "artist" | "sponsor";

const COPY = {
  artist: {
    name: "Nombre o alias",
    namePlaceholder: "Cómo te llamas o cómo firmas",
    message: "Cuéntanos qué haces",
    messagePlaceholder:
      "Género, ciudad, cuántas rolas tienes, si tocas en vivo, qué quieres compartir con La Frequencia…",
    submit: "Enviar mi música",
    source: "/participa",
    successTitle: "Solicitud recibida.",
    successBody:
      "El equipo revisará tu material y te contactará al correo que dejaste. No hay fechas garantizadas: la programación se arma por bloques.",
  },
  sponsor: {
    name: "Nombre del negocio",
    namePlaceholder: "Cómo se llama tu negocio o proyecto",
    message: "Cuéntanos qué tipo de patrocinio te interesa",
    messagePlaceholder:
      "Qué negocio tienes, a quién quieres llegar, qué bloque te interesa y qué presupuesto tienes en mente…",
    submit: "Enviar propuesta",
    source: "/patrocinios",
    successTitle: "Propuesta recibida.",
    successBody:
      "El equipo revisará tu propuesta y te contactará al correo que dejaste. Los patrocinios se acuerdan por bloque y no cambian la selección musical.",
  },
} as const;

type FormState = {
  name: string;
  email: string;
  phone: string;
  city: string;
  links: string;
  message: string;
  consent: boolean;
  website: string;
};

const EMPTY: FormState = {
  name: "",
  email: "",
  phone: "",
  city: "",
  links: "",
  message: "",
  consent: false,
  website: "",
};

export function SubmissionForm({ kind }: { kind: Kind }) {
  const copy = COPY[kind];
  const [form, setForm] = useState<FormState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind,
          name: form.name,
          email: form.email,
          phone: form.phone,
          city: form.city,
          links: form.links,
          message: form.message,
          consent: form.consent,
          website: form.website,
          source: copy.source,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudo enviar la solicitud.");
      setDone(true);
      setForm(EMPTY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar la solicitud.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div
        className="flex min-h-[420px] flex-col justify-between border border-acid/60 bg-acid/5 p-6"
        role="status"
        aria-live="polite"
      >
        <div>
          <p className="meta text-acid">Listo</p>
          <p className="display mt-3 text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.84]">
            {copy.successTitle}
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-paper/85">
            {copy.successBody}
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-ghost" onClick={() => setDone(false)}>
            Enviar otra solicitud
          </button>
          <Link href="/" className="btn btn-ghost">
            Volver a la radio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="border border-line bg-surface p-5 sm:p-6"
      aria-labelledby={`${kind}-form-title`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <h2 id={`${kind}-form-title`} className="display text-3xl leading-none">
          {kind === "artist" ? "Tus datos" : "Tu propuesta"}
        </h2>
        <span className="meta">Respuesta por correo</span>
      </div>

      {error ? (
        <div
          className="mt-4 flex items-start gap-2 border border-live/60 bg-live/5 px-3 py-2 text-xs leading-relaxed text-live"
          role="alert"
        >
          <WarningIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="meta mb-1.5 block">{copy.name} *</span>
          <input
            className="field"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            placeholder={copy.namePlaceholder}
            required
            maxLength={120}
            autoComplete={kind === "artist" ? "name" : "organization"}
          />
        </label>

        <label className="block">
          <span className="meta mb-1.5 block">Correo *</span>
          <input
            className="field"
            type="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            placeholder="tucorreo@ejemplo.com"
            required
            maxLength={160}
            autoComplete="email"
          />
        </label>

        <label className="block">
          <span className="meta mb-1.5 block">Teléfono (opcional)</span>
          <input
            className="field"
            type="tel"
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            placeholder="Con lada, por si hace falta"
            maxLength={40}
            autoComplete="tel"
          />
        </label>

        <label className="block">
          <span className="meta mb-1.5 block">
            {kind === "artist" ? "Ciudad *" : "Ciudad (opcional)"}
          </span>
          <input
            className="field"
            value={form.city}
            onChange={(event) => update("city", event.target.value)}
            placeholder="San José Tenería, Tenancingo…"
            required={kind === "artist"}
            maxLength={80}
            autoComplete="address-level2"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="meta mb-1.5 block">
            {kind === "artist" ? "Enlaces a tu música" : "Sitio o redes"}
          </span>
          <input
            className="field"
            value={form.links}
            onChange={(event) => update("links", event.target.value)}
            placeholder="Spotify, YouTube, Instagram, Bandcamp…"
            maxLength={300}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="meta mb-1.5 block">{copy.message} *</span>
          <textarea
            className="field min-h-32 resize-y"
            value={form.message}
            onChange={(event) => update("message", event.target.value)}
            placeholder={copy.messagePlaceholder}
            required
            minLength={10}
            maxLength={2000}
          />
          <span className="mt-1 block text-right font-mono text-[10px] text-muted">
            {form.message.length}/2000
          </span>
        </label>

        {/* Honeypot: fuera de la vista y del flujo de teclado. */}
        <label className="hidden" aria-hidden="true">
          <span>No llenar</span>
          <input
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(event) => update("website", event.target.value)}
          />
        </label>
      </div>

      <label className="mt-4 flex items-start gap-3 border border-line px-3 py-3 text-sm leading-relaxed text-muted">
        <input
          type="checkbox"
          checked={form.consent}
          onChange={(event) => update("consent", event.target.checked)}
          required
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--acid)]"
        />
        <span>
          Acepto el{" "}
          <Link href="/legal/aviso-de-privacidad" className="text-paper underline underline-offset-2">
            aviso de privacidad
          </Link>{" "}
          y el tratamiento de mis datos para que el equipo de La Frequencia me contacte.
        </span>
      </label>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="max-w-xs text-[11px] leading-relaxed text-muted">
          No publicamos tu correo ni tu teléfono. Puedes pedir la eliminación de tus
          datos en cualquier momento.
        </p>
        <button type="submit" className="btn btn-signal" disabled={busy}>
          {busy ? "Enviando…" : copy.submit}
          {!busy ? <ArrowUpRight className="h-4 w-4" /> : null}
        </button>
      </div>
    </form>
  );
}
