import Link from "next/link";
import { ArrowUpRight } from "./icons";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="shell py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <p className="display text-4xl">FREQUENCIA</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Radio musical automatizada desde Nezahualcóyotl. Cuatro hosts
              sintéticos, música de artistas locales y cero programas en vivo.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-10 gap-y-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted sm:grid-cols-3">
            <Link className="hover:text-paper" href="/">En vivo</Link>
            <Link className="hover:text-paper" href="/artistas">Artistas</Link>
            <Link className="hover:text-paper" href="/admin">Admin</Link>
            <a className="hover:text-paper" href="#como-suena">Cómo suena</a>
            <a className="hover:text-paper" href="#patrocinios">Patrocinios</a>
            <a
              className="inline-flex items-center gap-1 hover:text-paper"
              href="https://github.com/Lott-Campuzano/frequencia"
              target="_blank"
              rel="noreferrer noopener"
            >
              GitHub <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} FREQUENCIA · Hecho en Neza</p>
          <p>19.40° N, 98.99° O · 140.1 MHz imaginarios</p>
        </div>
      </div>
    </footer>
  );
}
