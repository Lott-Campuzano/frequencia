"use client";

/**
 * Nostalgia UI · Proveedor global de temas, motores (Fractal, Bokeh, Pigmento),
 * selector Serifa (`data-font-preset` independiente de `data-theme`) y controles
 * globales (`--ui-opacity`, `--ui-radius`, `--ui-radius-media`) persistidos sin FOUC.
 * El panel `CustomizerDrawer` implementa `role="dialog"` con cierre accesible por `Escape`.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setAudazConfig } from "./audaz";
import { AmbientRadioStage, AwwwardsCursor } from "./awwwards-motion";
import { CustomizerDrawer } from "@/features/customization/CustomizerDrawer";
import {
  adaptAccentForTheme,
  CUSTOMIZATION_STORAGE_KEY,
  DEFAULT_CUSTOMIZATION,
  evaluateSurfaceSafety,
  findThemePreset,
  getBokehModeSpec,
  getFractalGlassSpec,
  hexToRgbTuple,
  LEGACY_STORAGE_KEY,
  migrateLegacyCustomization,
  presetCornerRadius,
  presetMediaRadius,
  presetShowcaseMode,
  resolveThemeByClock,
  rgbTupleToString,
  SERIFA_KITS,
  type CanonicalPresetId,
  type ResolvedMode,
  type ThemePref,
  type ThemePresetMeta,
  type UiCustomization,
} from "./tokens";

type CustomizerContextValue = {
  config: UiCustomization;
  activePreset: ThemePresetMeta;
  resolvedTheme: ResolvedMode;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  updateConfig: (patch: Partial<UiCustomization>) => void;
  applyPreset: (presetId: CanonicalPresetId) => void;
  resetTypography: () => void;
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
 * Aplica al DOM `data-theme`, `data-font-preset` (independiente), `data-mode`,
 * `--ui-opacity`, `--ui-radius`, `--ui-radius-media`, Fractal (24 cristales),
 * Bokeh (7 modos) y validación Pigmento WCAG AA + APCA.
 */
function applyCustomizationToDom(config: UiCustomization): {
  resolved: ResolvedMode;
  preset: ThemePresetMeta;
} {
  const preset = findThemePreset(config.preset);
  const resolved = resolveThemeByClock(config.themePref);
  const palette = resolved === "dark" ? preset.dark : preset.light;
  const root = document.documentElement;

  root.dataset.theme = preset.id;
  root.dataset.preset = preset.id;
  root.dataset.mode = resolved;
  root.dataset.themePref = config.themePref;
  root.dataset.bgStyle = preset.flatHardware ? "solid" : config.backgroundStyle;
  root.dataset.radius = config.radiusScale;
  root.style.colorScheme = resolved;

  // Paleta semántica verificada por Pigmento (WCAG AA + APCA)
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

  const baseAccent = config.accentHex ?? palette.signal;
  const adapted = adaptAccentForTheme(baseAccent, resolved, palette.surface);
  root.style.setProperty("--signal", adapted.hex);
  root.style.setProperty("--signal-rgb", adapted.rgb);
  root.style.setProperty("--acid", adapted.hex);
  root.style.setProperty("--acid-rgb", adapted.rgb);
  root.style.setProperty("--on-signal", adapted.onAccent);
  root.style.setProperty("--on-acid", adapted.onAccent);

  // Transparencia global (--ui-opacity) + modo seguridad Pigmento
  const effectiveTrans = preset.flatHardware
    ? 0
    : Math.max(0, Math.min(100, Math.round(config.transparency)));
  const safety = evaluateSurfaceSafety({
    palette,
    accentHex: adapted.hex,
    transparency: effectiveTrans,
    autoSafeContrast: config.autoSafeContrast,
  });

  const uiOpacity = safety.effectiveOpacity.toFixed(2);
  const blurPx = preset.flatHardware || effectiveTrans < 6 ? 0 : Math.round((effectiveTrans / 100) * 36);
  const sat = (1 + 0.75 * (effectiveTrans / 100)).toFixed(2);

  const corner = Math.max(0, Math.min(100, Math.round(config.cornerRadius)));
  const media = Math.max(0, Math.min(100, Math.round(config.mediaRadius)));
  const radiusPx = `${Math.round(corner * 0.28)}px`;
  const radiusBtn = corner >= 90 ? "999px" : `${Math.round(corner * 0.24)}px`;
  const mediaRadiusPx = `${Math.round(media * 0.28)}px`;

  // Tokens canónicos globales + puentes --fq-*
  root.style.setProperty("--ui-opacity", uiOpacity);
  root.style.setProperty("--fq-surface-alpha", uiOpacity);
  root.style.setProperty("--ui-radius", radiusPx);
  root.style.setProperty("--fq-radius", radiusPx);
  root.style.setProperty("--ui-radius-btn", radiusBtn);
  root.style.setProperty("--fq-radius-btn", radiusBtn);
  root.style.setProperty("--ui-radius-media", mediaRadiusPx);
  root.style.setProperty("--ui-blur", `${blurPx}px`);
  root.style.setProperty("--fq-blur", `${blurPx}px`);
  root.style.setProperty("--ui-sat", sat);
  root.style.setProperty("--fq-sat", sat);
  root.dataset.pigmentoSafe = safety.safeModeActive ? safety.severity : "ok";

  // Motor Fractal (24 tipos de cristal)
  const glassSpec = getFractalGlassSpec(config.fractalGlass);
  const fractalActive = Boolean(config.fractalEnabled) && !preset.flatHardware;
  root.dataset.fractal = fractalActive ? "on" : "off";
  root.dataset.fractalGlass = glassSpec.id;
  root.style.setProperty("--fractal-blur", `${Math.max(blurPx, glassSpec.blurPx)}px`);
  root.style.setProperty("--fractal-chroma", (config.fractalChroma / 100).toFixed(2));
  root.style.setProperty("--fractal-straw", (config.fractalStraw / 100).toFixed(2));
  root.style.setProperty("--fractal-specular", glassSpec.specular.toFixed(2));

  // Motor Bokeh (7 modos ópticos + bajo consumo + prefers-reduced-motion)
  const bokehSpec = getBokehModeSpec(config.bokehMode);
  const reducedMotion =
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const bokehRadiusEff =
    !config.bokehEnabled || (reducedMotion && bokehSpec.motionSensitive)
      ? 0
      : config.bokehLowPower || reducedMotion
        ? Math.min(config.bokehRadius, bokehSpec.lowPowerCap)
        : config.bokehRadius;
  root.dataset.bokeh = config.bokehEnabled ? "on" : "off";
  root.dataset.bokehMode = bokehSpec.id;
  root.dataset.bokehLowPower = config.bokehLowPower || reducedMotion ? "true" : "false";
  root.style.setProperty("--bokeh-radius", `${bokehRadiusEff}px`);

  // Sincronización Audaz × Bokeh: Motion Blur direccional respeta bajo consumo y reduced-motion
  setAudazConfig({
    motionBlur: {
      enabled: !reducedMotion,
      lowPower: config.bokehLowPower,
      maxBlurPx: Math.min(12, Math.max(6, Math.round(config.bokehRadius * 0.65))),
    },
  });

  // Selector Serifa: `data-font-preset` independiente de `data-theme`
  const kit = config.serifaKitId ? SERIFA_KITS.find((k) => k.id === config.serifaKitId) ?? null : null;
  if (kit) {
    root.dataset.fontPreset = kit.id;
    root.style.setProperty("--font-display", kit.displayStack);
    root.style.setProperty("--font-sans", kit.sansStack);
    root.style.setProperty("--font-mono", kit.monoStack);
    loadGoogleFontStylesheet(kit.id, kit.googleFontsHref);
  } else if (config.fontPreset === "theme-default") {
    root.dataset.fontPreset = "theme-default";
    root.style.setProperty("--font-display", preset.displayStack);
    root.style.setProperty("--font-sans", preset.sansStack);
    root.style.setProperty("--font-mono", preset.monoStack);
    loadGoogleFontStylesheet(preset.id, preset.googleFontsHref);
  } else {
    const fontPresetMeta = findThemePreset(config.fontPreset);
    root.dataset.fontPreset = fontPresetMeta.id;
    root.style.setProperty("--font-display", fontPresetMeta.displayStack);
    root.style.setProperty("--font-sans", fontPresetMeta.sansStack);
    root.style.setProperty("--font-mono", fontPresetMeta.monoStack);
    loadGoogleFontStylesheet(`font-${fontPresetMeta.id}`, fontPresetMeta.googleFontsHref);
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

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!config.bokehEnabled || (config.bokehMode !== "selectivo" && config.bokehMode !== "radial")) return;
    let rafId = 0;
    let pending: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => {
      pending = { x: e.clientX, y: e.clientY };
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          if (!pending) return;
          const fx = `${((pending.x / Math.max(1, window.innerWidth)) * 100).toFixed(1)}%`;
          const fy = `${((pending.y / Math.max(1, window.innerHeight)) * 100).toFixed(1)}%`;
          document.documentElement.style.setProperty("--bokeh-focal-x", fx);
          document.documentElement.style.setProperty("--bokeh-focal-y", fy);
        });
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [config.bokehEnabled, config.bokehMode]);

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

  const applyPreset = useCallback((presetId: CanonicalPresetId) => {
    const meta = findThemePreset(presetId);
    setConfig((prev) => {
      const next: UiCustomization = {
        ...prev,
        preset: meta.id,
        themePref: presetShowcaseMode(meta.id),
        accentHex: null,
        transparency: meta.defaultTransparency,
        backgroundStyle: meta.defaultBackground,
        radiusScale: meta.defaultRadius,
        cornerRadius: presetCornerRadius(meta.id),
        mediaRadius: presetMediaRadius(meta.id),
        fractalEnabled: Boolean(meta.refractiveGlass),
        fractalGlass: meta.defaultFractalGlass,
        bokehMode: meta.defaultBokehMode,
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

  const resetTypography = useCallback(() => {
    updateConfig({ fontPreset: "theme-default", serifaKitId: null });
  }, [updateConfig]);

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
        resetTypography,
        cycleTheme,
        resetDefaults,
      }}
    >
      <div className="bokeh-backdrop-layer" aria-hidden="true" />
      <AmbientRadioStage active={!activePreset.flatHardware || Boolean(activePreset.crtScanlines)} />
      <AwwwardsCursor enabled={config.magneticCursor && !activePreset.flatHardware} />
      {children}
      <CustomizerDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        config={config}
        activePreset={activePreset}
        resolvedTheme={resolvedTheme}
        updateConfig={updateConfig}
        applyPreset={applyPreset}
        resetTypography={resetTypography}
        resetDefaults={resetDefaults}
      />
    </CustomizerContext.Provider>
  );
}

export function useThemeCustomizer(): CustomizerContextValue {
  const ctx = useContext(CustomizerContext);
  if (!ctx) throw new Error("useThemeCustomizer debe usarse dentro de ThemeCustomizerProvider");
  return ctx;
}
