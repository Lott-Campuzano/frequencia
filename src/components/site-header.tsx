"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { RadioIcon } from "./icons";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/", label: "Radio" },
  { href: "/artistas", label: "Artistas" },
  { href: "/participa", label: "Participa" },
  { href: "/patrocinios", label: "Patrocinios" },
  { href: "/historia", label: "Historia" },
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
    <header className="sticky top-0 z-50 border-b border-line bg-ink/95 backdrop-blur">
      <div className="shell flex h-14 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2" aria-label="La Frequencia, inicio">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-signal text-[var(--on-signal)]">
            <RadioIcon className="h-4 w-4" />
          </span>
          <span className="text-base font-bold tracking-tight">La Frequencia</span>
          <span className="font-mono text-[11px] text-muted">140.1</span>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 sm:flex">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  active
                    ? "bg-surface-2 font-medium text-paper"
                    : "text-muted hover:bg-surface-2/60 hover:text-paper"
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
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs ${
                  active
                    ? "bg-surface-2 font-medium text-paper"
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
