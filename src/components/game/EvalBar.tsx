"use client";

import { motion } from "motion/react";
import { formatScore, scoreToBar, type Score } from "@/lib/engine/stockfish";
import type { Color } from "@/lib/chess/types";

/** Barra de evaluación vertical. La parte clara representa la ventaja blanca. */
export function EvalBar({
  score,
  orientation,
  loading,
  final,
}: {
  score: Score | null;
  orientation: Color;
  loading: boolean;
  /** Resultado definitivo de la posición mostrada (mate o tablas). */
  final?: Color | "draw" | null;
}) {
  const v = final === "w" ? 1 : final === "b" ? -1 : final === "draw" ? 0 : scoreToBar(score);
  const whitePct = 50 + v * 50;
  const whiteAtBottom = orientation === "w";
  const label = final === "w" ? "1-0" : final === "b" ? "0-1" : final === "draw" ? "½" : formatScore(score);
  const whiteAhead = v >= 0;
  return (
    <div
      className="relative h-full w-3 overflow-hidden rounded-full border border-gold/30 bg-[#0c0c0f] shadow-[inset_0_0_8px_rgba(0,0,0,0.9)] sm:w-5"
      role="meter"
      aria-label="Evaluación de Stockfish"
      aria-valuemin={-100}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      aria-valuetext={label}
    >
      <motion.div
        className="absolute inset-x-0 bg-[linear-gradient(90deg,#cfc6b1,#fffaf0_45%,#d9d0bb)]"
        style={whiteAtBottom ? { bottom: 0 } : { top: 0 }}
        animate={{ height: `${whitePct}%` }}
        transition={{ type: "spring", stiffness: 90, damping: 20 }}
      />
      <div className="absolute inset-x-0 top-1/2 h-px bg-gold/60" />
      {loading && !final && (
        <motion.div
          className="absolute inset-x-0 h-1/4 bg-gradient-to-b from-transparent via-gold/30 to-transparent"
          animate={{ top: ["-25%", "100%"] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
        />
      )}
      <span
        className={`absolute inset-x-0 hidden text-center font-mono text-[8px] font-bold sm:block ${
          whiteAhead === whiteAtBottom ? "bottom-1" : "top-1"
        } ${whiteAhead ? "text-coal" : "text-ivory"}`}
      >
        {label.replace("+", "")}
      </span>
    </div>
  );
}
