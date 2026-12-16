"use client";

/**
 * Proveedor y panel deslizable de personalización visual reactiva (Claro/Oscuro +
 * presets + transparencia + fondos + color de acento + Google Fonts).
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  adaptAccentForTheme,
  CURATED_ACCENTS,
  CUSTOMIZATION_STORAGE_KEY,
  DEFAULT_CUSTOMIZATION,
  FONT_PAIRINGS,
  resolveThemeByClock,
  UI_PRESETS,
  type BackgroundStyleId,
  type FontPairingId,
  type ResolvedTheme,
  type ThemePref,
  type UiCustomization,
  type UiPresetId,
} from "./tokens";
import { SOFT_SPRING, TactileButton } from "./primitives";

type CustomizerContextValue = {
  config: UiCustomization;
  resolvedTheme: ResolvedTheme;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  updateConfig: (patch: Partial<UiCustomization>) => void;
  applyPreset: (presetId: UiPresetId) => void;
  cycleTheme: () => void;
  resetDefaults: () => void;
};

const CustomizerContext = createContext<CustomizerContextValue | null>(null);

function applyCustomizationToDom(config: UiCustomization): ResolvedTheme {
  const resolved = resolveThemeByClock(config.themePref);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.themePref = config.themePref;
  root.dataset.preset = config.preset;
  root.dataset.bgStyle = config.backgroundStyle;
  root.dataset.radius = config.radiusScale;

  const adapted = adaptAccentForTheme(config.accentHex, resolved);
  root.style.setProperty("--signal", adapted.hex);
  root.style.setProperty("--signal-rgb", adapted.rgb);
  root.style.setProperty("--acid", adapted.hex);
  root.style.setProperty("--acid-rgb", adapted.rgb);
  root.style.setProperty("--on-signal", adapted.onAccent);
  root.style.setProperty("--on-acid", adapted.onAccent);

  const clampedTrans = Math.max(0, Math.min(65, Math.round(config.transparency)));
  const surfaceAlpha = ((100 - clampedTrans) / 100).toFixed(2);
  const blurPx = clampedTrans >= 16 ? Math.round((clampedTrans / 65) * 26) : 0;
  root.style.setProperty("--fq-surface-alpha", surfaceAlpha);
  root.style.setProperty("--fq-blur", `${blurPx}px`);

  const fontMeta =
    FONT_PAIRINGS.find((f) => f.id === config.fontPairing) ?? FONT_PAIRINGS[0];
  root.style.setProperty("--font-display", fontMeta.displayStack);
  root.style.setProperty("--font-sans", fontMeta.sansStack);

  // Carga bajo demanda la hoja de Google Fonts seleccionada sin ralentizar el arranque
  if (fontMeta.googleFontsHref) {
    const linkId = `fq-gfont-${fontMeta.id}`;
    if (!document.getElementById(linkId)) {
      const link = document.createElement("link");
      link.id = linkId;
      link.rel = "stylesheet";
      link.href = fontMeta.googleFontsHref;
      document.head.appendChild(link);
    }
  }

  return resolved;
}

export function ThemeCustomizerProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<UiCustomization>(DEFAULT_CUSTOMIZATION);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let loaded = DEFAULT_CUSTOMIZATION;
    try {
      const raw = localStorage.getItem(CUSTOMIZATION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UiCustomization>;
        loaded = { ...DEFAULT_CUSTOMIZATION, ...parsed };
      }
    } catch {
      /* modo privado */
    }
    setConfig(loaded);
    setResolvedTheme(applyCustomizationToDom(loaded));

    const timer = window.setInterval(() => {
      setConfig((curr) => {
        if (curr.themePref === "auto") {
          setResolvedTheme(applyCustomizationToDom(curr));
        }
        return curr;
      });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const persist = useCallback((next: UiCustomization) => {
    setConfig(next);
    setResolvedTheme(applyCustomizationToDom(next));
    try {
      localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignorar */
    }
  }, []);

  const updateConfig = useCallback(
    (patch: Partial<UiCustomization>) => {
      setConfig((prev) => {
        const next = { ...prev, ...patch };
        setResolvedTheme(applyCustomizationToDom(next));
        try {
          localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(next));
        } catch {
          /* ignorar */
        }
        return next;
      });
    },
    [],
  );

  const applyPreset = useCallback(
    (presetId: UiPresetId) => {
      const meta = UI_PRESETS.find((p) => p.id === presetId) ?? UI_PRESETS[0];
      setConfig((prev) => {
        const resolved = resolveThemeByClock(prev.themePref);
        const next: UiCustomization = {
          ...prev,
          preset: meta.id,
          accentHex: resolved === "dark" ? meta.defaultAccentDark : meta.defaultAccentLight,
          transparency: meta.defaultTransparency,
          backgroundStyle: meta.defaultBackground,
          radiusScale: meta.defaultRadius,
        };
        setResolvedTheme(applyCustomizationToDom(next));
        try {
          localStorage.setItem(CUSTOMIZATION_STORAGE_KEY, JSON.stringify(next));
        } catch {
          /* ignorar */
        }
        return next;
      });
    },
    [],
  );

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
      setResolvedTheme(applyCustomizationToDom(next));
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
        resolvedTheme,
        drawerOpen,
        setDrawerOpen,
        updateConfig,
        applyPreset,
        cycleTheme,
        resetDefaults,
      }}
    >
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

function ThemeCustomizerDrawer() {
  const {
    config,
    resolvedTheme,
    drawerOpen,
    setDrawerOpen,
    updateConfig,
    applyPreset,
    resetDefaults,
  } = useThemeCustomizer();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, setDrawerOpen]);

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
            className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-sm"
            aria-hidden="true"
          />
          <motion.aside
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label="Personalizar interfaz de La Freqüencia"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={SOFT_SPRING}
            className="fixed right-0 top-0 z-[80] flex h-full w-full max-w-md flex-col border-l border-line bg-surface text-paper shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-paper">Personalizar interfaz</h2>
                <p className="text-xs text-muted">
                  Reactivo a modo {resolvedTheme === "dark" ? "oscuro" : "claro"} · se guarda en tu dispositivo
                </p>
              </div>
              <TactileButton
                size="sm"
                variant="ghost"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar panel de personalización"
              >
                Cerrar
              </TactileButton>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {/* 1. Modo Claro / Oscuro / Automático */}
              <section className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Modo Claro / Oscuro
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

              {/* 2. Presets inspirados en Apple Music, Spotify, Material You, Liquid Glass, SoundCloud */}
              <section className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Estilo / Preset de interfaz
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {UI_PRESETS.map((preset) => {
                    const active = config.preset === preset.id;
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
                          <span className="text-xs font-semibold text-paper">{preset.label}</span>
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{
                              backgroundColor:
                                resolvedTheme === "dark"
                                  ? preset.defaultAccentDark
                                  : preset.defaultAccentLight,
                            }}
                          />
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-muted">
                          {preset.inspiration}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Color de acento (con auto-contraste Claro/Oscuro) */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Color de acento
                  </p>
                  <label className="inline-flex items-center gap-2 text-xs text-muted">
                    <span>Libre</span>
                    <input
                      type="color"
                      value={config.accentHex}
                      onChange={(e) => updateConfig({ accentHex: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded border border-line bg-transparent"
                      aria-label="Elegir color de acento personalizado"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CURATED_ACCENTS.map((item) => {
                    const active = config.accentHex.toLowerCase() === item.hex.toLowerCase();
                    return (
                      <motion.button
                        key={item.hex}
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => updateConfig({ accentHex: item.hex })}
                        title={item.name}
                        aria-label={item.name}
                        aria-pressed={active}
                        className={`h-8 w-8 rounded-full border-2 transition-transform ${
                          active ? "scale-110 border-paper" : "border-transparent"
                        }`}
                        style={{ backgroundColor: item.hex }}
                      />
                    );
                  })}
                </div>
              </section>

              {/* 4. Transparencia y desenfoque de paneles */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="fq-transparency" className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Transparencia de paneles
                  </label>
                  <span className="font-mono text-xs text-paper">{config.transparency}%</span>
                </div>
                <input
                  id="fq-transparency"
                  type="range"
                  min={0}
                  max={65}
                  step={1}
                  value={config.transparency}
                  onChange={(e) => updateConfig({ transparency: Number(e.target.value) })}
                  className="input-range w-full"
                />
              </section>

              {/* 5. Fondo y geometría */}
              <section className="space-y-2.5">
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
                <p className="pt-2 text-xs font-semibold uppercase tracking-wider text-muted">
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
              </section>

              {/* 6. Tipografía Google Fonts (base Times New Roman + Inter) */}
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
                            {pair.displayLabel} + {pair.sansLabel}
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
