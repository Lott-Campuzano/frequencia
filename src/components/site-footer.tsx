import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-line">
      <div className="shell flex flex-col gap-3 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-display text-sm font-bold text-paper">{SITE.name}</span> · hecha por
          Lott Campuzano
        </p>

        <div className="flex flex-wrap items-center gap-4">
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
