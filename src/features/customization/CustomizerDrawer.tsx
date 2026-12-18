"use client";

/**
 * CustomizerDrawer — Panel interactivo de personalización Nostalgia UI para La Freqüencia:
 * - 30 presets canónicos (reemplazos Nintendo Wii/GameCube/Xbox Original y desambiguaciones BeOS/webOS Palm)
 * - Selector Serifa: 30 presets de tipografía cruzada (`data-font-preset` independiente de `data-theme`),
 *   3 kits de 3 fuentes + enlaces de búsqueda y botón de reset
 * - Sliders globales `--ui-opacity`, `--ui-radius` y `--ui-radius-media` con alerta y ajuste
 *   automático Pigmento WCAG 2.1 AA + APCA
 * - Controles de Fractal (24 tipos de cristal, aberración cromática y efecto popote)
 * - Controles de Bokeh (7 modos ópticos + modo bajo consumo)
 */
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "@/design-system/audaz";
import { SOFT_SPRING, TactileButton, TactileSlider, TactileSwitch } from "@/design-system/primitives";
import {
  adaptAccentForTheme,
  ALL_THEME_PRESETS,
  BOKEH_MODES,
  CURATED_ACCENTS,
  evaluateSurfaceSafety,
  FRACTAL_GLASS_TYPES,
  generateSerifaKits,
  type BackgroundStyleId,
  type BokehModeId,
  type CanonicalPresetId,
  type FontPresetId,
  type FractalGlassId,
  type ResolvedMode,
  type ThemeCategory,
  type ThemePresetMeta,
  type UiCustomization,
} from "@/design-system/tokens";

export interface CustomizerDrawerProps {
  open: boolean;
  onClose: () => void;
  config: UiCustomization;
  activePreset: ThemePresetMeta;
  resolvedTheme: ResolvedMode;
  updateConfig: (patch: Partial<UiCustomization>) => void;
  applyPreset: (presetId: CanonicalPresetId) => void;
  resetTypography: () => void;
  resetDefaults: () => void;
}

const BACKGROUNDS: { id: BackgroundStyleId; label: string }[] = [
  { id: "editorial-grain", label: "Grano editorial" },
  { id: "solid", label: "Sólido limpio" },
  { id: "tonal", label: "Lavado tonal" },
  { id: "warm-glow", label: "Atmósfera difusa" },
];

type CategoryTab = "all" | ThemeCategory;

const CATEGORY_TABS: { id: CategoryTab; label: string; count: number }[] = [
  { id: "all", label: "Todos", count: ALL_THEME_PRESETS.length },
  { id: "console", label: "Consolas", count: ALL_THEME_PRESETS.filter((p) => p.category === "console").length },
  { id: "streaming", label: "Streaming", count: ALL_THEME_PRESETS.filter((p) => p.category === "streaming").length },
  { id: "modern-os", label: "OS Modernos", count: ALL_THEME_PRESETS.filter((p) => p.category === "modern-os").length },
  { id: "mobile-classic", label: "Móvil Clásico", count: ALL_THEME_PRESETS.filter((p) => p.category === "mobile-classic").length },
  { id: "retro-os", label: "Retro OS", count: ALL_THEME_PRESETS.filter((p) => p.category === "retro-os").length },
  { id: "studio", label: "Estudio", count: ALL_THEME_PRESETS.filter((p) => p.category === "studio").length },
  { id: "tui", label: "TUI / CRT", count: ALL_THEME_PRESETS.filter((p) => p.category === "tui").length },
  { id: "editorial", label: "Editorial", count: ALL_THEME_PRESETS.filter((p) => p.category === "editorial").length },
];

export function CustomizerDrawer({
  open,
  onClose,
  config,
  activePreset,
  resolvedTheme,
  updateConfig,
  applyPreset,
  resetTypography,
  resetDefaults,
}: CustomizerDrawerProps) {
  const [tab, setTab] = useState<CategoryTab>("all");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const visiblePresets = useMemo(
    () => (tab === "all" ? ALL_THEME_PRESETS : ALL_THEME_PRESETS.filter((p) => p.category === tab)),
    [tab],
  );

  const activePalette = resolvedTheme === "dark" ? activePreset.dark : activePreset.light;
  const activeAccentHex = config.accentHex ?? activePalette.signal;
  const adapted = adaptAccentForTheme(activeAccentHex, resolvedTheme, activePalette.surface);
  const safety = evaluateSurfaceSafety({
    palette: activePalette,
    accentHex: adapted.hex,
    transparency: activePreset.flatHardware ? 0 : config.transparency,
    autoSafeContrast: config.autoSafeContrast,
  });

  const serifaKits = useMemo(
    () => generateSerifaKits(activePreset.serifaMood),
    [activePreset.serifaMood],
  );

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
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
            className="fq-drawer fixed right-0 top-0 z-[80] flex h-full w-full max-w-md flex-col border-l border-line text-paper shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-paper">Nostalgia UI</h2>
                <p className="truncate text-xs text-muted">
                  <code className="font-mono text-signal">data-theme=&quot;{activePreset.id}&quot;</code> ·{" "}
                  {resolvedTheme === "dark" ? "Oscuro" : "Claro"} · AA {safety.wcagRatio}:1 · APCA Lc{" "}
                  {safety.apcaAbs}
                </p>
              </div>
              <TactileButton
                size="sm"
                variant="ghost"
                onClick={onClose}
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

              {/* 2. Catálogo canónico de 30 presets */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Catálogo Nostalgia UI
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
                        className={`border p-3 text-left transition-colors ${
                          active
                            ? "border-signal bg-surface-2 ring-1 ring-signal"
                            : "border-line bg-surface hover:border-line-strong"
                        }`}
                        style={{ borderRadius: "var(--ui-radius-btn, 10px)" }}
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
                          #{String(preset.order).padStart(2, "0")} · {preset.fonts[0]}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Pigmento: Acento, Transparencia global y Redondeo global + Medios */}
              <section className="space-y-3 border-t border-line pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Pigmento · Contraste AA / APCA
                    </p>
                    <p className="font-mono text-[10px] text-muted">
                      Acento AA {adapted.contrastOnSurface}:1 · APCA Lc {Math.abs(adapted.apcaOnSurface)}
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

                <TactileSlider
                  id="fq-transparency"
                  label={
                    activePreset.flatHardware
                      ? "Transparencia global (bloqueada en modo flat)"
                      : "Transparencia global (--ui-opacity)"
                  }
                  value={activePreset.flatHardware ? 0 : config.transparency}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateConfig({ transparency: v })}
                />

                {safety.warning ? (
                  <div
                    role="status"
                    className="space-y-2 border border-signal bg-surface-2 p-3 text-xs text-paper"
                    style={{ borderRadius: "var(--ui-radius-btn, 10px)" }}
                  >
                    <p>{safety.warning}</p>
                    <TactileButton
                      size="sm"
                      variant="signal"
                      onClick={() =>
                        updateConfig({
                          transparency: safety.recommendedTransparency,
                          autoSafeContrast: true,
                        })
                      }
                    >
                      Aplicar ajuste seguro AA/APCA
                    </TactileButton>
                  </div>
                ) : null}

                <TactileSwitch
                  checked={config.autoSafeContrast}
                  onChange={(next) => updateConfig({ autoSafeContrast: next })}
                  label="Modo seguridad Pigmento (AA / APCA)"
                  description="Protege automáticamente la legibilidad ante transparencia extrema."
                />

                <TactileSlider
                  id="fq-corner-radius"
                  label="Redondeo global (--ui-radius)"
                  value={config.cornerRadius}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateConfig({ cornerRadius: v })}
                />

                <TactileSlider
                  id="fq-media-radius"
                  label="Redondeo de medios (--ui-radius-media)"
                  value={config.mediaRadius}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateConfig({ mediaRadius: v })}
                />
              </section>

              {/* 4. Serifa: 30 presets de tipografía cruzada + 3 kits de 3 fuentes + reset */}
              <section className="space-y-3 border-t border-line pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Serifa · Tipografía Cruzada (máx. 3)
                    </p>
                    <p className="font-mono text-[10px] text-muted">
                      data-font-preset=&quot;{config.serifaKitId ?? config.fontPreset}&quot;
                    </p>
                  </div>
                  <TactileButton size="sm" variant="ghost" onClick={resetTypography}>
                    Restablecer tipografía
                  </TactileButton>
                </div>

                <div>
                  <label htmlFor="serifa-font-preset" className="mb-1 block text-xs text-muted">
                    Preset tipográfico independiente del tema (30 opciones)
                  </label>
                  <select
                    id="serifa-font-preset"
                    value={config.fontPreset}
                    onChange={(e) =>
                      updateConfig({
                        fontPreset: e.target.value as FontPresetId,
                        serifaKitId: null,
                      })
                    }
                    className="field"
                  >
                    <option value="theme-default">
                      Nativa del tema ({activePreset.fonts.join(" + ")})
                    </option>
                    {ALL_THEME_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {String(p.order).padStart(2, "0")}. {p.label} — {p.fonts.join(" + ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-medium text-muted">
                    3 kits curados Serifa (3 fuentes + enlaces de búsqueda)
                  </p>
                  {serifaKits.map((kit) => {
                    const active = config.serifaKitId === kit.id;
                    return (
                      <div
                        key={kit.id}
                        className={`border p-2.5 text-xs ${
                          active ? "border-signal bg-surface-2" : "border-line bg-surface"
                        }`}
                        style={{ borderRadius: "var(--ui-radius-btn, 10px)" }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-paper">{kit.name}</p>
                            <p className="font-mono text-[10px] text-muted">{kit.fonts.join(" · ")}</p>
                          </div>
                          <TactileButton
                            size="sm"
                            variant={active ? "signal" : "default"}
                            onClick={() => updateConfig({ serifaKitId: kit.id })}
                          >
                            {active ? "Activo" : "Aplicar"}
                          </TactileButton>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {kit.searchLinks.slice(0, 4).map((lnk) => (
                            <a
                              key={lnk.label}
                              href={lnk.url}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="font-mono text-[10px] text-signal underline underline-offset-2"
                            >
                              {lnk.provider}
                            </a>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 5. Motor Fractal (24 tipos de cristal) */}
              <section className="space-y-3 border-t border-line pt-4">
                <TactileSwitch
                  checked={config.fractalEnabled}
                  onChange={(next) => updateConfig({ fractalEnabled: next })}
                  label="Motor Fractal (24 cristales)"
                  description="Aberración cromática en bordes y refracción efecto popote con fallback."
                />

                <div>
                  <label htmlFor="fractal-glass-select" className="mb-1 block text-xs text-muted">
                    Tipo de cristal ({FRACTAL_GLASS_TYPES.length} materiales)
                  </label>
                  <select
                    id="fractal-glass-select"
                    value={config.fractalGlass}
                    onChange={(e) =>
                      updateConfig({
                        fractalGlass: e.target.value as FractalGlassId,
                        fractalEnabled: true,
                      })
                    }
                    className="field"
                  >
                    {FRACTAL_GLASS_TYPES.map((g, idx) => (
                      <option key={g.id} value={g.id}>
                        {String(idx + 1).padStart(2, "0")}. {g.label} (IOR {g.ior})
                      </option>
                    ))}
                  </select>
                </div>

                <TactileSlider
                  id="fq-fractal-chroma"
                  label="Aberración cromática en bordes"
                  value={config.fractalChroma}
                  min={0}
                  max={60}
                  suffix="%"
                  onChange={(v) => updateConfig({ fractalChroma: v, fractalEnabled: true })}
                />

                <TactileSlider
                  id="fq-fractal-straw"
                  label="Refracción efecto popote"
                  value={config.fractalStraw}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(v) => updateConfig({ fractalStraw: v, fractalEnabled: true })}
                />
              </section>

              {/* 6. Motor Bokeh (7 modos ópticos) */}
              <section className="space-y-3 border-t border-line pt-4">
                <TactileSwitch
                  checked={config.bokehEnabled}
                  onChange={(next) => updateConfig({ bokehEnabled: next })}
                  label="Motor Bokeh (7 modos ópticos)"
                  description="Profundidad óptica con soporte de bajo consumo y reduced-motion."
                />

                <div>
                  <label htmlFor="bokeh-mode-select" className="mb-1 block text-xs text-muted">
                    Modo Bokeh ({BOKEH_MODES.length} modos)
                  </label>
                  <select
                    id="bokeh-mode-select"
                    value={config.bokehMode}
                    onChange={(e) =>
                      updateConfig({
                        bokehMode: e.target.value as BokehModeId,
                        bokehEnabled: true,
                      })
                    }
                    className="field"
                  >
                    {BOKEH_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} — f/{m.aperture}
                      </option>
                    ))}
                  </select>
                </div>

                <TactileSlider
                  id="fq-bokeh-radius"
                  label="Radio Bokeh"
                  value={config.bokehRadius}
                  min={0}
                  max={40}
                  suffix="px"
                  onChange={(v) => updateConfig({ bokehRadius: v, bokehEnabled: true })}
                />

                <TactileSwitch
                  checked={config.bokehLowPower}
                  onChange={(next) => updateConfig({ bokehLowPower: next })}
                  label="Bokeh modo bajo consumo"
                  description="Limita radio y capas para dispositivos de baja potencia."
                />
              </section>

              {/* 7. Fondo y cursor */}
              <section className="space-y-3 border-t border-line pt-4">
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

                <div className="border-t border-line pt-3">
                  <TactileSwitch
                    checked={config.magneticCursor}
                    onChange={(next) => updateConfig({ magneticCursor: next })}
                    label="Cursor de precisión (escritorio)"
                    description="Cursor reactivo con mix-blend-mode en puntero fino."
                  />
                </div>
              </section>
            </div>

            <div className="flex items-center justify-between border-t border-line px-5 py-3.5">
              <TactileButton size="sm" variant="ghost" onClick={resetDefaults}>
                Restablecer base
              </TactileButton>
              <TactileButton size="sm" variant="signal" onClick={onClose}>
                Listo
              </TactileButton>
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
