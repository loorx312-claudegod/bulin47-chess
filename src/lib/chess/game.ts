import { Chess, DEFAULT_POSITION, validateFen, type Move } from "chess.js";
import type { Color, GameResult, PieceSymbol, Square } from "./types";

export const START_FEN = DEFAULT_POSITION;

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
export const RANKS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

export const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function squareAt(fileIndex: number, rankIndex: number): Square {
  return `${FILES[fileIndex]}${RANKS[rankIndex]}` as Square;
}

export function squareCoords(sq: Square): { file: number; rank: number } {
  return { file: sq.charCodeAt(0) - 97, rank: Number(sq[1]) - 1 };
}

export function isLightSquare(sq: Square): boolean {
  const { file, rank } = squareCoords(sq);
  return (file + rank) % 2 === 1;
}

export function uciOf(m: { from: string; to: string; promotion?: string }): string {
  return `${m.from}${m.to}${m.promotion ?? ""}`;
}

export function parseUci(uci: string): { from: Square; to: Square; promotion?: PieceSymbol } {
  const promotion = uci.length > 4 ? (uci[4] as PieceSymbol) : undefined;
  return { from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, promotion };
}

export function isValidFen(fen: string): boolean {
  return validateFen(fen.trim()).ok;
}

export interface Replay {
  chess: Chess;
  verbose: Move[];
  /** FEN tras cada media jugada; índice 0 = posición inicial. */
  fens: string[];
}

/** Reproduce una secuencia de jugadas UCI. Devuelve null si alguna jugada es ilegal. */
export function replay(startFen: string, moves: readonly string[]): Replay | null {
  try {
    const chess = new Chess(startFen);
    const fens = [chess.fen()];
    for (const uci of moves) {
      chess.move(parseUci(uci));
      fens.push(chess.fen());
    }
    return { chess, verbose: chess.history({ verbose: true }), fens };
  } catch {
    return null;
  }
}

/** Intenta aplicar una jugada; devuelve el objeto Move o null si es ilegal. */
export function tryMove(fen: string, uci: string): Move | null {
  try {
    const c = new Chess(fen);
    return c.move(parseUci(uci));
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Identidad estable de piezas (para animar movimientos con fluidez)  */
/* ------------------------------------------------------------------ */

export type PieceIdMap = Partial<Record<Square, string>>;

export function initialPieceIds(fen: string): PieceIdMap {
  const c = new Chess(fen);
  const ids: PieceIdMap = {};
  for (const row of c.board()) {
    for (const cell of row) {
      if (cell) ids[cell.square] = `${cell.color}${cell.type}-${cell.square}`;
    }
  }
  return ids;
}

/** Aplica una jugada al mapa de identidades (enroques, capturas al paso y promociones incluidas). */
export function applyMoveToIds(ids: PieceIdMap, m: Move): PieceIdMap {
  const next: PieceIdMap = { ...ids };
  const movingId = next[m.from];
  if (m.flags.includes("e")) {
    const capturedSq = `${m.to[0]}${m.from[1]}` as Square;
    delete next[capturedSq];
  }
  delete next[m.from];
  if (movingId) next[m.to] = movingId;
  if (m.flags.includes("k") || m.flags.includes("q")) {
    const rank = m.color === "w" ? "1" : "8";
    const [rf, rt] = m.flags.includes("k") ? ["h", "f"] : ["a", "d"];
    const rookFrom = `${rf}${rank}` as Square;
    const rookTo = `${rt}${rank}` as Square;
    const rookId = next[rookFrom];
    delete next[rookFrom];
    if (rookId) next[rookTo] = rookId;
  }
  return next;
}

export function pieceIdsAt(startFen: string, verbose: readonly Move[], ply: number): PieceIdMap {
  let ids = initialPieceIds(startFen);
  for (let i = 0; i < ply && i < verbose.length; i++) ids = applyMoveToIds(ids, verbose[i]);
  return ids;
}

/* ------------------------------------------------------------------ */
/* Estado de la partida                                                */
/* ------------------------------------------------------------------ */

export function detectResult(chess: Chess): GameResult | null {
  if (chess.isCheckmate()) return { winner: chess.turn() === "w" ? "b" : "w", reason: "checkmate" };
  if (chess.isStalemate()) return { winner: null, reason: "stalemate" };
  if (chess.isInsufficientMaterial()) return { winner: null, reason: "insufficient" };
  if (chess.isThreefoldRepetition()) return { winner: null, reason: "threefold" };
  if (chess.isDrawByFiftyMoves()) return { winner: null, reason: "fifty-moves" };
  return null;
}

/** ¿Tiene `color` material suficiente para dar mate (aunque sea con ayuda)? */
export function hasMatingMaterial(chess: Chess, color: Color): boolean {
  let minors = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color) continue;
      if (cell.type === "p" || cell.type === "r" || cell.type === "q") return true;
      if (cell.type === "n" || cell.type === "b") minors++;
    }
  }
  return minors >= 2;
}

export function findKing(chess: Chess, color: Color): Square | null {
  const squares = chess.findPiece({ type: "k", color });
  return squares[0] ?? null;
}

export interface MaterialInfo {
  /** Piezas capturadas POR cada bando (es decir, piezas del rival). */
  capturedBy: Record<Color, PieceSymbol[]>;
  /** Ventaja material (positivo = ventaja del bando). */
  advantage: Record<Color, number>;
}

const ORDER: PieceSymbol[] = ["q", "r", "b", "n", "p"];

/**
 * Piezas capturadas según el historial de jugadas (funciona también desde posiciones FEN)
 * y ventaja material según las piezas presentes en el tablero.
 */
export function materialInfo(chess: Chess, history: readonly Move[]): MaterialInfo {
  const score = { w: 0, b: 0 };
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) score[cell.color] += PIECE_VALUES[cell.type];
    }
  }
  const capturedBy: Record<Color, PieceSymbol[]> = { w: [], b: [] };
  for (const m of history) {
    if (m.captured) capturedBy[m.color].push(m.captured);
  }
  const sort = (list: PieceSymbol[]) => list.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return {
    capturedBy: { w: sort(capturedBy.w), b: sort(capturedBy.b) },
    advantage: { w: score.w - score.b, b: score.b - score.w },
  };
}

export function buildPgn(
  startFen: string,
  moves: readonly string[],
  headers: Record<string, string>,
  result: GameResult | null,
): string {
  const r = replay(startFen, moves);
  if (!r) return "";
  const { chess } = r;
  for (const [k, v] of Object.entries(headers)) chess.setHeader(k, v);
  const resultTag = result ? (result.winner === "w" ? "1-0" : result.winner === "b" ? "0-1" : "1/2-1/2") : "*";
  chess.setHeader("Result", resultTag);
  return chess.pgn();
}

export function sideName(c: Color): string {
  return c === "w" ? "Blancas" : "Negras";
}
