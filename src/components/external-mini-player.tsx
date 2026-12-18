"use client";

/**
 * Reproductor flotante fuera del navegador mediante Document Picture-in-Picture API (Sección 3.5).
 *
 * Evaluación técnica estricta de viabilidad:
 * - **Desktop Chromium (Chrome 116+, Edge 116+):** `window.documentPictureInPicture` es una
 *   API estándar, segura y nativa del navegador que abre una ventana flotante personalizable
 *   por encima de otras aplicaciones sin hacks frágiles ni permisos invasivos.
 * - **Safari, Firefox y navegadores móviles (iOS/Android):** la plataforma prohíbe abrir
 *   ventanas flotantes arbitrarias fuera del navegador por políticas de seguridad del SO.
 *   En esas plataformas este botón se oculta con gracia y la continuidad en segundo plano /
 *   pantalla bloqueada queda garantizada por la Media Session API nativa (`use-radio-engine.ts`).
 */
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useThemeCustomizer } from "@/design-system/customizer";
import { TactileButton } from "@/design-system/primitives";
import { useRadio } from "./player-provider";
import { PauseIcon, PlayIcon, PrevIcon, SkipIcon } from "./icons";

type DocumentPiP = {
  requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
  window: Window | null;
};

export function ExternalMiniPlayerTrigger() {
  const radio = useRadio();
  const { config, resolvedTheme } = useThemeCustomizer();
  const [supported, setSupported] = useState(false);
  const [pipWin, setPipWin] = useState<Window | null>(null);
  const [compactMode, setCompactMode] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "documentPictureInPicture" in window) {
      setSupported(true);
    }
  }, []);

  const closePip = useCallback(() => {
    if (pipWin && !pipWin.closed) {
      pipWin.close();
    }
    setPipWin(null);
  }, [pipWin]);

  const openPip = useCallback(async () => {
    const api = (window as unknown as { documentPictureInPicture?: DocumentPiP })
      .documentPictureInPicture;
    if (!api) return;
    if (pipWin && !pipWin.closed) {
      pipWin.focus();
      return;
    }

    try {
      const win = await api.requestWindow({ width: 340, height: 184 });
      // Copia hojas de estilo y atributos de personalización al documento flotante
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          if (sheet.href) {
            const link = win.document.createElement("link");
            link.rel = "stylesheet";
            link.href = sheet.href;
            win.document.head.appendChild(link);
          } else {
            const style = win.document.createElement("style");
            style.textContent = Array.from(sheet.cssRules)
              .map((r) => r.cssText)
              .join("\n");
            win.document.head.appendChild(style);
          }
        } catch {
          /* hojas cross-origin */
        }
      }
      win.document.title = "La Freqüencia · Mini reproductor";
      win.document.documentElement.dataset.theme = config.preset;
      win.document.documentElement.dataset.preset = config.preset;
      win.document.documentElement.dataset.fontPreset = config.serifaKitId ?? config.fontPreset;
      win.document.documentElement.dataset.mode = resolvedTheme;
      win.document.documentElement.style.cssText = document.documentElement.style.cssText;
      win.addEventListener("pagehide", () => setPipWin(null), { once: true });
      setPipWin(win);
    } catch {
      setPipWin(null);
    }
  }, [config.fontPreset, config.preset, config.serifaKitId, pipWin, resolvedTheme]);

  // Sincroniza cambios de tema/personalización en tiempo real dentro de la ventana PiP
  useEffect(() => {
    if (!pipWin || pipWin.closed) return;
    pipWin.document.documentElement.dataset.theme = config.preset;
    pipWin.document.documentElement.dataset.preset = config.preset;
    pipWin.document.documentElement.dataset.fontPreset = config.serifaKitId ?? config.fontPreset;
    pipWin.document.documentElement.dataset.mode = resolvedTheme;
    pipWin.document.documentElement.style.cssText = document.documentElement.style.cssText;
  }, [config, pipWin, resolvedTheme]);

  if (!supported) return null;

  const isVoice = radio.current?.type === "voice";
  const song = radio.current?.type === "song" ? radio.current.song : null;
  const title = isVoice ? `En llamada: ${radio.locutor?.name ?? "Locutor"}` : (song?.title ?? "La Freqüencia");
  const subtitle = isVoice
    ? radio.locutor?.block_hours || "Al aire"
    : song?.artist?.name ?? "La Freqüencia";

  return (
    <>
      <TactileButton
        size="sm"
        variant={pipWin ? "signal" : "ghost"}
        onClick={pipWin ? closePip : () => void openPip()}
        title="Abrir reproductor flotante fuera del navegador (Picture-in-Picture)"
        aria-label={pipWin ? "Cerrar mini reproductor flotante" : "Abrir mini reproductor flotante"}
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="4" width="18" height="14" rx="2" />
          <rect x="11" y="10" width="8" height="6" rx="1" fill="currentColor" />
        </svg>
        <span className="hidden sm:inline text-xs">{pipWin ? "Flotante activo" : "Mini ventana"}</span>
      </TactileButton>

      {pipWin && !pipWin.closed
        ? createPortal(
            <div className="flex h-screen flex-col justify-between bg-ink p-3 text-paper">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <img src="/favicon.svg" alt="" width={18} height={18} className="h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold leading-tight">{title}</p>
                    {!compactMode ? (
                      <p className="truncate text-xs text-muted">{subtitle}</p>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCompactMode((c) => !c)}
                  className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted hover:text-paper"
                >
                  {compactMode ? "Expandir" : "Compacto"}
                </button>
              </div>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={radio.previous}
                  className="ipod-btn grid h-9 w-9 place-items-center rounded-full"
                  aria-label="Anterior"
                >
                  <PrevIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={radio.toggle}
                  className="grid h-11 w-11 place-items-center rounded-full bg-signal text-[var(--on-signal)]"
                  aria-label={radio.status === "playing" ? "Pausar" : "Reproducir"}
                >
                  {radio.status === "playing" ? (
                    <PauseIcon className="h-5 w-5" />
                  ) : (
                    <PlayIcon className="ml-0.5 h-5 w-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={radio.skip}
                  className="ipod-btn grid h-9 w-9 place-items-center rounded-full"
                  aria-label="Siguiente"
                >
                  <SkipIcon className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between font-mono text-[10px] text-muted">
                <span>{radio.locutor?.name ?? "La Freq"} · en llamada</span>
                <button type="button" onClick={closePip} className="hover:text-paper">
                  Volver
                </button>
              </div>
            </div>,
            pipWin.document.body,
          )
        : null}
    </>
  );
}
