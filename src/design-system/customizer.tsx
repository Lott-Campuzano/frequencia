"use client";

/**
 * Nostalgia UI · Proveedor y selector en vivo de temas (`data-theme="[id-del-tema]"`)
 * persistido en `localStorage`, con los 20 presets obligatorios de Nostalgia UI +
 * 6 estilos de radio (Material You Expressive, Liquid Glass, Nothing, Spotify, SoundCloud, Editorial),
 * modo Claro/Oscuro reactivo, carga dinámica de Google Fonts y verificación WCAG AA (>= 4.5:1).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AmbientRadioStage, AwwwardsCursor } from "./awwwards-motion";
import { SOFT_SPRING, TactileButton, TactileSlider, TactileSwitch } from "./primitives";
import {
  adaptAccentForTheme,
  ALL_THEME_PRESETS,
  contrastRatio,
  CURATED_ACCENTS,
  CUSTOMIZATION_STORAGE_KEY,
  DEFAULT_CUSTOMIZATION,
  findThemePreset,
  presetShowcaseMode,
  FONT_PAIRINGS,
  hexToRgbTuple,
  LEGACY_STORAGE_KEY,
  migrateLegacyCustomization,
  NOSTALGIA_PRESETS,
  RADIO_PRESETS,
  resolveThemeByClock,
  rgbTupleToString,
  type BackgroundStyleId,
  type FontPairingId,
  type ResolvedMode,
  type ThemeCategory,
  type ThemePref,
  type ThemePresetMeta,
  type UiCustomization,
  type UiPresetId,
} from "./tokens";

type CustomizerContextValue = {
  config: UiCustomization;
  activePreset: ThemePresetMeta;
  resolvedTheme: ResolvedMode;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  updateConfig: (patch: Partial<UiCustomization>) => void;
  applyPreset: (presetId: UiPresetId) => void;
  cycleTheme: () => void;
  resetDefaults: () => void;
};

const CustomizerContext = createContext<CustomizerContextValue | null>(null);

function loadGoogleFontStylesheet(id: string, href: string | null) {
  if (!href || typeof document === "undefined") return;
  const linkId = `nostalgia-gfont-${id}`;
  if (document.getElementById(linkId)) return;
  const link = document.createElement("link");
  link.id = linkId;
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
}

function setColorVar(root: HTMLElement, name: string, hex: string) {
  root.style.setProperty(`--${name}`, hex);
  root.style.setProperty(`--${name}-rgb`, rgbTupleToString(hexToRgbTuple(hex)));
}

/**
 * Aplica al DOM `data-theme="[id-del-tema]"`, `data-mode="light" | "dark"`,
 * variables de paleta verificadas WCAG AA y Google Fonts dinámicas.
 */
function applyCustomizationToDom(config: UiCustomization): {
  resolved: ResolvedMode;
  preset: ThemePresetMeta;
} {
  const preset = findThemePreset(config.preset);
  const resolved = resolveThemeByClock(config.themePref);
  const palette = resolved === "dark" ? preset.dark : preset.light;
  const root = document.documentElement;

  // Atributo estándar de Nostalgia UI (Sección 7.2)
  root.dataset.theme = preset.id;
  root.dataset.preset = preset.id;
  root.dataset.mode = resolved;
  root.dataset.themePref = config.themePref;
  root.dataset.bgStyle = preset.flatHardware ? "solid" : config.backgroundStyle;
  root.dataset.radius = config.radiusScale;
  root.style.colorScheme = resolved;

  // Inyección completa de paleta semántica
  setColorVar(root, "ink", palette.ink);
  setColorVar(root, "surface", palette.surface);
  setColorVar(root, "surface-2", palette.surface2);
  setColorVar(root, "surface-3", palette.surface3);
  setColorVar(root, "paper", palette.paper);
  setColorVar(root, "paper-dim", palette.paperDim);
  setColorVar(root, "muted", palette.muted);
  setColorVar(root, "line", palette.line);
  setColorVar(root, "line-strong", palette.lineStrong);

  root.style.setProperty("--ipod-shell", palette.ipodShell);
  root.style.setProperty("--ipod-shell-edge", palette.ipodShellEdge);
  root.style.setProperty("--ipod-screen", palette.ipodScreen);
  root.style.setProperty("--ipod-wheel", palette.ipodWheel);

  // Color de acento: respeta el acento nativo del preset o el personalizado del usuario
  const baseAccent = config.accentHex ?? palette.signal;
  const adapted = adaptAccentForTheme(baseAccent, resolved, palette.surface);
  root.style.setProperty("--signal", adapted.hex);
  root.style.setProperty("--signal-rgb", adapted.rgb);
  root.style.setProperty("--acid", adapted.hex);
  root.style.setProperty("--acid-rgb", adapted.rgb);
  root.style.setProperty("--on-signal", adapted.onAccent);
  root.style.setProperty("--on-acid", adapted.onAccent);

  // Transparencia y blur reactivos (Nothing / flat hardware fuerza opaco sin blur)
  const effectiveTrans = preset.flatHardware
    ? 0
    : Math.max(0, Math.min(65, Math.round(config.transparency)));
  const surfaceAlpha = ((100 - effectiveTrans) / 100).toFixed(2);
  const blurPx =
    preset.flatHardware || effectiveTrans < 14 ? 0 : Math.round((effectiveTrans / 65) * 26);
  root.style.setProperty("--fq-surface-alpha", surfaceAlpha);
  root.style.setProperty("--fq-blur", `${blurPx}px`);

  // Tipografía dinámica (del preset Nostalgia UI o elección manual de Google Fonts)
  if (config.fontPairing === "preset-auto") {
    root.style.setProperty("--font-display", preset.displayStack);
    root.style.setProperty("--font-sans", preset.sansStack);
    root.style.setProperty("--font-mono", preset.monoStack);
    loadGoogleFontStylesheet(preset.id, preset.googleFontsHref);
  } else {
    const fontMeta =
      FONT_PAIRINGS.find((f) => f.id === config.fontPairing) ?? FONT_PAIRINGS[1];
    root.style.setProperty("--font-display", fontMeta.displayStack);
    root.style.setProperty("--font-sans", fontMeta.sansStack);
    root.style.setProperty("--font-mono", preset.monoStack);
    loadGoogleFontStylesheet(fontMeta.id, fontMeta.googleFontsHref);
  }

  return { resolved, preset };
}

export function ThemeCustomizerProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<UiCustomization>(DEFAULT_CUSTOMIZATION);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedMode>("light");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activePreset = useMemo(() => findThemePreset(config.preset), [config.preset]);

  useEffect(() => {
    let loaded = DEFAULT_CUSTOMIZATION;
    try {
      const rawV31 = localStorage.getItem(CUSTOMIZATION_STORAGE_KEY);
      if (rawV31) {
        loaded = migrateLegacyCustomization(JSON.parse(rawV31));
      } else {
        const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy) {
          loaded = migrateLegacyCustomization(JSON.parse(legacy));
          localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(loaded));
        }
      }
    } catch {
      /* modo privado */
    }
    setConfig(loaded);
    const { resolved } = applyCustomizationToDom(loaded);
    setResolvedTheme(resolved);

    const timer = window.setInterval(() => {
      setConfig((curr) => {
        if (curr.themePref === "auto") {
          const { resolved: nextMode } = applyCustomizationToDom(curr);
          setResolvedTheme(nextMode);
        }
        return curr;
      });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const persist = useCallback((next: UiCustomization) => {
    setConfig(next);
    const { resolved } = applyCustomizationToDom(next);
    setResolvedTheme(resolved);
    try {
      localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignorar */
    }
  }, []);

  const updateConfig = useCallback((patch: Partial<UiCustomization>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      const { resolved } = applyCustomizationToDom(next);
      setResolvedTheme(resolved);
      try {
        localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignorar */
      }
      return next;
    });
  }, []);

  const applyPreset = useCallback((presetId: UiPresetId) => {
    const meta = findThemePreset(presetId);
    setConfig((prev) => {
      const next: UiCustomization = {
        ...prev,
        preset: meta.id,
        // v3.1.1: el preset se aplica con su modo original para verse como en las capturas.
        // Puedes cambiarlo despues con Auto/Claro/Oscuro.
        themePref: presetShowcaseMode(meta.id),
        accentHex: null, // adopta el acento nativo autentico del tema
        transparency: meta.defaultTransparency,
        backgroundStyle: meta.defaultBackground,
        radiusScale: meta.defaultRadius,
        fontPairing: "preset-auto",
      };
      const { resolved } = applyCustomizationToDom(next);
      setResolvedTheme(resolved);
      try {
        localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignorar */
      }
      return next;
    });
  }, []);

  const cycleTheme = useCallback(() => {
    setConfig((prev) => {
      const resolved = resolveThemeByClock(prev.themePref);
      const nextPref: ThemePref =
        prev.themePref === "auto"
          ? resolved === "light"
            ? "dark"
            : "light"
          : prev.themePref === "dark"
            ? "light"
            : "auto";
      const next = { ...prev, themePref: nextPref };
      const { resolved: nextMode } = applyCustomizationToDom(next);
      setResolvedTheme(nextMode);
      try {
        localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignorar */
      }
      return next;
    });
  }, []);

  const resetDefaults = useCallback(() => {
    persist(DEFAULT_CUSTOMIZATION);
  }, [persist]);

  return (
    <CustomizerContext.Provider
      value={{
        config,
        activePreset,
        resolvedTheme,
        drawerOpen,
        setDrawerOpen,
        updateConfig,
        applyPreset,
        cycleTheme,
        resetDefaults,
      }}
    >
      <AmbientRadioStage active={!activePreset.flatHardware || Boolean(activePreset.crtScanlines)} />
      <AwwwardsCursor enabled={config.magneticCursor && !activePreset.flatHardware} />
      {children}
      <ThemeCustomizerDrawer />
    </CustomizerContext.Provider>
  );
}

export function useThemeCustomizer(): CustomizerContextValue {
  const ctx = useContext(CustomizerContext);
  if (!ctx) throw new Error("useThemeCustomizer debe usarse dentro de ThemeCustomizerProvider");
  return ctx;
}

const BACKGROUNDS: { id: BackgroundStyleId; label: string }[] = [
  { id: "editorial-grain", label: "Grano editorial" },
  { id: "solid", label: "Sólido limpio" },
  { id: "tonal", label: "Lavado tonal" },
  { id: "warm-glow", label: "Atmósfera difusa" },
];

type CategoryTab = "all" | ThemeCategory;

const CATEGORY_TABS: { id: CategoryTab; label: string; count: number }[] = [
  { id: "radio", label: "Radio", count: RADIO_PRESETS.length },
  { id: "modern-os", label: "OS Modernos", count: NOSTALGIA_PRESETS.filter((p) => p.category === "modern-os").length },
  { id: "mobile-classic", label: "Móvil Clásico", count: NOSTALGIA_PRESETS.filter((p) => p.category === "mobile-classic").length },
  { id: "retro-os", label: "Retro OS", count: NOSTALGIA_PRESETS.filter((p) => p.category === "retro-os").length },
  { id: "tui", label: "TUI / CRT", count: NOSTALGIA_PRESETS.filter((p) => p.category === "tui").length },
  { id: "all", label: "Todos", count: ALL_THEME_PRESETS.length },
];

function ThemeCustomizerDrawer() {
  const {
    config,
    activePreset,
    resolvedTheme,
    drawerOpen,
    setDrawerOpen,
    updateConfig,
    applyPreset,
    resetDefaults,
  } = useThemeCustomizer();

  const [tab, setTab] = useState<CategoryTab>("all");

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, setDrawerOpen]);

  const visiblePresets = useMemo(
    () => (tab === "all" ? ALL_THEME_PRESETS : ALL_THEME_PRESETS.filter((p) => p.category === tab)),
    [tab],
  );

  const activePalette = resolvedTheme === "dark" ? activePreset.dark : activePreset.light;
  const activeAccentHex = config.accentHex ?? activePalette.signal;
  const adapted = adaptAccentForTheme(activeAccentHex, resolvedTheme, activePalette.surface);
  const textRatio = contrastRatio(activePalette.paper, activePalette.surface);

  return (
    <AnimatePresence>
      {drawerOpen ? (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm"
            aria-hidden="true"
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label="Selector de temas Nostalgia UI"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={SOFT_SPRING}
            className="fixed right-0 top-0 z-[80] flex h-full w-full max-w-md flex-col border-l border-line bg-surface text-paper shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-paper">Nostalgia UI</h2>
                <p className="text-xs text-muted">
                  <code className="font-mono text-signal">data-theme=&quot;{activePreset.id}&quot;</code> ·{" "}
                  {resolvedTheme === "dark" ? "Oscuro" : "Claro"} · AA {textRatio}:1
                </p>
              </div>
              <TactileButton
                size="sm"
                variant="ghost"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar selector de temas"
              >
                Cerrar
              </TactileButton>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {/* 1. Modo Claro / Oscuro / Automático */}
              <section className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Modo Claro / Oscuro (Reactivo)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "auto", label: "Auto (hora)" },
                      { id: "light", label: "Claro" },
                      { id: "dark", label: "Oscuro" },
                    ] as const
                  ).map((item) => {
                    const active = config.themePref === item.id;
                    return (
                      <TactileButton
                        key={item.id}
                        size="sm"
                        variant={active ? "signal" : "default"}
                        onClick={() => updateConfig({ themePref: item.id })}
                        aria-pressed={active}
                      >
                        {item.label}
                      </TactileButton>
                    );
                  })}
                </div>
              </section>

              {/* 2. Selector en vivo de los 20 presets Nostalgia UI + 6 estilos de radio */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Estilos y 20 Presets Nostalgia UI
                  </p>
                  <span className="font-mono text-[10px] text-muted">
                    {ALL_THEME_PRESETS.length} temas
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Categorías de temas">
                  {CATEGORY_TABS.map((cat) => {
                    const selected = tab === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setTab(cat.id)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          selected
                            ? "border-signal bg-signal text-[var(--on-signal)]"
                            : "border-line bg-surface-2 text-muted hover:text-paper"
                        }`}
                      >
                        {cat.label} ({cat.count})
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {visiblePresets.map((preset) => {
                    const active = config.preset === preset.id;
                    const pal = resolvedTheme === "dark" ? preset.dark : preset.light;
                    return (
                      <motion.button
                        key={preset.id}
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => applyPreset(preset.id)}
                        aria-pressed={active}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-signal bg-surface-2 ring-1 ring-signal"
                            : "border-line bg-surface hover:border-line-strong"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-paper">
                            {preset.label}
                          </span>
                          <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
                            <span
                              className="h-3 w-3 rounded-full border border-black/15"
                              style={{ backgroundColor: pal.ink }}
                            />
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: pal.signal }}
                            />
                          </span>
                        </div>
                        <p className="mt-1 truncate font-mono text-[10px] text-muted">
                          {preset.fontsLabel}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Color de acento con verificación WCAG AA */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Color de acento
                    </p>
                    <p className="font-mono text-[10px] text-muted">
                      Contraste AA verificado: {adapted.contrastOnSurface}:1
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-muted">
                    <span>Libre</span>
                    <input
                      type="color"
                      value={activeAccentHex}
                      onChange={(e) => updateConfig({ accentHex: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded border border-line bg-transparent"
                      aria-label="Elegir color de acento personalizado"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateConfig({ accentHex: null })}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                      config.accentHex === null
                        ? "border-signal bg-signal text-[var(--on-signal)]"
                        : "border-line bg-surface-2 text-muted hover:text-paper"
                    }`}
                  >
                    Nativo
                  </button>
                  {CURATED_ACCENTS.map((item) => {
                    const active =
                      config.accentHex !== null &&
                      config.accentHex.toLowerCase() === item.hex.toLowerCase();
                    return (
                      <motion.button
                        key={item.hex}
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => updateConfig({ accentHex: item.hex })}
                        title={item.name}
                        aria-label={item.name}
                        aria-pressed={active}
                        className={`h-7 w-7 rounded-full border-2 transition-transform ${
                          active ? "scale-110 border-paper" : "border-transparent"
                        }`}
                        style={{ backgroundColor: item.hex }}
                      />
                    );
                  })}
                </div>
              </section>

              {/* 4. Transparencia y desenfoque de paneles */}
              <TactileSlider
                id="fq-transparency"
                label={
                  activePreset.flatHardware
                    ? "Transparencia (bloqueada en modo flat)"
                    : "Transparencia de paneles"
                }
                value={activePreset.flatHardware ? 0 : config.transparency}
                min={0}
                max={65}
                suffix="%"
                onChange={(v) => updateConfig({ transparency: v })}
              />

              {/* 5. Fondo, geometría y cursor Awwwards */}
              <section className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Textura de fondo
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {BACKGROUNDS.map((bg) => {
                    const active = config.backgroundStyle === bg.id;
                    return (
                      <TactileButton
                        key={bg.id}
                        size="sm"
                        variant={active ? "signal" : "default"}
                        onClick={() => updateConfig({ backgroundStyle: bg.id })}
                        aria-pressed={active}
                      >
                        {bg.label}
                      </TactileButton>
                    );
                  })}
                </div>

                <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-muted">
                  Geometría de controles
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "compact", label: "Preciso" },
                      { id: "balanced", label: "Equilibrado" },
                      { id: "pill", label: "Orgánico" },
                    ] as const
                  ).map((rad) => {
                    const active = config.radiusScale === rad.id;
                    return (
                      <TactileButton
                        key={rad.id}
                        size="sm"
                        variant={active ? "signal" : "default"}
                        onClick={() => updateConfig({ radiusScale: rad.id })}
                        aria-pressed={active}
                      >
                        {rad.label}
                      </TactileButton>
                    );
                  })}
                </div>

                <div className="border-t border-line pt-3">
                  <TactileSwitch
                    checked={config.magneticCursor}
                    onChange={(next) => updateConfig({ magneticCursor: next })}
                    label="Cursor de precisión (escritorio)"
                    description="Cursor reactivo con mix-blend-mode en puntero fino."
                  />
                </div>
              </section>

              {/* 6. Tipografía Google Fonts (base Times New Roman + Inter o del preset) */}
              <section className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Tipografía (Google Fonts)
                </p>
                <div className="space-y-2">
                  {FONT_PAIRINGS.map((pair) => {
                    const active = config.fontPairing === pair.id;
                    return (
                      <button
                        key={pair.id}
                        type="button"
                        onClick={() => updateConfig({ fontPairing: pair.id as FontPairingId })}
                        aria-pressed={active}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? "border-signal bg-surface-2"
                            : "border-line bg-surface hover:border-line-strong"
                        }`}
                      >
                        <div>
                          <span className="block text-xs font-semibold text-paper">
                            {pair.label}
                          </span>
                          <span className="block text-[11px] text-muted">
                            {pair.id === "preset-auto"
                              ? activePreset.fontsLabel
                              : `${pair.displayLabel} + ${pair.sansLabel}`}
                          </span>
                        </div>
                        {active ? (
                          <span className="rounded-full bg-signal px-2 py-0.5 text-[10px] font-medium text-[var(--on-signal)]">
                            Activa
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            <div className="flex items-center justify-between border-t border-line px-5 py-3.5">
              <TactileButton size="sm" variant="ghost" onClick={resetDefaults}>
                Restablecer base
              </TactileButton>
              <TactileButton size="sm" variant="signal" onClick={() => setDrawerOpen(false)}>
                Listo
              </TactileButton>
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
