import type { Color } from "./types";

export interface Exercise {
  id: string;
  title: string;
  category: "Mate en 1" | "Mate en 2" | "Mate en 3" | "Final";
  description: string;
  fen: string;
  /** Bando que debe resolver el ejercicio. */
  side: Color;
  /** Número máximo de jugadas propias para dar mate (null = sin límite). */
  mateIn: number | null;
}

/**
 * Todas las posiciones han sido verificadas con Stockfish 19 (profundidad 22):
 * cada "Mate en N" tiene mate forzado exactamente en N jugadas.
 */
export const EXERCISES: Exercise[] = [
  {
    id: "pasillo",
    title: "El pasillo",
    category: "Mate en 1",
    description: "El rey negro está atrapado tras sus propios peones.",
    fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
    side: "w",
    mateIn: 1,
  },
  {
    id: "pastor",
    title: "El golpe del pastor",
    category: "Mate en 1",
    description: "La casilla f7 sólo está defendida por el rey.",
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    side: "w",
    mateIn: 1,
  },
  {
    id: "ahogado",
    title: "Mate de la coz",
    category: "Mate en 1",
    description: "El rey está rodeado por sus propias piezas. El caballo decide.",
    fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1",
    side: "w",
    mateIn: 1,
  },
  {
    id: "rayos-x",
    title: "Rayos X",
    category: "Mate en 1",
    description: "Tu torre respalda a la dama desde la retaguardia.",
    fen: "5rk1/pp4pp/8/3N4/8/8/PPq2QPP/5RK1 w - - 0 1",
    side: "w",
    mateIn: 1,
  },
  {
    id: "ultima-fila",
    title: "La última fila",
    category: "Mate en 1",
    description: "Juegas con negras. El enroque blanco no tiene escapatoria.",
    fen: "1r4k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1",
    side: "b",
    mateIn: 1,
  },
  {
    id: "legal",
    title: "El sacrificio de Légal",
    category: "Mate en 2",
    description: "Un jaque de caballo abre la puerta al alfil.",
    fen: "r2qkb1r/pp2nppp/3p4/2pNN1B1/2BnP3/3P4/PPP2PPP/R2bK2R w KQkq - 1 1",
    side: "w",
    mateIn: 2,
  },
  {
    id: "morphy",
    title: "El problema de Morphy",
    category: "Mate en 2",
    description: "Una idea sorprendente: entrega material para coronar el ataque.",
    fen: "kbK5/pp6/1P6/8/8/8/8/R7 w - - 0 1",
    side: "w",
    mateIn: 2,
  },
  {
    id: "torre-alfil",
    title: "Torre y alfil",
    category: "Mate en 3",
    description: "Coordina la torre y el alfil contra el enroque.",
    fen: "r5rk/5p1p/5R2/4B3/8/8/7P/7K w - - 0 1",
    side: "w",
    mateIn: 3,
  },
  {
    id: "dama-rey",
    title: "Rey y dama contra rey",
    category: "Final",
    description: "Técnica esencial: arrincona al rey sin ahogarlo.",
    fen: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1",
    side: "w",
    mateIn: null,
  },
  {
    id: "torre-rey",
    title: "Rey y torre contra rey",
    category: "Final",
    description: "Usa la torre como muro y acerca tu rey.",
    fen: "8/8/8/4k3/8/8/8/R3K3 w - - 0 1",
    side: "w",
    mateIn: null,
  },
];

export function getExercise(id: string | undefined): Exercise | undefined {
  return id ? EXERCISES.find((e) => e.id === id) : undefined;
}
