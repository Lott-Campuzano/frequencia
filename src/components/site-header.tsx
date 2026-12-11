"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/", label: "Radio" },
  { href: "/anuncios", label: "Anuncios" },
  { href: "/historia", label: "Nosotros" },
  { href: "/artistas", label: "Artistas" },
  { href: "/participa", label: "Participa" },
  { href: "/patrocinios", label: "Patrocinios" },
  { href: "/admin", label: "Admin" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink/95 backdrop-blur">
      <div className="shell flex h-14 items-center justify-between gap-4">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-tight text-paper"
          aria-label="La Freqüencia, inicio"
        >
          La Freqüencia
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 sm:flex">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                  active
                    ? "font-medium text-signal"
                    : "text-muted hover:text-paper"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <ThemeToggle />
      </div>

      <nav aria-label="Principal móvil" className="border-t border-line sm:hidden">
        <div className="shell flex items-center gap-3 overflow-x-auto py-2 no-scrollbar">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap text-xs ${
                  active ? "font-semibold text-signal" : "text-muted hover:text-paper"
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
