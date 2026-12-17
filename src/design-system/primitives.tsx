"use client";

/**
 * Nostalgia UI — Primitivas táctiles de React con Tailwind CSS, Framer Motion
 * y motor refractivo real `liquid-glass.js`.
 *
 * Incluye:
 * - `TactileButton`: resortes calibrados + atracción magnética opcional (`magnetic`).
 * - `TactileSurface`: contenedor con soporte automático a `useLiquidGlass` en temas de vidrio.
 * - `TactileSwitch`: interruptor físico con animación de resorte.
 * - `TactileSlider`: deslizador táctil para volumen/transparencia con respuesta visual clara.
 * - `TactileModal`: diálogo accesible con Escape y física elástica.
 * - `TuiPanel`: panel de estética terminal / teletexto con encabezado de barra de estado.
 * - `LocutorSealBadge`: distintivo editorial propio de cada locutor (sin cambiar la paleta global).
 */
import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, type HTMLMotionProps } from "framer-motion";
import { useLiquidGlass, useMagneticPull } from "./awwwards-motion";

export const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 26,
  mass: 0.75,
};

export const SOFT_SPRING = {
  type: "spring" as const,
  stiffness: 320,
  damping: 28,
  mass: 0.9,
};

type TactileButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  variant?: "default" | "signal" | "ghost" | "hardware";
  size?: "sm" | "md" | "lg" | "icon";
  /** Activa atracción magnética calibrada en rAF en dispositivos con puntero fino. */
  magnetic?: boolean;
  children: ReactNode;
};

export function TactileButton({
  variant = "default",
  size = "md",
  magnetic = false,
  className = "",
  children,
  disabled,
  ...props
}: TactileButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  useMagneticPull(btnRef, magnetic && !disabled, 5);

  const variantClasses: Record<NonNullable<TactileButtonProps["variant"]>, string> = {
    default: "fq-tactile-btn",
    signal: "fq-tactile-btn fq-tactile-btn-signal",
    ghost: "fq-tactile-btn fq-tactile-btn-ghost",
    hardware: "fq-hardware-btn",
  };
  const sizeClasses: Record<NonNullable<TactileButtonProps["size"]>, string> = {
    sm: "min-h-8 px-2.5 text-xs",
    md: "min-h-10 px-4 text-sm",
    lg: "min-h-12 px-5 text-sm font-semibold",
    icon: "h-10 w-10 p-0",
  };

  return (
    <motion.button
      ref={btnRef}
      data-magnetic={magnetic ? "true" : undefined}
      whileHover={disabled ? undefined : { y: -1.5, scale: 1.02 }}
      whileTap={disabled ? undefined : { y: 1.5, scale: 0.95 }}
      transition={TACTILE_SPRING}
      disabled={disabled}
      className={`${variantClasses[variant]} ${sizeClasses[size]} ${magnetic ? "fq-magnetic" : ""} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

type TactileSurfaceProps = Omit<HTMLMotionProps<"div">, "children"> & {
  elevated?: boolean;
  interactive?: boolean;
  refractive?: boolean;
  children: ReactNode;
};

export function TactileSurface({
  elevated = false,
  interactive = false,
  refractive = false,
  className = "",
  children,
  ...props
}: TactileSurfaceProps) {
  const surfRef = useRef<HTMLDivElement | null>(null);
  useLiquidGlass(surfRef, refractive, {
    refraction: 20,
    bezel: 0.3,
    curvature: 4,
    chroma: 0.12,
    specular: 0.48,
    mode: "backdrop",
  });

  return (
    <motion.div
      ref={surfRef}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={interactive ? { y: -2 } : undefined}
      transition={SOFT_SPRING}
      className={`fq-surface ${elevated ? "fq-surface-elevated" : ""} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}

type TactileSwitchProps = {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
};

export function TactileSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: TactileSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <span className="block text-sm font-medium text-paper">{label}</span>
        {description ? <span className="block text-xs text-muted">{description}</span> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors disabled:opacity-45 ${
          checked
            ? "border-signal bg-signal"
            : "border-line-strong bg-surface-3"
        }`}
      >
        <motion.span
          layout
          transition={TACTILE_SPRING}
          className={`block h-5 w-5 rounded-full shadow-sm ${
            checked ? "ml-auto bg-[var(--on-signal)]" : "mr-auto bg-paper"
          }`}
        />
      </button>
    </div>
  );
}

type TactileSliderProps = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (next: number) => void;
};

export function TactileSlider({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
}: TactileSliderProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wider text-muted">
          {label}
        </label>
        <span className="font-mono text-xs tabular-nums text-paper">
          {value}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="input-range w-full"
      />
    </div>
  );
}

type TactileModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export function TactileModal({ open, onClose, title, subtitle, children }: TactileModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={SOFT_SPRING}
            className="fq-surface fq-surface-elevated relative z-10 w-full max-w-lg p-5 text-paper"
          >
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-paper">{title}</h2>
                {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
              </div>
              <TactileButton size="sm" variant="ghost" onClick={onClose} aria-label="Cerrar diálogo">
                Cerrar
              </TactileButton>
            </div>
            <div className="mt-4">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

type TuiPanelProps = {
  title: string;
  status?: string;
  className?: string;
  children: ReactNode;
};

/**
 * Panel estilo TUI / Broadcast (Nostalgia UI) con cabecera técnica monoespaciada.
 */
export function TuiPanel({ title, status, className = "", children }: TuiPanelProps) {
  return (
    <section className={`fq-surface overflow-hidden ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2 px-4 py-2 font-mono text-[11px] uppercase tracking-wider">
        <span className="font-semibold text-paper">{title}</span>
        {status ? <span className="text-signal">[{status}]</span> : null}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

type LocutorSealBadgeProps = {
  symbol: string;
  color: string;
  name: string;
  active?: boolean;
  isPermanent?: boolean;
  compact?: boolean;
};

/**
 * Distintivo visual propio para los locutores (reemplaza el antiguo tema global por color).
 * Convive con los 20 presets de Nostalgia UI y el modo Claro/Oscuro sin alterar la paleta.
 */
export function LocutorSealBadge({
  symbol,
  color,
  name,
  active = false,
  isPermanent = true,
  compact = false,
}: LocutorSealBadgeProps) {
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#FF6B00";
  return (
    <motion.span
      layout
      transition={SOFT_SPRING}
      title={`${name} · ${isPermanent ? "Locutor residente" : "Invitado especial"}`}
      className={`inline-flex items-center gap-1.5 rounded-full border bg-surface/95 font-mono uppercase tracking-wider text-paper ${
        compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
      }`}
      style={{
        borderColor: active ? safeColor : "var(--line-strong)",
      }}
    >
      <span
        className="relative grid h-3.5 w-3.5 place-items-center rounded-full"
        style={{ backgroundColor: `${safeColor}22` }}
        aria-hidden="true"
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: safeColor }}
        />
        {active ? (
          <motion.span
            className="absolute inset-0 rounded-full border"
            style={{ borderColor: safeColor }}
            animate={{ scale: [1, 1.55], opacity: [0.85, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
          />
        ) : null}
      </span>
      <span className="font-semibold" style={{ color: active ? safeColor : undefined }}>
        {symbol.slice(0, 4)}
      </span>
      {!compact && !isPermanent ? (
        <span className="text-[9px] text-muted">INV</span>
      ) : null}
    </motion.span>
  );
}
