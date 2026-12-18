"use client";

import { useEffect, useState } from "react";
import { motion } from "@/design-system/audaz";
import { useThemeCustomizer } from "@/design-system/customizer";
import { TACTILE_SPRING } from "@/design-system/primitives";
import { MoonIcon, SunIcon } from "./icons";

/**
 * Interruptor táctil Claro / Oscuro / Automático sincronizado con el motor de
 * personalización visual para que todos los presets, acentos y transparencias
 * reaccionen al instante.
 */
export function ThemeToggle() {
  const { config, resolvedTheme, cycleTheme } = useThemeCustomizer();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const label = !mounted
    ? "Tema"
    : config.themePref === "auto"
      ? `Auto (${resolvedTheme === "light" ? "día" : "noche"})`
      : config.themePref === "light"
        ? "Claro"
        : "Oscuro";

  return (
    <motion.button
      type="button"
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.94 }}
      transition={TACTILE_SPRING}
      onClick={cycleTheme}
      className="fq-tactile-btn min-h-8 px-2.5 font-mono text-[11px] text-muted hover:text-paper"
      title="Cambiar tema (automático según la hora, claro u oscuro)"
      aria-label={`Tema actual: ${label}. Pulsar para cambiar`}
    >
      {resolvedTheme === "dark" ? (
        <MoonIcon className="h-3.5 w-3.5 text-signal" />
      ) : (
        <SunIcon className="h-3.5 w-3.5 text-signal" />
      )}
      <span className="hidden sm:inline">{label}</span>
    </motion.button>
  );
}
