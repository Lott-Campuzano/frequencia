import type { Metadata } from "next";
import Link from "next/link";
import { SubmissionForm } from "@/components/submission-form";

export const metadata: Metadata = {
  title: "Participa",
  description: "Envía tu música para entrar a la programación de La Frequencia.",
};

export default function ParticipaPage() {
  return (
    <div className="shell py-6 sm:py-8">
      <div className="mb-6 border-b border-line pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Manda tu música</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Si haces música en la zona y quieres sonar en la radio, déjanos un enlace abierto y
          dos líneas sobre tu proyecto. No cobramos por sonar.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SubmissionForm kind="artist" />
        </div>

        <aside className="panel space-y-3 p-4 text-xs leading-relaxed text-muted lg:col-span-4">
          <p className="font-medium text-paper">Qué nos sirve</p>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>Un enlace directo que abra sin pedir permiso (YouTube, Spotify, Drive, Bandcamp).</li>
            <li>Tu ciudad y género musical.</li>
            <li>Una bio corta real para que los locutores no inventen nada.</li>
          </ul>
          <p className="border-t border-line pt-3">
            Revisa el{" "}
            <Link href="/legal/reglamento" className="underline hover:text-paper">
              reglamento
            </Link>{" "}
            y el{" "}
            <Link href="/legal/aviso-de-privacidad" className="underline hover:text-paper">
              aviso de privacidad
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
