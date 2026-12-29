import type { GameCallbacks, GameInstance } from "../types";
import {
  BASE_SPEED,
  CANVAS_H,
  CANVAS_W,
  CELL,
  COLS,
  FRUITS,
  FRUITS_PER_LEVEL,
  FRUITS_URL,
  FRUIT_BOX,
  FRUIT_SH,
  FRUIT_SY,
  INITIAL_DIRECTION,
  INITIAL_LIVES,
  INITIAL_SNAKE,
  MAX_QUEUED_TURNS,
  MAX_SPEED,
  POINTS_PER_FRUIT,
  ROWS,
  type Cell,
  type Direction,
  type FruitSprite,
} from "./entities";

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

const VECTORS: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

const MAX_DT_MS = 50;

// Paleta del tablero: fósforo verde sobre casi negro.
const FIELD = "#03100b";
const DOT = "rgba(0, 255, 136, 0.16)";
const WALL = "rgba(0, 255, 136, 0.45)";
const HEAD_RGB = [150, 255, 196];
const TAIL_RGB = [0, 122, 72];
const GLOW = "#00ff88";
const CRASH = "#ff006e";
const BODY_WIDTH = 19;

type Food = { cell: Cell; sprite: FruitSprite };

function isTextTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
  );
}

const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;
const center = (i: number) => i * CELL + CELL / 2;

/**
 * Crea una partida de Snake sobre `canvas` (800×600). Todo el estado vive en este
 * cierre. El HUD, el GAME OVER y la pausa los pinta la plataforma.
 * El bucle arranca cuando termina de cargar la imagen de las frutas.
 */
export function createSnake(
  canvas: HTMLCanvasElement,
  callbacks: GameCallbacks,
): GameInstance {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { pause() {}, resume() {}, end() {}, destroy() {} };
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
  function drawField() {
    ctx!.fillStyle = FIELD;
    ctx!.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx!.fillStyle = DOT;
    for (let x = 0; x < COLS; x++)
      for (let y = 0; y < ROWS; y++)
        ctx!.fillRect(center(x) - 1, center(y) - 1, 2, 2);
    ctx!.strokeStyle = WALL;
    ctx!.lineWidth = 2;
    ctx!.strokeRect(1, 1, CANVAS_W - 2, CANVAS_H - 2);
  }

  /** Tubo continuo que se apaga hacia la cola. */
  function drawSnake() {
    ctx!.lineCap = "round";
    ctx!.lineJoin = "round";

    // Halo: un solo trazo de todo el cuerpo.
    ctx!.save();
    ctx!.shadowColor = GLOW;
    ctx!.shadowBlur = 14;
    ctx!.strokeStyle = `rgb(${TAIL_RGB.join(",")})`;
    ctx!.lineWidth = BODY_WIDTH - 4;
    ctx!.beginPath();
    snake.forEach((c, i) => {
      if (i === 0) ctx!.moveTo(center(c.x), center(c.y));
      else ctx!.lineTo(center(c.x), center(c.y));
    });
    ctx!.stroke();
    ctx!.restore();

    // De la cola a la cabeza, para que la cabeza quede encima.
    ctx!.lineWidth = BODY_WIDTH;
    for (let i = snake.length - 1; i > 0; i--) {
      const t = i / (snake.length - 1);
      const rgb = HEAD_RGB.map((v, k) => Math.round(v + (TAIL_RGB[k] - v) * t));
      ctx!.strokeStyle = `rgb(${rgb.join(",")})`;
      ctx!.beginPath();
      ctx!.moveTo(center(snake[i].x), center(snake[i].y));
      ctx!.lineTo(center(snake[i - 1].x), center(snake[i - 1].y));
      ctx!.stroke();
    }

    drawHead();
  }

  function drawHead() {
    const x = center(snake[0].x);
    const y = center(snake[0].y);
    ctx!.fillStyle = crashed ? CRASH : `rgb(${HEAD_RGB.join(",")})`;
    ctx!.beginPath();
    ctx!.arc(x, y, CELL / 2 - 1, 0, Math.PI * 2);
    ctx!.fill();

    // Ojos: adelantados en la dirección de avance y separados a los lados.
    const d = VECTORS[direction];
    ctx!.fillStyle = FIELD;
    for (const side of [-1, 1]) {
      ctx!.beginPath();
      ctx!.arc(
        x + d.x * 4 - d.y * 5 * side,
        y + d.y * 4 + d.x * 5 * side,
        2.5,
        0,
        Math.PI * 2,
      );
      ctx!.fill();
    }
  }

  function drawFood() {
    if (!ready || !food) return;
    const { sprite, cell } = food;
    const scale = FRUIT_BOX / Math.max(sprite.w, FRUIT_SH);
    const w = sprite.w * scale;
    const h = FRUIT_SH * scale;
    // En el borde, la caja (mayor que la celda) se desplaza hacia dentro para no recortarse.
    const x = Math.max(0, Math.min(CANVAS_W - w, center(cell.x) - w / 2));
    const y = Math.max(0, Math.min(CANVAS_H - h, center(cell.y) - h / 2));
    ctx!.imageSmoothingEnabled = false;
    ctx!.drawImage(sheet, sprite.x, FRUIT_SY, sprite.w, FRUIT_SH, x, y, w, h);
  }

  function draw() {
    drawField();
    drawSnake();
    drawFood();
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
