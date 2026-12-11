"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useReducer, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Chess } from "chess.js";
import {
  Activity,
  ClipboardCopy,
  Download,
  Flag,
  FlipVertical2,
  Lightbulb,
  Plus,
  Redo2,
  RotateCcw,
  Settings as SettingsIcon,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  AlertTriangle,
  Target,
} from "lucide-react";
import { Board, type BoardArrow, type BoardEvent } from "@/components/board/Board";
import { useApp } from "@/components/providers/Providers";
import { ConfirmDialog, type ConfirmRequest } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/controls";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { getDifficulty, getMode, getTimeControl } from "@/lib/chess/config";
import { EXERCISES, getExercise } from "@/lib/chess/exercises";
import {
  buildPgn,
  findKing,
  materialInfo,
  parseUci,
  pieceIdsAt,
  replay,
  sideName,
  tryMove,
  uciOf,
} from "@/lib/chess/game";
import type { Color, GameConfig, PieceSymbol, SavedGame, Square } from "@/lib/chess/types";
import { formatScore, scoreForColor, type Score } from "@/lib/engine/stockfish";
import { getBoardTheme } from "@/lib/themes";
import { storage } from "@/lib/storage";
import { createGame, gameReducer, startFenOf } from "./gameState";
import { useStockfish } from "./useStockfish";
import { PlayerPanel } from "./PlayerPanel";
import { MoveList, type MoveAnnotation } from "./MoveList";
import { EvalBar } from "./EvalBar";
import { GameControls, type ControlAction } from "./GameControls";
import { GameOverModal, outcomeFor } from "./GameOverModal";
import { NewGameDialog } from "./NewGameDialog";
import { ImportDialog } from "./ImportDialog";

interface EvalEntry {
  score: Score;
  best: string | null;
  depth: number;
}

const opposite = (c: Color): Color => (c === "w" ? "b" : "w");

interface Feedback {
  tone: MoveAnnotation["tone"] | "good";
  ply: number;
  bestSan: string | null;
}

const QUALITY: Record<MoveAnnotation["tone"] | "good", { label: string; className: string }> = {
  best: { label: "¡Mejor jugada!", className: "text-jade" },
  good: { label: "Buena jugada", className: "text-jade/80" },
  inaccuracy: { label: "Imprecisión", className: "text-gold-light" },
  mistake: { label: "Error", className: "text-orange-400" },
  blunder: { label: "Error grave", className: "text-ember" },
};

export function GameScreen({ initialGame, onReplace }: { initialGame: SavedGame; onReplace: (g: SavedGame) => void }) {
  const { settings, updateSettings, play, toast, openSettings } = useApp();
  const router = useRouter();
  const [game, dispatch] = useReducer(gameReducer, initialGame);
  const config = game.config;
  const mode = config.mode;
  const startFen = startFenOf(config);
  const exercise = getExercise(config.exerciseId);
  const tc = getTimeControl(config.timeControl);
  const clockEnabled = tc.initialMs > 0;

  /* ---------------- Posición ---------------- */

  const rep = useMemo(() => replay(startFen, game.moves) ?? replay(startFen, [])!, [startFen, game.moves]);
  const { chess, verbose, fens } = rep;
  const livePly = verbose.length;
  const liveFen = fens[livePly];
  const turn = chess.turn();

  const [viewPly, setViewPly] = useState<number | null>(null);
  const shownPly = viewPly === null ? livePly : Math.min(viewPly, livePly);
  const isLive = shownPly === livePly;
  const shownFen = fens[shownPly];
  const shownChess = useMemo(() => (isLive ? chess : new Chess(shownFen)), [isLive, chess, shownFen]);
  const pieceIds = useMemo(() => pieceIdsAt(startFen, verbose, shownPly), [startFen, verbose, shownPly]);
  const lastMove = shownPly > 0 ? { from: verbose[shownPly - 1].from, to: verbose[shownPly - 1].to } : null;
  const checkSquare = shownChess.inCheck() ? findKing(shownChess, shownChess.turn()) : null;
  const matedSquare = isLive && game.result?.reason === "checkmate" ? findKing(chess, turn) : null;
  const material = useMemo(() => materialInfo(shownChess, verbose.slice(0, shownPly)), [shownChess, verbose, shownPly]);

  /* ---------------- Jugadores ---------------- */

  const engineColor: Color | null = mode === "cpu" || mode === "training" ? opposite(config.playerColor) : null;
  const humanCanMove = (c: Color) => (engineColor === null ? true : c !== engineColor);
  const movable: Color | null = isLive && !game.result && humanCanMove(turn) ? turn : null;
  const legalMoves = useMemo(() => (movable ? chess.moves({ verbose: true }) : []), [chess, movable]);
  const perspective: Color | null = mode === "cpu" || mode === "training" ? config.playerColor : null;

  const [flipped, setFlipped] = useState(false);
  const baseOrientation: Color =
    mode === "pvp" ? (settings.autoFlipLocal ? turn : "w") : mode === "free" ? "w" : config.playerColor;
  const orientation: Color = flipped ? opposite(baseOrientation) : baseOrientation;

  /* ---------------- Reloj ---------------- */

  const clocks = game.clocks[game.clocks.length - 1] ?? { w: tc.initialMs, b: tc.initialMs };
  const [turnStartedAt, setTurnStartedAt] = useState(() => performance.now());
  const clockRunning = clockEnabled && !game.result && game.moves.length > 0;

  useEffect(() => {
    if (!clockRunning) return;
    const left = clocks[turn] - (performance.now() - turnStartedAt);
    const timers: number[] = [];
    timers.push(window.setTimeout(() => dispatch({ type: "timeout", color: turn }), Math.max(0, left)));
    if (left > 10_000 && humanCanMove(turn)) {
      timers.push(window.setTimeout(() => play("lowtime"), left - 10_000));
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clockRunning, clocks, turn, turnStartedAt, play]);

  /* ---------------- Efectos de jugada ---------------- */

  const [boardEvent, setBoardEvent] = useState<BoardEvent | null>(null);
  const [checkFlash, setCheckFlash] = useState(0);
  const [hintFen, setHintFen] = useState<string | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);

  const commitMove = useCallback(
    (uci: string): boolean => {
      const move = tryMove(liveFen, uci);
      if (!move) return false;
      const now = performance.now();
      dispatch({ type: "move", uci, elapsed: now - turnStartedAt });
      setTurnStartedAt(now);
      setViewPly(null);
      const after = new Chess(move.after);
      const captureSquare: Square = move.flags.includes("e") ? (`${move.to[0]}${move.from[1]}` as Square) : move.to;
      if (after.isCheckmate()) {
        const king = findKing(after, after.turn());
        if (king) setBoardEvent({ key: now, type: "mate", square: king });
        play(move.captured ? "capture" : "move");
        play("check", 0.8);
      } else if (after.inCheck()) {
        play("check");
        setCheckFlash(now);
        if (move.captured) setBoardEvent({ key: now, type: "capture", square: captureSquare });
      } else if (move.captured) {
        play("capture");
        setBoardEvent({ key: now, type: "capture", square: captureSquare });
      } else {
        play("move");
      }
      return true;
    },
    [liveFen, turnStartedAt, play, setViewPly],
  );

  const onBoardMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      commitMove(uciOf({ from, to, promotion }));
    },
    [commitMove],
  );

  /* ---------------- Motor rival ---------------- */

  const opponent = useStockfish(engineColor !== null);
  const engineTurn = engineColor !== null && turn === engineColor && !game.result;
  const thinking = engineTurn && opponent.status === "ready";

  const onEngineMove = useEffectEvent((uci: string) => {
    commitMove(uci);
  });

  useEffect(() => {
    if (!engineTurn || opponent.status !== "ready") return;
    const engine = opponent.engineRef.current;
    if (!engine) return;
    const level = getDifficulty(config.difficulty);
    let cancelled = false;
    let timer = 0;
    const started = performance.now();
    engine
      .search(liveFen, { skill: level.skill, depth: level.depth, movetime: level.movetime })
      .then((res) => {
        if (cancelled || !res?.bestMove) return;
        const wait = Math.max(0, level.minDelay - (performance.now() - started));
        const best = res.bestMove;
        timer = window.setTimeout(() => {
          if (!cancelled) onEngineMove(best);
        }, wait);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      engine.stop();
    };
  }, [engineTurn, opponent.status, opponent.engineRef, liveFen, config.difficulty]);

  /* ---------------- Analista (entrenamiento y partida libre) ---------------- */

  const [analysisOn, setAnalysisOn] = useState(mode === "training");
  const analysisEnabled = mode === "training" || (mode === "free" && analysisOn);
  const analyst = useStockfish(analysisEnabled);
  const [evals, setEvals] = useState<Record<string, EvalEntry>>({});

  useEffect(() => {
    if (!analysisEnabled || analyst.status !== "ready") return;
    if (shownChess.isGameOver()) return;
    const engine = analyst.engineRef.current;
    if (!engine) return;
    const fen = shownFen;
    let cancelled = false;
    const store = (score: Score | null, best: string | undefined | null, depth: number) => {
      if (cancelled || !score) return;
      setEvals((prev) => {
        const old = prev[fen];
        if (old && old.depth > depth) return prev;
        return { ...prev, [fen]: { score, best: best ?? old?.best ?? null, depth } };
      });
    };
    engine
      .search(fen, {
        depth: 18,
        movetime: 3000,
        onInfo: (info) => {
          if (info.depth >= 6) store(info.score, info.pv[0], info.depth);
        },
      })
      .then((res) => {
        if (res) store(res.score, res.bestMove, res.depth);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      engine.stop();
    };
  }, [analysisEnabled, analyst.status, analyst.engineRef, shownFen, shownChess]);

  const shownFinal: Color | "draw" | null = shownChess.isCheckmate()
    ? opposite(shownChess.turn())
    : shownChess.isDraw() || shownChess.isStalemate()
      ? "draw"
      : null;
  const currentEval = evals[shownFen] ?? (shownPly > 0 ? evals[fens[shownPly - 1]] : undefined) ?? null;

  const { annotations, lastFeedback } = useMemo(() => {
    const out: Record<number, MoveAnnotation> = {};
    let feedback: Feedback | null = null;
    if (mode !== "training") return { annotations: out, lastFeedback: feedback };
    for (let i = 0; i < verbose.length; i++) {
      const m = verbose[i];
      if (m.color !== config.playerColor) continue;
      const ply = i + 1;
      const before = evals[fens[i]];
      const after = evals[fens[i + 1]];
      const bestSan = before?.best ? (tryMove(fens[i], before.best)?.san ?? null) : null;
      let tone: Feedback["tone"] | null = null;
      if (m.san.endsWith("#")) tone = "best";
      else if (before?.best && before.best === uciOf(m)) tone = "best";
      else if (before && after) {
        const loss = scoreForColor(before.score, m.color) - scoreForColor(after.score, m.color);
        tone = loss <= 40 ? "good" : loss <= 100 ? "inaccuracy" : loss <= 250 ? "mistake" : "blunder";
      }
      if (!tone) continue;
      if (tone !== "good") {
        out[ply] = {
          tone,
          symbol: tone === "best" ? "!" : tone === "inaccuracy" ? "?!" : tone === "mistake" ? "?" : "??",
        };
      }
      feedback = { tone, ply, bestSan: tone === "best" ? null : bestSan };
    }
    return { annotations: out, lastFeedback: feedback };
  }, [mode, verbose, fens, evals, config.playerColor]);

  const hintMove = hintFen === liveFen && evals[liveFen]?.best ? parseUci(evals[liveFen].best!) : null;
  const arrows: BoardArrow[] = [];
  if (hintMove && isLive) arrows.push({ from: hintMove.from, to: hintMove.to, color: "jade" });
  if (mode === "free" && analysisOn && currentEval?.best && !shownFinal && evals[shownFen]) {
    const b = parseUci(currentEval.best);
    arrows.push({ from: b.from, to: b.to, color: "gold" });
  }

  /* ---------------- Resultado ---------------- */

  const resultKey = game.result ? `${game.id}:${game.moves.length}:${game.result.reason}` : null;
  const [initialResultKey] = useState(resultKey);
  const [modalKey, setModalKey] = useState<string | null>(null);

  useEffect(() => {
    if (!game.result || !resultKey || resultKey === initialResultKey) return;
    const outcome = outcomeFor(game.result, perspective);
    play(outcome === "defeat" ? "defeat" : outcome === "draw" ? "draw" : "victory");
    if (game.moves.length > 0) {
      storage.addHistory({
        id: game.id,
        mode,
        difficulty: config.difficulty,
        whiteName: config.whiteName,
        blackName: config.blackName,
        startFen: config.startFen,
        moves: game.moves,
        result: game.result,
        finishedAt: Date.now(),
        pgn: buildPgn(startFen, game.moves, pgnHeaders(config), game.result),
      });
    }
    const t = window.setTimeout(() => setModalKey(resultKey), game.result.reason === "checkmate" ? 1700 : 450);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultKey]);

  const modalOpen = modalKey !== null && modalKey === resultKey;

  /* ---------------- Persistencia ---------------- */

  useEffect(() => {
    storage.saveGame(game);
  }, [game]);

  /* ---------------- Acciones ---------------- */

  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [newGameOpen, setNewGameOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const startNew = useCallback(
    (cfg: GameConfig, moves: string[] = []) => {
      const g = createGame(cfg, moves);
      storage.saveGame(g);
      onReplace(g);
    },
    [onReplace],
  );

  const canUndo =
    game.moves.length > 0 &&
    (mode === "free" || mode === "training" || (!clockEnabled && (mode === "pvp" || mode === "cpu") && !game.result));
  const undoTooltip = clockEnabled && (mode === "pvp" || mode === "cpu") ? "No disponible en partidas con reloj" : undefined;

  const undo = () => {
    if (!canUndo) return;
    let plies = 1;
    if (engineColor) {
      plies = turn === config.playerColor ? 2 : 1;
      plies = Math.min(plies, game.moves.length);
      // Si deshacer deja el turno al motor en la posición inicial, basta con 1.
      if (game.moves.length - plies < 0) plies = game.moves.length;
    }
    opponent.engineRef.current?.stop();
    dispatch({ type: "undo", plies });
    setViewPly(null);
    setTurnStartedAt(performance.now());
    setHintFen(null);
    play("move", 0.6);
  };

  const redo = () => {
    if (game.redo.length === 0) return;
    const uci = game.redo[0];
    const now = performance.now();
    if (!tryMove(liveFen, uci)) return;
    dispatch({ type: "redo", elapsed: now - turnStartedAt });
    setTurnStartedAt(now);
    setViewPly(null);
    play("move", 0.7);
  };

  const resignColor: Color = mode === "pvp" ? turn : config.playerColor;
  const canResign = mode !== "free" && !game.result && game.moves.length > 0;

  const requestResign = () =>
    setConfirm({
      title: "¿Abandonar la partida?",
      message:
        mode === "pvp"
          ? `Las ${sideName(resignColor)} (${resignColor === "w" ? config.whiteName : config.blackName}) abandonarán y la victoria será para su rival.`
          : "Se registrará como derrota. Esta acción no se puede deshacer.",
      confirmLabel: "Abandonar",
      tone: "danger",
      onConfirm: () => dispatch({ type: "resign", color: resignColor }),
    });

  const restart = () => {
    const doIt = () => {
      opponent.engineRef.current?.newGame();
      startNew(config);
    };
    if (game.moves.length > 0 && !game.result) {
      setConfirm({
        title: "¿Reiniciar la partida?",
        message: "Se perderá el progreso de la partida actual y comenzará una nueva con la misma configuración.",
        confirmLabel: "Reiniciar",
        tone: "danger",
        onConfirm: doIt,
      });
    } else doIt();
  };

  const requestHint = () => {
    if (!isLive || movable === null) {
      toast("Las pistas están disponibles en tu turno", "info");
      return;
    }
    setHintFen(liveFen);
    setHintsUsed((h) => h + 1);
    if (!evals[liveFen]?.best) toast("El entrenador está analizando la posición…", "info");
  };

  const pgnText = () => buildPgn(startFen, game.moves, pgnHeaders(config), game.result);

  const copyText = async (text: string, okMsg: string, filename: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(okMsg, "success");
    } catch {
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast("Archivo descargado", "success");
    }
  };

  const downloadPgn = () => {
    const blob = new Blob([pgnText()], { type: "application/x-chess-pgn;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `regnum-${new Date().toISOString().slice(0, 10)}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
    toast("PGN descargado", "success");
  };

  const nextExercise = () => {
    if (!exercise) return;
    const idx = EXERCISES.findIndex((e) => e.id === exercise.id);
    const next = EXERCISES[(idx + 1) % EXERCISES.length];
    startNew({
      ...config,
      startFen: next.fen,
      exerciseId: next.id,
      playerColor: next.side,
      whiteName: next.side === "w" ? (config.playerColor === "w" ? config.whiteName : config.blackName) : "Defensa · Stockfish",
      blackName: next.side === "b" ? (config.playerColor === "w" ? config.whiteName : config.blackName) : "Defensa · Stockfish",
    });
  };

  /* ---------------- Atajos de teclado ---------------- */

  const onShortcut = useEffectEvent((e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.closest("input, textarea, [role='grid'], [role='dialog']") || target.isContentEditable)) return;
    if (e.key === "ArrowLeft") setViewPly(Math.max(0, shownPly - 1));
    else if (e.key === "ArrowRight") setViewPly(shownPly + 1 >= livePly ? null : shownPly + 1);
    else if (e.key === "f" || e.key === "F") setFlipped((f) => !f);
    else return;
    e.preventDefault();
  });

  useEffect(() => {
    const h = (e: KeyboardEvent) => onShortcut(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  /* ---------------- Controles ---------------- */

  const actions: ControlAction[] = [];
  actions.push({
    id: "undo",
    label: "Deshacer",
    icon: <Undo2 />,
    onClick: undo,
    disabled: !canUndo,
    tooltip: canUndo ? "Deshacer jugada" : (undoTooltip ?? "No hay jugadas que deshacer"),
  });
  if (mode === "free") {
    actions.push({ id: "redo", label: "Rehacer", icon: <Redo2 />, onClick: redo, disabled: game.redo.length === 0 });
  }
  actions.push({ id: "flip", label: "Girar", icon: <FlipVertical2 />, onClick: () => setFlipped((f) => !f), tooltip: "Girar tablero (F)" });
  if (mode === "training") {
    actions.push({ id: "hint", label: "Pista", icon: <Lightbulb />, onClick: requestHint, active: !!hintMove });
  }
  if (mode === "free") {
    actions.push({
      id: "analysis",
      label: "Análisis",
      icon: <Activity />,
      onClick: () => setAnalysisOn((a) => !a),
      active: analysisOn,
      tooltip: analysisOn ? "Desactivar análisis" : "Activar análisis de Stockfish",
    });
    actions.push({ id: "import", label: "Importar", icon: <Upload />, onClick: () => setImportOpen(true) });
    actions.push({ id: "fen", label: "FEN", icon: <ClipboardCopy />, onClick: () => copyText(shownFen, "FEN copiado", "posicion.fen") });
  }
  actions.push({ id: "pgn", label: "PGN", icon: <Download />, onClick: downloadPgn, tooltip: "Descargar PGN" });
  if (mode !== "free") {
    actions.push({
      id: "resign",
      label: "Abandonar",
      icon: <Flag />,
      onClick: requestResign,
      disabled: !canResign,
      tooltip: canResign ? "Abandonar la partida" : "Disponible cuando la partida está en curso",
    });
  }
  actions.push({ id: "restart", label: "Reiniciar", icon: <RotateCcw />, onClick: restart });
  actions.push({ id: "new", label: "Nueva", icon: <Plus />, onClick: () => setNewGameOpen(true) });

  /* ---------------- Paneles de jugador ---------------- */

  const panelFor = (color: Color, compact: boolean) => {
    const isEngine = engineColor === color;
    const level = getDifficulty(config.difficulty);
    const subtitle = isEngine
      ? exercise
        ? "Defensa perfecta"
        : `${level.label} · ${level.description}`
      : mode === "pvp"
        ? sideName(color)
        : mode === "free"
          ? "Análisis libre"
          : sideName(color);
    return (
      <PlayerPanel
        color={color}
        name={color === "w" ? config.whiteName : config.blackName}
        subtitle={subtitle}
        isTurn={!game.result && turn === color}
        isEngine={isEngine}
        thinking={isEngine && thinking}
        captured={material.capturedBy[color]}
        advantage={material.advantage[color]}
        compact={compact}
        winner={game.result?.winner === color}
        clock={{
          enabled: clockEnabled,
          remaining: clocks[color],
          running: clockRunning && turn === color,
          since: turnStartedAt,
        }}
      />
    );
  };

  const topColor = opposite(orientation);
  const bottomColor = orientation;

  /* ---------------- Estado textual ---------------- */

  const statusText = (() => {
    if (game.result) return "Partida terminada";
    if (thinking) return "Stockfish está pensando…";
    if (engineColor && humanCanMove(turn)) return "Tu turno";
    return `Turno de las ${sideName(turn)}`;
  })();

  const engineProblem = engineColor !== null && opponent.status === "error";
  const theme = getBoardTheme(settings.boardTheme);

  const board = (
    <Board
      fen={shownFen}
      pieceIds={pieceIds}
      orientation={orientation}
      lastMove={lastMove}
      checkSquare={checkSquare}
      matedSquare={matedSquare}
      movable={movable}
      legalMoves={legalMoves}
      onMove={onBoardMove}
      onSelect={() => play("select", 0.7)}
      onIllegal={() => play("illegal", 0.6)}
      arrows={arrows}
      event={isLive ? boardEvent : null}
      theme={theme}
      showCoordinates={settings.showCoordinates}
      showLegalMoves={settings.showLegalMoves}
      highlightLastMove={settings.highlightLastMove}
      animationSpeed={settings.animationSpeed}
      autoQueen={settings.autoQueen}
      turn={turn}
      ariaLabel={`Tablero. ${statusText}`}
    />
  );

  const evalBar = analysisEnabled ? (
    <EvalBar score={currentEval?.score ?? null} orientation={orientation} loading={analyst.status !== "ready" || !evals[shownFen]} final={shownFinal} />
  ) : null;

  const coach =
    mode === "training" ? (
      <div className="panel space-y-2 px-4 py-3">
        {exercise ? (
          <div className="flex items-start gap-2.5">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-gold-light" aria-hidden />
            <div>
              <p className="text-sm font-semibold text-ivory">{exercise.title}</p>
              <p className="text-xs text-gold-light/85">
                {exercise.mateIn ? `Da mate en ${exercise.mateIn}` : "Da jaque mate"} · {exercise.side === "w" ? "juegan blancas" : "juegan negras"}
              </p>
              <p className="mt-0.5 text-xs text-ivory/50">{exercise.description}</p>
            </div>
          </div>
        ) : (
          <p className="eyebrow">Entrenador</p>
        )}
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-ivory/60">Evaluación</span>
          <span className="font-mono text-gold-light">
            {shownFinal ? (shownFinal === "draw" ? "½-½" : shownFinal === "w" ? "1-0" : "0-1") : currentEval ? formatScore(currentEval.score) : "…"}
          </span>
        </div>
        <AnimatePresence mode="wait">
          {lastFeedback && (
            <motion.div
              key={lastFeedback.ply}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="rounded-lg bg-white/[0.03] px-3 py-2 text-sm"
            >
              <span className={`font-semibold ${QUALITY[lastFeedback.tone].className}`}>{QUALITY[lastFeedback.tone].label}</span>
              {lastFeedback.bestSan && (
                <span className="text-ivory/55"> · Mejor era {lastFeedback.bestSan}</span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <p className="text-[11px] text-ivory/35">Pistas usadas: {hintsUsed}</p>
      </div>
    ) : null;

  const statusCard = (
    <div className="panel flex items-center justify-between gap-3 px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <motion.span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          animate={{
            backgroundColor: game.result ? "#8a6a22" : turn === "w" ? "#f5efe0" : "#26262c",
            boxShadow: game.result ? "0 0 0 1px #d4af37" : "0 0 0 1px #d4af37, 0 0 12px rgba(243,217,139,0.7)",
          }}
        />
        <span className="truncate text-sm text-ivory/85">{statusText}</span>
      </div>
      <AnimatePresence>
        {checkSquare && isLive && !game.result && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="rounded-full border border-ember/50 bg-ember/15 px-2.5 py-0.5 font-display text-[11px] font-bold tracking-widest text-ember"
          >
            JAQUE
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );

  const reviewBanner = !isLive && (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between gap-3 rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-xs text-gold-pale"
    >
      <span>
        Revisando {shownPly === 0 ? "la posición inicial" : `la jugada ${Math.ceil(shownPly / 2)}${shownPly % 2 === 0 ? "…" : "."}`}
      </span>
      <button type="button" className="focus-ring rounded-md font-semibold underline-offset-2 hover:underline" onClick={() => setViewPly(null)}>
        Volver a la partida
      </button>
    </motion.div>
  );

  const resultBanner = game.result && !modalOpen && (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="panel flex items-center justify-between gap-3 px-4 py-2.5"
    >
      <span className="text-sm text-ivory/80">
        {game.result.winner ? `Ganan las ${sideName(game.result.winner)}` : "Tablas"}
      </span>
      <Button size="sm" variant="gold" onClick={() => setModalKey(resultKey)}>
        Ver resultado
      </Button>
    </motion.div>
  );

  return (
    <div className="relative flex min-h-dvh flex-col">
      <GameBackdrop />

      {/* Barra superior */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] pb-2 sm:px-6 sm:pt-4">
        <Link href="/" className="focus-ring group flex items-center gap-2.5 rounded-xl pr-2" aria-label="Volver al inicio">
          <LogoMark className="h-9 w-9 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-[-6deg]" />
          <Wordmark className="hidden text-lg sm:inline" />
        </Link>
        <div className="hidden min-w-0 flex-col items-center text-center md:flex">
          <span className="eyebrow">{getMode(mode).title}</span>
          <span className="text-xs text-ivory/45">
            {exercise ? exercise.category : mode === "free" ? "Tablero de análisis" : clockEnabled ? `Reloj ${tc.label}` : "Sin límite de tiempo"}
            {engineColor && !exercise ? ` · ${getDifficulty(config.difficulty).label}` : ""}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            className="focus-ring rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5 text-ivory/75 transition hover:border-gold/40 hover:text-gold-light"
            aria-label={settings.soundEnabled ? "Silenciar sonido" : "Activar sonido"}
            title={settings.soundEnabled ? "Silenciar sonido" : "Activar sonido"}
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={openSettings}
            className="focus-ring rounded-xl border border-white/[0.07] bg-white/[0.03] p-2.5 text-ivory/75 transition hover:border-gold/40 hover:text-gold-light"
            aria-label="Ajustes"
            title="Ajustes"
          >
            <SettingsIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-start gap-4 px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] [--bs:min(calc(100vw-1rem),calc(100dvh-19.5rem))] sm:px-4 sm:[--bs:min(calc(100vw-2rem),calc(100dvh-18rem))] lg:flex-row lg:items-start lg:justify-center lg:gap-6 lg:pt-2 lg:[--bs:min(calc(100dvh-7.5rem),calc(100vw-28rem))]">
        {/* Columna del tablero */}
        <section
          className={`flex max-w-full flex-col gap-2 ${
            evalBar ? "w-[max(17rem,calc(var(--bs)+1.75rem))] lg:w-[calc(var(--bs)+1.75rem)]" : "w-[max(17rem,var(--bs))] lg:w-[var(--bs)]"
          }`}
          aria-label="Tablero"
        >
          <div className="lg:hidden">{panelFor(topColor, true)}</div>
          <div className="flex items-stretch gap-2">
            {evalBar && <div className="py-[2.2%]">{evalBar}</div>}
            <div className="relative min-w-0 flex-1">
              {board}
              <AnimatePresence>
                {checkFlash > 0 && (
                  <motion.div
                    key={checkFlash}
                    className="pointer-events-none absolute inset-0 z-20 grid place-items-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 1.1, times: [0, 0.15, 0.6, 1] }}
                    onAnimationComplete={() => setCheckFlash(0)}
                  >
                    <motion.span
                      className="font-display text-[clamp(2rem,9vmin,5rem)] font-black tracking-[0.3em] text-transparent [-webkit-text-stroke:1px_rgba(255,220,200,0.6)]"
                      style={{
                        backgroundImage: "linear-gradient(180deg,#ffd7c9,#e5533d 60%,#7a1a10)",
                        WebkitBackgroundClip: "text",
                        backgroundClip: "text",
                        textShadow: "0 0 40px rgba(229,83,61,0.55)",
                      }}
                      initial={{ scale: 1.4, letterSpacing: "0.6em" }}
                      animate={{ scale: 1, letterSpacing: "0.3em" }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    >
                      JAQUE
                    </motion.span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <div className="lg:hidden">{panelFor(bottomColor, true)}</div>

          {/* Controles móviles */}
          <div className="space-y-2 lg:hidden">
            {engineProblem && <EngineError onRetry={opponent.retry} />}
            {reviewBanner}
            {resultBanner}
            {coach}
            <GameControls actions={actions} layout="row" />
            <MoveList moves={verbose} currentPly={shownPly} onSelectPly={(p) => setViewPly(p >= livePly ? null : p)} annotations={annotations} layout="horizontal" />
          </div>
        </section>

        {/* Panel lateral (escritorio) */}
        <aside className="hidden h-[var(--bs)] w-[22rem] shrink-0 flex-col gap-3 lg:flex" aria-label="Información de la partida">
          {panelFor(topColor, false)}
          {statusCard}
          {engineProblem && <EngineError onRetry={opponent.retry} />}
          {reviewBanner}
          {resultBanner}
          {coach}
          <MoveList moves={verbose} currentPly={shownPly} onSelectPly={(p) => setViewPly(p >= livePly ? null : p)} annotations={annotations} layout="vertical" />
          <GameControls actions={actions} layout="grid" />
          {panelFor(bottomColor, false)}
        </aside>
      </main>

      <GameOverModal
        open={modalOpen}
        result={game.result}
        perspective={perspective}
        winnerName={game.result?.winner ? (game.result.winner === "w" ? config.whiteName : config.blackName) : undefined}
        isExercise={!!exercise}
        moveCount={game.moves.length}
        onClose={() => setModalKey(null)}
        onRematch={() => {
          opponent.engineRef.current?.newGame();
          startNew(config);
        }}
        onMenu={() => router.push("/")}
        onRetry={exercise ? () => startNew(config) : undefined}
        onNextExercise={exercise ? nextExercise : undefined}
      />
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
      <NewGameDialog
        open={newGameOpen}
        onClose={() => setNewGameOpen(false)}
        initialMode={mode}
        onStart={(cfg) => {
          setNewGameOpen(false);
          startNew(cfg);
        }}
      />
      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={(g) => {
          setImportOpen(false);
          startNew({ ...config, startFen: g.startFen }, g.moves);
          toast("Partida importada", "success");
        }}
      />
    </div>
  );
}

function pgnHeaders(config: GameConfig): Record<string, string> {
  const d = new Date();
  const date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  return {
    Event: `REGNUM · ${getMode(config.mode).title}`,
    Site: "REGNUM (navegador)",
    Date: date,
    White: config.whiteName,
    Black: config.blackName,
  };
}

function EngineError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-ember/40 bg-ember/10 px-3 py-2.5 text-sm">
      <span className="flex items-center gap-2 text-ivory/85">
        <AlertTriangle className="h-4 w-4 shrink-0 text-ember" aria-hidden />
        No se pudo iniciar Stockfish.
      </span>
      <Button size="sm" variant="outline" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  );
}

function GameBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,#1a1a20_0%,#0b0b0d_55%,#060607_100%)]" />
      <div className="absolute top-[-20%] left-1/2 h-[60vh] w-[80vw] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.10),transparent_65%)] blur-2xl" />
      <div className="grain absolute inset-0" />
    </div>
  );
}
