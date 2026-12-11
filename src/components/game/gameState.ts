import { getTimeControl } from "@/lib/chess/config";
import { getExercise } from "@/lib/chess/exercises";
import { detectResult, hasMatingMaterial, replay, START_FEN } from "@/lib/chess/game";
import type { Color, GameConfig, GameResult, SavedGame } from "@/lib/chess/types";
import { newId } from "@/lib/storage";

export function startFenOf(config: GameConfig): string {
  return config.startFen ?? START_FEN;
}

export function createGame(config: GameConfig, moves: string[] = []): SavedGame {
  const tc = getTimeControl(config.timeControl);
  const now = Date.now();
  const initial = { w: tc.initialMs, b: tc.initialMs };
  const base: SavedGame = {
    version: 1,
    id: newId(),
    config,
    moves: [],
    redo: [],
    clocks: [initial],
    result: null,
    createdAt: now,
    updatedAt: now,
  };
  if (moves.length === 0) return base;
  const r = replay(startFenOf(config), moves);
  if (!r) return base;
  return {
    ...base,
    moves: [...moves],
    clocks: moves.map(() => initial).concat([initial]),
    result: detectResult(r.chess),
  };
}

export type GameAction =
  | { type: "move"; uci: string; elapsed: number; fromRedo?: boolean }
  | { type: "undo"; plies: number }
  | { type: "redo"; elapsed: number }
  | { type: "resign"; color: Color }
  | { type: "timeout"; color: Color }
  | { type: "fail-exercise" }
  | { type: "load"; game: SavedGame };

function opposite(c: Color): Color {
  return c === "w" ? "b" : "w";
}

export function gameReducer(state: SavedGame, action: GameAction): SavedGame {
  const now = Date.now();
  switch (action.type) {
    case "load":
      return action.game;

    case "move": {
      if (state.result) return state;
      const moves = [...state.moves, action.uci];
      const r = replay(startFenOf(state.config), moves);
      if (!r) return state;
      const mover = r.verbose[r.verbose.length - 1].color;
      const tc = getTimeControl(state.config.timeControl);
      const prev = state.clocks[state.clocks.length - 1] ?? { w: tc.initialMs, b: tc.initialMs };
      let next = prev;
      if (tc.initialMs > 0 && state.moves.length > 0) {
        const left = Math.max(0, prev[mover] - action.elapsed) + tc.incrementMs;
        next = { ...prev, [mover]: left };
      }
      let result: GameResult | null = detectResult(r.chess);
      const exercise = getExercise(state.config.exerciseId);
      if (!result && exercise?.mateIn) {
        const ownMoves = r.verbose.filter((m) => m.color === exercise.side).length;
        if (ownMoves >= exercise.mateIn) result = { winner: opposite(exercise.side), reason: "exercise-failed" };
      }
      let redo = state.redo;
      if (action.fromRedo) redo = state.redo.slice(1);
      else if (state.redo[0] === action.uci) redo = state.redo.slice(1);
      else redo = [];
      return { ...state, moves, clocks: [...state.clocks, next], result, redo, updatedAt: now };
    }

    case "redo": {
      const uci = state.redo[0];
      if (!uci) return state;
      return gameReducer(state, { type: "move", uci, elapsed: action.elapsed, fromRedo: true });
    }

    case "undo": {
      const n = Math.min(action.plies, state.moves.length);
      if (n <= 0) return state.result ? { ...state, result: null } : state;
      const removed = state.moves.slice(state.moves.length - n);
      return {
        ...state,
        moves: state.moves.slice(0, state.moves.length - n),
        clocks: state.clocks.slice(0, Math.max(1, state.clocks.length - n)),
        redo: [...removed, ...state.redo],
        result: null,
        updatedAt: now,
      };
    }

    case "resign":
      if (state.result) return state;
      return { ...state, result: { winner: opposite(action.color), reason: "resign" }, updatedAt: now };

    case "timeout": {
      if (state.result) return state;
      const r = replay(startFenOf(state.config), state.moves);
      const winner = opposite(action.color);
      if (r && !hasMatingMaterial(r.chess, winner)) {
        return { ...state, result: { winner: null, reason: "timeout-vs-insufficient" }, updatedAt: now };
      }
      const last = state.clocks[state.clocks.length - 1];
      const clocks = [...state.clocks.slice(0, -1), { ...last, [action.color]: 0 }];
      return { ...state, clocks, result: { winner, reason: "timeout" }, updatedAt: now };
    }

    case "fail-exercise": {
      const ex = getExercise(state.config.exerciseId);
      if (!ex || state.result) return state;
      return { ...state, result: { winner: opposite(ex.side), reason: "exercise-failed" }, updatedAt: now };
    }
  }
}
