import type { SkinId } from "../skins";

/** Pasadas anchas y translúcidas bajo el trazo. Dan el brillo sin `shadowBlur`, que es costoso. */
export type Halo = { width: number; alpha: number }[];

/** Un valor por pieza, en el orden de sus índices 1–8: I, O, T, S, Z, J, L y tuerca. */
export type PerPiece<T> = readonly [T, T, T, T, T, T, T, T];

/** Dibujo interior del bloque: cada pieza tiene el suyo, para no depender solo del color. */
export type BlockMark =
  "plain" | "dot" | "plus" | "slash" | "backslash" | "bar" | "split" | "nut";

/** Bloque cuadrado. `fill: null` lo deja hueco. */
export type BlockStyle = {
  stroke: string;
  fill: string | null;
  mark: BlockMark;
  markColor: string;
};

type Field = {
  background: string;
  grid: { color: string; width: number };
};

export type ShapesPalette = Field & {
  kind: "shapes";
  /** Línea en los tres lados que cierran el pozo: izquierda, derecha y suelo. */
  wall: { color: string; width: number };
  /** Esquinas de los bloques. */
  join: CanvasLineJoin;
  blockWidth: number;
  /** Separación entre el borde del bloque y su celda. */
  blockGap: number;
  markWidth: number;
  /** Brillo de la pieza que cae y de la siguiente. */
  halo: Halo;
  /** Brillo de los bloques ya fijados: menor, para que un tablero lleno no deslumbre. */
  settledHalo: Halo;
  /** Silueta discontinua de la pieza entera, sin divisiones, dibujo interior ni brillo. */
  ghost: { color: string; width: number; dash: number[] };
  pieces: PerPiece<BlockStyle>;
};

export type FlatPalette = Field & {
  kind: "flat";
  /** Franja clara en lo alto de cada bloque. */
  shine: { color: string; height: number };
  /** La fantasma es la misma pieza, translúcida. */
  ghostAlpha: number;
  pieces: PerPiece<string>;
};

export type TetrisPalette = ShapesPalette | FlatPalette;

const neonBlock = (stroke: string, mark: BlockMark): BlockStyle => ({
  stroke,
  fill: null,
  mark,
  markColor: stroke,
});

const RETRO_BACKGROUND = "#030f06";

const retroBlock = (fill: string, mark: BlockMark): BlockStyle => ({
  stroke: "#38e066",
  fill,
  mark,
  markColor: RETRO_BACKGROUND,
});

export const TETRIS_SKINS: Record<SkinId, TetrisPalette> = {
  // Tubos de luz huecos con los acentos de la plataforma, dos piezas por color.
  neon: {
    kind: "shapes",
    background: "#05050c",
    grid: { color: "#12182a", width: 1 },
    wall: { color: "#1f7f8c", width: 2 },
    join: "round",
    blockWidth: 2,
    blockGap: 3,
    markWidth: 2,
    halo: [
      { width: 9, alpha: 0.12 },
      { width: 5, alpha: 0.25 },
    ],
    settledHalo: [{ width: 5, alpha: 0.18 }],
    ghost: { color: "#8a8fb5", width: 2, dash: [5, 5] },
    pieces: [
      neonBlock("#00f5ff", "plain"),
      neonBlock("#f5ff00", "dot"),
      neonBlock("#ff006e", "plus"),
      neonBlock("#00ff88", "slash"),
      neonBlock("#ff006e", "backslash"),
      neonBlock("#00f5ff", "bar"),
      neonBlock("#f5ff00", "split"),
      neonBlock("#00ff88", "nut"),
    ],
  },

  // Monitor de fósforo verde: bloques macizos y planos, sin brillo.
  retro: {
    kind: "shapes",
    background: RETRO_BACKGROUND,
    grid: { color: "#0a2210", width: 1 },
    wall: { color: "#1f9440", width: 2 },
    join: "miter",
    blockWidth: 2,
    blockGap: 2,
    markWidth: 4,
    halo: [],
    settledHalo: [],
    ghost: { color: "#38e066", width: 2, dash: [5, 5] },
    pieces: [
      retroBlock("#38e066", "plain"),
      retroBlock("#38e066", "dot"),
      retroBlock("#1f9440", "plus"),
      retroBlock("#1f9440", "slash"),
      retroBlock("#38e066", "backslash"),
      retroBlock("#1f9440", "bar"),
      retroBlock("#38e066", "split"),
      retroBlock("#1f9440", "nut"),
    ],
  },

  // El original: bloques planos en tonos pastel con una franja clara, sobre negro.
  classic: {
    kind: "flat",
    background: "#000",
    grid: { color: "#22222e", width: 0.5 },
    shine: { color: "rgba(255,255,255,0.12)", height: 4 },
    ghostAlpha: 0.2,
    pieces: [
      "#4dd0e1",
      "#ffd54f",
      "#ba68c8",
      "#81c784",
      "#e57373",
      "#90caf9",
      "#ffb74d",
      "#9e9e9e",
    ],
  },
};
