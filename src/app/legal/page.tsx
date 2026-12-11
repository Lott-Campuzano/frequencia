import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Legal",
  description: "Reglas de convivencia, participación, privacidad y derechos ARCO+ de La Frequencia.",
};

const DOCS = [
  {
    href: "/legal/codigo-de-conducta",
    title: "Código de conducta",
    body: "Reglas de convivencia y cómo reportar un problema.",
  },
  {
    href: "/legal/reglamento",
    title: "Reglamento",
    body: "Cómo funcionan la participación de artistas y los patrocinios.",
  },
  {
    href: "/legal/aviso-de-privacidad",
    title: "Aviso de privacidad",
    body: "Qué datos pedimos en los formularios y para qué se usan.",
  },
  {
    href: "/legal/arco",
    title: "Derechos ARCO+",
    body: "Cómo pedir acceso, corrección o borrado de tus datos.",
  },
] as const;

export default function LegalIndexPage() {
  return (
    <div className="shell space-y-6 py-6 sm:py-8">
      <header className="border-b border-line pb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Legal y reglas</h1>
        <p className="mt-1.5 text-sm text-muted">
          Actualizado el {SITE.legalUpdated}. Base redactada para el proyecto (pendiente de revisión
          jurídica formal).
        </p>
      </header>

      <div className="panel divide-y divide-line">
        {DOCS.map((doc) => (
          <Link
            key={doc.href}
            href={doc.href}
            className="flex flex-col gap-1 px-4 py-4 transition-colors hover:bg-surface-2/60 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-semibold text-paper">{doc.title}</p>
              <p className="text-xs text-muted">{doc.body}</p>
            </div>
            <span className="text-xs text-signal">Leer →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
