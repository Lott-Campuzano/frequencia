"use client";

/**
 * Primitivas táctiles del Sistema de Diseño de La Freqüencia con Tailwind CSS
 * y Framer Motion (`frequencia-design-system`).
 *
 * Física táctil:
 * - Cada botón, interruptor, dial y tarjeta responde con resortes elásticos
 *   calibrados (`TACTILE_SPRING`) y profundidad física que dan sensación de
 *   objeto real sin sobrecargar ni marear (respeta `prefers-reduced-motion`).
 * - Incluye `LocutorSealBadge`: el nuevo distintivo propio de cada locutor
 *   (dial orbital + anillo de estado en llamada + siglas), sustituyendo por
 *   completo el antiguo cambio global de paleta por color de locutor.
 */
import type { ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";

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
  children: ReactNode;
};

export function TactileButton({
  variant = "default",
  size = "md",
  className = "",
  children,
  disabled,
  ...props
}: TactileButtonProps) {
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
      whileHover={disabled ? undefined : { y: -1.5, scale: 1.02 }}
      whileTap={disabled ? undefined : { y: 1.5, scale: 0.95 }}
      transition={TACTILE_SPRING}
      disabled={disabled}
      className={`${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

type TactileSurfaceProps = Omit<HTMLMotionProps<"div">, "children"> & {
  elevated?: boolean;
  interactive?: boolean;
  children: ReactNode;
};

export function TactileSurface({
  elevated = false,
  interactive = false,
  className = "",
  children,
  ...props
}: TactileSurfaceProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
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

type LocutorSealBadgeProps = {
  symbol: string;
  color: string;
  name: string;
  active?: boolean;
  isPermanent?: boolean;
  compact?: boolean;
};

/**
 * Nuevo distintivo visual propio para los locutores (v3.0.0).
 * Sustituye el cambio dinámico global de paleta por un sello editorial con
 * anillo de señal en llamada, siglas y color propio del locutor que convive en
 * armonía con cualquier preset o tema claro/oscuro elegido por el oyente.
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
      className={`inline-flex items-center gap-1.5 rounded-full border bg-surface/90 font-mono uppercase tracking-wider text-paper shadow-sm ${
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
