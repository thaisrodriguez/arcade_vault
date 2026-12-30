// Constantes, tipos y recortes de frutas de Snake (SPEC 09). No hay juego de referencia:
// las reglas de la spec son la fuente de verdad.

export const CANVAS_W = 800;
export const CANVAS_H = 600;

export const CELL = 25;
export const COLS = CANVAS_W / CELL; // 32
export const ROWS = CANVAS_H / CELL; // 24

export type Cell = { x: number; y: number }; // x: 0..31, y: 0..23
export type Direction = "up" | "down" | "left" | "right";

export const VECTORS: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** Serpiente inicial, de la cabeza a la cola. Mira a la derecha. */
export const INITIAL_SNAKE: readonly Cell[] = [
  { x: 16, y: 12 },
  { x: 15, y: 12 },
  { x: 14, y: 12 },
];
export const INITIAL_DIRECTION: Direction = "right";
export const MAX_QUEUED_TURNS = 2;

export const INITIAL_LIVES = 1;
export const POINTS_PER_FRUIT = 10; // multiplicado por el nivel
export const FRUITS_PER_LEVEL = 5;
export const BASE_SPEED = 8; // celdas/s en el nivel 1, +1 por nivel
export const MAX_SPEED = 18; // celdas/s, desde el nivel 11

export const FRUITS_URL = "/games/snake/fruits.png";

/** Fila del medio (pixel art) de fruits.png: `y` y `h` son iguales en todos los recortes. */
export const FRUIT_SY = 136;
export const FRUIT_SH = 160;
/** Lado, en la hoja, de cada bloque del pixel art. */
export const FRUIT_BLOCK = 10;

export type FruitSprite = { name: string; x: number; w: number };
export type Food = { cell: Cell; sprite: FruitSprite };

// Cajas de `referencias/snake-assets/sprites.js`, con los nombres corregidos.
export const FRUITS: readonly FruitSprite[] = [
  { name: "apple", x: 34, w: 110 },
  { name: "banana", x: 186, w: 150 },
  { name: "pineapple", x: 378, w: 110 },
  { name: "grape", x: 540, w: 130 },
  { name: "pumpkin", x: 712, w: 130 },
  { name: "turnip", x: 894, w: 110 },
  { name: "eggplant", x: 1066, w: 110 },
  { name: "strawberry", x: 1228, w: 130 },
  { name: "cherry", x: 1400, w: 130 },
  { name: "carrot", x: 1582, w: 110 },
  { name: "mushroom", x: 1734, w: 150 },
  { name: "broccoli", x: 1906, w: 150 },
  { name: "watermelon", x: 2068, w: 170 },
  { name: "pepper", x: 2250, w: 140 },
  { name: "kiwi", x: 2432, w: 130 },
  { name: "lemon", x: 2604, w: 130 },
  { name: "orange", x: 2786, w: 110 },
  { name: "peach", x: 2948, w: 130 },
  { name: "peanut", x: 3110, w: 150 },
  { name: "raspberry", x: 3302, w: 110 },
  { name: "tomato", x: 3454, w: 150 },
  { name: "bowl", x: 3637, w: 130 },
];
