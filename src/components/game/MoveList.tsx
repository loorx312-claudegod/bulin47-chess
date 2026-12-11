"use client";

import { useEffect, useRef } from "react";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from "lucide-react";
import type { Move } from "chess.js";

export type MoveAnnotation = { symbol: string; tone: "best" | "good" | "inaccuracy" | "mistake" | "blunder" };

const TONE: Record<MoveAnnotation["tone"], string> = {
  best: "text-jade",
  good: "text-jade/80",
  inaccuracy: "text-gold-light",
  mistake: "text-orange-400",
  blunder: "text-ember",
};

interface MoveListProps {
  moves: Move[];
  /** Media jugada mostrada (moves.length = posición actual). */
  currentPly: number;
  onSelectPly: (ply: number) => void;
  annotations?: Record<number, MoveAnnotation>;
  layout: "vertical" | "horizontal";
}

export function MoveList({ moves, currentPly, onSelectPly, annotations, layout }: MoveListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = activeRef.current;
    const box = scrollRef.current;
    if (!el || !box) return;
    if (layout === "horizontal") {
      box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
    } else {
      const top = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
      box.scrollTo({ top, behavior: "smooth" });
    }
  }, [currentPly, moves.length, layout]);

  const startsWithBlack = moves[0]?.color === "b";
  const firstMoveNumber = moves[0] ? Number(moves[0].before.split(" ")[5]) || 1 : 1;
  const rows: { num: number; white?: { m: Move; ply: number }; black?: { m: Move; ply: number } }[] = [];
  moves.forEach((m, i) => {
    const ply = i + 1;
    const offset = startsWithBlack ? i + 1 : i;
    const rowIndex = Math.floor(offset / 2);
    if (!rows[rowIndex]) rows[rowIndex] = { num: firstMoveNumber + rowIndex };
    if (m.color === "w") rows[rowIndex].white = { m, ply };
    else rows[rowIndex].black = { m, ply };
  });

  const cell = (entry: { m: Move; ply: number } | undefined) => {
    if (!entry) return <span className="px-2 py-1 text-ivory/25">…</span>;
    const active = entry.ply === currentPly;
    const ann = annotations?.[entry.ply];
    return (
      <button
        ref={active ? activeRef : undefined}
        type="button"
        onClick={() => onSelectPly(entry.ply)}
        aria-current={active ? "step" : undefined}
        className={`focus-ring rounded-md px-2 py-1 text-left font-mono text-[13px] transition ${
          active ? "bg-gold/20 text-gold-pale shadow-[inset_0_0_0_1px_rgba(243,217,139,0.4)]" : "text-ivory/80 hover:bg-white/[0.06]"
        }`}
      >
        {entry.m.san}
        {ann && <span className={`ml-0.5 font-bold ${TONE[ann.tone]}`}>{ann.symbol}</span>}
      </button>
    );
  };

  const nav = (
    <div className="flex items-center justify-center gap-1">
      {[
        { label: "Ir al inicio", icon: ChevronFirst, ply: 0, disabled: currentPly === 0 },
        { label: "Jugada anterior", icon: ChevronLeft, ply: Math.max(0, currentPly - 1), disabled: currentPly === 0 },
        { label: "Jugada siguiente", icon: ChevronRight, ply: Math.min(moves.length, currentPly + 1), disabled: currentPly >= moves.length },
        { label: "Ir a la posición actual", icon: ChevronLast, ply: moves.length, disabled: currentPly >= moves.length },
      ].map(({ label, icon: Icon, ply, disabled }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          title={label}
          disabled={disabled}
          onClick={() => onSelectPly(ply)}
          className="focus-ring rounded-lg p-1.5 text-ivory/70 transition hover:bg-white/[0.06] hover:text-gold-light disabled:opacity-25"
        >
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  );

  if (layout === "horizontal") {
    return (
      <div className="panel flex items-center gap-1 px-1.5 py-1">
        <div ref={scrollRef} className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto">
          {moves.length === 0 && <span className="px-2 py-1 text-xs text-ivory/40">Sin jugadas todavía</span>}
          {rows.map((r) => (
            <div key={r.num} className="flex shrink-0 items-center">
              <span className="pl-1 font-mono text-[11px] text-ivory/35">{r.num}.</span>
              {cell(r.white)}
              {r.black && cell(r.black)}
            </div>
          ))}
        </div>
        <div className="shrink-0 border-l border-white/5 pl-1">{nav}</div>
      </div>
    );
  }

  return (
    <div className="panel flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-2.5">
        <h3 className="eyebrow">Jugadas</h3>
        <span className="font-mono text-[11px] text-ivory/40">{moves.length} medias jugadas</span>
      </div>
      <div ref={scrollRef} className="relative min-h-[120px] flex-1 overflow-y-auto px-2 py-2">
        {moves.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-ivory/40">La partida aún no ha comenzado.</p>
        ) : (
          <ol className="space-y-0.5">
            {rows.map((r, i) => (
              <li
                key={r.num}
                className={`grid grid-cols-[2.5rem_1fr_1fr] items-center rounded-lg ${i % 2 ? "bg-white/[0.02]" : ""}`}
              >
                <span className="pl-2 font-mono text-xs text-ivory/35">{r.num}.</span>
                {cell(r.white)}
                {cell(r.black)}
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="border-t border-white/5 px-2 py-1.5">{nav}</div>
    </div>
  );
}
