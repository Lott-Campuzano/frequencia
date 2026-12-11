"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RadioIcon } from "./icons";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/", label: "Radio" },
  { href: "/historia", label: "Nosotros" },
  { href: "/artistas", label: "Artistas" },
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
    const timer = window.setInterval(tick, 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span className="hidden font-mono text-xs tabular-nums text-muted md:inline">
      {clock} MX
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-line-strong/70 bg-surface/95 backdrop-blur">
      <div className="shell flex h-14 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5" aria-label="La Freqüencia, inicio">
          <span className="grid h-8 w-8 place-items-center rounded border border-signal bg-signal text-[var(--on-signal)]">
            <RadioIcon className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-paper">
              La Freqüencia
            </span>
            <span className="block font-mono text-[10px] text-muted">
              MOD FQ-140.1 · TESVG
            </span>
          </div>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 sm:flex">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded px-2.5 py-1.5 font-mono text-xs uppercase tracking-[0.04em] transition-colors ${
                  active
                    ? "border border-line-strong bg-surface-2 font-medium text-paper"
                    : "border border-transparent text-muted hover:bg-surface-2/60 hover:text-paper"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <LiveClock />
          <ThemeToggle />
        </div>
      </div>

      <nav aria-label="Principal móvil" className="border-t border-line sm:hidden">
        <div className="shell flex items-center gap-1.5 overflow-x-auto py-2 no-scrollbar">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded px-2.5 py-1 font-mono text-[11px] uppercase ${
                  active
                    ? "border border-line-strong bg-surface-2 font-medium text-paper"
                    : "text-muted hover:text-paper"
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
