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
    <div className="shell py-6 sm:py-8">
      <header className="mb-6 border-b border-line pb-5">
        <nav aria-label="Ruta" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <Link href="/" className="hover:text-paper">
            Radio
          </Link>
          <span>/</span>
          <Link href="/legal" className="hover:text-paper">
            Legal
          </Link>
          <span>/</span>
          <span className="text-paper">{title}</span>
        </nav>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">{summary}</p>
        <p className="mt-2 font-mono text-[11px] text-muted">Actualizado: {SITE.legalUpdated}</p>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-3">
          <nav aria-label="Documentos legales" className="panel divide-y divide-line">
            {DOCS.map((doc) => (
              <Link
                key={doc.href}
                href={doc.href}
                className="block px-3.5 py-2.5 text-xs text-muted transition-colors hover:bg-surface-2/60 hover:text-paper"
              >
                {doc.label}
              </Link>
            ))}
          </nav>

          <div className="panel p-3.5 text-xs leading-relaxed text-muted">
            <p className="font-medium text-paper">Contacto</p>
            <a
              href={`mailto:${SITE.email}`}
              className="mt-1 block break-all font-mono text-[11px] text-paper underline"
            >
              {SITE.email}
            </a>
          </div>
        </aside>

        <article className="prose-fq lg:col-span-9">{children}</article>
      </div>
    </div>
  );
}
