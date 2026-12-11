import type { Metadata } from "next";
import Link from "next/link";
import { SubmissionForm } from "@/components/submission-form";
import { ArrowUpRight } from "@/components/icons";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Participa",
  description:
    "Convocatoria abierta para artistas de San José Tenería, Tenancingo y la zona. Manda tus datos y tu música para entrar a la rotación de La Frequencia.",
};

export default function ParticipaPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 sm:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="meta">Convocatoria permanente</p>
            <p className="meta">{SITE.origin}</p>
          </div>
          <h1 className="display mt-6 text-[clamp(3.4rem,10vw,7.4rem)] leading-[0.76]">
            MANDA
            <br />
            <span className="text-signal">TU MÚSICA</span>
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-sm leading-relaxed text-muted">
            La Frequencia existe para que la música de la zona suene. Si haces rolas,
            tienes un proyecto o tocas en vivo, déjanos tus datos. No cobramos por
            entrar a la rotación y no prometemos fechas: el equipo escucha todo lo que
            llega y decide qué encaja con cada bloque.
          </p>
        </div>
      </section>

      <div className="shell py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <section className="border border-line bg-surface p-5">
              <h2 className="display text-2xl leading-none">Qué nos ayuda a escucharte</h2>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-paper/85">
                <li>Un enlace que se pueda abrir sin pedir permiso: Spotify, YouTube, Bandcamp, Drive o Instagram.</li>
                <li>Una o dos frases reales sobre el proyecto: de dónde eres, cómo grabas, qué te importa.</li>
                <li>Ciudad y estado, para ubicar la escena.</li>
                <li>Si tienes varias rolas, dinos cuál quieres que suene primero.</li>
              </ul>
            </section>

            <section className="border border-line bg-surface p-5">
              <h2 className="display text-2xl leading-none">Qué pasa después</h2>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
                <li className="flex gap-3">
                  <span className="font-mono text-[10px] text-acid">1</span>
                  <span>Tu solicitud se guarda y llega al correo del equipo.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-[10px] text-acid">2</span>
                  <span>Escuchamos el material y revisamos que los enlaces funcionen.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-[10px] text-acid">3</span>
                  <span>Si encaja, te contactamos para pedir el audio y los datos del artista.</span>
                </li>
                <li className="flex gap-3">
                  <span className="font-mono text-[10px] text-acid">4</span>
                  <span>Tu rola entra a la rotación cuando el equipo termine de cargarla.</span>
                </li>
              </ol>
            </section>

            <section className="border border-line p-5">
              <p className="meta text-signal">Antes de enviar</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Lee el{" "}
                <Link href="/legal/reglamento" className="text-paper underline underline-offset-2">
                  reglamento de participación
                </Link>{" "}
                y el{" "}
                <Link href="/legal/codigo-de-conducta" className="text-paper underline underline-offset-2">
                  código de conducta
                </Link>
                . Al enviar aceptas el{" "}
                <Link href="/legal/aviso-de-privacidad" className="text-paper underline underline-offset-2">
                  aviso de privacidad
                </Link>
                .
              </p>
              <Link href="/historia" className="rail-link mt-4">
                Conoce la historia <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </div>

          <div className="lg:col-span-7">
            <SubmissionForm kind="artist" />
          </div>
        </div>
      </div>
    </>
  );
}
