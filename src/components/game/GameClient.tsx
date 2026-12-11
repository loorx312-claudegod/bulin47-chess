"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Swords } from "lucide-react";
import { useIsClient } from "@/components/providers/Providers";
import { Button } from "@/components/ui/controls";
import { LogoMark } from "@/components/brand/Logo";
import { replay } from "@/lib/chess/game";
import type { SavedGame } from "@/lib/chess/types";
import { storage } from "@/lib/storage";
import { createGame, startFenOf } from "./gameState";
import { GameScreen } from "./GameScreen";
import { NewGameDialog } from "./NewGameDialog";

function loadValidGame(): SavedGame | null {
  const g = storage.loadGame();
  if (!g) return null;
  return replay(startFenOf(g.config), g.moves) ? g : null;
}

export function GameClient() {
  const isClient = useIsClient();
  if (!isClient) return <LoadingScreen />;
  return <GameLoader />;
}

function GameLoader() {
  const [game, setGame] = useState<SavedGame | null>(() => loadValidGame());
  const [dialogOpen, setDialogOpen] = useState(true);

  if (!game) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
        <LogoMark className="h-16 w-16" />
        <div>
          <h1 className="font-display text-2xl font-bold tracking-widest text-ivory">No hay ninguna partida en curso</h1>
          <p className="mt-2 text-sm text-ivory/55">Elige un modo de juego para empezar.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="gold" icon={<Swords className="h-4 w-4" />} onClick={() => setDialogOpen(true)}>
            Nueva partida
          </Button>
          <Link href="/" className="focus-ring inline-flex h-11 items-center rounded-xl px-5 text-sm text-ivory/75 hover:text-ivory">
            Volver al inicio
          </Link>
        </div>
        <NewGameDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onStart={(cfg) => {
            const g = createGame(cfg);
            storage.saveGame(g);
            setGame(g);
          }}
        />
      </div>
    );
  }

  return <GameScreen key={game.id} initialGame={game} onReplace={setGame} />;
}

function LoadingScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true" aria-live="polite">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="flex flex-col items-center gap-4"
      >
        <LogoMark className="h-14 w-14" />
        <span className="eyebrow">Preparando el tablero…</span>
      </motion.div>
    </div>
  );
}
