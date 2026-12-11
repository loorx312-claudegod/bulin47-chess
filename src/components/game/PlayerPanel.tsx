"use client";

import { memo, useEffect, useState } from "react";
import { motion } from "motion/react";
import { Cpu, User } from "lucide-react";
import { ChessPiece } from "@/components/pieces/ChessPiece";
import type { Color, PieceSymbol } from "@/lib/chess/types";

export interface ClockProps {
  enabled: boolean;
  remaining: number;
  running: boolean;
  since: number;
}

function formatClock(ms: number): string {
  const total = Math.max(0, ms);
  if (total < 10_000) {
    const s = Math.floor(total / 1000);
    const tenths = Math.floor((total % 1000) / 100);
    return `0:0${s}.${tenths}`;
  }
  const secs = Math.ceil(total / 1000);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

const ClockDisplay = memo(function ClockDisplay({
  remaining,
  running,
  since,
  compact,
}: Omit<ClockProps, "enabled"> & { compact?: boolean }) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(id);
  }, [running]);
  const ms = running ? Math.max(0, remaining - Math.max(0, now - since)) : remaining;
  const low = ms < 20_000;
  const critical = ms < 10_000;
  return (
    <div
      role="timer"
      aria-label={`Tiempo restante ${formatClock(ms)}`}
      className={`relative overflow-hidden rounded-xl border font-mono tabular-nums transition-colors duration-300 ${
        compact ? "px-2.5 py-1 text-lg" : "px-3.5 py-1.5 text-2xl"
      } ${
        running
          ? critical
            ? "border-ember/80 bg-ember/20 text-white"
            : "border-gold/60 bg-[linear-gradient(180deg,rgba(243,217,139,0.22),rgba(212,175,55,0.08))] text-gold-pale"
          : "border-white/10 bg-black/40 text-ivory/55"
      }`}
    >
      {running && critical && (
        <motion.span
          className="absolute inset-0 bg-ember/30"
          animate={{ opacity: [0, 0.8, 0] }}
          transition={{ duration: 1, repeat: Infinity }}
          aria-hidden
        />
      )}
      <span className={`relative ${low && !running ? "text-ember/80" : ""}`}>{formatClock(ms)}</span>
    </div>
  );
});

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function CapturedRow({ pieces, color, advantage }: { pieces: PieceSymbol[]; color: Color; advantage: number }) {
  return (
    <div className="flex min-h-[18px] items-center gap-1">
      <div className="flex items-center">
        {pieces.map((p, i) => (
          <motion.span
            key={`${p}-${i}`}
            initial={{ opacity: 0, scale: 0.4, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className={`-ml-1 block h-[18px] w-[18px] first:ml-0 ${i > 0 && pieces[i - 1] !== p ? "ml-0.5" : ""}`}
          >
            <ChessPiece
              type={p}
              color={color}
              className={`h-full w-full ${color === "b" ? "drop-shadow-[0_0_1.5px_rgba(243,217,139,0.85)]" : ""}`}
            />
          </motion.span>
        ))}
      </div>
      {advantage > 0 && <span className="ml-1 text-xs font-semibold text-gold-light">+{advantage}</span>}
      <span className="sr-only">
        {pieces.length} piezas capturadas, valor {pieces.reduce((s, p) => s + VALUE[p], 0)}
      </span>
    </div>
  );
}

export interface PlayerPanelProps {
  color: Color;
  name: string;
  subtitle: string;
  isTurn: boolean;
  isEngine: boolean;
  thinking: boolean;
  captured: PieceSymbol[];
  advantage: number;
  clock: ClockProps;
  compact?: boolean;
  winner?: boolean;
}

export function PlayerPanel({
  color,
  name,
  subtitle,
  isTurn,
  isEngine,
  thinking,
  captured,
  advantage,
  clock,
  compact,
  winner,
}: PlayerPanelProps) {
  const opponentColor: Color = color === "w" ? "b" : "w";
  return (
    <motion.div
      className={`panel flex items-center gap-3 ${compact ? "px-2.5 py-2" : "px-4 py-3"}`}
      animate={{
        boxShadow: isTurn
          ? "0 0 0 1px rgba(243,217,139,0.45), 0 0 34px -10px rgba(212,175,55,0.65), 0 18px 40px -18px rgba(0,0,0,0.8)"
          : "0 0 0 0px rgba(243,217,139,0), 0 0 0px 0px rgba(212,175,55,0), 0 18px 40px -18px rgba(0,0,0,0.8)",
      }}
      transition={{ duration: 0.5 }}
    >
      <div className="relative shrink-0">
        <div
          className={`grid place-items-center overflow-hidden rounded-xl border ${compact ? "h-9 w-9" : "h-12 w-12"} ${
            color === "w"
              ? "border-gold/40 bg-[radial-gradient(circle_at_35%_30%,#3a3a42,#141418)]"
              : "border-gold/40 bg-[radial-gradient(circle_at_35%_30%,#e9e2d0,#b9b09c)]"
          }`}
        >
          <ChessPiece type="k" color={color} className="h-[88%] w-[88%]" />
        </div>
        {isTurn && (
          <motion.span
            layoutId={`turn-dot-${compact ? "c" : "f"}`}
            className="absolute -right-1 -bottom-1 h-3 w-3 rounded-full border-2 border-coal bg-gold-light shadow-[0_0_10px_rgba(243,217,139,0.9)]"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {isEngine ? (
            <Cpu className="h-3.5 w-3.5 shrink-0 text-gold/80" aria-hidden />
          ) : (
            <User className="h-3.5 w-3.5 shrink-0 text-gold/80" aria-hidden />
          )}
          <p className={`truncate font-semibold text-ivory ${compact ? "text-sm" : "text-[15px]"}`}>{name}</p>
          {winner && <span className="rounded-full bg-gold/20 px-1.5 text-[10px] font-bold text-gold-light">GANADOR</span>}
        </div>
        <div className="flex items-center gap-2">
          {thinking ? (
            <span className="flex items-center gap-1 text-xs text-gold-light/90">
              Pensando
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="inline-block h-1 w-1 rounded-full bg-gold-light"
                  animate={{ opacity: [0.2, 1, 0.2], y: [0, -2, 0] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </span>
          ) : compact ? (
            <CapturedRow pieces={captured} color={opponentColor} advantage={advantage} />
          ) : (
            <span className="truncate text-xs text-ivory/50">{subtitle}</span>
          )}
        </div>
        {!compact && (
          <div className="mt-1">
            <CapturedRow pieces={captured} color={opponentColor} advantage={advantage} />
          </div>
        )}
      </div>
      {clock.enabled && <ClockDisplay remaining={clock.remaining} running={clock.running} since={clock.since} compact={compact} />}
    </motion.div>
  );
}
