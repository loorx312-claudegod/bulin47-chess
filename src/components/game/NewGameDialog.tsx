"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Brain, Cpu, Dices, Flag, GraduationCap, Swords, Target, Users } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button, Segmented } from "@/components/ui/controls";
import { ChessPiece } from "@/components/pieces/ChessPiece";
import { useApp } from "@/components/providers/Providers";
import { DIFFICULTIES, getDifficulty, MODES, TIME_CONTROLS } from "@/lib/chess/config";
import { EXERCISES, getExercise } from "@/lib/chess/exercises";
import { displayName } from "@/lib/settings";
import type { ColorChoice, Difficulty, GameConfig, GameMode, TimeControlId } from "@/lib/chess/types";

const MODE_ICONS: Record<GameMode, typeof Cpu> = {
  cpu: Cpu,
  pvp: Users,
  training: GraduationCap,
  free: Brain,
};

interface Props {
  open: boolean;
  onClose: () => void;
  initialMode?: GameMode;
  onStart: (config: GameConfig) => void;
}

export function NewGameDialog(props: Props) {
  // La clave reinicia el formulario cuando se abre desde un modo distinto.
  return <NewGameDialogInner key={props.initialMode ?? "cpu"} {...props} />;
}

function NewGameDialogInner({ open, onClose, initialMode = "cpu", onStart }: Props) {
  const { settings } = useApp();
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [timeControl, setTimeControl] = useState<TimeControlId>("none");
  const [color, setColor] = useState<ColorChoice>("w");
  const [p1, setP1] = useState("Jugador 1");
  const [p2, setP2] = useState("Jugador 2");
  const [trainingKind, setTrainingKind] = useState<"guided" | "exercise">("guided");
  const [exerciseId, setExerciseId] = useState(EXERCISES[0].id);

  const start = () => {
    const playerColor = color === "random" ? (Math.random() < 0.5 ? "w" : "b") : color;
    const me = displayName(settings);
    let config: GameConfig;
    if (mode === "pvp") {
      config = {
        mode,
        difficulty,
        timeControl,
        playerColor: "w",
        whiteName: p1.trim() || "Blancas",
        blackName: p2.trim() || "Negras",
      };
    } else if (mode === "cpu") {
      const engineName = `Stockfish · ${getDifficulty(difficulty).label}`;
      config = {
        mode,
        difficulty,
        timeControl,
        playerColor,
        whiteName: playerColor === "w" ? me : engineName,
        blackName: playerColor === "b" ? me : engineName,
      };
    } else if (mode === "training") {
      const ex = trainingKind === "exercise" ? getExercise(exerciseId) : undefined;
      if (ex) {
        config = {
          mode,
          difficulty: "experto",
          timeControl: "none",
          playerColor: ex.side,
          whiteName: ex.side === "w" ? me : "Defensa · Stockfish",
          blackName: ex.side === "b" ? me : "Defensa · Stockfish",
          startFen: ex.fen,
          exerciseId: ex.id,
        };
      } else {
        const coach = `Sparring · ${getDifficulty(difficulty).label}`;
        config = {
          mode,
          difficulty,
          timeControl: "none",
          playerColor,
          whiteName: playerColor === "w" ? me : coach,
          blackName: playerColor === "b" ? me : coach,
        };
      }
    } else {
      config = { mode, difficulty, timeControl: "none", playerColor: "w", whiteName: "Blancas", blackName: "Negras" };
    }
    onStart(config);
  };

  const showDifficulty = mode === "cpu" || (mode === "training" && trainingKind === "guided");
  const showColor = mode === "cpu" || (mode === "training" && trainingKind === "guided");
  const showClock = mode === "cpu" || mode === "pvp";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nueva partida"
      eyebrow="Prepara el tablero"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="gold" size="md" icon={<Swords className="h-4 w-4" />} onClick={start}>
            Comenzar partida
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Modo de juego">
        {MODES.map((m) => {
          const Icon = MODE_ICONS[m.id];
          const selected = mode === m.id;
          return (
            <motion.button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setMode(m.id)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className={`focus-ring relative overflow-hidden rounded-2xl border p-3.5 text-left transition-colors ${
                selected
                  ? "border-gold/70 bg-[linear-gradient(160deg,rgba(243,217,139,0.18),rgba(212,175,55,0.04))] shadow-[0_0_30px_-12px_rgba(212,175,55,0.9)]"
                  : "border-white/[0.07] bg-white/[0.02] hover:border-gold/35"
              }`}
            >
              <Icon className={`h-5 w-5 ${selected ? "text-gold-light" : "text-ivory/60"}`} aria-hidden />
              <p className="mt-2 text-sm font-semibold text-ivory">{m.title}</p>
              <p className="text-[11px] text-ivory/45">{m.subtitle}</p>
            </motion.button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-ivory/55">{MODES.find((m) => m.id === mode)?.description}</p>

      <div className="mt-6 space-y-6">
        {mode === "training" && (
          <section>
            <h3 className="eyebrow mb-2.5">Tipo de entrenamiento</h3>
            <Segmented<"guided" | "exercise">
              ariaLabel="Tipo de entrenamiento"
              value={trainingKind}
              onChange={setTrainingKind}
              options={[
                { value: "guided", label: "Partida guiada", hint: "Evaluación y pistas" },
                { value: "exercise", label: "Ejercicios", hint: `${EXERCISES.length} posiciones` },
              ]}
            />
            {trainingKind === "exercise" && (
              <div className="mt-3 grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2" role="radiogroup" aria-label="Ejercicio">
                {EXERCISES.map((ex) => {
                  const selected = ex.id === exerciseId;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setExerciseId(ex.id)}
                      className={`focus-ring flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                        selected ? "border-gold/60 bg-gold/10" : "border-white/[0.07] bg-white/[0.02] hover:border-gold/30"
                      }`}
                    >
                      <Target className={`mt-0.5 h-4 w-4 shrink-0 ${selected ? "text-gold-light" : "text-ivory/40"}`} aria-hidden />
                      <span>
                        <span className="block text-sm font-semibold text-ivory">{ex.title}</span>
                        <span className="block text-[11px] font-medium text-gold-light/80">
                          {ex.category} · {ex.side === "w" ? "Juegan blancas" : "Juegan negras"}
                        </span>
                        <span className="mt-0.5 block text-xs text-ivory/50">{ex.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {mode === "pvp" && (
          <section className="grid gap-3 sm:grid-cols-2">
            {[
              { label: "Blancas", value: p1, set: setP1, c: "w" as const },
              { label: "Negras", value: p2, set: setP2, c: "b" as const },
            ].map((f) => (
              <label key={f.label} className="block">
                <span className="eyebrow mb-2 flex items-center gap-2">
                  <ChessPiece type="k" color={f.c} className="h-5 w-5" />
                  {f.label}
                </span>
                <input
                  type="text"
                  maxLength={24}
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  className="focus-ring h-11 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-sm text-ivory focus:border-gold/50"
                />
              </label>
            ))}
          </section>
        )}

        {showDifficulty && (
          <section>
            <h3 className="eyebrow mb-2.5">Dificultad</h3>
            <Segmented<Difficulty>
              ariaLabel="Dificultad"
              value={difficulty}
              onChange={setDifficulty}
              columns={4}
              options={DIFFICULTIES.map((d) => ({ value: d.id, label: d.label, hint: d.description }))}
            />
          </section>
        )}

        {showColor && (
          <section>
            <h3 className="eyebrow mb-2.5">Juegas con</h3>
            <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Color">
              {(
                [
                  { v: "w", label: "Blancas" },
                  { v: "random", label: "Aleatorio" },
                  { v: "b", label: "Negras" },
                ] as const
              ).map((o) => {
                const selected = color === o.v;
                return (
                  <button
                    key={o.v}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setColor(o.v)}
                    className={`focus-ring flex flex-col items-center gap-1.5 rounded-2xl border py-3 transition ${
                      selected ? "border-gold/70 bg-gold/10" : "border-white/[0.07] bg-white/[0.02] hover:border-gold/30"
                    }`}
                  >
                    {o.v === "random" ? (
                      <Dices className="h-9 w-9 text-gold-light/90" aria-hidden />
                    ) : (
                      <ChessPiece type="k" color={o.v} className="h-10 w-10" />
                    )}
                    <span className="text-xs font-semibold text-ivory/85">{o.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {showClock && (
          <section>
            <h3 className="eyebrow mb-2.5">Control de tiempo</h3>
            <Segmented<TimeControlId>
              ariaLabel="Control de tiempo"
              value={timeControl}
              onChange={setTimeControl}
              columns={3}
              options={TIME_CONTROLS.map((t) => ({ value: t.id, label: t.label, hint: t.category }))}
            />
          </section>
        )}

        {mode === "free" && (
          <div className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-ivory/60">
            <Flag className="mt-0.5 h-4 w-4 shrink-0 text-gold-light" aria-hidden />
            <p>
              Mueve libremente las piezas de ambos bandos, deshaz y rehaz jugadas, activa el análisis de Stockfish e importa
              posiciones en FEN o partidas en PGN desde la pantalla de juego.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
