export type BoardThemeId = "obsidiana" | "marfil" | "bronce" | "zafiro";

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  description: string;
  light: string;
  dark: string;
  /** Color del texto de coordenadas sobre casillas claras / oscuras. */
  coordOnLight: string;
  coordOnDark: string;
  /** Intensidad de la textura de vetas. */
  grain: number;
  frame: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: "obsidiana",
    name: "Obsidiana Real",
    description: "Antracita y marfil envejecido",
    light: "linear-gradient(135deg, #d9cfb8 0%, #c9bea4 55%, #bdb196 100%)",
    dark: "linear-gradient(135deg, #3b3c43 0%, #2c2d33 55%, #232429 100%)",
    coordOnLight: "#3b3c43",
    coordOnDark: "#d9cfb8",
    grain: 0.22,
    frame: "linear-gradient(145deg, #2a2a2f, #121215 60%, #1c1c21)",
  },
  {
    id: "marfil",
    name: "Mármol Marfil",
    description: "Mármol blanco y gris carrara",
    light: "linear-gradient(135deg, #f1ece0 0%, #e4ddcd 60%, #d9d1bf 100%)",
    dark: "linear-gradient(135deg, #8c8d93 0%, #75767d 55%, #66676e 100%)",
    coordOnLight: "#66676e",
    coordOnDark: "#f1ece0",
    grain: 0.32,
    frame: "linear-gradient(145deg, #34343a, #16161a 60%, #26262c)",
  },
  {
    id: "bronce",
    name: "Bronce Antiguo",
    description: "Nogal oscuro y latón cálido",
    light: "linear-gradient(135deg, #d8b98a 0%, #c9a774 55%, #b9945f 100%)",
    dark: "linear-gradient(135deg, #5a3d29 0%, #4a3020 55%, #3c2618 100%)",
    coordOnLight: "#4a3020",
    coordOnDark: "#d8b98a",
    grain: 0.3,
    frame: "linear-gradient(145deg, #2b1e15, #120c08 60%, #22170f)",
  },
  {
    id: "zafiro",
    name: "Zafiro Nocturno",
    description: "Pizarra azulada y plata",
    light: "linear-gradient(135deg, #c9d0d9 0%, #b5bdc8 55%, #a6afbb 100%)",
    dark: "linear-gradient(135deg, #2c3646 0%, #232b38 55%, #1b222d 100%)",
    coordOnLight: "#2c3646",
    coordOnDark: "#c9d0d9",
    grain: 0.24,
    frame: "linear-gradient(145deg, #222833, #0e1117 60%, #1a1f28)",
  },
];

export function getBoardTheme(id: BoardThemeId): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}
