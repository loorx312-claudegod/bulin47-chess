"use client";

import { useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/controls";
import { getMode, REASON_TEXT } from "@/lib/chess/config";
import type { HistoryEntry } from "@/lib/chess/types";
import { storage } from "@/lib/storage";

function resultLabel(e: HistoryEntry) {
  if (!e.result.winner) return "½-½";
  return e.result.winner === "w" ? "1-0" : "0-1";
}

export function HistoryDialog({
  open,
  onClose,
  onAnalyze,
}: {
  open: boolean;
  onClose: () => void;
  onAnalyze: (e: HistoryEntry) => void;
}) {
  return open ? <HistoryContent onClose={onClose} onAnalyze={onAnalyze} /> : <Modal open={false} onClose={onClose} title="">{null}</Modal>;
}

function HistoryContent({ onClose, onAnalyze }: { onClose: () => void; onAnalyze: (e: HistoryEntry) => void }) {
  const [entries, setEntries] = useState<HistoryEntry[]>(() => storage.loadHistory());
  return (
    <Modal
      open
      onClose={onClose}
      title="Partidas recientes"
      eyebrow="Historial local"
      size="md"
      footer={
        <>
          {entries.length > 0 && (
            <Button
              variant="ghost"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                storage.clearHistory();
                setEntries([]);
              }}
            >
              Borrar historial
            </Button>
          )}
          <Button variant="gold" onClick={onClose}>
            Cerrar
          </Button>
        </>
      }
    >
      {entries.length === 0 ? (
        <p className="py-10 text-center text-sm text-ivory/50">Aún no has terminado ninguna partida. ¡Tu leyenda empieza hoy!</p>
      ) : (
        <ul className="space-y-2">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
              <span className="w-12 shrink-0 text-center font-mono text-sm font-bold text-gold-light">{resultLabel(e)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-ivory">
                  {e.whiteName} <span className="text-ivory/40">vs</span> {e.blackName}
                </p>
                <p className="truncate text-[11px] text-ivory/45">
                  {getMode(e.mode).title} · {REASON_TEXT[e.result.reason]} · {Math.ceil(e.moves.length / 2)} jugadas ·{" "}
                  {new Date(e.finishedAt).toLocaleDateString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              <Button size="sm" variant="outline" icon={<Search className="h-3.5 w-3.5" />} onClick={() => onAnalyze(e)}>
                Analizar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
