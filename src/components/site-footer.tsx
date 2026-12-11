import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-line">
      <div className="shell flex flex-col gap-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-medium text-paper">La Frequencia 140.1</span> · San José Tenería, Edomex · Código abierto (MIT)
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <Link className="hover:text-paper" href="/legal">
            Legal
          </Link>
          <Link className="hover:text-paper" href="/legal/aviso-de-privacidad">
            Privacidad
          </Link>
          <Link className="hover:text-paper" href="/legal/arco">
            ARCO+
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
