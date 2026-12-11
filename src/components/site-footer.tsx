import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-line-strong/70 bg-surface">
      <div className="shell flex flex-col gap-3 py-5 font-mono text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-medium text-paper">{SITE.name} ({SITE.modelCode})</span> · Hecha
          por 4 ingenieros del TESVG desde San José Tenería · MIT
        </p>

        <div className="flex flex-wrap items-center gap-4">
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
