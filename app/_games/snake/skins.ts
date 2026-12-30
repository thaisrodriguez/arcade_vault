import type { SkinId } from "../skins";

/** Pasadas anchas y translúcidas bajo el trazo. Dan el brillo sin `shadowBlur`, que es costoso. */
type Halo = { width: number; alpha: number }[];

/** Contorno cerrado. Con el relleno del color del fondo, se ve hueco. */
export type ShapeStyle = {
  stroke: string;
  width: number;
  fill: string;
  halo: Halo;
};

/** Cómo se redibuja la silueta de cada fruta de la hoja original. */
export type FoodStyle =
  | { kind: "outline"; stroke: string; width: number; halo: Halo }
  /** Tonos planos, del más oscuro al más claro de cada fruta. */
  | { kind: "tones"; tones: readonly string[] };

type Field = {
  background: string;
  /** Punto en el centro de cada celda. */
  grid: { color: string; size: number } | null;
  wall: { color: string; width: number };
};

export type ShapesPalette = Field & {
  kind: "shapes";
  /** Tubo continuo de `thickness` px, contorno incluido. */
  body: ShapeStyle & {
    thickness: number;
    join: CanvasLineJoin;
    cap: CanvasLineCap;
  };
  head: ShapeStyle & { eyes: string; snout: "smooth" | "stepped" };
  /** La cabeza tras chocar: además, los ojos pasan a ser cruces. */
  crashedHead: ShapeStyle & { eyes: string };
  food: FoodStyle;
};

type Rgb = readonly [number, number, number];

/** El aspecto anterior a las skins: cuerpo macizo en degradado y frutas a color de la hoja. */
export type OriginalPalette = Field & {
  kind: "original";
  bodyWidth: number;
  /** El cuerpo pasa de `head` a `tail`. */
  head: Rgb;
  tail: Rgb;
  crashed: string;
  eyes: string;
  glow: { color: string; blur: number };
  /** Lado de la caja donde se dibuja la fruta, centrada en su celda. */
  foodBox: number;
};

export type SnakePalette = ShapesPalette | OriginalPalette;

const NEON_HALO: Halo = [
  { width: 9, alpha: 0.12 },
  { width: 5, alpha: 0.25 },
];

const NEON_BACKGROUND = "#05050c";
const RETRO_BACKGROUND = "#030f06";
const CLASSIC_BACKGROUND = "#03100b";

export const SNAKE_SKINS: Record<SkinId, SnakePalette> = {
  // Tubos de luz huecos con los acentos de la plataforma: el cuerpo es un solo tubo verde.
  neon: {
    kind: "shapes",
    background: NEON_BACKGROUND,
    grid: { color: "rgba(0, 255, 136, 0.16)", size: 2 },
    wall: { color: "#0a8a4e", width: 2 },
    body: {
      stroke: "#00ff88",
      width: 2,
      fill: NEON_BACKGROUND,
      halo: NEON_HALO,
      thickness: 17,
      join: "round",
      cap: "round",
    },
    head: {
      stroke: "#00f5ff",
      width: 2,
      fill: NEON_BACKGROUND,
      halo: NEON_HALO,
      eyes: "#00f5ff",
      snout: "smooth",
    },
    crashedHead: {
      stroke: "#ff006e",
      width: 2,
      fill: NEON_BACKGROUND,
      halo: NEON_HALO,
      eyes: "#ff006e",
    },
    food: { kind: "outline", stroke: "#ff006e", width: 1.5, halo: NEON_HALO },
  },

  // Monitor de fósforo verde: figuras macizas y planas, cabeza escalonada, sin brillo.
  retro: {
    kind: "shapes",
    background: RETRO_BACKGROUND,
    grid: null,
    wall: { color: "#1f9440", width: 3 },
    body: {
      stroke: "#38e066",
      width: 2,
      fill: "#1f9440",
      halo: [],
      thickness: 17,
      join: "miter",
      cap: "square",
    },
    head: {
      stroke: "#d6ffcf",
      width: 1,
      fill: "#d6ffcf",
      halo: [],
      eyes: RETRO_BACKGROUND,
      snout: "stepped",
    },
    crashedHead: {
      stroke: "#d6ffcf",
      width: 2,
      fill: RETRO_BACKGROUND,
      halo: [],
      eyes: "#d6ffcf",
    },
    food: { kind: "tones", tones: ["#1f9440", "#38e066", "#d6ffcf"] },
  },

  // El original de la plataforma: serpiente maciza que se apaga hacia la cola y frutas a color.
  classic: {
    kind: "original",
    background: CLASSIC_BACKGROUND,
    grid: { color: "rgba(0, 255, 136, 0.16)", size: 2 },
    wall: { color: "rgba(0, 255, 136, 0.45)", width: 2 },
    bodyWidth: 19,
    head: [150, 255, 196],
    tail: [0, 122, 72],
    crashed: "#ff006e",
    eyes: CLASSIC_BACKGROUND,
    glow: { color: "#00ff88", blur: 14 },
    foodBox: 30,
  },
};
