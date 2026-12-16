import Link from "next/link";
import { HIDE_AUTHOR_IN_PROD_UI, SITE } from "@/lib/site";

/**
 * Pie de página limpio:
 * - En despliegue web de producción (Vercel) omite cualquier mención o crédito de
 *   autoría en la interfaz pública, conservando la identidad pura de la estación.
 * - En el repositorio público de GitHub los créditos originales permanecen intactos.
 */
export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-line">
      <div className="shell flex flex-col gap-3 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p className="inline-flex items-center gap-2">
          <img src="/favicon.svg" alt="" width={16} height={16} className="h-4 w-4" />
          <span className="font-display text-sm font-bold text-paper">{SITE.name}</span>
          <span>· {SITE.frequency}</span>
          {!HIDE_AUTHOR_IN_PROD_UI ? <span>· código abierto MIT</span> : null}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <Link className="hover:text-paper" href="/rewind">
            Rewind
          </Link>
          <Link className="hover:text-paper" href="/anuncios">
            Anuncios
          </Link>
          <Link className="hover:text-paper" href="/historia">
            Nosotros
          </Link>
          <Link className="hover:text-paper" href="/legal">
            Legal
          </Link>
          <Link className="hover:text-paper" href="/legal/aviso-de-privacidad">
            Privacidad
          </Link>
          <a
            className="hover:text-paper"
            href={SITE.github}
            target="_blank"
            rel="noreferrer noopener"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
