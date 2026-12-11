"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Chess, type Move } from "chess.js";
import { ChessPiece } from "@/components/pieces/ChessPiece";
import { FILES, isLightSquare, squareAt, squareCoords, type PieceIdMap } from "@/lib/chess/game";
import type { Color, PieceSymbol, Square } from "@/lib/chess/types";
import type { BoardTheme } from "@/lib/themes";
import type { AnimationSpeed } from "@/lib/settings";
import { PromotionPicker } from "./PromotionPicker";
import { CaptureBurst, CheckmateBurst } from "./BoardEffects";

export interface BoardArrow {
  from: Square;
  to: Square;
  color?: "gold" | "jade" | "ember";
}

export interface BoardEvent {
  key: number;
  type: "capture" | "check" | "mate";
  square: Square;
}

export interface BoardProps {
  fen: string;
  pieceIds: PieceIdMap;
  orientation: Color;
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  matedSquare: Square | null;
  /** Bando que puede mover en este momento (null = nadie). */
  movable: Color | null;
  legalMoves: Move[];
  onMove: (from: Square, to: Square, promotion?: PieceSymbol) => void;
  onSelect?: () => void;
  onIllegal?: () => void;
  arrows?: BoardArrow[];
  event?: BoardEvent | null;
  theme: BoardTheme;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  highlightLastMove: boolean;
  animationSpeed: AnimationSpeed;
  autoQueen: boolean;
  /** Bando con el turno (para el brillo del marco). */
  turn: Color;
  ariaLabel?: string;
}

interface DragState {
  from: Square;
  pointerId: number;
  startX: number;
  startY: number;
  active: boolean;
  wasSelected: boolean;
  piece: { type: PieceSymbol; color: Color };
}

const PIECE_ORDER: PieceSymbol[] = ["k", "q", "r", "b", "n", "p"];

function durationFor(speed: AnimationSpeed, reduced: boolean): number {
  if (reduced || speed === "ninguna") return 0;
  return speed === "rapida" ? 0.16 : 0.32;
}

const ARROW_COLORS = {
  gold: "rgba(243, 205, 98, 0.85)",
  jade: "rgba(95, 191, 143, 0.85)",
  ember: "rgba(229, 83, 61, 0.85)",
};

export const Board = memo(function Board(props: BoardProps) {
  const {
    fen,
    pieceIds,
    orientation,
    lastMove,
    checkSquare,
    matedSquare,
    movable,
    legalMoves,
    onMove,
    onSelect,
    onIllegal,
    arrows,
    event,
    theme,
    showCoordinates,
    showLegalMoves,
    highlightLastMove,
    animationSpeed,
    autoQueen,
    turn,
    ariaLabel,
  } = props;

  const reduced = useReducedMotion() ?? false;
  const moveDuration = durationFor(animationSpeed, reduced);
  const boardRef = useRef<HTMLDivElement>(null);

  const [selected, setSelected] = useState<Square | null>(null);
  const [hover, setHover] = useState<Square | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; color: Color; viaDrag: boolean } | null>(null);
  const [skipAnim, setSkipAnim] = useState<{ id: string; fen: string } | null>(null);
  const [cursor, setCursor] = useState<Square>(orientation === "w" ? "e2" : "e7");
  const [keyboardMode, setKeyboardMode] = useState(false);
  const [introDone, setIntroDone] = useState(reduced);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const dragRef = useRef<DragState | null>(null);

  // La animación de entrada de las piezas sólo se reproduce una vez.
  useEffect(() => {
    if (introDone) return;
    const t = window.setTimeout(() => setIntroDone(true), 1700);
    return () => window.clearTimeout(t);
  }, [introDone]);

  // Deseleccionar al cambiar la posición o cuando ya no se puede mover.
  const [prevFen, setPrevFen] = useState(fen);
  const [prevMovable, setPrevMovable] = useState(movable);
  if (prevFen !== fen || prevMovable !== movable) {
    setPrevFen(fen);
    setPrevMovable(movable);
    setSelected(null);
    setPromotion(null);
  }

  const pieces = useMemo(() => {
    const c = new Chess(fen);
    const list: { square: Square; type: PieceSymbol; color: Color; id: string }[] = [];
    for (const row of c.board()) {
      for (const cell of row) {
        if (!cell) continue;
        list.push({
          square: cell.square,
          type: cell.type,
          color: cell.color,
          id: pieceIds[cell.square] ?? `${cell.color}${cell.type}-${cell.square}-x`,
        });
      }
    }
    return list;
  }, [fen, pieceIds]);

  const pieceAt = useMemo(() => {
    const m = new Map<Square, { type: PieceSymbol; color: Color; id: string }>();
    for (const p of pieces) m.set(p.square, p);
    return m;
  }, [pieces]);

  const movesFrom = useMemo(() => {
    const m = new Map<Square, Move[]>();
    for (const mv of legalMoves) {
      const list = m.get(mv.from) ?? [];
      list.push(mv);
      m.set(mv.from, list);
    }
    return m;
  }, [legalMoves]);

  const targets = useMemo(() => {
    const set = new Set<Square>();
    if (selected) for (const mv of movesFrom.get(selected) ?? []) set.add(mv.to);
    return set;
  }, [selected, movesFrom]);

  /* ---------------- Geometría ---------------- */

  const toDisplay = useCallback(
    (sq: Square) => {
      const { file, rank } = squareCoords(sq);
      return orientation === "w" ? { col: file, row: 7 - rank } : { col: 7 - file, row: rank };
    },
    [orientation],
  );

  const fromDisplay = useCallback(
    (col: number, row: number): Square => (orientation === "w" ? squareAt(col, 7 - row) : squareAt(7 - col, row)),
    [orientation],
  );

  const squareFromPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const el = boardRef.current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const x = clientX - r.left;
      const y = clientY - r.top;
      if (x < 0 || y < 0 || x >= r.width || y >= r.height) return null;
      return fromDisplay(Math.floor((x / r.width) * 8), Math.floor((y / r.height) * 8));
    },
    [fromDisplay],
  );

  /* ---------------- Lógica de jugadas ---------------- */

  const canMovePiece = useCallback(
    (sq: Square) => {
      const p = pieceAt.get(sq);
      return !!p && movable !== null && p.color === movable && (movesFrom.get(sq)?.length ?? 0) > 0;
    },
    [pieceAt, movable, movesFrom],
  );

  const attemptMove = useCallback(
    (from: Square, to: Square, viaDrag: boolean): boolean => {
      const candidates = (movesFrom.get(from) ?? []).filter((m) => m.to === to);
      if (candidates.length === 0) return false;
      const isPromotion = candidates.some((m) => m.promotion);
      const id = pieceAt.get(from)?.id;
      if (isPromotion && !autoQueen) {
        setPromotion({ from, to, color: candidates[0].color, viaDrag });
        return true;
      }
      const chosen = isPromotion ? candidates.find((m) => m.promotion === "q") ?? candidates[0] : candidates[0];
      setSkipAnim(viaDrag && id ? { id, fen: chosen.after } : null);
      setSelected(null);
      onMove(from, to, isPromotion ? "q" : undefined);
      return true;
    },
    [movesFrom, pieceAt, autoQueen, onMove],
  );

  const completePromotion = (piece: PieceSymbol) => {
    if (!promotion) return;
    const mv = (movesFrom.get(promotion.from) ?? []).find((m) => m.to === promotion.to && m.promotion === piece);
    const id = pieceAt.get(promotion.from)?.id;
    setSkipAnim(promotion.viaDrag && id && mv ? { id, fen: mv.after } : null);
    setPromotion(null);
    setSelected(null);
    onMove(promotion.from, promotion.to, piece);
  };

  const activateSquare = useCallback(
    (sq: Square) => {
      if (promotion) return;
      if (selected && targets.has(sq)) {
        attemptMove(selected, sq, false);
        return;
      }
      if (canMovePiece(sq)) {
        if (selected === sq) {
          setSelected(null);
        } else {
          setSelected(sq);
          onSelect?.();
        }
        return;
      }
      if (selected && pieceAt.get(sq)?.color !== movable) onIllegal?.();
      setSelected(null);
    },
    [promotion, selected, targets, attemptMove, canMovePiece, onSelect, onIllegal, pieceAt, movable],
  );

  /* ---------------- Puntero (ratón y táctil) ---------------- */

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    setKeyboardMode(false);
    if (promotion) return;
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (!sq) return;
    if (selected && targets.has(sq)) {
      attemptMove(selected, sq, false);
      return;
    }
    if (canMovePiece(sq)) {
      const p = pieceAt.get(sq)!;
      const wasSelected = selected === sq;
      if (!wasSelected) {
        setSelected(sq);
        onSelect?.();
      }
      const state: DragState = {
        from: sq,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        wasSelected,
        piece: { type: p.type, color: p.color },
      };
      dragRef.current = state;
      setDrag(state);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* sin captura disponible */
      }
      return;
    }
    if (selected && pieceAt.get(sq)?.color !== movable) onIllegal?.();
    setSelected(null);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const el = boardRef.current;
    if (!el) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return;
      d.active = true;
      setDrag({ ...d });
    }
    const r = el.getBoundingClientRect();
    const size = r.width / 8;
    dragX.set(e.clientX - r.left - size / 2);
    dragY.set(e.clientY - r.top - size / 2);
    const sq = squareFromPoint(e.clientX, e.clientY);
    setHover((h) => (h === sq ? h : sq));
  };

  const endDrag = () => {
    dragRef.current = null;
    setDrag(null);
    setHover(null);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (d.active) {
      const sq = squareFromPoint(e.clientX, e.clientY);
      if (sq && sq !== d.from) {
        const ok = attemptMove(d.from, sq, true);
        if (!ok) onIllegal?.();
      }
    } else if (d.wasSelected) {
      setSelected(null);
    }
    endDrag();
  };

  /* ---------------- Teclado ---------------- */

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const { col, row } = toDisplay(cursor);
    let next: { col: number; row: number } | null = null;
    switch (e.key) {
      case "ArrowUp":
        next = { col, row: Math.max(0, row - 1) };
        break;
      case "ArrowDown":
        next = { col, row: Math.min(7, row + 1) };
        break;
      case "ArrowLeft":
        next = { col: Math.max(0, col - 1), row };
        break;
      case "ArrowRight":
        next = { col: Math.min(7, col + 1), row };
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        setKeyboardMode(true);
        activateSquare(cursor);
        return;
      case "Escape":
        if (selected || promotion) {
          e.preventDefault();
          e.stopPropagation();
          setSelected(null);
          setPromotion(null);
        }
        return;
      default:
        return;
    }
    e.preventDefault();
    setKeyboardMode(true);
    setCursor(fromDisplay(next.col, next.row));
  };

  /* ---------------- Render ---------------- */

  const displaySquares = useMemo(() => {
    const list: Square[] = [];
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) list.push(fromDisplay(col, row));
    return list;
  }, [fromDisplay]);

  const pieceTransition = { duration: moveDuration, ease: [0.22, 1, 0.36, 1] as const };
  const draggingFrom = drag?.active ? drag.from : null;
  const turnEdge = turn === orientation ? "bottom" : "top";

  const cursorLabel = (() => {
    const p = pieceAt.get(cursor);
    const names: Record<PieceSymbol, string> = { p: "peón", n: "caballo", b: "alfil", r: "torre", q: "dama", k: "rey" };
    return `${cursor}${p ? `, ${names[p.type]} ${p.color === "w" ? "blanco" : "negro"}` : ", vacía"}${selected === cursor ? ", seleccionada" : ""}`;
  })();

  return (
    <motion.div
      className="relative w-full select-none"
      style={{ perspective: 1400 }}
      initial={reduced ? false : { opacity: 0, scale: 0.92, rotateX: 18, y: 30, filter: "blur(10px)" }}
      animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Marco */}
      <div
        className="relative rounded-[14px] p-[2.2%] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.95),0_0_0_1px_rgba(212,175,55,0.35),inset_0_1px_0_rgba(255,255,255,0.08)]"
        style={{ background: theme.frame }}
      >
        <div className="pointer-events-none absolute inset-[3px] rounded-[11px] border border-gold/25" />
        <div className="pointer-events-none absolute inset-[1.1%] rounded-[9px] border border-gold/10" />
        {(["top", "bottom"] as const).map((edge) => (
          <motion.div
            key={edge}
            aria-hidden
            className={`pointer-events-none absolute inset-x-[8%] h-[3px] rounded-full ${edge === "top" ? "top-[3px]" : "bottom-[3px]"}`}
            style={{
              background: "linear-gradient(90deg, transparent, #f3d98b, transparent)",
              boxShadow: "0 0 18px 2px rgba(243, 217, 139, 0.55)",
            }}
            animate={{ opacity: turnEdge === edge && movable !== null ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : 0.6 }}
          />
        ))}
        {/* Esquinas ornamentales */}
        {[
          "top-[0.6%] left-[0.6%]",
          "top-[0.6%] right-[0.6%] rotate-90",
          "bottom-[0.6%] right-[0.6%] rotate-180",
          "bottom-[0.6%] left-[0.6%] -rotate-90",
        ].map((pos) => (
          <svg key={pos} viewBox="0 0 24 24" className={`pointer-events-none absolute h-[4.5%] w-[4.5%] ${pos}`} aria-hidden>
            <path d="M2 14 V2 H14" fill="none" stroke="#d4af37" strokeWidth="1.6" opacity="0.8" />
            <path d="M5 10 V5 H10" fill="none" stroke="#f3d98b" strokeWidth="1" opacity="0.6" />
            <circle cx="2" cy="2" r="1.6" fill="#f3d98b" />
          </svg>
        ))}

        {/* Tablero */}
        <div
          ref={boardRef}
          role="grid"
          aria-label={ariaLabel ?? "Tablero de ajedrez"}
          aria-activedescendant={keyboardMode ? `sq-${cursor}` : undefined}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={endDrag}
          onBlur={() => setKeyboardMode(false)}
          className="focus-ring relative aspect-square w-full touch-none overflow-hidden rounded-[4px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.6),0_0_0_1px_rgba(212,175,55,0.25)]"
          style={{ cursor: drag?.active ? "grabbing" : "default" }}
        >
          {/* Casillas */}
          <div className="absolute inset-0 grid grid-cols-8 grid-rows-8" role="presentation">
            {displaySquares.map((sq, i) => {
              const light = isLightSquare(sq);
              const col = i % 8;
              const row = Math.floor(i / 8);
              const isLast = highlightLastMove && lastMove && (lastMove.from === sq || lastMove.to === sq);
              const isSel = selected === sq;
              const isTarget = showLegalMoves && targets.has(sq);
              const occupied = pieceAt.has(sq);
              const isHover = drag?.active && hover === sq;
              const isCheck = checkSquare === sq;
              return (
                <div
                  key={sq}
                  id={`sq-${sq}`}
                  role="gridcell"
                  aria-label={sq}
                  aria-selected={isSel}
                  className="relative"
                  style={{ background: light ? theme.light : theme.dark }}
                >
                  {isLast && <div className="absolute inset-0 bg-[rgba(230,190,80,0.32)] mix-blend-normal" />}
                  {isSel && (
                    <motion.div
                      layoutId={reduced ? undefined : "selected-square"}
                      className="absolute inset-0 bg-[rgba(243,217,139,0.38)] shadow-[inset_0_0_0_3px_rgba(255,236,170,0.85),inset_0_0_22px_rgba(255,220,120,0.65)]"
                      transition={{ duration: 0.18 }}
                    />
                  )}
                  {isHover && <div className="absolute inset-0 shadow-[inset_0_0_0_4px_rgba(255,240,190,0.9)]" />}
                  {isCheck && (
                    <motion.div
                      className="absolute inset-0"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(255,70,50,0.95) 0%, rgba(229,60,40,0.55) 40%, rgba(160,20,10,0) 75%)",
                      }}
                      initial={{ opacity: 0 }}
                      animate={reduced ? { opacity: 1 } : { opacity: [0.65, 1, 0.65] }}
                      transition={reduced ? { duration: 0 } : { duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                    />
                  )}
                  <AnimatePresence>
                    {isTarget && (
                      <motion.div
                        key="t"
                        className="pointer-events-none absolute inset-0 grid place-items-center"
                        initial={{ opacity: 0, scale: 0.4 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={{ duration: reduced ? 0 : 0.18, delay: reduced ? 0 : (col + row) * 0.008 }}
                      >
                        {occupied ? (
                          <div className="h-full w-full rounded-full border-solid border-[rgba(30,20,0,0.35)] shadow-[inset_0_0_0_2px_rgba(243,217,139,0.7)] [border-width:clamp(3px,0.7vmin,7px)]" />
                        ) : (
                          <div className="h-[30%] w-[30%] rounded-full bg-[radial-gradient(circle_at_35%_35%,rgba(255,240,190,0.95),rgba(212,175,55,0.75)_55%,rgba(110,80,20,0.65))] shadow-[0_0_10px_rgba(243,217,139,0.6)]" />
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {keyboardMode && cursor === sq && (
                    <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_3px_rgba(120,200,255,0.95)]" />
                  )}
                  {showCoordinates && col === 0 && (
                    <span
                      className="pointer-events-none absolute top-[3%] left-[5%] font-display text-[clamp(8px,1.5vmin,13px)] font-bold"
                      style={{ color: light ? theme.coordOnLight : theme.coordOnDark, opacity: 0.85 }}
                    >
                      {sq[1]}
                    </span>
                  )}
                  {showCoordinates && row === 7 && (
                    <span
                      className="pointer-events-none absolute right-[6%] bottom-[2%] font-display text-[clamp(8px,1.5vmin,13px)] font-bold"
                      style={{ color: light ? theme.coordOnLight : theme.coordOnDark, opacity: 0.85 }}
                    >
                      {FILES[squareCoords(sq).file]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Textura de vetas (mármol / madera) */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-overlay"
            style={{
              opacity: theme.grain,
              backgroundImage:
                "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='m'><feTurbulence type='fractalNoise' baseFrequency='0.012 0.06' numOctaves='4' seed='11'/><feColorMatrix values='0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.6 -0.35'/></filter><rect width='100%' height='100%' filter='url(%23m)'/></svg>\")",
              backgroundSize: "100% 100%",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 90% at 30% 10%, rgba(255,255,255,0.10), transparent 55%), radial-gradient(140% 120% at 50% 120%, rgba(0,0,0,0.35), transparent 60%)",
            }}
          />

          {/* Piezas */}
          <AnimatePresence initial={false}>
            {pieces.map((p) => {
              const { col, row } = toDisplay(p.square);
              const introIndex = PIECE_ORDER.indexOf(p.type) + (p.color === orientation ? 0 : 6);
              const skip = skipAnim && skipAnim.id === p.id && skipAnim.fen === fen;
              const isMated = matedSquare === p.square;
              const isSelected = selected === p.square && !drag?.active;
              return (
                <motion.div
                  key={p.id}
                  className="pointer-events-none absolute top-0 left-0 h-[12.5%] w-[12.5%]"
                  style={{ zIndex: isMated ? 3 : isSelected ? 2 : 1, transformOrigin: "50% 88%" }}
                  initial={
                    introDone
                      ? { x: `${col * 100}%`, y: `${row * 100}%`, opacity: 0, scale: 0.7 }
                      : { x: `${col * 100}%`, y: `${row * 100 - 70}%`, opacity: 0, scale: 1.08 }
                  }
                  animate={{
                    x: `${col * 100}%`,
                    y: `${row * 100}%`,
                    opacity: draggingFrom === p.square ? 0.28 : 1,
                    scale: 1,
                    rotate: isMated ? -82 : 0,
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0.4,
                    rotate: 25,
                    filter: "blur(3px) brightness(2)",
                    transition: { duration: moveDuration ? 0.32 : 0, delay: moveDuration * 0.55 },
                  }}
                  transition={
                    !introDone
                      ? {
                          duration: 0.6,
                          delay: 0.55 + introIndex * 0.06 + (row % 2) * 0.02,
                          ease: [0.16, 1, 0.3, 1],
                        }
                      : {
                          x: skip ? { duration: 0 } : pieceTransition,
                          y: skip ? { duration: 0 } : pieceTransition,
                          opacity: { duration: 0.18 },
                          scale: { duration: 0.25 },
                          rotate: isMated ? { duration: 0.9, delay: 0.35, ease: [0.5, 0, 0.75, 0] } : { duration: 0.3 },
                        }
                  }
                >
                  <motion.div
                    className="h-full w-full"
                    animate={isSelected && !reduced ? { y: "-6%", scale: 1.07 } : { y: "0%", scale: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 24 }}
                    style={{
                      filter: isSelected
                        ? "drop-shadow(0 8px 8px rgba(0,0,0,0.55)) drop-shadow(0 0 10px rgba(243,217,139,0.55))"
                        : "drop-shadow(0 4px 4px rgba(0,0,0,0.5))",
                    }}
                  >
                    <ChessPiece type={p.type} color={p.color} className="h-full w-full" />
                  </motion.div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Flechas (pistas) */}
          {arrows && arrows.length > 0 && (
            <svg viewBox="0 0 800 800" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
              <defs>
                {Object.entries(ARROW_COLORS).map(([k, c]) => (
                  <marker key={k} id={`arrow-${k}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse">
                    <path d="M0 0 L10 5 L0 10 z" fill={c} />
                  </marker>
                ))}
              </defs>
              {arrows.map((a, i) => {
                const f = toDisplay(a.from);
                const t = toDisplay(a.to);
                const x1 = f.col * 100 + 50;
                const y1 = f.row * 100 + 50;
                const x2 = t.col * 100 + 50;
                const y2 = t.row * 100 + 50;
                const len = Math.hypot(x2 - x1, y2 - y1);
                const shorten = 26;
                const ex = x2 - ((x2 - x1) / len) * shorten;
                const ey = y2 - ((y2 - y1) / len) * shorten;
                const color = a.color ?? "gold";
                return (
                  <motion.line
                    key={`${a.from}${a.to}${i}`}
                    x1={x1}
                    y1={y1}
                    x2={ex}
                    y2={ey}
                    stroke={ARROW_COLORS[color]}
                    strokeWidth={18}
                    strokeLinecap="round"
                    markerEnd={`url(#arrow-${color})`}
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: reduced ? 0 : 0.45, ease: "easeOut" }}
                    style={{ filter: "drop-shadow(0 0 6px rgba(0,0,0,0.5))" }}
                  />
                );
              })}
            </svg>
          )}

          {/* Efectos */}
          {!reduced && event && (event.type === "capture" || event.type === "mate") && (
            <BoardSquareLayer square={event.square} toDisplay={toDisplay}>
              {event.type === "capture" ? <CaptureBurst key={event.key} /> : <CheckmateBurst key={event.key} />}
            </BoardSquareLayer>
          )}

          {/* Pieza arrastrada */}
          {drag?.active && (
            <motion.div
              className="pointer-events-none absolute top-0 left-0 z-20 h-[12.5%] w-[12.5%]"
              style={{ x: dragX, y: dragY }}
            >
              <div className="h-full w-full scale-[1.18] drop-shadow-[0_14px_14px_rgba(0,0,0,0.6)]">
                <ChessPiece type={drag.piece.type} color={drag.piece.color} className="h-full w-full" />
              </div>
            </motion.div>
          )}

          {/* Selector de promoción */}
          <AnimatePresence>
            {promotion && (
              <PromotionPicker
                key="promo"
                color={promotion.color}
                column={toDisplay(promotion.to).col}
                fromTop={toDisplay(promotion.to).row === 0}
                onPick={completePromotion}
                onCancel={() => setPromotion(null)}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {keyboardMode ? cursorLabel : ""}
      </p>
    </motion.div>
  );
});

function BoardSquareLayer({
  square,
  toDisplay,
  children,
}: {
  square: Square;
  toDisplay: (sq: Square) => { col: number; row: number };
  children: React.ReactNode;
}) {
  const { col, row } = toDisplay(square);
  return (
    <div
      className="pointer-events-none absolute z-10 h-[12.5%] w-[12.5%]"
      style={{ left: `${col * 12.5}%`, top: `${row * 12.5}%` }}
    >
      {children}
    </div>
  );
}
