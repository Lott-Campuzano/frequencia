import type { Submission } from "./types";

/**
 * Aviso por correo de una solicitud nueva.
 *
 * Usamos la API HTTP de Resend con `fetch` para no agregar dependencias.
 * Si faltan `RESEND_API_KEY` o `SUBMISSIONS_EMAIL`, la solicitud igual se
 * guarda en la base y el panel la muestra; solo no se envía el correo.
 */

function escapeHtml(value: string | null): string {
  if (!value) return "—";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function submissionsEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.SUBMISSIONS_EMAIL);
}

export async function notifySubmission(
  submission: Submission,
): Promise<"sent" | "skipped" | "failed"> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.SUBMISSIONS_EMAIL?.trim();
  if (!apiKey || !to) return "skipped";

  const from =
    process.env.SUBMISSIONS_FROM?.trim() || "La Freqüencia <onboarding@resend.dev>";
  const kindLabel =
    submission.kind === "artist"
      ? "Artista"
      : submission.kind === "sponsor"
        ? "Patrocinio"
        : "Talento / Colaboración";
  const subject = `[La Freqüencia] Nueva solicitud: ${kindLabel} — ${submission.name}`;

  const lines = [
    `Tipo: ${kindLabel}`,
    `Nombre: ${submission.name}`,
    `Correo: ${submission.email}`,
    `Teléfono: ${submission.phone ?? "—"}`,
    `Ciudad: ${submission.city ?? "—"}`,
    `Enlaces: ${submission.links ?? "—"}`,
    "",
    "Mensaje:",
    submission.message,
    "",
    `ID: ${submission.id}`,
    `Origen: ${submission.source ?? "sitio"}`,
    `Fecha: ${submission.created_at}`,
  ];

  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.5;color:#1a1612">
      <p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8a7f72">
        La Frequencia · nueva solicitud
      </p>
      <h1 style="font-size:22px;margin:8px 0 16px">${escapeHtml(kindLabel)}: ${escapeHtml(submission.name)}</h1>
      <table style="border-collapse:collapse;font-size:14px">
        <tr><td style="padding:4px 12px 4px 0;color:#6f665b">Correo</td><td>${escapeHtml(submission.email)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#6f665b">Teléfono</td><td>${escapeHtml(submission.phone)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#6f665b">Ciudad</td><td>${escapeHtml(submission.city)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#6f665b">Enlaces</td><td>${escapeHtml(submission.links)}</td></tr>
      </table>
      <p style="margin:16px 0 4px;color:#6f665b;font-size:12px;text-transform:uppercase;letter-spacing:.1em">Mensaje</p>
      <p style="white-space:pre-wrap;margin:0">${escapeHtml(submission.message)}</p>
      <hr style="border:none;border-top:1px solid #ddd;margin:20px 0" />
      <p style="font-size:12px;color:#6f665b">
        ID ${escapeHtml(submission.id)} · ${escapeHtml(submission.source ?? "sitio")} · ${escapeHtml(submission.created_at)}
      </p>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: submission.email,
        subject,
        text: lines.join("\n"),
        html,
      }),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
