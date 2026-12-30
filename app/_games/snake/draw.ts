// Dibujo de Snake. Solo lee el estado de la partida: las reglas viven en `engine.ts`.

import {
  CANVAS_H,
  CANVAS_W,
  CELL,
  COLS,
  FRUITS,
  FRUIT_BLOCK,
  FRUIT_SH,
  FRUIT_SY,
  ROWS,
  VECTORS,
  type Cell,
  type Direction,
  type Food,
  type FruitSprite,
} from "./entities";
import type {
  FoodStyle,
  OriginalPalette,
  ShapesPalette,
  ShapeStyle,
  SnakePalette,
} from "./skins";

export type Scene = {
  snake: readonly Cell[]; // [0] es la cabeza
  direction: Direction;
  crashed: boolean;
  food: Food | null;
};

/** Las frutas ya dibujadas para una skin. */
export type FoodArt = Map<FruitSprite, HTMLCanvasElement>;

type Ctx = CanvasRenderingContext2D;

const center = (i: number) => i * CELL + CELL / 2;

/** `sheet` y `foodArt` son `null` mientras carga la hoja: entonces falta la fruta. */
export function drawScene(
  ctx: Ctx,
  scene: Scene,
  palette: SnakePalette,
  sheet: HTMLImageElement | null,
  foodArt: FoodArt | null,
) {
  drawField(ctx, palette);
  if (palette.kind === "original") {
    drawOriginal(ctx, scene, palette, sheet);
    return;
  }
  drawBody(ctx, scene.snake, palette);
  drawHead(ctx, scene, palette);
  if (scene.food && foodArt) drawFood(ctx, scene.food, foodArt);
}

function drawField(ctx: Ctx, { background, grid, wall }: SnakePalette) {
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  if (grid) {
    const { color, size } = grid;
    ctx.fillStyle = color;
    for (let x = 0; x < COLS; x++)
      for (let y = 0; y < ROWS; y++)
        ctx.fillRect(center(x) - size / 2, center(y) - size / 2, size, size);
  }
  const { color, width } = wall;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "miter";
  ctx.strokeRect(width / 2, width / 2, CANVAS_W - width, CANVAS_H - width);
}

// ── Original (classic) ────────────────────────────────────────────────────────
const rgb = (channels: readonly number[]) => `rgb(${channels.join(",")})`;

function drawOriginal(
  ctx: Ctx,
  { snake, direction, crashed, food }: Scene,
  palette: OriginalPalette,
  sheet: HTMLImageElement | null,
) {
  const { bodyWidth, head, tail, glow } = palette;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Halo: un solo trazo de todo el cuerpo.
  ctx.save();
  ctx.shadowColor = glow.color;
  ctx.shadowBlur = glow.blur;
  ctx.strokeStyle = rgb(tail);
  ctx.lineWidth = bodyWidth - 4;
  ctx.beginPath();
  snake.forEach((c, i) => {
    if (i === 0) ctx.moveTo(center(c.x), center(c.y));
    else ctx.lineTo(center(c.x), center(c.y));
  });
  ctx.stroke();
  ctx.restore();

  // De la cola a la cabeza, para que la cabeza quede encima.
  ctx.lineWidth = bodyWidth;
  for (let i = snake.length - 1; i > 0; i--) {
    const t = i / (snake.length - 1);
    ctx.strokeStyle = rgb(
      head.map((v, k) => Math.round(v + (tail[k] - v) * t)),
    );
    ctx.beginPath();
    ctx.moveTo(center(snake[i].x), center(snake[i].y));
    ctx.lineTo(center(snake[i - 1].x), center(snake[i - 1].y));
    ctx.stroke();
  }

  const x = center(snake[0].x);
  const y = center(snake[0].y);
  ctx.fillStyle = crashed ? palette.crashed : rgb(head);
  ctx.beginPath();
  ctx.arc(x, y, CELL / 2 - 1, 0, Math.PI * 2);
  ctx.fill();

  // Ojos: adelantados en la dirección de avance y separados a los lados.
  const d = VECTORS[direction];
  ctx.fillStyle = palette.eyes;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      x + d.x * 4 - d.y * 5 * side,
      y + d.y * 4 + d.x * 5 * side,
      2.5,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  if (food && sheet) drawSprite(ctx, food, sheet, palette.foodBox);
}

function drawSprite(
  ctx: Ctx,
  { cell, sprite }: Food,
  sheet: HTMLImageElement,
  box: number,
) {
  const scale = box / Math.max(sprite.w, FRUIT_SH);
  const w = sprite.w * scale;
  const h = FRUIT_SH * scale;
  // En el borde, la fruta (mayor que la celda) se desplaza hacia dentro para no recortarse.
  const x = Math.max(0, Math.min(CANVAS_W - w, center(cell.x) - w / 2));
  const y = Math.max(0, Math.min(CANVAS_H - h, center(cell.y) - h / 2));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, sprite.x, FRUIT_SY, sprite.w, FRUIT_SH, x, y, w, h);
}

// ── Formas (neon y retro) ─────────────────────────────────────────────────────
/** Traza el camino actual en pasadas anchas y translúcidas. `extra` ensancha todas. */
function strokeHalo(ctx: Ctx, halo: ShapeStyle["halo"], extra = 0) {
  for (const { width, alpha } of halo) {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width + extra;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Un solo tubo: el trazo grueso hace de contorno y otro más fino encima, de interior. */
function drawBody(ctx: Ctx, snake: readonly Cell[], { body }: ShapesPalette) {
  ctx.lineJoin = body.join;
  ctx.lineCap = body.cap;
  ctx.beginPath();
  snake.forEach((c, i) => {
    if (i === 0) ctx.moveTo(center(c.x), center(c.y));
    else ctx.lineTo(center(c.x), center(c.y));
  });
  ctx.strokeStyle = body.stroke;
  strokeHalo(ctx, body.halo, body.thickness - body.width);
  ctx.lineWidth = body.thickness;
  ctx.stroke();
  ctx.strokeStyle = body.fill;
  ctx.lineWidth = body.thickness - body.width * 2;
  ctx.stroke();
}

/** Morro en punta hacia la dirección de avance, con los ojos a los lados. */
function drawHead(
  ctx: Ctx,
  { snake, direction, crashed }: Scene,
  palette: ShapesPalette,
) {
  const style = crashed ? palette.crashedHead : palette.head;
  const d = VECTORS[direction];
  ctx.save();
  // El eje x local es la dirección de avance.
  ctx.transform(d.x, d.y, -d.y, d.x, center(snake[0].x), center(snake[0].y));

  ctx.beginPath();
  if (palette.head.snout === "smooth") {
    ctx.moveTo(-9, -10);
    ctx.lineTo(2, -10);
    ctx.lineTo(11, -2.5);
    ctx.lineTo(11, 2.5);
    ctx.lineTo(2, 10);
    ctx.lineTo(-9, 10);
  } else {
    ctx.moveTo(-10, -11);
    ctx.lineTo(3, -11);
    ctx.lineTo(3, -7);
    ctx.lineTo(7, -7);
    ctx.lineTo(7, -3);
    ctx.lineTo(11, -3);
    ctx.lineTo(11, 3);
    ctx.lineTo(7, 3);
    ctx.lineTo(7, 7);
    ctx.lineTo(3, 7);
    ctx.lineTo(3, 11);
    ctx.lineTo(-10, 11);
  }
  ctx.closePath();
  ctx.fillStyle = style.fill;
  ctx.fill();
  ctx.strokeStyle = style.stroke;
  strokeHalo(ctx, style.halo);
  ctx.lineWidth = style.width;
  ctx.stroke();

  ctx.fillStyle = style.eyes;
  ctx.strokeStyle = style.eyes;
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    const y = side * 4.5;
    ctx.beginPath();
    if (crashed) {
      ctx.moveTo(-3, y - 2);
      ctx.lineTo(1, y + 2);
      ctx.moveTo(-3, y + 2);
      ctx.lineTo(1, y - 2);
      ctx.stroke();
    } else {
      if (palette.head.snout === "smooth") ctx.arc(0, y, 2, 0, Math.PI * 2);
      else ctx.rect(-2, y - 2, 4, 4);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ── Frutas (neon y retro) ─────────────────────────────────────────────────────
const FOOD_PIXEL = 2; // lado en el tablero de cada bloque del pixel art
const FOOD_PAD = 6; // margen del canvas auxiliar para el halo

function drawFood(ctx: Ctx, { cell, sprite }: Food, foodArt: FoodArt) {
  const art = foodArt.get(sprite);
  if (!art) return;
  const w = art.width - FOOD_PAD * 2;
  const h = art.height - FOOD_PAD * 2;
  // En el borde, la fruta (mayor que la celda) se desplaza hacia dentro para no recortarse.
  const x = Math.max(0, Math.min(CANVAS_W - w, center(cell.x) - w / 2));
  const y = Math.max(0, Math.min(CANVAS_H - h, center(cell.y) - h / 2));
  ctx.drawImage(art, Math.round(x) - FOOD_PAD, Math.round(y) - FOOD_PAD);
}

/** Redibuja cada fruta de la hoja con el estilo de la skin. Se hace una vez, no en cada frame. */
export function prepareFood(
  palette: SnakePalette,
  sheet: HTMLImageElement,
): FoodArt | null {
  if (palette.kind === "original") return null; // usa la hoja tal cual
  const source = document.createElement("canvas");
  source.width = sheet.width;
  source.height = FRUIT_SH;
  const sourceCtx = source.getContext("2d");
  if (!sourceCtx) return null;
  sourceCtx.drawImage(sheet, 0, -FRUIT_SY);
  const pixels = sourceCtx.getImageData(0, 0, source.width, FRUIT_SH).data;

  const art: FoodArt = new Map();
  for (const sprite of FRUITS) {
    const cols = sprite.w / FRUIT_BLOCK;
    const rows = FRUIT_SH / FRUIT_BLOCK;
    const canvas = document.createElement("canvas");
    canvas.width = cols * FOOD_PIXEL + FOOD_PAD * 2;
    canvas.height = rows * FOOD_PIXEL + FOOD_PAD * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Luminosidad del centro de cada bloque; `null` si es transparente.
    const lightAt = (col: number, row: number): number | null => {
      if (col < 0 || row < 0 || col >= cols || row >= rows) return null;
      const x = sprite.x + (col + 0.5) * FRUIT_BLOCK;
      const i = ((row + 0.5) * FRUIT_BLOCK * source.width + x) * 4;
      if (pixels[i + 3] < 128) return null;
      return (
        0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
      );
    };

    ctx.translate(FOOD_PAD, FOOD_PAD);
    ctx.scale(FOOD_PIXEL, FOOD_PIXEL);
    paintFood(ctx, palette.food, lightAt, cols, rows);
    art.set(sprite, canvas);
  }
  return art;
}

function paintFood(
  ctx: Ctx,
  style: FoodStyle,
  lightAt: (col: number, row: number) => number | null,
  cols: number,
  rows: number,
) {
  const blocks: { col: number; row: number; light: number }[] = [];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const light = lightAt(col, row);
      if (light !== null) blocks.push({ col, row, light });
    }

  if (style.kind === "tones") {
    // El rango es el de la propia fruta, para que las oscuras conserven su dibujo.
    const lights = blocks.map((b) => b.light);
    const min = Math.min(...lights);
    const range = Math.max(...lights) - min || 1;
    const { tones } = style;
    for (const { col, row, light } of blocks) {
      const i = Math.floor(((light - min) / range) * tones.length);
      ctx.fillStyle = tones[Math.min(i, tones.length - 1)];
      ctx.fillRect(col, row, 1, 1);
    }
    return;
  }

  // Contorno: los lados de cada bloque que dan a un hueco.
  ctx.beginPath();
  for (const { col, row } of blocks) {
    const edge = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    };
    if (lightAt(col, row - 1) === null) edge(col, row, col + 1, row);
    if (lightAt(col, row + 1) === null) edge(col, row + 1, col + 1, row + 1);
    if (lightAt(col - 1, row) === null) edge(col, row, col, row + 1);
    if (lightAt(col + 1, row) === null) edge(col + 1, row, col + 1, row + 1);
  }
  ctx.resetTransform(); // el grosor del trazo va en píxeles del tablero
  ctx.lineCap = "round";
  ctx.strokeStyle = style.stroke;
  strokeHalo(ctx, style.halo);
  ctx.lineWidth = style.width;
  ctx.stroke();
}
