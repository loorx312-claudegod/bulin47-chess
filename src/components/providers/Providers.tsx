"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { MotionConfig } from "motion/react";
import { settingsStore } from "@/lib/settingsStore";
import type { Settings } from "@/lib/settings";
import { sounds, type SoundName } from "@/lib/sound";
import { ToastViewport, type Toast, type ToastTone } from "@/components/ui/Toasts";
import { SettingsDialog } from "@/components/settings/SettingsDialog";

interface AppContextValue {
  settings: Settings;
  updateSettings: (p: Partial<Settings>) => void;
  resetSettings: () => void;
  openSettings: () => void;
  toast: (message: string, tone?: ToastTone) => void;
  play: (name: SoundName, gain?: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp debe usarse dentro de <Providers>");
  return ctx;
}

const noopSubscribe = () => () => {};

/** Devuelve true sólo en el cliente (sin desajustes de hidratación). */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.getSnapshot, settingsStore.getServerSnapshot);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastSeq = useRef(0);

  useEffect(() => {
    sounds.enabled = settings.soundEnabled;
    sounds.volume = settings.volume;
  }, [settings.soundEnabled, settings.volume]);

  useEffect(() => {
    const unlock = () => sounds.unlock();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = ++toastSeq.current;
      setToasts((t) => [...t.slice(-3), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), 2800);
    },
    [dismiss],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings: settingsStore.update,
      resetSettings: settingsStore.reset,
      openSettings: () => setSettingsOpen(true),
      toast,
      play: (name, gain) => sounds.play(name, gain),
    }),
    [settings, toast],
  );

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider value={value}>
        {children}
        <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <ToastViewport toasts={toasts} onDismiss={dismiss} />
      </AppContext.Provider>
    </MotionConfig>
  );
}
