import { memo } from "react";
import { lathePath, PIECE_PARTS, type PartFill, type PiecePart, type PieceType } from "./pieceGeometry";

export type PieceColor = "w" | "b";

interface Palette {
  body: string;
  sphere: string;
  stroke: string;
  detail: string;
  gold: string;
  goldStroke: string;
}

const PALETTES: Record<PieceColor, Palette> = {
  w: {
    body: "url(#rg-ivory)",
    sphere: "url(#rg-ivory-sphere)",
    stroke: "#5c5341",
    detail: "#6b624f",
    gold: "url(#rg-gold)",
    goldStroke: "#b8913a",
  },
  b: {
    body: "url(#rg-obsidian)",
    sphere: "url(#rg-obsidian-sphere)",
    stroke: "#000000",
    detail: "#c9a24a",
    gold: "url(#rg-gold)",
    goldStroke: "#d9b45c",
  },
};

function fillFor(fill: PartFill, p: Palette): string {
  switch (fill) {
    case "body":
      return p.body;
    case "sphere":
      return p.sphere;
    case "gold":
      return p.gold;
    case "detail":
      return p.detail;
    case "goldStroke":
      return "none";
  }
}

function renderPart(part: PiecePart, i: number, p: Palette) {
  const isBody = part.fill === "body" || part.fill === "sphere";
  const stroke =
    part.fill === "goldStroke" ? p.goldStroke : part.fill === "gold" ? "#5a3f10" : part.fill === "detail" ? "none" : p.stroke;
  const strokeWidth =
    part.kind === "path" && part.fill === "goldStroke" ? (part.strokeWidth ?? 2) : part.fill === "gold" ? 0.6 : 1.1;
  const common = {
    fill: fillFor(part.fill, p),
    stroke,
    strokeWidth,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };

  let shape: React.ReactElement;
  let sheen: React.ReactElement | null = null;
  switch (part.kind) {
    case "lathe": {
      const d = lathePath(part.points, part.top, part.bottom);
      shape = <path d={d} {...common} />;
      if (isBody) sheen = <path d={d} fill="url(#rg-sheen)" stroke="none" />;
      break;
    }
    case "path":
      shape = <path d={part.d} {...common} />;
      if (isBody) sheen = <path d={part.d} fill="url(#rg-sheen)" stroke="none" />;
      break;
    case "ellipse":
      shape = <ellipse cx={part.cx} cy={part.cy} rx={part.rx} ry={part.ry} {...common} />;
      if (isBody) sheen = <ellipse cx={part.cx} cy={part.cy} rx={part.rx} ry={part.ry} fill="url(#rg-sheen)" />;
      break;
    case "circle":
      shape = <circle cx={part.cx} cy={part.cy} r={part.r} {...common} />;
      break;
    case "rect":
      shape = <rect x={part.x} y={part.y} width={part.w} height={part.h} rx={part.r ?? 0} {...common} />;
      break;
  }
  return (
    <g key={i}>
      {shape}
      {sheen}
    </g>
  );
}

export interface ChessPieceProps {
  type: PieceType;
  color: PieceColor;
  className?: string;
  title?: string;
}

const NAMES: Record<PieceType, string> = {
  p: "peón",
  n: "caballo",
  b: "alfil",
  r: "torre",
  q: "dama",
  k: "rey",
};

/** Pieza SVG original con acabado marfil (blancas) u obsidiana (negras) y detalles dorados. */
export const ChessPiece = memo(function ChessPiece({ type, color, className, title }: ChessPieceProps) {
  const palette = PALETTES[color];
  const label = title ?? `${NAMES[type]} ${color === "w" ? "blanco" : "negro"}`;
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={label} focusable="false">
      <ellipse cx="50" cy="92" rx="28" ry="3.8" fill="#000" opacity="0.38" />
      <g transform="translate(50 0) scale(1.1 1) translate(-50 0)">
        {PIECE_PARTS[type].map((part, i) => renderPart(part, i, palette))}
      </g>
    </svg>
  );
});

/**
 * Definiciones de degradados compartidas por todas las piezas.
 * Se monta una sola vez en el layout raíz.
 */
export function PieceDefs() {
  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
      focusable="false"
    >
      <defs>
        <linearGradient id="rg-ivory" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a39881" />
          <stop offset="0.16" stopColor="#ded4bd" />
          <stop offset="0.36" stopColor="#fffdf6" />
          <stop offset="0.5" stopColor="#f6f0e1" />
          <stop offset="0.78" stopColor="#d3c8af" />
          <stop offset="1" stopColor="#8f846d" />
        </linearGradient>
        <radialGradient id="rg-ivory-sphere" cx="0.38" cy="0.32" r="0.72">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#f6f0e1" />
          <stop offset="0.8" stopColor="#cbbfa5" />
          <stop offset="1" stopColor="#968a72" />
        </radialGradient>
        <linearGradient id="rg-obsidian" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#030304" />
          <stop offset="0.2" stopColor="#24242c" />
          <stop offset="0.35" stopColor="#575865" />
          <stop offset="0.48" stopColor="#2a2a33" />
          <stop offset="0.8" stopColor="#0d0d11" />
          <stop offset="1" stopColor="#000000" />
        </linearGradient>
        <radialGradient id="rg-obsidian-sphere" cx="0.36" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#7b7c8a" />
          <stop offset="0.25" stopColor="#3a3b45" />
          <stop offset="0.7" stopColor="#111116" />
          <stop offset="1" stopColor="#000000" />
        </radialGradient>
        <linearGradient id="rg-gold" x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#7a571a" />
          <stop offset="0.25" stopColor="#e2bd62" />
          <stop offset="0.45" stopColor="#fff1bf" />
          <stop offset="0.62" stopColor="#d6aa45" />
          <stop offset="1" stopColor="#6c4c14" />
        </linearGradient>
        <linearGradient id="rg-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.75" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
      </defs>
    </svg>
  );
}
