"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "./icons";

type ThemePref = "auto" | "light" | "dark";
type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "fq_theme";

function themeByClock(date = new Date()): ResolvedTheme {
  const hour = date.getHours();
  return hour >= 7 && hour < 19 ? "light" : "dark";
}

function applyTheme(pref: ThemePref): ResolvedTheme {
  const resolved = pref === "auto" ? themeByClock() : pref;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themePref = pref;
  return resolved;
}

/**
 * Selector de tema dinámico día/noche.
 * - Por defecto arranca en "auto": claro entre 07:00 y 18:59, oscuro de noche.
 * - Revisa el reloj cada minuto para cambiar solo si dejas la radio abierta.
 * - Un clic alterna entre auto → claro → oscuro → auto por si quieres probarlo.
 */
export function ThemeToggle() {
  const [pref, setPref] = useState<ThemePref>("auto");
  const [resolved, setResolved] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let saved: ThemePref = "auto";
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === "light" || raw === "dark" || raw === "auto") saved = raw;
    } catch {
      /* navegación privada */
    }
    setPref(saved);
    setResolved(applyTheme(saved));
    setMounted(true);

    const interval = window.setInterval(() => {
      const currentPref = (document.documentElement.dataset.themePref as ThemePref) || "auto";
      if (currentPref === "auto") {
        setResolved(applyTheme("auto"));
      }
    }, 60_000);

    return () => window.clearInterval(interval);
  }, []);

  function cycle() {
    const next: ThemePref =
      pref === "auto" ? (resolved === "light" ? "dark" : "light") : pref === "dark" ? "light" : "auto";
    setPref(next);
    setResolved(applyTheme(next));
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignorar */
    }
  }

  const label = !mounted
    ? "Tema"
    : pref === "auto"
      ? `Auto (${resolved === "light" ? "día" : "noche"})`
      : pref === "light"
        ? "Claro"
        : "Oscuro";

  return (
    <button
      type="button"
      onClick={cycle}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 font-mono text-[11px] text-muted transition-colors hover:border-line-strong hover:text-paper"
      title="Cambiar tema (automático según la hora, claro u oscuro)"
      aria-label={`Tema actual: ${label}. Pulsar para cambiar`}
    >
      {resolved === "dark" ? (
        <MoonIcon className="h-3.5 w-3.5 text-signal" />
      ) : (
        <SunIcon className="h-3.5 w-3.5 text-signal" />
      )}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
