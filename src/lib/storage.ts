import type { HistoryEntry, SavedGame } from "./chess/types";

const KEYS = {
  settings: "regnum:settings:v1",
  game: "regnum:game:v1",
  history: "regnum:history:v1",
} as const;

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento lleno o no disponible */
  }
}

function remove(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* no disponible */
  }
}

export const storage = {
  loadSettings: <T>() => read<T>(KEYS.settings),
  saveSettings: (s: unknown) => write(KEYS.settings, s),

  loadGame(): SavedGame | null {
    const g = read<SavedGame>(KEYS.game);
    if (!g || g.version !== 1 || !Array.isArray(g.moves) || !g.config) return null;
    return { ...g, redo: Array.isArray(g.redo) ? g.redo : [], clocks: Array.isArray(g.clocks) ? g.clocks : [] };
  },
  saveGame: (g: SavedGame) => write(KEYS.game, g),
  clearGame: () => remove(KEYS.game),

  loadHistory(): HistoryEntry[] {
    const h = read<HistoryEntry[]>(KEYS.history);
    return Array.isArray(h) ? h : [];
  },
  addHistory(entry: HistoryEntry) {
    const list = storage.loadHistory().filter((e) => e.id !== entry.id);
    list.unshift(entry);
    write(KEYS.history, list.slice(0, 30));
  },
  clearHistory: () => remove(KEYS.history),
};

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
