import type { Metadata } from "next";
import Link from "next/link";
import { SubmissionForm } from "@/components/submission-form";

export const metadata: Metadata = {
  title: "Patrocinios",
  description: "Patrocina un bloque de La Frequencia con tu negocio local.",
};

export default function PatrociniosPage() {
  return (
    <div className="shell py-6 sm:py-8">
      <div className="mb-6 border-b border-line pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Patrocina un bloque</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Un patrocinador por horario para mantener la estación en línea. Incluye mención breve
          al aire y espacio en la portada.
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SubmissionForm kind="sponsor" />
        </div>

        <aside className="panel space-y-3 p-4 text-xs text-muted lg:col-span-4">
          <p className="font-medium text-paper">Horarios disponibles</p>
          <dl className="divide-y divide-line">
            {[
              ["Mañana (Sari)", "08:00 – 12:00"],
              ["Tarde (Bry)", "12:00 – 16:00"],
              ["Atardecer (Jai)", "16:00 – 20:00"],
              ["Noche (Xander)", "20:00 – 08:00"],
            ].map(([name, hours]) => (
              <div key={name} className="flex justify-between py-2">
                <dt className="text-paper-dim">{name}</dt>
                <dd className="font-mono">{hours}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-line pt-3 leading-relaxed">
            Consulta las reglas en el{" "}
            <Link href="/legal/reglamento" className="underline hover:text-paper">
              reglamento
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
