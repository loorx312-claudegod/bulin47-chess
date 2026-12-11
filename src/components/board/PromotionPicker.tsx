"use client";

import { motion } from "motion/react";
import { ChessPiece } from "@/components/pieces/ChessPiece";
import type { Color, PieceSymbol } from "@/lib/chess/types";

const OPTIONS: { type: PieceSymbol; label: string }[] = [
  { type: "q", label: "Dama" },
  { type: "r", label: "Torre" },
  { type: "b", label: "Alfil" },
  { type: "n", label: "Caballo" },
];

export function PromotionPicker({
  color,
  column,
  fromTop,
  onPick,
  onCancel,
}: {
  color: Color;
  column: number;
  fromTop: boolean;
  onPick: (p: PieceSymbol) => void;
  onCancel: () => void;
}) {
  const items = fromTop ? OPTIONS : [...OPTIONS].reverse();
  return (
    <motion.div
      className="absolute inset-0 z-30"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="pointer-events-none absolute inset-0 bg-black/55 backdrop-blur-[2px]" />
      <motion.div
        role="dialog"
        aria-label="Elige la pieza de promoción"
        className="absolute flex w-[12.5%] flex-col overflow-hidden rounded-xl border border-gold/60 bg-[linear-gradient(180deg,#1d1d23,#0e0e12)] shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_30px_rgba(212,175,55,0.35)]"
        style={{ left: `${column * 12.5}%`, ...(fromTop ? { top: 0 } : { bottom: 0 }) }}
        initial={{ scaleY: 0.3, opacity: 0 }}
        animate={{ scaleY: 1, opacity: 1 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {items.map((o, i) => (
          <motion.button
            key={o.type}
            type="button"
            aria-label={`Coronar ${o.label}`}
            title={o.label}
            autoFocus={i === (fromTop ? 0 : items.length - 1)}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onPick(o.type)}
            className="focus-ring group relative aspect-square w-full"
            initial={{ opacity: 0, y: fromTop ? -10 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i }}
            whileHover={{ scale: 1.06 }}
          >
            <span className="absolute inset-[6%] rounded-lg bg-gold/0 transition group-hover:bg-gold/20 group-focus-visible:bg-gold/20" />
            <ChessPiece type={o.type} color={color} className="relative h-full w-full p-[6%]" />
          </motion.button>
        ))}
      </motion.div>
    </motion.div>
  );
}
