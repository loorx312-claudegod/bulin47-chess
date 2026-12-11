import type { Color, PieceSymbol, Square } from "chess.js";

export type { Color, PieceSymbol, Square };

export type GameMode = "pvp" | "cpu" | "training" | "free";

export type Difficulty = "facil" | "normal" | "dificil" | "experto";

export type TimeControlId = "none" | "1+0" | "3+2" | "5+0" | "10+0" | "15+10";

export type ColorChoice = Color | "random";

export interface GameConfig {
  mode: GameMode;
  difficulty: Difficulty;
  timeControl: TimeControlId;
  /** Color del jugador humano (modos contra ordenador y entrenamiento). */
  playerColor: Color;
  whiteName: string;
  blackName: string;
  /** Posición inicial opcional (FEN). */
  startFen?: string;
  /** Ejercicio de entrenamiento activo. */
  exerciseId?: string;
}

export type ResultReason =
  | "checkmate"
  | "stalemate"
  | "threefold"
  | "fifty-moves"
  | "insufficient"
  | "timeout"
  | "timeout-vs-insufficient"
  | "resign"
  | "exercise-failed";

export interface GameResult {
  winner: Color | null;
  reason: ResultReason;
}

export interface ClockState {
  w: number;
  b: number;
}

export interface SavedGame {
  version: 1;
  id: string;
  config: GameConfig;
  /** Jugadas en notación UCI (e2e4, e7e8q...). */
  moves: string[];
  /** Jugadas deshechas disponibles para rehacer (modo libre). */
  redo: string[];
  /** Tiempo restante tras cada media jugada; el índice 0 es el inicial. */
  clocks: ClockState[];
  result: GameResult | null;
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEntry {
  id: string;
  mode: GameMode;
  difficulty: Difficulty;
  whiteName: string;
  blackName: string;
  startFen?: string;
  moves: string[];
  result: GameResult;
  finishedAt: number;
  pgn: string;
}
