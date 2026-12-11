"use client";

import { useEffect, useRef, useState } from "react";
import { StockfishEngine, type EngineStatus } from "@/lib/engine/stockfish";

/** Crea (y destruye al desmontar) una instancia de Stockfish en un Web Worker. */
export function useStockfish(enabled: boolean) {
  const engineRef = useRef<StockfishEngine | null>(null);
  const [status, setStatus] = useState<EngineStatus>("idle");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const engine = new StockfishEngine();
    engine.onStatus = setStatus;
    engineRef.current = engine;
    engine.init().catch(() => undefined);
    return () => {
      engine.terminate();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, [enabled, attempt]);

  return {
    engineRef,
    status: enabled ? status : ("idle" as EngineStatus),
    retry: () => setAttempt((a) => a + 1),
  };
}
