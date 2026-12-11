"use client";

import { Check, RotateCcw } from "lucide-react";
import { useApp } from "@/components/providers/Providers";
import { Modal } from "@/components/ui/Modal";
import { Button, Divider, Segmented, Slider, Toggle } from "@/components/ui/controls";
import { BOARD_THEMES } from "@/lib/themes";
import type { AnimationSpeed } from "@/lib/settings";
import { ChessPiece } from "@/components/pieces/ChessPiece";

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, updateSettings, resetSettings, play, toast } = useApp();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ajustes"
      eyebrow="Preferencias"
      size="md"
      footer={
        <>
          <Button
            variant="ghost"
            icon={<RotateCcw className="h-4 w-4" />}
            onClick={() => {
              resetSettings();
              toast("Preferencias restablecidas", "info");
            }}
          >
            Restablecer
          </Button>
          <Button variant="gold" onClick={onClose}>
            Listo
          </Button>
        </>
      }
    >
      <section aria-labelledby="ajustes-tema">
        <h3 id="ajustes-tema" className="eyebrow mb-3">
          Tema del tablero
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {BOARD_THEMES.map((t) => {
            const selected = settings.boardTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={selected}
                onClick={() => updateSettings({ boardTheme: t.id })}
                className={`focus-ring group relative overflow-hidden rounded-2xl border p-2 text-left transition ${
                  selected ? "border-gold/70 bg-gold/10" : "border-white/[0.07] bg-white/[0.02] hover:border-gold/40"
                }`}
              >
                <div className="grid aspect-square grid-cols-4 overflow-hidden rounded-lg shadow-inner">
                  {Array.from({ length: 16 }, (_, i) => {
                    const light = (Math.floor(i / 4) + i) % 2 === 0;
                    return (
                      <div key={i} className="relative" style={{ background: light ? t.light : t.dark }}>
                        {i === 5 && <ChessPiece type="n" color="w" className="absolute inset-0 h-full w-full" />}
                        {i === 10 && <ChessPiece type="q" color="b" className="absolute inset-0 h-full w-full" />}
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs font-semibold text-ivory">{t.name}</p>
                <p className="text-[10px] text-ivory/45">{t.description}</p>
                {selected && (
                  <span className="absolute top-3 right-3 grid h-5 w-5 place-items-center rounded-full bg-gold text-coal">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <Divider />

      <section aria-labelledby="ajustes-sonido">
        <h3 id="ajustes-sonido" className="eyebrow mb-1">
          Sonido
        </h3>
        <Toggle
          label="Efectos de sonido"
          description="Movimientos, capturas, jaques y finales"
          checked={settings.soundEnabled}
          onChange={(v) => {
            updateSettings({ soundEnabled: v });
            if (v) window.setTimeout(() => play("select"), 30);
          }}
        />
        <Slider
          label="Volumen"
          value={settings.volume}
          onChange={(v) => updateSettings({ volume: v })}
          format={(v) => `${Math.round(v * 100)}%`}
        />
        <div className="flex justify-end">
          <Button size="sm" variant="ghost" onClick={() => play("move")} disabled={!settings.soundEnabled}>
            Probar sonido
          </Button>
        </div>
      </section>

      <Divider />

      <section aria-labelledby="ajustes-juego">
        <h3 id="ajustes-juego" className="eyebrow mb-1">
          Tablero y partida
        </h3>
        <Toggle
          label="Mostrar coordenadas"
          checked={settings.showCoordinates}
          onChange={(v) => updateSettings({ showCoordinates: v })}
        />
        <Toggle
          label="Mostrar movimientos legales"
          checked={settings.showLegalMoves}
          onChange={(v) => updateSettings({ showLegalMoves: v })}
        />
        <Toggle
          label="Resaltar última jugada"
          checked={settings.highlightLastMove}
          onChange={(v) => updateSettings({ highlightLastMove: v })}
        />
        <Toggle
          label="Coronar siempre en dama"
          description="Omite el selector de promoción"
          checked={settings.autoQueen}
          onChange={(v) => updateSettings({ autoQueen: v })}
        />
        <Toggle
          label="Girar tablero en duelo local"
          description="El tablero se orienta hacia el jugador con el turno"
          checked={settings.autoFlipLocal}
          onChange={(v) => updateSettings({ autoFlipLocal: v })}
        />
        <div className="py-2.5">
          <p className="mb-2 text-sm text-ivory">Animaciones</p>
          <Segmented<AnimationSpeed>
            ariaLabel="Velocidad de animación"
            value={settings.animationSpeed}
            onChange={(v) => updateSettings({ animationSpeed: v })}
            options={[
              { value: "suave", label: "Suaves" },
              { value: "rapida", label: "Rápidas" },
              { value: "ninguna", label: "Ninguna" },
            ]}
          />
          <p className="mt-2 text-xs text-ivory/45">
            Si tu sistema solicita reducir el movimiento, REGNUM lo respeta automáticamente.
          </p>
        </div>
      </section>

      <Divider />

      <section aria-labelledby="ajustes-perfil">
        <h3 id="ajustes-perfil" className="eyebrow mb-3">
          Perfil
        </h3>
        <label className="block text-sm text-ivory" htmlFor="player-name">
          Tu nombre
        </label>
        <input
          id="player-name"
          type="text"
          maxLength={24}
          value={settings.playerName}
          onChange={(e) => updateSettings({ playerName: e.target.value })}
          className="focus-ring mt-2 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-sm text-ivory placeholder:text-ivory/30 focus:border-gold/50"
          placeholder="Jugador"
        />
      </section>
    </Modal>
  );
}
