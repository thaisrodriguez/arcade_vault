import type { SkinId } from "../skins";
import type { BlockColor } from "./entities";

/** Pasadas anchas y translúcidas bajo el trazo. Dan el brillo sin `shadowBlur`, que es costoso. */
type Halo = { width: number; alpha: number }[];

/** Contorno cerrado. `fill: null` lo deja hueco. */
export type ShapeStyle = {
  stroke: string;
  width: number;
  fill: string | null;
  halo: Halo;
};

/** Dibujo interior del bloque: cada tipo tiene el suyo, para no depender solo del color. */
export type BlockMark =
  "plain" | "inset" | "bar" | "slash" | "dots" | "split" | "brick";

export type BlockStyle = ShapeStyle & { mark: BlockMark; markColor: string };

export type ShapesPalette = {
  kind: "shapes";
  background: string;
  /** Esquinas de la paleta y los bloques. */
  join: CanvasLineJoin;
  /** Línea en los tres lados donde rebota la bola. */
  wall: { color: string; width: number };
  /** `caps`: líneas que separan los extremos de la paleta. */
  paddle: ShapeStyle & { caps: string };
  ball: { color: string; shape: "round" | "square"; halo: Halo };
  /** Separación entre el borde del bloque y su celda. */
  blockGap: number;
  markWidth: number;
  blocks: Record<BlockColor, BlockStyle>;
};

/** El juego se dibuja con el spritesheet original, sin retocar. */
export type SpritesPalette = { kind: "sprites"; background: string };

export type ArkanoidPalette = ShapesPalette | SpritesPalette;

/** El mismo dibujo por tipo en neon y retro. `brick` recuerda al ladrillo gris del original. */
const MARKS: Record<BlockColor, BlockMark> = {
  red: "inset",
  yellow: "bar",
  cyan: "plain",
  magenta: "slash",
  hotpink: "dots",
  green: "split",
  gray: "brick",
};

const NEON_HALO: Halo = [
  { width: 9, alpha: 0.12 },
  { width: 5, alpha: 0.25 },
];

const neonBlock = (color: BlockColor, stroke: string): BlockStyle => ({
  stroke,
  width: 2,
  fill: null,
  halo: NEON_HALO,
  mark: MARKS[color],
  markColor: stroke,
});

const RETRO_BACKGROUND = "#030f06";

const retroBlock = (color: BlockColor, fill: string): BlockStyle => ({
  stroke: "#38e066",
  width: 2,
  fill,
  halo: [],
  mark: MARKS[color],
  markColor: RETRO_BACKGROUND,
});

export const ARKANOID_SKINS: Record<SkinId, ArkanoidPalette> = {
  // Tubos de luz huecos con los acentos de la plataforma.
  neon: {
    kind: "shapes",
    background: "#05050c",
    join: "round",
    wall: { color: "#1f7f8c", width: 2 },
    paddle: {
      stroke: "#00f5ff",
      width: 2,
      fill: null,
      halo: NEON_HALO,
      caps: "#00f5ff",
    },
    ball: { color: "#f5ff00", shape: "round", halo: NEON_HALO },
    blockGap: 3,
    markWidth: 1.5,
    blocks: {
      red: neonBlock("red", "#ff006e"),
      yellow: neonBlock("yellow", "#f5ff00"),
      cyan: neonBlock("cyan", "#00f5ff"),
      magenta: neonBlock("magenta", "#ff006e"),
      hotpink: neonBlock("hotpink", "#00ff88"),
      green: neonBlock("green", "#00ff88"),
      gray: neonBlock("gray", "#ff006e"),
    },
  },

  // Monitor de fósforo verde: figuras macizas y planas, bola cuadrada, sin brillo.
  retro: {
    kind: "shapes",
    background: RETRO_BACKGROUND,
    join: "miter",
    wall: { color: "#1f9440", width: 3 },
    paddle: {
      stroke: "#d6ffcf",
      width: 2,
      fill: "#d6ffcf",
      halo: [],
      caps: RETRO_BACKGROUND,
    },
    ball: { color: "#d6ffcf", shape: "square", halo: [] },
    blockGap: 1,
    markWidth: 3,
    blocks: {
      red: retroBlock("red", "#38e066"),
      yellow: retroBlock("yellow", "#1f9440"),
      cyan: retroBlock("cyan", "#38e066"),
      magenta: retroBlock("magenta", "#1f9440"),
      hotpink: retroBlock("hotpink", "#38e066"),
      green: retroBlock("green", "#1f9440"),
      gray: retroBlock("gray", "#1f9440"),
    },
  },

  // El original: el spritesheet sobre negro.
  classic: { kind: "sprites", background: "#000" },
};
