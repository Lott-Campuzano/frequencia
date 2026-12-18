"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "@/design-system/audaz";
import { useThemeCustomizer } from "@/design-system/customizer";
import { TACTILE_SPRING, TactileButton } from "@/design-system/primitives";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/", label: "Radio" },
  { href: "/rewind", label: "Rewind" },
  { href: "/anuncios", label: "Anuncios" },
  { href: "/historia", label: "Nosotros" },
  { href: "/artistas", label: "Artistas" },
  { href: "/participa", label: "Participa" },
  { href: "/patrocinios", label: "Patrocinios" },
  { href: "/admin", label: "Admin" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { setDrawerOpen, activePreset } = useThemeCustomizer();

  return (
    <header className="fq-navbar sticky top-0 z-50 border-b border-line">
      <div className="shell flex h-14 items-center justify-between gap-3">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 font-display text-xl font-bold text-paper"
          aria-label="La Freqüencia, inicio"
        >
          <motion.img
            src="/favicon.svg"
            alt=""
            width={24}
            height={24}
            whileHover={{ rotate: 45, scale: 1.08 }}
            transition={TACTILE_SPRING}
            className="h-6 w-6 shrink-0"
          />
          <span>La Freqüencia</span>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-0.5 md:flex">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-2.5 py-1.5 text-sm transition-colors ${
                  active ? "font-semibold text-signal" : "text-muted hover:text-paper"
                }`}
                style={{ borderRadius: "var(--ui-radius-btn, 8px)" }}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
                {active ? (
                  <motion.span
                    layoutId="fq-nav-indicator"
                    transition={TACTILE_SPRING}
                    className="absolute inset-x-2.5 -bottom-[11px] h-0.5 rounded-full bg-signal"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <TactileButton
            size="sm"
            variant="default"
            magnetic
            onClick={() => setDrawerOpen(true)}
            aria-label={`Abrir selector Nostalgia UI (tema actual: ${activePreset.label})`}
            title="Selector de temas Nostalgia UI (30 presets, Fractal, Bokeh, Pigmento y Serifa)"
          >
            <svg className="h-3.5 w-3.5 text-signal" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3m0 14v3M4.93 4.93l2.12 2.12m9.9 9.9 2.12 2.12M2 12h3m14 0h3M4.93 19.07l2.12-2.12m9.9-9.9 2.12-2.12" />
            </svg>
            <span className="hidden max-w-[116px] truncate sm:inline text-xs">
              {activePreset.label}
            </span>
          </TactileButton>
          <ThemeToggle />
        </div>
      </div>

      <nav aria-label="Principal móvil" className="border-t border-line md:hidden">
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
