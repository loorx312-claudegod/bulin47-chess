"use client";

import { forwardRef, useId } from "react";
import { motion, type HTMLMotionProps } from "motion/react";

/* ------------------------------------------------------------------ */
/* Botón                                                               */
/* ------------------------------------------------------------------ */

type Variant = "gold" | "ghost" | "outline" | "danger";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  gold: "text-coal font-semibold bg-[linear-gradient(180deg,#f8e7ad_0%,#e3c060_45%,#b88a2c_100%)] shadow-[0_10px_30px_-10px_rgba(212,175,55,0.7),inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-2px_0_rgba(0,0,0,0.18)] hover:brightness-110",
  ghost: "text-ivory/80 hover:text-ivory hover:bg-white/[0.06]",
  outline:
    "text-ivory border border-gold/30 bg-white/[0.03] hover:border-gold/60 hover:bg-gold/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
  danger: "text-ivory border border-ember/40 bg-ember/10 hover:bg-ember/20 hover:border-ember/70",
};

const SIZE: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-9 px-3.5 text-sm gap-2 rounded-xl",
  md: "h-11 px-5 text-sm gap-2.5 rounded-xl",
  lg: "h-14 px-8 text-base gap-3 rounded-2xl",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "outline", size = "md", icon, children, className = "", disabled, ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type="button"
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.97, y: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      disabled={disabled}
      className={`focus-ring relative inline-flex items-center justify-center overflow-hidden whitespace-nowrap transition-[filter,background-color,border-color,color] duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${SIZE[size]} ${className}`}
      {...rest}
    >
      {variant === "gold" && !disabled && (
        <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-gradient-to-r from-transparent via-white/45 to-transparent" />
      )}
      {icon}
      {children && <span className="relative">{children}</span>}
    </motion.button>
  );
});

/* ------------------------------------------------------------------ */
/* Botón de icono con etiqueta accesible                               */
/* ------------------------------------------------------------------ */

interface IconButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  showLabel?: boolean;
}

export function IconButton({ label, icon, active, showLabel, className = "", disabled, ...rest }: IconButtonProps) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.92 }}
      transition={{ type: "spring", stiffness: 520, damping: 28 }}
      disabled={disabled}
      className={`focus-ring group relative inline-flex flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-ivory/80 transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-35 ${
        active
          ? "border-gold/60 bg-gold/15 text-gold-light shadow-[0_0_20px_-6px_rgba(212,175,55,0.7)]"
          : "border-white/[0.07] bg-white/[0.03] hover:border-gold/40 hover:bg-gold/[0.06] hover:text-ivory"
      } ${className}`}
      {...rest}
    >
      <span className="[&>svg]:h-[18px] [&>svg]:w-[18px]">{icon}</span>
      {showLabel && <span className="text-[10px] font-medium leading-none tracking-wide">{label}</span>}
    </motion.button>
  );
}

/* ------------------------------------------------------------------ */
/* Interruptor                                                         */
/* ------------------------------------------------------------------ */

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <label htmlFor={id} className="cursor-pointer">
        <span className="block text-sm text-ivory">{label}</span>
        {description && <span className="block text-xs text-ivory/50">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`focus-ring relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-300 ${
          checked ? "border-gold/70 bg-gold/30" : "border-white/10 bg-white/[0.06]"
        }`}
      >
        <motion.span
          className={`absolute top-1/2 left-0.5 h-5 w-5 -translate-y-1/2 rounded-full shadow-md ${
            checked ? "bg-[linear-gradient(180deg,#fbefc8,#d4af37)]" : "bg-ivory/70"
          }`}
          animate={{ x: checked ? 22 : 2 }}
          transition={{ type: "spring", stiffness: 600, damping: 32 }}
        />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Control segmentado                                                  */
/* ------------------------------------------------------------------ */

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  columns,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegmentOption<T>[];
  ariaLabel: string;
  columns?: number;
}) {
  const layoutId = useId();
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="grid gap-1 rounded-2xl border border-white/[0.07] bg-black/30 p-1"
      style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={`focus-ring relative rounded-xl px-2 py-2 text-center transition-colors ${
              selected ? "text-coal" : "text-ivory/70 hover:text-ivory"
            }`}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-xl bg-[linear-gradient(180deg,#f8e7ad,#d4af37)] shadow-[0_6px_18px_-8px_rgba(212,175,55,0.9)]"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative block text-sm font-semibold">{o.label}</span>
            {o.hint && (
              <span className={`relative block text-[10px] ${selected ? "text-coal/70" : "text-ivory/40"}`}>{o.hint}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Deslizador                                                          */
/* ------------------------------------------------------------------ */

export function Slider({
  value,
  onChange,
  label,
  min = 0,
  max = 1,
  step = 0.05,
  format,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
}) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="py-2.5">
      <div className="mb-2 flex items-center justify-between text-sm">
        <label htmlFor={id} className="text-ivory">
          {label}
        </label>
        <span className="font-mono text-xs text-gold-light">{format ? format(value) : value}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="focus-ring h-2 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-gold-light [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[linear-gradient(180deg,#fbefc8,#d4af37)] [&::-webkit-slider-thumb]:shadow-[0_0_12px_rgba(212,175,55,0.6)]"
        style={{
          background: `linear-gradient(90deg, #d4af37 0%, #f3d98b ${pct}%, rgba(255,255,255,0.08) ${pct}%)`,
        }}
      />
    </div>
  );
}

export const Divider = () => <div className="my-3 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />;
