"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WarningIcon } from "./icons";

type Kind = "artist" | "sponsor" | "talent";

const COPY = {
  artist: {
    name: "Nombre o proyecto",
    namePlaceholder: "Cómo te llamas o cómo firmas",
    linksLabel: "Enlaces a tu música",
    linksPlaceholder: "Spotify, YouTube, Instagram, Bandcamp…",
    message: "Cuéntanos sobre tu música",
    messagePlaceholder: "Género, cuántas rolas tienes y una bio corta real…",
    submit: "Enviar solicitud",
    source: "/participa",
    successTitle: "Solicitud guardada",
    successBody: "Recibimos tus datos. Si tu material encaja con la radio, te escribimos por correo.",
  },
  sponsor: {
    name: "Nombre del negocio",
    namePlaceholder: "Ej. Café Tepetl",
    linksLabel: "Sitio web o redes",
    linksPlaceholder: "Sitio web, Instagram, Facebook…",
    message: "Qué horario y mensaje te interesan",
    messagePlaceholder: "Cuéntanos brevemente de tu negocio y en qué horario te gustaría salir…",
    submit: "Enviar propuesta",
    source: "/patrocinios",
    successTitle: "Propuesta guardada",
    successBody: "Recibimos tu mensaje y te respondemos al correo que dejaste.",
  },
  talent: {
    name: "Tu nombre o alias",
    namePlaceholder: "Ej. Ana, @tuusuario…",
    linksLabel: "GitHub, portafolio o redes (opcional)",
    linksPlaceholder: "GitHub, Behance, Figma, LinkedIn, Instagram…",
    message: "En qué te gustaría ayudar",
    messagePlaceholder:
      "Cuéntanos brevemente qué sabes hacer, qué quieres aprender o qué parte del proyecto te llama la atención…",
    submit: "Postularme",
    source: "/anuncios",
    successTitle: "Postulación recibida",
    successBody:
      "Gracias por querer sumarte. Revisamos tu mensaje y te escribimos al correo que dejaste.",
  },
} as const;

type FormState = {
  name: string;
  email: string;
  phone: string;
  city: string;
  links: string;
  role: string;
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
  role: "",
  message: "",
  consent: false,
  website: "",
};

/**
 * Formulario compartido para /participa, /patrocinios y /anuncios.
 * Envía a POST /api/submissions → guarda en Supabase (public.submissions) o store local.
 */
export function SubmissionForm({
  kind,
  selectedRole,
  roleOptions,
}: {
  kind: Kind;
  selectedRole?: string;
  roleOptions?: readonly string[];
}) {
  const copy = COPY[kind];
  const [form, setForm] = useState<FormState>(() => ({
    ...EMPTY,
    role: selectedRole ?? roleOptions?.[0] ?? "",
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (selectedRole) {
      setForm((prev) => ({ ...prev, role: selectedRole }));
      setDone(false);
    }
  }, [selectedRole]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const composedMessage =
        kind === "talent" && form.role
          ? `[Rol: ${form.role}]\n\n${form.message.trim()}`
          : form.message;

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
          message: composedMessage,
          consent: form.consent,
          website: form.website,
          source: copy.source,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudo enviar.");
      setDone(true);
      setForm({ ...EMPTY, role: selectedRole ?? roleOptions?.[0] ?? "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="panel space-y-4 p-5 sm:p-6" role="status" aria-live="polite">
        <p className="text-base font-semibold text-acid">{copy.successTitle}</p>
        <p className="text-sm text-muted">{copy.successBody}</p>
        <div className="flex flex-wrap gap-2 pt-2">
          <button type="button" className="btn" onClick={() => setDone(false)}>
            Enviar otra
          </button>
          <Link href="/" className="btn btn-signal">
            Volver a la radio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="panel p-5 sm:p-6">
      {error ? (
        <div
          className="mb-4 flex items-start gap-2 rounded-lg border border-live/50 bg-live/5 px-3 py-2 text-xs text-live"
          role="alert"
        >
          <WarningIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {kind === "talent" && roleOptions && roleOptions.length > 0 ? (
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-paper-dim">
              Área en la que te gustaría colaborar *
            </span>
            <select
              className="field"
              value={form.role}
              onChange={(event) => update("role", event.target.value)}
              required
            >
              {roleOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
              <option value="Otro perfil / propuesta abierta">Otro perfil / propuesta abierta</option>
            </select>
          </label>
        ) : null}

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-paper-dim">{copy.name} *</span>
          <input
            className="field"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            placeholder={copy.namePlaceholder}
            required
            maxLength={120}
            autoComplete={kind === "sponsor" ? "organization" : "name"}
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-paper-dim">Correo *</span>
          <input
            className="field"
            type="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            placeholder="correo@ejemplo.com"
            required
            maxLength={160}
            autoComplete="email"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-paper-dim">Teléfono (opcional)</span>
          <input
            className="field"
            type="tel"
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            placeholder="Con lada"
            maxLength={40}
            autoComplete="tel"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-paper-dim">
            {kind === "artist" ? "Ciudad *" : "Ciudad (opcional)"}
          </span>
          <input
            className="field"
            value={form.city}
            onChange={(event) => update("city", event.target.value)}
            placeholder="Ciudad o país"
            required={kind === "artist"}
            maxLength={80}
            autoComplete="address-level2"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-paper-dim">
            {copy.linksLabel}
          </span>
          <input
            className="field"
            value={form.links}
            onChange={(event) => update("links", event.target.value)}
            placeholder={copy.linksPlaceholder}
            maxLength={300}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-xs font-medium text-paper-dim">{copy.message} *</span>
          <textarea
            className="field min-h-28 resize-y"
            value={form.message}
            onChange={(event) => update("message", event.target.value)}
            placeholder={copy.messagePlaceholder}
            required
            minLength={10}
            maxLength={1900}
          />
          <span className="mt-1 block text-right font-mono text-[11px] text-muted">
            {form.message.length}/1900
          </span>
        </label>

        {/* Honeypot anti-bots */}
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

      <label className="mt-4 flex items-start gap-2.5 text-xs leading-relaxed text-muted">
        <input
          type="checkbox"
          checked={form.consent}
          onChange={(event) => update("consent", event.target.checked)}
          required
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--signal)]"
        />
        <span>
          Acepto el{" "}
          <Link href="/legal/aviso-de-privacidad" className="underline hover:text-paper">
            aviso de privacidad
          </Link>{" "}
          para que el equipo de La Freqüencia me contacte.
        </span>
      </label>

      <div className="mt-5 flex justify-end border-t border-line pt-4">
        <button type="submit" className="btn btn-signal" disabled={busy}>
          {busy ? "Enviando…" : copy.submit}
        </button>
      </div>
    </form>
  );
}
