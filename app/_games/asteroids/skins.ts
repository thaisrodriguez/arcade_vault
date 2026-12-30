import type { SkinId } from "../skins";

/** Pasadas anchas y translúcidas bajo el trazo. Dan el brillo sin `shadowBlur`, que es costoso. */
type Halo = { width: number; alpha: number }[];

/** Contorno cerrado. `fill: null` lo deja hueco. */
export type ShapeStyle = {
  stroke: string;
  width: number;
  fill: string | null;
  halo: Halo;
};

export type AsteroidsPalette = {
  background: string;
  /** Esquinas de la nave y las rocas. */
  join: CanvasLineJoin;
  ship: ShapeStyle;
  flame: ShapeStyle;
  asteroid: ShapeStyle;
  bullet: { color: string; shape: "round" | "square"; halo: Halo };
  powerUp: ShapeStyle & { label: string };
  particle: { color: string; width: number };
  /** Contador `3x`. */
  counter: string;
};

const NEON_HALO: Halo = [
  { width: 9, alpha: 0.12 },
  { width: 5, alpha: 0.25 },
];

export const ASTEROIDS_SKINS: Record<SkinId, AsteroidsPalette> = {
  // Tubos de luz huecos con los acentos de la plataforma.
  neon: {
    background: "#05050c",
    join: "round",
    ship: { stroke: "#00f5ff", width: 2, fill: null, halo: NEON_HALO },
    flame: { stroke: "#f5ff00", width: 2, fill: null, halo: NEON_HALO },
    asteroid: { stroke: "#ff006e", width: 2, fill: null, halo: NEON_HALO },
    bullet: { color: "#f5ff00", shape: "round", halo: NEON_HALO },
    powerUp: {
      stroke: "#00ff88",
      width: 2,
      fill: null,
      halo: NEON_HALO,
      label: "#00ff88",
    },
    particle: { color: "#ff006e", width: 1.5 },
    counter: "#00ff88",
  },

  // Monitor de fósforo verde: figuras macizas y planas, balas cuadradas, sin brillo.
  retro: {
    background: "#030f06",
    join: "miter",
    ship: { stroke: "#d6ffcf", width: 1.5, fill: "#d6ffcf", halo: [] },
    flame: { stroke: "#38e066", width: 1.5, fill: "#38e066", halo: [] },
    asteroid: { stroke: "#38e066", width: 2, fill: "#1f9440", halo: [] },
    bullet: { color: "#d6ffcf", shape: "square", halo: [] },
    powerUp: {
      stroke: "#d6ffcf",
      width: 2,
      fill: "#d6ffcf",
      halo: [],
      label: "#030f06",
    },
    particle: { color: "#38e066", width: 2 },
    counter: "#d6ffcf",
  },

  // El original: línea vectorial blanca y fina sobre negro.
  classic: {
    background: "#000",
    join: "round",
    ship: { stroke: "#fff", width: 1.5, fill: null, halo: [] },
    flame: {
      stroke: "rgba(255, 130, 0, 0.85)",
      width: 1.5,
      fill: null,
      halo: [],
    },
    asteroid: { stroke: "#fff", width: 1.5, fill: null, halo: [] },
    bullet: { color: "#fff", shape: "round", halo: [] },
    powerUp: { stroke: "#0ff", width: 2, fill: null, halo: [], label: "#0ff" },
    particle: { color: "#fff", width: 1 },
    counter: "#0ff",
  },
};
