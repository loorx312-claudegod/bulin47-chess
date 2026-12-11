/**
 * Integración local de Stockfish 19 (WASM, versión "lite" monohilo) mediante Web Worker.
 * El motor se ejecuta íntegramente en el navegador y no bloquea la interfaz.
 * Archivos: /public/stockfish/stockfish-19-lite-single.{js,wasm}
 */

export const STOCKFISH_URL = "/stockfish/stockfish-19-lite-single.js";

export type EngineStatus = "idle" | "loading" | "ready" | "error";

export interface Score {
  type: "cp" | "mate";
  /** Valor desde el punto de vista de las BLANCAS. */
  value: number;
}

export interface SearchInfo {
  depth: number;
  score: Score | null;
  pv: string[];
}

export interface SearchResult extends SearchInfo {
  bestMove: string | null;
  fen: string;
}

export interface SearchOptions {
  depth?: number;
  movetime?: number;
  skill?: number;
  onInfo?: (info: SearchInfo) => void;
}

type Listener = (line: string) => void;

export class StockfishEngine {
  private worker: Worker | null = null;
  private listeners = new Set<Listener>();
  private readyPromise: Promise<void> | null = null;
  private chain: Promise<unknown> = Promise.resolve();
  private generation = 0;
  private searching = false;
  private skill: number | null = null;
  private disposed = false;
  status: EngineStatus = "idle";
  onStatus?: (s: EngineStatus) => void;

  constructor(private readonly url: string = STOCKFISH_URL) {}

  private setStatus(s: EngineStatus) {
    this.status = s;
    this.onStatus?.(s);
  }

  init(): Promise<void> {
    if (this.readyPromise) return this.readyPromise;
    this.setStatus("loading");
    this.readyPromise = new Promise<void>((resolve, reject) => {
      if (typeof window === "undefined" || typeof Worker === "undefined" || typeof WebAssembly !== "object") {
        reject(new Error("Este navegador no admite WebAssembly o Web Workers."));
        return;
      }
      let worker: Worker;
      try {
        worker = new Worker(this.url);
      } catch (err) {
        reject(err instanceof Error ? err : new Error(String(err)));
        return;
      }
      this.worker = worker;
      const timer = window.setTimeout(() => reject(new Error("Stockfish no respondió a tiempo.")), 25_000);
      worker.onmessage = (e: MessageEvent) => {
        const text = typeof e.data === "string" ? e.data : String(e.data);
        for (const line of text.split("\n")) {
          const l = line.trim();
          if (l) this.listeners.forEach((fn) => fn(l));
        }
      };
      worker.onerror = (e) => {
        window.clearTimeout(timer);
        reject(new Error(e.message || "Error al cargar Stockfish."));
      };
      this.waitFor((l) => l === "uciok")
        .then(() => {
          this.post("setoption name Hash value 16");
          this.post("isready");
          return this.waitFor((l) => l === "readyok");
        })
        .then(() => {
          window.clearTimeout(timer);
          resolve();
        });
      this.post("uci");
    }).then(
      () => {
        if (!this.disposed) this.setStatus("ready");
      },
      (err: unknown) => {
        this.setStatus("error");
        throw err;
      },
    );
    return this.readyPromise;
  }

  private post(cmd: string) {
    this.worker?.postMessage(cmd);
  }

  private waitFor(pred: (line: string) => boolean): Promise<string> {
    return new Promise((resolve) => {
      const fn: Listener = (line) => {
        if (pred(line)) {
          this.listeners.delete(fn);
          resolve(line);
        }
      };
      this.listeners.add(fn);
    });
  }

  /**
   * Lanza una búsqueda. Las búsquedas se serializan; una nueva llamada cancela la anterior,
   * que resolverá con `null`.
   */
  search(fen: string, opts: SearchOptions = {}): Promise<SearchResult | null> {
    const gen = ++this.generation;
    if (this.searching) this.post("stop");
    const run = this.chain.then(() => this.runSearch(fen, opts, gen));
    this.chain = run.catch(() => undefined);
    return run;
  }

  /** Detiene cualquier búsqueda en curso (su promesa resolverá con null). */
  stop() {
    this.generation++;
    if (this.searching) this.post("stop");
  }

  newGame() {
    this.stop();
    this.chain = this.chain.then(async () => {
      if (!this.worker) return;
      this.post("ucinewgame");
      this.post("isready");
      await this.waitFor((l) => l === "readyok");
    });
  }

  private async runSearch(fen: string, opts: SearchOptions, gen: number): Promise<SearchResult | null> {
    if (gen !== this.generation || this.disposed) return null;
    await this.init();
    if (gen !== this.generation || this.disposed) return null;

    const skill = opts.skill ?? 20;
    if (skill !== this.skill) {
      this.post(`setoption name Skill Level value ${skill}`);
      this.post("isready");
      await this.waitFor((l) => l === "readyok");
      this.skill = skill;
    }
    if (gen !== this.generation || this.disposed) return null;

    const whiteToMove = fen.split(" ")[1] !== "b";
    let last: SearchInfo = { depth: 0, score: null, pv: [] };

    const infoListener: Listener = (line) => {
      if (!line.startsWith("info ") || !line.includes(" pv ")) return;
      if (/ multipv (?!1 )\d+/.test(line)) return;
      const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
      const sm = / score (cp|mate) (-?\d+)/.exec(line);
      let score: Score | null = null;
      if (sm) {
        const raw = Number(sm[2]);
        score = { type: sm[1] as Score["type"], value: whiteToMove ? raw : -raw };
      }
      const pv = (/ pv (.+)$/.exec(line)?.[1] ?? "").split(" ").filter(Boolean);
      last = { depth, score, pv };
      if (gen === this.generation) opts.onInfo?.(last);
    };

    this.listeners.add(infoListener);
    this.searching = true;
    this.post(`position fen ${fen}`);
    const parts = ["go"];
    if (opts.depth) parts.push(`depth ${opts.depth}`);
    if (opts.movetime) parts.push(`movetime ${opts.movetime}`);
    if (!opts.depth && !opts.movetime) parts.push("depth 12");
    this.post(parts.join(" "));

    const line = await this.waitFor((l) => l.startsWith("bestmove"));
    this.searching = false;
    this.listeners.delete(infoListener);

    if (gen !== this.generation || this.disposed) return null;
    const bm = line.split(" ")[1];
    return { ...last, bestMove: bm && bm !== "(none)" ? bm : null, fen };
  }

  terminate() {
    this.disposed = true;
    this.generation++;
    this.listeners.clear();
    this.worker?.terminate();
    this.worker = null;
  }
}

/** Convierte la puntuación en un valor normalizado (-1..1) para la barra de evaluación. */
export function scoreToBar(score: Score | null): number {
  if (!score) return 0;
  if (score.type === "mate") return score.value === 0 ? 0 : score.value > 0 ? 1 : -1;
  const cp = score.value;
  return Math.max(-1, Math.min(1, 2 / (1 + Math.exp(-0.004 * cp)) - 1));
}

export function formatScore(score: Score | null): string {
  if (!score) return "0.0";
  if (score.type === "mate") return `${score.value >= 0 ? "" : "-"}M${Math.abs(score.value)}`;
  const v = score.value / 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(1)}`;
}

/** Valor en centipeones (mate = ±10000) desde la perspectiva de `color`. */
export function scoreForColor(score: Score | null, color: "w" | "b"): number {
  if (!score) return 0;
  const v = score.type === "mate" ? Math.sign(score.value || 1) * (10000 - Math.abs(score.value) * 10) : score.value;
  return color === "w" ? v : -v;
}
