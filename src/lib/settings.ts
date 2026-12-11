import type { BoardThemeId } from "./themes";

export type AnimationSpeed = "suave" | "rapida" | "ninguna";

export interface Settings {
  soundEnabled: boolean;
  volume: number;
  boardTheme: BoardThemeId;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  highlightLastMove: boolean;
  animationSpeed: AnimationSpeed;
  autoQueen: boolean;
  autoFlipLocal: boolean;
  playerName: string;
}

export const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  volume: 0.7,
  boardTheme: "obsidiana",
  showCoordinates: true,
  showLegalMoves: true,
  highlightLastMove: true,
  animationSpeed: "suave",
  autoQueen: false,
  autoFlipLocal: false,
  playerName: "Jugador",
};

export function sanitizeSettings(raw: Partial<Settings> | null): Settings {
  const s = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
  s.volume = Math.max(0, Math.min(1, Number(s.volume) || 0));
  if (!["suave", "rapida", "ninguna"].includes(s.animationSpeed)) s.animationSpeed = "suave";
  if (!["obsidiana", "marfil", "bronce", "zafiro"].includes(s.boardTheme)) s.boardTheme = "obsidiana";
  s.playerName = String(s.playerName ?? "").slice(0, 24);
  return s;
}

export function displayName(s: Settings): string {
  return s.playerName.trim() || DEFAULT_SETTINGS.playerName;
}
