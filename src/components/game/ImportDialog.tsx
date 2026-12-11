"use client";

import { useState } from "react";
import { Chess } from "chess.js";
import { Upload } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/controls";
import { isValidFen, uciOf } from "@/lib/chess/game";

export interface ImportedGame {
  startFen?: string;
  moves: string[];
}

export function parseImport(text: string): ImportedGame | { error: string } {
  const input = text.trim();
  if (!input) return { error: "Pega una posición FEN o una partida PGN." };
  if (isValidFen(input)) return { startFen: input, moves: [] };
  try {
    const c = new Chess();
    c.loadPgn(input);
    const headers = c.getHeaders();
    const startFen = headers.FEN && headers.SetUp !== "0" ? headers.FEN : undefined;
    const moves = c.history({ verbose: true }).map((m) => uciOf(m));
    if (moves.length === 0 && !startFen) return { error: "El PGN no contiene jugadas." };
    return { startFen, moves };
  } catch {
    return { error: "No se reconoce el texto: no es un FEN válido ni un PGN legal." };
  }
}

export function ImportDialog({
  open,
  onClose,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  onImport: (g: ImportedGame) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const r = parseImport(text);
    if ("error" in r) {
      setError(r.error);
      return;
    }
    setError(null);
    setText("");
    onImport(r);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Importar posición o partida"
      eyebrow="Partida libre"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="gold" icon={<Upload className="h-4 w-4" />} onClick={submit}>
            Importar
          </Button>
        </>
      }
    >
      <label htmlFor="import-text" className="text-sm text-ivory/70">
        Pega un FEN (una línea) o un PGN completo:
      </label>
      <textarea
        id="import-text"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
        rows={8}
        spellCheck={false}
        placeholder={'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1\n\no bien\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6'}
        className="focus-ring mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs text-ivory placeholder:text-ivory/25 focus:border-gold/50"
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-ember">
          {error}
        </p>
      )}
    </Modal>
  );
}
