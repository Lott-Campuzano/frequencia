import type { Metadata } from "next";
import Link from "next/link";
import { SubmissionForm } from "@/components/submission-form";
import { ArrowUpRight } from "@/components/icons";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Patrocinios",
  description:
    "Patrocina un bloque de La Frequencia. Espacios para negocios locales de San José Tenería, Tenancingo y la zona, con mención al aire y en el sitio.",
};

export default function PatrociniosPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 sm:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="meta">Negocios locales</p>
            <p className="meta">{SITE.origin}</p>
          </div>
          <h1 className="display mt-6 text-[clamp(3.4rem,10vw,7.4rem)] leading-[0.76]">
            PATROCINA
            <br />
            <span className="text-signal">UN BLOQUE</span>
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-sm leading-relaxed text-muted">
            La Frequencia se mantiene con patrocinios de negocios de la zona. Tu marca
            aparece en el bloque que elijas, con una mención breve al aire y un espacio
            en el sitio. El patrocinio no compra la selección musical ni cambia lo que
            suena.
          </p>
        </div>
      </section>

      <div className="shell py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <section className="border border-line bg-surface p-5">
              <h2 className="display text-2xl leading-none">Qué incluye</h2>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-paper/85">
                <li>Mención del negocio al inicio del bloque patrocinado.</li>
                <li>Un mensaje corto de tu negocio dentro del segmento de voz.</li>
                <li>Espacio de patrocinador en la página principal y en el reproductor.</li>
                <li>Un solo patrocinador por bloque para que la mención no se pierda.</li>
              </ul>
            </section>

            <section className="border border-line bg-surface p-5">
              <h2 className="display text-2xl leading-none">Bloques disponibles</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <dt className="text-paper">Mañana</dt>
                  <dd className="meta">08:00 — 12:00</dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <dt className="text-paper">Tarde</dt>
                  <dd className="meta">12:00 — 16:00</dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                  <dt className="text-paper">Atardecer</dt>
                  <dd className="meta">16:00 — 20:00</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-paper">Noche</dt>
                  <dd className="meta">20:00 — 08:00</dd>
                </div>
              </dl>
            </section>

            <section className="border border-line p-5">
              <p className="meta text-signal">Transparencia</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                No aceptamos tabaco, vapeo, armas, apuestas, contenido para adultos,
                esquemas de multinivel ni propaganda política. Los patrocinios se
                identifican como tales. Revisa el{" "}
                <Link href="/legal/reglamento" className="text-paper underline underline-offset-2">
                  reglamento
                </Link>{" "}
                y el{" "}
                <Link href="/legal/aviso-de-privacidad" className="text-paper underline underline-offset-2">
                  aviso de privacidad
                </Link>
                .
              </p>
              <Link href="/historia" className="rail-link mt-4">
                Conoce el proyecto <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </div>

          <div className="lg:col-span-7">
            <SubmissionForm kind="sponsor" />
          </div>
        </div>
      </div>
    </>
  );
}
