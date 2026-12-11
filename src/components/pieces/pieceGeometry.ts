/**
 * Geometría original de las piezas REGNUM.
 *
 * Las piezas se modelan como objetos "torneados" (como las piezas Staunton reales):
 * cada parte se describe mediante un perfil [y, semiancho] que se refleja sobre el
 * eje central (x = 50) para generar una silueta simétrica con tapas elípticas,
 * lo que produce un efecto tridimensional al combinarse con degradados cilíndricos.
 */

export type ProfilePoint = readonly [y: number, halfWidth: number];

export type PartFill = "body" | "gold" | "sphere" | "detail" | "goldStroke";

export type PiecePart =
  | { kind: "lathe"; points: readonly ProfilePoint[]; fill: PartFill; top?: number; bottom?: number }
  | { kind: "path"; d: string; fill: PartFill; strokeWidth?: number }
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number; fill: PartFill }
  | { kind: "circle"; cx: number; cy: number; r: number; fill: PartFill }
  | { kind: "rect"; x: number; y: number; w: number; h: number; r?: number; fill: PartFill };

const CX = 50;

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

/** Convierte una lista de puntos en curvas Bézier suaves (Catmull-Rom). */
function smoothThrough(pts: ReadonlyArray<readonly [number, number]>): string {
  let d = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return d;
}

/**
 * Genera el contorno de un sólido de revolución a partir de su perfil.
 * `top` y `bottom` controlan la curvatura (perspectiva) de las tapas elípticas.
 */
export function lathePath(points: readonly ProfilePoint[], top = 0.22, bottom = 0.22): string {
  const left = points.map(([y, h]) => [CX - h, y] as const);
  const right = [...points].reverse().map(([y, h]) => [CX + h, y] as const);
  const [y0, h0] = points[0];
  const [yn, hn] = points[points.length - 1];
  let d = `M ${fmt(CX - h0)} ${fmt(y0)}`;
  d += smoothThrough(left);
  d += ` A ${fmt(hn)} ${fmt(Math.max(0.01, hn * bottom))} 0 0 0 ${fmt(CX + hn)} ${fmt(yn)}`;
  d += smoothThrough(right);
  d += ` A ${fmt(h0)} ${fmt(Math.max(0.01, h0 * top))} 0 0 0 ${fmt(CX - h0)} ${fmt(y0)} Z`;
  return d;
}

/* ------------------------------------------------------------------ */
/* Partes compartidas                                                  */
/* ------------------------------------------------------------------ */

const BASE: PiecePart[] = [
  {
    kind: "lathe",
    points: [
      [78.5, 20.5],
      [81.5, 23],
      [85, 25.5],
      [88.5, 26.5],
      [91, 26.5],
    ],
    fill: "body",
    top: 0.2,
    bottom: 0.16,
  },
  { kind: "ellipse", cx: 50, cy: 78.6, rx: 19.2, ry: 3.4, fill: "gold" },
];

/* ------------------------------------------------------------------ */
/* Piezas                                                              */
/* ------------------------------------------------------------------ */

const PAWN: PiecePart[] = [
  ...BASE,
  {
    kind: "lathe",
    points: [
      [40, 6.6],
      [48, 7.6],
      [56, 9.6],
      [64, 12.4],
      [71, 15.6],
      [78, 18.2],
    ],
    fill: "body",
    top: 0.3,
    bottom: 0.18,
  },
  { kind: "ellipse", cx: 50, cy: 39.5, rx: 11.6, ry: 3.4, fill: "body" },
  { kind: "ellipse", cx: 50, cy: 36.6, rx: 7.4, ry: 1.9, fill: "gold" },
  { kind: "circle", cx: 50, cy: 25.5, r: 11.6, fill: "sphere" },
];

const ROOK: PiecePart[] = [
  ...BASE,
  {
    kind: "lathe",
    points: [
      [31, 14.6],
      [40, 13.6],
      [50, 13.8],
      [60, 15.2],
      [69, 17.4],
      [78, 19.6],
    ],
    fill: "body",
    top: 0.2,
    bottom: 0.17,
  },
  { kind: "rect", x: 47.4, y: 43, w: 5.2, h: 11, r: 2.6, fill: "detail" },
  { kind: "ellipse", cx: 50, cy: 30.5, rx: 18.4, ry: 3.4, fill: "gold" },
  {
    kind: "path",
    d: "M 31.5 30 L 31.5 11.5 L 39.8 11.5 L 39.8 16.8 L 45.6 16.8 L 45.6 11.5 L 54.4 11.5 L 54.4 16.8 L 60.2 16.8 L 60.2 11.5 L 68.5 11.5 L 68.5 30 A 18.5 3.6 0 0 1 31.5 30 Z",
    fill: "body",
  },
  { kind: "rect", x: 31.5, y: 11.5, w: 8.3, h: 1.6, r: 0.6, fill: "gold" },
  { kind: "rect", x: 45.6, y: 11.5, w: 8.8, h: 1.6, r: 0.6, fill: "gold" },
  { kind: "rect", x: 60.2, y: 11.5, w: 8.3, h: 1.6, r: 0.6, fill: "gold" },
];

const KNIGHT: PiecePart[] = [
  ...BASE,
  {
    kind: "lathe",
    points: [
      [67, 15.5],
      [72, 17],
      [78, 19.4],
    ],
    fill: "body",
    top: 0.24,
    bottom: 0.17,
  },
  { kind: "ellipse", cx: 50, cy: 67.4, rx: 15.8, ry: 2.6, fill: "gold" },
  {
    kind: "path",
    d: "M 64.5 69 C 68.5 57 71.5 45 68.2 34.5 C 65.8 26.5 60.6 19.6 54.6 16.4 L 55.4 7.4 L 49.2 13.9 C 40.4 15 33.2 20.6 29.2 28.6 C 26.4 34.4 23.4 39.4 24.3 44.2 C 25.3 48.8 30.2 51 34.4 48.8 C 38 47 41.6 45.8 44.6 44.4 C 44.2 51.6 38.4 57.4 35.6 63.4 L 34.6 69 A 15 2.6 0 0 0 64.5 69 Z",
    fill: "body",
  },
  {
    kind: "path",
    d: "M 62 64.5 C 65.4 55 68 45.5 65.4 36.2 C 63.6 29 59.4 23.2 54.4 20",
    fill: "goldStroke",
    strokeWidth: 2.6,
  },
  {
    kind: "path",
    d: "M 58.6 58 L 62.6 57 M 60.2 50 L 64.6 49.4 M 60.6 42 L 65 42 M 59.4 34.6 L 63.6 33.2 M 56.8 28 L 60.4 25.6",
    fill: "goldStroke",
    strokeWidth: 1.4,
  },
  { kind: "ellipse", cx: 41.6, cy: 27.2, rx: 2.5, ry: 1.7, fill: "gold" },
  { kind: "circle", cx: 28.4, cy: 41.4, r: 1.4, fill: "detail" },
  {
    kind: "path",
    d: "M 37.6 21.6 C 42 19.6 46.6 19.4 50.4 20.6",
    fill: "goldStroke",
    strokeWidth: 1.2,
  },
];

const BISHOP: PiecePart[] = [
  ...BASE,
  {
    kind: "lathe",
    points: [
      [43, 7],
      [50, 8.4],
      [58, 10.8],
      [65, 14],
      [71.5, 16.8],
      [78, 19],
    ],
    fill: "body",
    top: 0.3,
    bottom: 0.18,
  },
  { kind: "ellipse", cx: 50, cy: 42.2, rx: 12.2, ry: 3.3, fill: "gold" },
  { kind: "ellipse", cx: 50, cy: 38.8, rx: 9.4, ry: 2.5, fill: "body" },
  {
    kind: "path",
    d: "M 50 12.4 C 59.8 17.2 62.8 28.4 57.6 37.2 A 7.6 2.2 0 0 1 42.4 37.2 C 37.2 28.4 40.2 17.2 50 12.4 Z",
    fill: "body",
  },
  {
    kind: "path",
    d: "M 54.4 20.2 L 45.4 30.6",
    fill: "goldStroke",
    strokeWidth: 2.4,
  },
  { kind: "circle", cx: 50, cy: 9.6, r: 3.9, fill: "gold" },
];

const QUEEN: PiecePart[] = [
  ...BASE,
  {
    kind: "lathe",
    points: [
      [36, 8.6],
      [44, 9.2],
      [53, 11],
      [62, 14.4],
      [70, 17.4],
      [78, 19.6],
    ],
    fill: "body",
    top: 0.3,
    bottom: 0.17,
  },
  { kind: "ellipse", cx: 50, cy: 34.4, rx: 14.4, ry: 3.4, fill: "gold" },
  {
    kind: "path",
    d: "M 36.6 33.6 L 31.4 17.6 L 39.8 25.4 L 41.6 12.6 L 46.4 22.6 L 50 8.4 L 53.6 22.6 L 58.4 12.6 L 60.2 25.4 L 68.6 17.6 L 63.4 33.6 A 13.4 3 0 0 1 36.6 33.6 Z",
    fill: "body",
  },
  { kind: "circle", cx: 31.2, cy: 16.6, r: 2.6, fill: "gold" },
  { kind: "circle", cx: 41.6, cy: 11.4, r: 2.6, fill: "gold" },
  { kind: "circle", cx: 58.4, cy: 11.4, r: 2.6, fill: "gold" },
  { kind: "circle", cx: 68.8, cy: 16.6, r: 2.6, fill: "gold" },
  { kind: "circle", cx: 50, cy: 6.4, r: 3.4, fill: "gold" },
  { kind: "ellipse", cx: 50, cy: 29.4, rx: 11.4, ry: 1.5, fill: "gold" },
];

const KING: PiecePart[] = [
  ...BASE,
  {
    kind: "lathe",
    points: [
      [37.5, 9],
      [45, 9.6],
      [54, 11.6],
      [62, 14.6],
      [70, 17.6],
      [78, 19.8],
    ],
    fill: "body",
    top: 0.3,
    bottom: 0.17,
  },
  { kind: "ellipse", cx: 50, cy: 37, rx: 13.4, ry: 3.3, fill: "gold" },
  {
    kind: "lathe",
    points: [
      [19.5, 13.6],
      [23, 13.4],
      [28, 11.8],
      [32.5, 10.2],
      [36, 9.8],
    ],
    fill: "body",
    top: 0.28,
    bottom: 0.25,
  },
  { kind: "ellipse", cx: 50, cy: 19.6, rx: 13.6, ry: 3.6, fill: "body" },
  { kind: "ellipse", cx: 50, cy: 23.2, rx: 13.5, ry: 1.3, fill: "gold" },
  { kind: "rect", x: 47.6, y: 1.8, w: 4.8, h: 16.6, r: 1.2, fill: "gold" },
  { kind: "rect", x: 42.6, y: 6, w: 14.8, h: 4.6, r: 1.2, fill: "gold" },
];

export const PIECE_PARTS = {
  p: PAWN,
  r: ROOK,
  n: KNIGHT,
  b: BISHOP,
  q: QUEEN,
  k: KING,
} as const;

export type PieceType = keyof typeof PIECE_PARTS;
