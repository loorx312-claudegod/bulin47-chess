import type { Difficulty, GameMode, ResultReason, TimeControlId } from "./types";

export interface TimeControl {
  id: TimeControlId;
  label: string;
  category: string;
  initialMs: number;
  incrementMs: number;
}

export const TIME_CONTROLS: TimeControl[] = [
  { id: "none", label: "Sin límite", category: "Libre", initialMs: 0, incrementMs: 0 },
  { id: "1+0", label: "1+0", category: "Bala", initialMs: 60_000, incrementMs: 0 },
  { id: "3+2", label: "3+2", category: "Relámpago", initialMs: 180_000, incrementMs: 2_000 },
  { id: "5+0", label: "5+0", category: "Relámpago", initialMs: 300_000, incrementMs: 0 },
  { id: "10+0", label: "10+0", category: "Rápida", initialMs: 600_000, incrementMs: 0 },
  { id: "15+10", label: "15+10", category: "Rápida", initialMs: 900_000, incrementMs: 10_000 },
];

export function getTimeControl(id: TimeControlId): TimeControl {
  return TIME_CONTROLS.find((t) => t.id === id) ?? TIME_CONTROLS[0];
}

export interface DifficultyLevel {
  id: Difficulty;
  label: string;
  description: string;
  skill: number;
  depth: number;
  movetime: number;
  /** Retardo mínimo para que la respuesta del motor resulte natural. */
  minDelay: number;
}

export const DIFFICULTIES: DifficultyLevel[] = [
  { id: "facil", label: "Fácil", description: "Ideal para aprender", skill: 0, depth: 2, movetime: 120, minDelay: 650 },
  { id: "normal", label: "Normal", description: "Jugador de club", skill: 6, depth: 7, movetime: 350, minDelay: 550 },
  { id: "dificil", label: "Difícil", description: "Exigente y táctico", skill: 13, depth: 12, movetime: 800, minDelay: 400 },
  { id: "experto", label: "Experto", description: "Fuerza máxima", skill: 20, depth: 22, movetime: 1600, minDelay: 250 },
];

export function getDifficulty(id: Difficulty): DifficultyLevel {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

export interface ModeInfo {
  id: GameMode;
  title: string;
  subtitle: string;
  description: string;
}

export const MODES: ModeInfo[] = [
  {
    id: "cpu",
    title: "Contra la Máquina",
    subtitle: "Stockfish 19",
    description: "Desafía al motor en cuatro niveles de dificultad.",
  },
  {
    id: "pvp",
    title: "Duelo Local",
    subtitle: "2 jugadores",
    description: "Dos rivales, un mismo dispositivo y reloj de ajedrez.",
  },
  {
    id: "training",
    title: "Entrenamiento",
    subtitle: "Con entrenador",
    description: "Barra de evaluación, pistas, análisis de jugadas y ejercicios.",
  },
  {
    id: "free",
    title: "Partida Libre",
    subtitle: "Tablero de análisis",
    description: "Mueve ambos bandos, importa FEN o PGN y explora sin límites.",
  },
];

export function getMode(id: GameMode): ModeInfo {
  return MODES.find((m) => m.id === id) ?? MODES[0];
}

export const REASON_TEXT: Record<ResultReason, string> = {
  checkmate: "por jaque mate",
  stalemate: "por ahogado",
  threefold: "por triple repetición",
  "fifty-moves": "por la regla de los 50 movimientos",
  insufficient: "por material insuficiente",
  timeout: "por tiempo",
  "timeout-vs-insufficient": "tiempo agotado sin material para ganar",
  resign: "por abandono",
  "exercise-failed": "ejercicio no superado",
};
