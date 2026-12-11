import Link from "next/link";
import { ArrowUpRight } from "./icons";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="shell py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <p className="display text-4xl">LA FREQUENCIA</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Radio musical automatizada desde San José Tenería, Estado de México.
              Cuatro locutores sintéticos, su propio mixtape y cero programas en vivo.
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-signal">
              Proyecto de código abierto · MIT
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted sm:grid-cols-3">
            <Link className="hover:text-paper" href="/">En vivo</Link>
            <Link className="hover:text-paper" href="/artistas">Artistas</Link>
            <Link className="hover:text-paper" href="/historia">Historia</Link>
            <Link className="hover:text-paper" href="/participa">Participa</Link>
            <Link className="hover:text-paper" href="/patrocinios">Patrocinios</Link>
            <Link className="hover:text-paper" href="/legal">Legal</Link>
            <Link className="hover:text-paper" href="/legal/aviso-de-privacidad">
              Privacidad
            </Link>
            <Link className="hover:text-paper" href="/legal/arco">ARCO+</Link>
            <a
              className="inline-flex items-center gap-1 hover:text-paper"
              href={SITE.github}
              target="_blank"
              rel="noreferrer noopener"
            >
              GitHub <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} La Frequencia · San José Tenería, Edomex</p>
          <p>140.1 MHz imaginarios · Escena musical local</p>
        </div>
      </div>
    </footer>
  );
}
