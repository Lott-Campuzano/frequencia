"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RadioIcon } from "./icons";

const links = [
  { href: "/", label: "En vivo" },
  { href: "/artistas", label: "Artistas" },
  { href: "/historia", label: "Historia" },
  { href: "/participa", label: "Participa" },
  { href: "/patrocinios", label: "Patrocinios" },
  { href: "/admin", label: "Admin" },
];

function LiveClock() {
  const [clock, setClock] = useState("--:--");
  useEffect(() => {
    const tick = () => {
      setClock(
        new Intl.DateTimeFormat("es-MX", {
          timeZone: "America/Mexico_City",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date()),
      );
    };
    tick();
    const timer = window.setInterval(tick, 20000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span className="font-mono text-xs tabular-nums text-muted">
      {clock} <span className="text-[10px]">MX</span>
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink">
      <div className="shell flex h-14 items-center justify-between gap-3 sm:h-16">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="La Frequencia, inicio">
          <span className="grid h-9 w-9 place-items-center border border-signal text-signal transition-colors group-hover:bg-signal group-hover:text-ink">
            <RadioIcon className="h-5 w-5" />
          </span>
          <span className="display text-[24px] leading-none tracking-tight">LA FREQUENCIA</span>
          <span className="hidden font-mono text-[10px] tracking-[0.2em] text-signal sm:inline">140.1</span>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 sm:flex">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors ${
                  active
                    ? "border-paper bg-paper text-ink"
                    : "border-transparent text-muted hover:border-line hover:text-paper"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 border border-line px-2.5 py-1.5 sm:inline-flex">
            <span className="live-dot" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em]">Al aire</span>
          </span>
          <LiveClock />
        </div>
      </div>

      <nav aria-label="Principal móvil" className="border-t border-line sm:hidden">
        <div className="shell flex items-center gap-2 overflow-x-auto py-2 no-scrollbar">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] ${
                  active ? "border-paper bg-paper text-ink" : "border-line text-muted"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
