// Dibujo de Arkanoid. Solo lee el estado de la partida: las reglas viven en `engine.ts`.

import {
  CANVAS_H,
  CANVAS_W,
  EXPLOSION_DURATION,
  EXPLOSION_FRAMES,
  SPRITES,
  type Ball,
  type Block,
  type Explosion,
  type Paddle,
  type SpriteRect,
} from "./entities";
import type {
  ArkanoidPalette,
  BlockMark,
  ShapesPalette,
  ShapeStyle,
} from "./skins";

export type Scene = {
  paddle: Paddle;
  ball: Ball;
  blocks: Block[];
  explosions: Explosion[];
};

type Ctx = CanvasRenderingContext2D;

/** `sheet` es `null` mientras carga: entonces solo se pinta el fondo. */
export function drawScene(
  ctx: Ctx,
  scene: Scene,
  palette: ArkanoidPalette,
  sheet: HTMLImageElement | null,
) {
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  if (!sheet) return;
  if (palette.kind === "sprites") drawSprites(ctx, scene, sheet);
  else drawShapes(ctx, scene, palette);
}

// ── Sprites (classic) ─────────────────────────────────────────────────────────
function drawSprites(
  ctx: Ctx,
  { paddle, ball, blocks, explosions }: Scene,
  sheet: HTMLImageElement,
) {
  const sprite = (
    { sx, sy, sw, sh }: SpriteRect,
    { x, y, w, h }: { x: number; y: number; w: number; h: number },
  ) => ctx.drawImage(sheet, sx, sy, sw, sh, x, y, w, h);

  for (const b of blocks) if (b.alive) sprite(SPRITES.blocks[b.color], b);

  for (const exp of explosions) {
    const i = Math.min(Math.floor((exp.elapsed / EXPLOSION_DURATION) * 4), 3);
    sprite(EXPLOSION_FRAMES[exp.color][i], exp);
  }

  sprite(SPRITES.paddle, paddle);
  sprite(SPRITES.ball, ball);
}

// ── Formas (neon y retro) ─────────────────────────────────────────────────────
function drawShapes(
  ctx: Ctx,
  { paddle, ball, blocks, explosions }: Scene,
  palette: ShapesPalette,
) {
  ctx.lineJoin = palette.join;
  drawWall(ctx, palette);
  for (const b of blocks) if (b.alive) drawBlock(ctx, b, palette);
  for (const exp of explosions) drawExplosion(ctx, exp, palette);
  drawPaddle(ctx, paddle, palette);
  drawBall(ctx, ball, palette);
}

/** Pinta el trazado actual: relleno, halo y contorno, según la skin. */
function paint(ctx: Ctx, style: ShapeStyle) {
  if (style.fill) {
    ctx.fillStyle = style.fill;
    ctx.fill();
  }
  ctx.strokeStyle = style.stroke;
  for (const { width, alpha } of style.halo) {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = style.width;
  ctx.stroke();
}

function drawWall(ctx: Ctx, { wall }: ShapesPalette) {
  const half = wall.width / 2;
  ctx.strokeStyle = wall.color;
  ctx.lineWidth = wall.width;
  ctx.beginPath();
  ctx.moveTo(half, CANVAS_H);
  ctx.lineTo(half, half);
  ctx.lineTo(CANVAS_W - half, half);
  ctx.lineTo(CANVAS_W - half, CANVAS_H);
  ctx.stroke();
}

function drawBlock(ctx: Ctx, b: Block, palette: ShapesPalette) {
  const style = palette.blocks[b.color];
  const inset = palette.blockGap + style.width / 2;
  ctx.beginPath();
  ctx.rect(b.x + inset, b.y + inset, b.w - inset * 2, b.h - inset * 2);
  paint(ctx, style);

  ctx.beginPath();
  traceMark(ctx, style.mark, b);
  ctx.strokeStyle = style.markColor;
  ctx.lineWidth = palette.markWidth;
  ctx.stroke();
}

function traceMark(ctx: Ctx, mark: BlockMark, { x, y, w, h }: Block) {
  const midX = x + w / 2;
  const midY = y + h / 2;
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  };

  switch (mark) {
    case "plain":
      break;
    case "inset":
      ctx.rect(x + 9, y + 8, w - 18, h - 16);
      break;
    case "bar":
      line(x + 11, midY, x + w - 11, midY);
      break;
    case "slash":
      for (const cx of [midX - 14, midX, midX + 14])
        line(cx - 5, midY + 5, cx + 5, midY - 5);
      break;
    case "dots":
      for (const cx of [midX - 15, midX, midX + 15])
        ctx.rect(cx - 1.5, midY - 1.5, 3, 3);
      break;
    case "split":
      for (const cx of [midX - 10, midX + 10]) line(cx, y + 5, cx, y + h - 5);
      break;
    case "brick":
      line(x + 5, midY, x + w - 5, midY);
      line(midX, y + 5, midX, midY);
      for (const cx of [midX - 14, midX + 14]) line(cx, midY, cx, y + h - 5);
      break;
  }
}

/** El bloque se parte en ocho trozos que se separan y encogen. */
function drawExplosion(ctx: Ctx, exp: Explosion, palette: ShapesPalette) {
  const { stroke, fill } = palette.blocks[exp.color];
  const t = Math.min(exp.elapsed / EXPLOSION_DURATION, 1);
  const spread = 1 + t * 0.4;
  const side = 8 * (1 - t);
  ctx.beginPath();
  for (const col of [-1.5, -0.5, 0.5, 1.5])
    for (const row of [-0.5, 0.5])
      ctx.rect(
        exp.x + exp.w / 2 + col * (exp.w / 4) * spread - side / 2,
        exp.y + exp.h / 2 + row * (exp.h / 2) * spread - side / 2,
        side,
        side,
      );
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  } else {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = palette.markWidth;
    ctx.stroke();
  }
}

function drawPaddle(
  ctx: Ctx,
  { x, y, w, h }: Paddle,
  { paddle: style }: ShapesPalette,
) {
  const half = style.width / 2;
  ctx.beginPath();
  ctx.rect(x + half, y + half, w - style.width, h - style.width);
  paint(ctx, style);

  ctx.beginPath();
  for (const cx of [x + 12, x + w - 12]) {
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, y + h);
  }
  ctx.strokeStyle = style.caps;
  ctx.stroke();
}

function drawBall(ctx: Ctx, b: Ball, { ball: style }: ShapesPalette) {
  ctx.beginPath();
  if (style.shape === "square") ctx.rect(b.x, b.y, b.w, b.h);
  else ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, Math.PI * 2);
  ctx.strokeStyle = style.color;
  for (const { width, alpha } of style.halo) {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = style.color;
  ctx.fill();
}
