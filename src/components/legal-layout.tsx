import Link from "next/link";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site";

const DOCS = [
  { href: "/legal", label: "Índice legal" },
  { href: "/legal/codigo-de-conducta", label: "Código de conducta" },
  { href: "/legal/reglamento", label: "Reglamento" },
  { href: "/legal/aviso-de-privacidad", label: "Aviso de privacidad" },
  { href: "/legal/arco", label: "Derechos ARCO+" },
] as const;

export function LegalLayout({
  title,
  summary,
  children,
}: {
  title: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 sm:py-14">
          <nav aria-label="Ruta" className="flex flex-wrap items-center gap-2">
            <Link href="/" className="meta hover:text-paper">
              Inicio
            </Link>
            <span className="meta" aria-hidden="true">
              /
            </span>
            <Link href="/legal" className="meta hover:text-paper">
              Legal
            </Link>
            <span className="meta" aria-hidden="true">
              /
            </span>
            <span className="meta text-paper">{title}</span>
          </nav>

          <p className="meta mt-5">Actualizado el {SITE.legalUpdated}</p>
          <h1 className="display mt-3 text-[clamp(2.8rem,8vw,6rem)] leading-[0.78]">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-muted">
            {summary}
          </p>
        </div>
      </section>

      <div className="shell py-8 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav aria-label="Documentos legales" className="border border-line bg-surface p-2">
              {DOCS.map((doc) => (
                <Link
                  key={doc.href}
                  href={doc.href}
                  className="rail-link px-2.5 text-[10px]"
                >
                  {doc.label}
                </Link>
              ))}
            </nav>

            <div className="mt-4 border border-signal/60 bg-signal/5 p-4">
              <p className="meta text-signal">Revisión pendiente</p>
              <p className="mt-2 text-xs leading-relaxed text-paper/80">
                Estos documentos son una base redactada para el proyecto. No
                constituyen asesoría jurídica. Antes de publicarlos definitivamente,
                deben revisarse con una persona abogada.
              </p>
            </div>

            <div className="mt-4 border border-line p-4">
              <p className="meta">Contacto</p>
              <a
                href={`mailto:${SITE.email}`}
                className="mt-2 block break-all font-mono text-[11px] text-paper underline underline-offset-2"
              >
                {SITE.email}
              </a>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">
                {SITE.responsible}
                <br />
                {SITE.origin}
              </p>
            </div>
          </aside>

          <article className="prose-fq lg:col-span-9">{children}</article>
        </div>
      </div>
    </>
  );
}
