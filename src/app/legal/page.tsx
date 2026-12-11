import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "@/components/icons";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Legal",
  description:
    "Código de conducta, reglamento, aviso de privacidad y derechos ARCO+ de La Frequencia.",
};

const DOCS = [
  {
    href: "/legal/codigo-de-conducta",
    title: "Código de conducta",
    body: "Cómo se trata la gente en la radio, qué no se tolera y cómo se reporta un problema.",
  },
  {
    href: "/legal/reglamento",
    title: "Reglamento",
    body: "Reglas de participación para artistas y patrocinios, uso del catálogo y límites del servicio.",
  },
  {
    href: "/legal/aviso-de-privacidad",
    title: "Aviso de privacidad",
    body: "Qué datos recabamos, para qué, con quién se comparten y cuánto tiempo se conservan.",
  },
  {
    href: "/legal/arco",
    title: "Derechos ARCO+",
    body: "Cómo ejercer acceso, rectificación, cancelación, oposición y derechos adicionales.",
  },
] as const;

export default function LegalIndexPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 sm:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <p className="meta">Documentos del proyecto</p>
            <p className="meta">Actualizado el {SITE.legalUpdated}</p>
          </div>
          <h1 className="display mt-6 text-[clamp(3.4rem,10vw,7.4rem)] leading-[0.76]">
            LEGAL
            <br />
            <span className="text-signal">Y CONVIVENCIA</span>
          </h1>
          <p className="mt-5 max-w-2xl text-pretty text-sm leading-relaxed text-muted">
            La Frequencia es un proyecto comunitario y de código abierto. Estas son las
            reglas que ordenan la participación, el uso de datos y la convivencia. Están
            escritas para México, con referencias a marcos internacionales cuando
            aplican.
          </p>
        </div>
      </section>

      <div className="shell py-8 sm:py-10">
        <div className="border-t border-line">
          {DOCS.map((doc) => (
            <Link
              key={doc.href}
              href={doc.href}
              className="group grid gap-3 border-b border-line py-6 transition-colors hover:bg-surface lg:grid-cols-12 lg:items-center"
            >
              <span className="display text-[clamp(1.8rem,3.5vw,2.8rem)] leading-[0.9] lg:col-span-4">
                {doc.title}
              </span>
              <span className="text-pretty text-sm leading-relaxed text-muted lg:col-span-7">
                {doc.body}
              </span>
              <span className="justify-self-start text-muted transition-colors group-hover:text-signal lg:col-span-1 lg:justify-self-end">
                <ArrowUpRight className="h-5 w-5" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-8 border border-signal/60 bg-signal/5 p-4 sm:p-5">
          <p className="meta text-signal">Nota importante</p>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-paper/85">
            Estos documentos son una base de trabajo, no asesoría jurídica. El equipo de
            La Frequencia debe revisarlos con una persona abogada antes de considerarlos
            definitivos. Si detectas un error, una omisión o una cláusula que no se
            cumple, escribe a{" "}
            <a
              href={`mailto:${SITE.email}`}
              className="text-paper underline underline-offset-2"
            >
              {SITE.email}
            </a>
            .
          </p>
        </div>
      </div>
    </>
  );
}
