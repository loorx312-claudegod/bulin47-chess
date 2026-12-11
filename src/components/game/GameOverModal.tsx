"use client";

import { useEffect } from "react";

import { AnimatePresence, motion } from "motion/react";
import { Crown, Eye, Home, RotateCcw, Scale, Shield, Swords } from "lucide-react";
import { Button } from "@/components/ui/controls";
import { REASON_TEXT } from "@/lib/chess/config";
import type { Color, GameResult } from "@/lib/chess/types";
import { sideName } from "@/lib/chess/game";

export type Outcome = "victory" | "defeat" | "draw" | "neutral";

export function outcomeFor(result: GameResult, perspective: Color | null): Outcome {
  if (result.winner === null) return "draw";
  if (perspective === null) return "neutral";
  return result.winner === perspective ? "victory" : "defeat";
}

const PARTICLES = Array.from({ length: 26 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 9) * 0.35,
  duration: 3.2 + (i % 5) * 0.6,
  size: 3 + (i % 4) * 1.5,
}));

interface Props {
  open: boolean;
  result: GameResult | null;
  perspective: Color | null;
  winnerName?: string;
  isExercise: boolean;
  onClose: () => void;
  onRematch: () => void;
  onMenu: () => void;
  onRetry?: () => void;
  onNextExercise?: () => void;
  moveCount: number;
}

export function GameOverModal({
  open,
  result,
  perspective,
  winnerName,
  isExercise,
  onClose,
  onRematch,
  onMenu,
  onRetry,
  onNextExercise,
  moveCount,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const outcome = result ? outcomeFor(result, perspective) : "draw";
  const failedExercise = result?.reason === "exercise-failed";

  let title = "Tablas";
  let subtitle = "";
  if (result) {
    if (isExercise) {
      title = outcome === "victory" ? "¡Ejercicio resuelto!" : failedExercise ? "Casi lo consigues" : outcome === "draw" ? "Tablas" : "Ejercicio fallido";
      subtitle =
        outcome === "victory"
          ? "Has encontrado el mate. Técnica impecable."
          : failedExercise
            ? "No has dado mate en las jugadas indicadas. Inténtalo de nuevo."
            : `La partida terminó ${REASON_TEXT[result.reason]}.`;
    } else if (outcome === "victory") {
      title = "Victoria";
      subtitle = `Has ganado ${REASON_TEXT[result.reason]}.`;
    } else if (outcome === "defeat") {
      title = "Derrota";
      subtitle = `Has perdido ${REASON_TEXT[result.reason]}.`;
    } else if (outcome === "neutral" && result.winner) {
      title = `Ganan las ${sideName(result.winner)}`;
      subtitle = `${winnerName ? `${winnerName} vence ` : "Victoria "}${REASON_TEXT[result.reason]}.`;
    } else {
      title = "Tablas";
      subtitle = `La partida termina ${REASON_TEXT[result.reason]}.`;
    }
  }

  const golden = outcome === "victory" || outcome === "neutral";
  const Icon = outcome === "draw" ? Scale : outcome === "defeat" ? (failedExercise ? Swords : Shield) : Crown;

  return (
    <AnimatePresence>
      {open && result && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-over-title"
        >
          <motion.div
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
            onClick={onClose}
            aria-hidden
            style={{
              background:
                outcome === "defeat"
                  ? "radial-gradient(circle at 50% 40%, rgba(60,10,10,0.6), rgba(0,0,0,0.88) 70%)"
                  : "radial-gradient(circle at 50% 40%, rgba(70,52,10,0.55), rgba(0,0,0,0.88) 70%)",
            }}
          />

          {golden && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
              {PARTICLES.map((p, i) => (
                <motion.span
                  key={i}
                  className="absolute top-[-5%] rounded-full bg-gold-light shadow-[0_0_10px_rgba(243,217,139,0.9)]"
                  style={{ left: `${p.left}%`, width: p.size, height: p.size }}
                  initial={{ y: "-10vh", opacity: 0 }}
                  animate={{ y: "110vh", opacity: [0, 1, 1, 0], x: [0, 14, -10, 6] }}
                  transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "linear" }}
                />
              ))}
            </div>
          )}

          <motion.div
            className="panel relative w-full max-w-md overflow-hidden px-7 pt-10 pb-7 text-center"
            style={{ ["--panel-bg" as string]: "rgba(14,14,18,0.95)" }}
            initial={{ scale: 0.85, y: 40, opacity: 0, rotateX: 20 }}
            animate={{ scale: 1, y: 0, opacity: 1, rotateX: 0 }}
            exit={{ scale: 0.92, y: 20, opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            {golden && (
              <motion.div
                aria-hidden
                className="pointer-events-none absolute top-[-140px] left-1/2 h-[380px] w-[380px] -translate-x-1/2"
                style={{
                  background:
                    "repeating-conic-gradient(from 0deg, rgba(243,217,139,0.16) 0deg 8deg, transparent 8deg 22deg)",
                  maskImage: "radial-gradient(circle, black 20%, transparent 65%)",
                  WebkitMaskImage: "radial-gradient(circle, black 20%, transparent 65%)",
                }}
                animate={{ rotate: 360 }}
                transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
              />
            )}

            <motion.div
              className={`relative mx-auto grid h-20 w-20 place-items-center rounded-full border ${
                outcome === "defeat"
                  ? "border-ember/40 bg-[radial-gradient(circle,#3a1512,#120707)] text-ember"
                  : outcome === "draw"
                    ? "border-ivory/30 bg-[radial-gradient(circle,#2a2a30,#0e0e12)] text-ivory"
                    : "border-gold/60 bg-[radial-gradient(circle,#4a3a12,#140f04)] text-gold-light shadow-[0_0_50px_rgba(212,175,55,0.55)]"
              }`}
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.25, type: "spring", stiffness: 220, damping: 14 }}
            >
              <Icon className="h-9 w-9" aria-hidden />
            </motion.div>

            <motion.h2
              id="game-over-title"
              className={`relative mt-5 font-display text-4xl font-bold tracking-[0.12em] uppercase ${
                golden ? "gold-text" : outcome === "defeat" ? "text-ivory/90" : "text-ivory"
              }`}
              initial={{ opacity: 0, y: 14, letterSpacing: "0.5em" }}
              animate={{ opacity: 1, y: 0, letterSpacing: "0.12em" }}
              transition={{ delay: 0.4, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              {title}
            </motion.h2>
            <motion.p
              className="relative mt-2 text-sm text-ivory/65"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              {subtitle}
            </motion.p>
            <motion.p
              className="relative mt-1 text-xs text-ivory/35"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              {Math.ceil(moveCount / 2)} jugadas
            </motion.p>

            <motion.div
              className="relative mt-7 grid gap-2.5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75 }}
            >
              {isExercise && outcome !== "victory" && onRetry ? (
                <Button variant="gold" size="md" icon={<RotateCcw className="h-4 w-4" />} onClick={onRetry} data-autofocus>
                  Reintentar
                </Button>
              ) : isExercise && onNextExercise ? (
                <Button variant="gold" size="md" icon={<Swords className="h-4 w-4" />} onClick={onNextExercise} data-autofocus>
                  Siguiente ejercicio
                </Button>
              ) : (
                <Button variant="gold" size="md" icon={<Swords className="h-4 w-4" />} onClick={onRematch} data-autofocus>
                  {isExercise ? "Repetir ejercicio" : "Revancha"}
                </Button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="outline" icon={<Eye className="h-4 w-4" />} onClick={onClose}>
                  Revisar
                </Button>
                <Button variant="outline" icon={<Home className="h-4 w-4" />} onClick={onMenu}>
                  Menú
                </Button>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
