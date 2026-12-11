/**
 * Reproductor de efectos de sonido locales (archivos en /public/sounds).
 * Usa Web Audio API para baja latencia, con HTMLAudio como alternativa.
 */

export type SoundName =
  | "move"
  | "capture"
  | "check"
  | "select"
  | "illegal"
  | "victory"
  | "defeat"
  | "draw"
  | "start"
  | "lowtime";

const SOUND_NAMES: SoundName[] = [
  "move",
  "capture",
  "check",
  "select",
  "illegal",
  "victory",
  "defeat",
  "draw",
  "start",
  "lowtime",
];

type AudioContextCtor = typeof AudioContext;

class SoundManager {
  private ctx: AudioContext | null = null;
  private buffers = new Map<SoundName, AudioBuffer>();
  private loading: Promise<void> | null = null;
  private unlocked = false;
  enabled = true;
  volume = 0.7;

  private getCtor(): AudioContextCtor | null {
    if (typeof window === "undefined") return null;
    const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
    return w.AudioContext ?? w.webkitAudioContext ?? null;
  }

  /** Debe llamarse tras una interacción del usuario (política de autoplay). */
  unlock() {
    if (this.unlocked) return;
    const Ctor = this.getCtor();
    if (!Ctor) return;
    try {
      if (!this.ctx) this.ctx = new Ctor();
      void this.ctx.resume();
      this.unlocked = true;
      void this.preload();
    } catch {
      /* el audio es opcional */
    }
  }

  preload(): Promise<void> {
    if (this.loading) return this.loading;
    const ctx = this.ctx;
    if (!ctx) return Promise.resolve();
    this.loading = Promise.all(
      SOUND_NAMES.map(async (name) => {
        try {
          const res = await fetch(`/sounds/${name}.mp3`);
          if (!res.ok) return;
          const data = await res.arrayBuffer();
          const buffer = await ctx.decodeAudioData(data);
          this.buffers.set(name, buffer);
        } catch {
          /* ignorar: se usará HTMLAudio */
        }
      }),
    ).then(() => undefined);
    return this.loading;
  }

  play(name: SoundName, gain = 1) {
    if (!this.enabled || this.volume <= 0 || typeof window === "undefined") return;
    const vol = Math.max(0, Math.min(1, this.volume * gain));
    const buffer = this.buffers.get(name);
    if (this.ctx && buffer) {
      try {
        if (this.ctx.state === "suspended") void this.ctx.resume();
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const g = this.ctx.createGain();
        g.gain.value = vol;
        src.connect(g).connect(this.ctx.destination);
        src.start();
        return;
      } catch {
        /* continuar con la alternativa */
      }
    }
    try {
      const a = new Audio(`/sounds/${name}.mp3`);
      a.volume = vol;
      void a.play().catch(() => undefined);
    } catch {
      /* sin audio disponible */
    }
  }
}

export const sounds = new SoundManager();
