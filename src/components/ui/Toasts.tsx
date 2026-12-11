"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Info, TriangleAlert, Crown } from "lucide-react";

export type ToastTone = "info" | "success" | "warning" | "royal";

export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  royal: Crown,
} as const;

const TONE_CLASS: Record<ToastTone, string> = {
  info: "text-ivory",
  success: "text-jade",
  warning: "text-ember",
  royal: "text-gold-light",
};

export function ToastViewport({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3 sm:top-5"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = ICONS[t.tone];
          return (
            <motion.button
              key={t.id}
              type="button"
              layout
              initial={{ opacity: 0, y: -16, scale: 0.96, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, scale: 0.97, filter: "blur(4px)" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => onDismiss(t.id)}
              className="panel pointer-events-auto flex max-w-[92vw] items-center gap-3 px-4 py-2.5 text-sm shadow-2xl"
            >
              <Icon className={`h-4 w-4 shrink-0 ${TONE_CLASS[t.tone]}`} aria-hidden />
              <span className="text-ivory/90">{t.message}</span>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
