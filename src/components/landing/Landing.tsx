"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { Brain, Cpu, GraduationCap, History, Play, Settings, ShieldCheck, Sparkles, Users, Volume2, VolumeX, WifiOff, Zap } from "lucide-react";
import { useApp, useIsClient } from "@/components/providers/Providers";
import { Button } from "@/components/ui/controls";
import { ChessPiece } from "@/components/pieces/ChessPiece";
import { LogoMark } from "@/components/brand/Logo";
import { NewGameDialog } from "@/components/game/NewGameDialog";
import { createGame, startFenOf } from "@/components/game/gameState";
import { MODES, getMode } from "@/lib/chess/config";
import { replay } from "@/lib/chess/game";
import type { GameConfig, GameMode, HistoryEntry, SavedGame } from "@/lib/chess/types";
import { storage } from "@/lib/storage";
import { AmbientBackground } from "./AmbientBackground";
import { HistoryDialog } from "./HistoryDialog";

const MODE_ICONS: Record<GameMode, typeof Cpu> = { cpu: Cpu, pvp: Users, training: GraduationCap, free: Brain };

const ease = [0.16, 1, 0.3, 1] as const;

export function Landing() {
  const router = useRouter();
  const { settings, updateSettings, openSettings, play } = useApp();
  const isClient = useIsClient();
  const [dialogMode, setDialogMode] = useState<GameMode | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Parallax sutil con el puntero
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 40, damping: 18 });
  const sy = useSpring(my, { stiffness: 40, damping: 18 });
  const leftX = useTransform(sx, (v) => v * -18);
  const leftY = useTransform(sy, (v) => v * -12);
  const rightX = useTransform(sx, (v) => v * 22);
  const rightY = useTransform(sy, (v) => v * 14);

  const startGame = (config: GameConfig, moves: string[] = []) => {
    const g = createGame(config, moves);
    storage.saveGame(g);
    play("start", 0.8);
    router.push("/partida");
  };

  const analyze = (e: HistoryEntry) => {
    setHistoryOpen(false);
    startGame(
      { mode: "free", difficulty: "normal", timeControl: "none", playerColor: "w", whiteName: e.whiteName, blackName: e.blackName, startFen: e.startFen },
      e.moves,
    );
  };

  return (
    <div
      className="relative min-h-dvh overflow-hidden"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        mx.set(e.clientX / window.innerWidth - 0.5);
        my.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <AmbientBackground />

      {/* Barra superior */}
      <motion.header
        className="relative z-10 flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 1.2, ease }}
      >
        <span className="eyebrow hidden sm:inline">Edición Obsidiana</span>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="focus-ring flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm text-ivory/75 backdrop-blur transition hover:border-gold/40 hover:text-gold-light"
          >
            <History className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Historial</span>
            <span className="sr-only sm:hidden">Historial</span>
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            className="focus-ring rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 text-ivory/75 backdrop-blur transition hover:border-gold/40 hover:text-gold-light"
            aria-label={settings.soundEnabled ? "Silenciar sonido" : "Activar sonido"}
            title={settings.soundEnabled ? "Silenciar sonido" : "Activar sonido"}
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={openSettings}
            className="focus-ring flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-sm text-ivory/75 backdrop-blur transition hover:border-gold/40 hover:text-gold-light"
          >
            <Settings className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Ajustes</span>
            <span className="sr-only sm:hidden">Ajustes</span>
          </button>
        </div>
      </motion.header>

      {/* Piezas decorativas */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute top-[18%] left-[-10%] hidden h-[50vh] w-[50vh] md:block lg:left-[-2%] xl:left-[3%]"
        style={{ x: leftX, y: leftY }}
        initial={{ opacity: 0, x: -80, rotate: -8 }}
        animate={{ opacity: 1, x: 0, rotate: -6 }}
        transition={{ duration: 1.6, delay: 0.5, ease }}
      >
        <div className="h-full w-full animate-float-slow drop-shadow-[0_40px_60px_rgba(0,0,0,0.9)]">
          <ChessPiece type="k" color="w" className="h-full w-full opacity-90" title="" />
        </div>
      </motion.div>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute top-[26%] right-[-10%] hidden h-[46vh] w-[46vh] md:block lg:right-[-2%] xl:right-[3%]"
        style={{ x: rightX, y: rightY }}
        initial={{ opacity: 0, x: 80, rotate: 8 }}
        animate={{ opacity: 1, x: 0, rotate: 7 }}
        transition={{ duration: 1.6, delay: 0.7, ease }}
      >
        <div className="h-full w-full animate-float-slow drop-shadow-[0_40px_60px_rgba(0,0,0,0.9)] [animation-delay:-4s]">
          <ChessPiece type="q" color="b" className="h-full w-full" title="" />
        </div>
      </motion.div>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute right-[18%] bottom-[6%] hidden h-[22vh] w-[22vh] lg:block"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 0.55, y: 0 }}
        transition={{ duration: 1.4, delay: 1, ease }}
      >
        <div className="h-full w-full animate-float-slow blur-[1.5px] [animation-delay:-2s]">
          <ChessPiece type="n" color="b" className="h-full w-full" title="" />
        </div>
      </motion.div>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute bottom-[10%] left-[20%] hidden h-[16vh] w-[16vh] lg:block"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 0.45, y: 0 }}
        transition={{ duration: 1.4, delay: 1.1, ease }}
      >
        <div className="h-full w-full animate-float-slow blur-[2px] [animation-delay:-6s]">
          <ChessPiece type="r" color="w" className="h-full w-full" title="" />
        </div>
      </motion.div>

      {/* Héroe */}
      <main className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-5 pt-10 pb-16 text-center sm:pt-14">
        <motion.div
          initial={{ opacity: 0, scale: 0.6, rotate: -20, filter: "blur(12px)" }}
          animate={{ opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}
          transition={{ duration: 1.3, ease }}
          className="relative"
        >
          <div className="absolute inset-[-40%] rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.35),transparent_65%)] blur-xl" aria-hidden />
          <LogoMark className="relative h-20 w-20 drop-shadow-[0_0_30px_rgba(212,175,55,0.5)] sm:h-24 sm:w-24" />
        </motion.div>

        <motion.h1
          className="relative mt-6 font-display text-[clamp(3rem,13vw,7.5rem)] leading-none font-black uppercase"
          initial={{ opacity: 0, letterSpacing: "0.6em", filter: "blur(16px)" }}
          animate={{ opacity: 1, letterSpacing: "0.16em", filter: "blur(0px)" }}
          transition={{ duration: 1.6, delay: 0.25, ease }}
        >
          <span className="gold-text relative inline-block pl-[0.16em]">
            Regnum
          </span>
        </motion.h1>

        <motion.div
          className="mt-4 flex items-center gap-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.9 }}
        >
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold/70 sm:w-16" />
          <p className="font-display text-xs tracking-[0.3em] whitespace-nowrap text-gold-light/90 uppercase sm:text-base sm:tracking-[0.42em]">Ajedrez de Leyenda</p>
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold/70 sm:w-16" />
        </motion.div>

        <motion.p
          className="mt-6 max-w-xl text-[15px] leading-relaxed text-ivory/60"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.05, ease }}
        >
          Piezas de marfil y obsidiana talladas en oro, un tablero digno de reyes y Stockfish 19 latiendo dentro de tu navegador.
        </motion.p>

        <motion.div
          className="mt-9 flex flex-col items-center gap-3 sm:flex-row"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.25, ease }}
        >
          <Button
            variant="gold"
            size="lg"
            icon={<Play className="h-5 w-5 fill-current" />}
            onClick={() => setDialogMode("cpu")}
            className="min-w-[14rem] font-display tracking-[0.3em]"
          >
            JUGAR
          </Button>
          {isClient && <ContinueButton onContinue={() => router.push("/partida")} />}
        </motion.div>

        {/* Modos */}
        <section aria-labelledby="modos" className="mt-16 w-full">
          <motion.h2
            id="modos"
            className="eyebrow mb-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
          >
            Modos de juego
          </motion.h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MODES.map((m, i) => {
              const Icon = MODE_ICONS[m.id];
              return (
                <motion.button
                  key={m.id}
                  type="button"
                  onClick={() => setDialogMode(m.id)}
                  className="panel focus-ring group flex flex-col items-start justify-start overflow-hidden p-5 text-left"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 1.55 + i * 0.1, ease }}
                  whileHover={{ y: -6 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.25),transparent_65%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  />
                  <span className="grid h-11 w-11 place-items-center rounded-xl border border-gold/30 bg-gold/[0.08] text-gold-light transition group-hover:border-gold/60 group-hover:shadow-[0_0_24px_-4px_rgba(212,175,55,0.7)]">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="mt-4 block font-display text-[15px] font-bold tracking-wider text-ivory">{m.title}</span>
                  <span className="mt-0.5 block text-[11px] font-semibold tracking-widest text-gold-light/70 uppercase">{m.subtitle}</span>
                  <span className="mt-2 block text-[13px] leading-snug text-ivory/50">{m.description}</span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Características */}
        <motion.ul
          className="mt-12 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs text-ivory/45"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.1, duration: 1 }}
        >
          {[
            { icon: Zap, text: "Stockfish 19 en Web Worker" },
            { icon: WifiOff, text: "Funciona sin servidor" },
            { icon: ShieldCheck, text: "Reglas oficiales completas" },
            { icon: Sparkles, text: "Guardado automático" },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2">
              <Icon className="h-3.5 w-3.5 text-gold/70" aria-hidden />
              {text}
            </li>
          ))}
        </motion.ul>
      </main>

      <footer className="relative z-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-[11px] text-ivory/30">
        REGNUM · Piezas y sonidos originales · Motor Stockfish (GPLv3)
      </footer>

      <NewGameDialog
        open={dialogMode !== null}
        initialMode={dialogMode ?? "cpu"}
        onClose={() => setDialogMode(null)}
        onStart={(cfg) => {
          setDialogMode(null);
          startGame(cfg);
        }}
      />
      <HistoryDialog open={historyOpen} onClose={() => setHistoryOpen(false)} onAnalyze={analyze} />
    </div>
  );
}

function ContinueButton({ onContinue }: { onContinue: () => void }) {
  const [saved] = useState<SavedGame | null>(() => {
    const g = storage.loadGame();
    if (!g || g.result || g.moves.length === 0) return null;
    return replay(startFenOf(g.config), g.moves) ? g : null;
  });
  if (!saved) return null;
  return (
    <Button variant="outline" size="lg" onClick={onContinue} className="min-w-[14rem]">
      <span className="flex flex-col items-start leading-tight">
        <span className="text-sm font-semibold">Continuar partida</span>
        <span className="text-[11px] text-ivory/50">
          {getMode(saved.config.mode).title} · {Math.ceil(saved.moves.length / 2)} jugadas
        </span>
      </span>
    </Button>
  );
}
