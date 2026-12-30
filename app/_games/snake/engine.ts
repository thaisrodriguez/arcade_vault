import type { SkinId } from "../skins";
import type { GameCallbacks, GameInstance } from "../types";
import { drawScene, prepareFood, type FoodArt } from "./draw";
import {
  BASE_SPEED,
  COLS,
  FRUITS,
  FRUITS_PER_LEVEL,
  FRUITS_URL,
  INITIAL_DIRECTION,
  INITIAL_LIVES,
  INITIAL_SNAKE,
  MAX_QUEUED_TURNS,
  MAX_SPEED,
  POINTS_PER_FRUIT,
  ROWS,
  VECTORS,
  type Cell,
  type Direction,
  type Food,
} from "./entities";
import { SNAKE_SKINS } from "./skins";

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const MAX_DT_MS = 50;

function isTextTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
  );
}

const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

/**
 * Crea una partida de Snake sobre `canvas` (800×600). Todo el estado vive en este
 * cierre. El HUD, el GAME OVER y la pausa los pinta la plataforma.
 * El bucle arranca cuando termina de cargar la imagen de las frutas.
 */
export function createSnake(
  canvas: HTMLCanvasElement,
  callbacks: GameCallbacks,
  skin: SkinId,
): GameInstance {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { pause() {}, resume() {}, end() {}, setSkin() {}, destroy() {} };
  }

  // ── Estado ──────────────────────────────────────────────────────────────────
  const snake: Cell[] = INITIAL_SNAKE.map((c) => ({ ...c })); // [0] es la cabeza
  let direction: Direction = INITIAL_DIRECTION;
  const turns: Direction[] = [];
  let food: Food | null = null;
  let score = 0;
  let eaten = 0;
  let lives = INITIAL_LIVES;
  let level = 1;

  let started = false; // quieta hasta la primera dirección válida
  let crashed = false;
  let paused = false;
  let finished = false; // la partida terminó: sin teclado y sin puntos
  let destroyed = false;
  let ready = false; // la imagen ya cargó
  let raf = 0;
  let lastTime: number | null = null;
  let elapsed = 0; // ms acumulados hacia el próximo paso
  let lastStats = "";
  let palette = SNAKE_SKINS[skin];
  let foodArt: FoodArt | null = null;

  const sheet = new Image();

  function emitStats() {
    const key = `${score}|${lives}|${level}`;
    if (key === lastStats) return;
    lastStats = key;
    callbacks.onStats({ score, lives, level });
  }

  function finish() {
    if (finished) return;
    finished = true;
    turns.length = 0;
    emitStats();
    callbacks.onGameOver(score);
  }

  // ── Reglas ──────────────────────────────────────────────────────────────────
  function spawnFood() {
    const taken = new Set(snake.map((c) => c.y * COLS + c.x));
    const free: number[] = [];
    for (let i = 0; i < COLS * ROWS; i++) if (!taken.has(i)) free.push(i);
    if (free.length === 0) {
      food = null;
      return;
    }
    const i = free[Math.floor(Math.random() * free.length)];
    food = {
      cell: { x: i % COLS, y: Math.floor(i / COLS) },
      sprite: FRUITS[Math.floor(Math.random() * FRUITS.length)],
    };
  }

  function crash() {
    crashed = true;
    lives = 0;
    draw();
    finish();
  }

  function step() {
    direction = turns.shift() ?? direction;
    const head = {
      x: snake[0].x + VECTORS[direction].x,
      y: snake[0].y + VECTORS[direction].y,
    };
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
      crash();
      return;
    }
    const eats = food !== null && sameCell(head, food.cell);
    // Sin comer, la cola se mueve en este paso y su celda queda libre.
    const body = eats ? snake : snake.slice(0, -1);
    if (body.some((c) => sameCell(c, head))) {
      crash();
      return;
    }

    snake.unshift(head);
    if (!eats) {
      snake.pop();
      return;
    }
    score += POINTS_PER_FRUIT * level; // nivel vigente al comer
    eaten++;
    level = 1 + Math.floor(eaten / FRUITS_PER_LEVEL);
    spawnFood();
    if (food === null) {
      draw();
      finish(); // victoria: el tablero está lleno
      return;
    }
    emitStats();
  }

  function update(dt: number) {
    if (!started) return;
    elapsed += dt;
    const interval = 1000 / Math.min(BASE_SPEED + level - 1, MAX_SPEED);
    if (elapsed < interval) return;
    elapsed -= interval;
    step();
  }

  // ── Entrada ─────────────────────────────────────────────────────────────────
  function onKeyDown(e: KeyboardEvent) {
    if (finished || isTextTarget(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // atajos del navegador
    const next = KEY_DIRECTIONS[e.code];
    if (!next) return;
    e.preventDefault();
    if (paused) return;

    // Cada giro se valida contra el último pendiente, no contra la dirección actual.
    const previous = turns.at(-1) ?? direction;
    if (next === OPPOSITE[previous]) return;
    started = true;
    if (next !== previous && turns.length < MAX_QUEUED_TURNS) turns.push(next);
  }

  // ── Dibujo ──────────────────────────────────────────────────────────────────
  function draw() {
    const scene = { snake, direction, crashed, food };
    drawScene(ctx!, scene, palette, ready ? sheet : null, foodArt);
  }

  // ── Bucle principal ─────────────────────────────────────────────────────────
  function loop(ts: number) {
    if (destroyed) return;
    raf = requestAnimationFrame(loop);
    if (paused || finished) return; // congelado: queda el último dibujo
    const dt = lastTime === null ? 0 : Math.min(ts - lastTime, MAX_DT_MS);
    lastTime = ts;
    update(dt);
    if (!finished) draw();
  }

  // ── API ─────────────────────────────────────────────────────────────────────
  window.addEventListener("keydown", onKeyDown);

  spawnFood();
  emitStats();
  draw();

  sheet.onload = () => {
    if (destroyed) return; // Strict Mode o salida antes de cargar: no arrancar nada
    ready = true;
    foodArt = prepareFood(palette, sheet);
    draw();
    raf = requestAnimationFrame(loop);
  };
  sheet.onerror = () => {
    if (!destroyed) console.error("Snake: no se pudo cargar la imagen");
  };
  sheet.src = FRUITS_URL;

  return {
    pause() {
      if (paused || destroyed) return;
      paused = true;
    },
    resume() {
      if (!paused || destroyed) return;
      paused = false;
      lastTime = null; // evita un salto de dt al reanudar
    },
    end() {
      if (destroyed) return;
      finish();
    },
    setSkin(next) {
      if (destroyed) return;
      palette = SNAKE_SKINS[next];
      if (ready) foodArt = prepareFood(palette, sheet);
      draw(); // el bucle no pinta en pausa
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(raf);
      sheet.onload = null;
      sheet.onerror = null;
      window.removeEventListener("keydown", onKeyDown);
    },
  };
}
