// Dibujo de Tetris. Solo lee el estado de la partida: las reglas viven en `engine.ts`.

import {
  BLOCK,
  COLS,
  ROWS,
  type Board,
  type Piece,
  type Shape,
} from "./entities";
import type { BlockMark, Halo, ShapesPalette, TetrisPalette } from "./skins";

type Ctx = CanvasRenderingContext2D;

const W = COLS * BLOCK;
const H = ROWS * BLOCK;
const NEXT_CELLS = 4; // la siguiente pieza se centra en 4×4 celdas

/** `ghostY`: fila donde caería la pieza actual. */
export type Scene = { board: Board; current: Piece; ghostY: number };

export function drawBoard(
  ctx: Ctx,
  { board, current, ghostY }: Scene,
  palette: TetrisPalette,
) {
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, W, H);
  drawGrid(ctx, palette);
  if (palette.kind === "shapes") drawWall(ctx, palette);

  drawCells(ctx, board, 0, 0, palette, "settled");
  if (palette.kind === "shapes") {
    drawGhostOutline(ctx, current, ghostY, palette);
  } else {
    ctx.globalAlpha = palette.ghostAlpha;
    drawCells(ctx, current.shape, current.x, ghostY, palette, "falling");
    ctx.globalAlpha = 1;
  }
  drawCells(ctx, current.shape, current.x, current.y, palette, "falling");
}

export function drawNextPiece(ctx: Ctx, next: Piece, palette: TetrisPalette) {
  const { shape } = next;
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, NEXT_CELLS * BLOCK, NEXT_CELLS * BLOCK);
  const offX = Math.floor((NEXT_CELLS - shape[0].length) / 2);
  const offY = Math.floor((NEXT_CELLS - shape.length) / 2);
  drawCells(ctx, shape, offX, offY, palette, "falling");
}

function drawGrid(ctx: Ctx, { grid }: TetrisPalette) {
  ctx.strokeStyle = grid.color;
  ctx.lineWidth = grid.width;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, H);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(W, r * BLOCK);
    ctx.stroke();
  }
}

/** Dibuja las celdas ocupadas de una matriz, con su esquina en la celda (col, row). */
function drawCells(
  ctx: Ctx,
  cells: Shape | Board,
  col: number,
  row: number,
  palette: TetrisPalette,
  state: "settled" | "falling",
) {
  for (let r = 0; r < cells.length; r++)
    for (let c = 0; c < cells[r].length; c++) {
      const piece = cells[r][c];
      if (!piece) continue;
      const x = (col + c) * BLOCK;
      const y = (row + r) * BLOCK;
      if (palette.kind === "flat") {
        const side = BLOCK - 2;
        ctx.fillStyle = palette.pieces[piece - 1];
        ctx.fillRect(x + 1, y + 1, side, side);
        ctx.fillStyle = palette.shine.color;
        ctx.fillRect(x + 1, y + 1, side, palette.shine.height);
      } else {
        const halo = state === "settled" ? palette.settledHalo : palette.halo;
        drawShapeBlock(ctx, x, y, piece, palette, halo);
      }
    }
}

// ── Formas (neon y retro) ─────────────────────────────────────────────────────
function drawWall(ctx: Ctx, { wall }: ShapesPalette) {
  const half = wall.width / 2;
  ctx.strokeStyle = wall.color;
  ctx.lineWidth = wall.width;
  ctx.lineJoin = "miter";
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, H - half);
  ctx.lineTo(W - half, H - half);
  ctx.lineTo(W - half, 0);
  ctx.stroke();
}

function drawShapeBlock(
  ctx: Ctx,
  x: number,
  y: number,
  piece: number,
  palette: ShapesPalette,
  halo: Halo,
) {
  const { stroke, fill, mark, markColor } = palette.pieces[piece - 1];
  const inset = palette.blockGap + palette.blockWidth / 2;
  const side = BLOCK - inset * 2;
  ctx.lineJoin = palette.join;
  ctx.beginPath();
  ctx.rect(x + inset, y + inset, side, side);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  for (const { width, alpha } of halo) {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = palette.blockWidth;
  ctx.stroke();

  if (mark === "plain") return;
  ctx.beginPath();
  traceMark(ctx, mark, x + BLOCK / 2, y + BLOCK / 2);
  ctx.strokeStyle = markColor;
  ctx.lineWidth = palette.markWidth;
  ctx.stroke();
}

/** Las marcas no giran con la pieza: `slash` y `backslash` se leen siempre igual. */
function traceMark(ctx: Ctx, mark: BlockMark, cx: number, cy: number) {
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.moveTo(cx + x1, cy + y1);
    ctx.lineTo(cx + x2, cy + y2);
  };

  switch (mark) {
    case "plain":
      break;
    case "dot":
      ctx.rect(cx - 2, cy - 2, 4, 4);
      line(-2, 0, 2, 0); // cierra el hueco del centro
      break;
    case "plus":
      line(-6, 0, 6, 0);
      line(0, -6, 0, 6);
      break;
    case "slash":
      line(-5, 5, 5, -5);
      break;
    case "backslash":
      line(-5, -5, 5, 5);
      break;
    case "bar":
      line(-6, 0, 6, 0);
      break;
    case "split":
      line(-4, -6, -4, 6);
      line(4, -6, 4, 6);
      break;
    case "nut":
      ctx.moveTo(cx + 6, cy);
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      break;
  }
}

/**
 * Contorno de la pieza entera donde caería. Se salta las celdas que ya tapa la
 * pieza actual, que en neon es hueca y dejaría ver la fantasma por dentro.
 */
function drawGhostOutline(
  ctx: Ctx,
  { shape, x: col, y: row }: Piece,
  ghostY: number,
  { ghost, blockGap, blockWidth }: ShapesPalette,
) {
  const inset = blockGap + blockWidth / 2;
  const filled = (r: number, c: number) => Boolean(shape[r]?.[c]);

  ctx.beginPath();
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++) {
      if (!filled(r, c) || filled(r + ghostY - row, c)) continue;
      const cx = (col + c + 0.5) * BLOCK;
      const cy = (ghostY + r + 0.5) * BLOCK;
      const edge = BLOCK / 2 - inset;

      // Un lado por cada vecino vacío (dr, dc). Sus extremos se retraen en las
      // esquinas salientes y se alargan en las entrantes, para cerrar la silueta.
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        if (filled(r + dr, c + dc)) continue;
        const reach = (sign: 1 | -1) => {
          // Vecino hacia ese extremo del lado, perpendicular a (dr, dc).
          const [ar, ac] = [dc * sign, dr * sign];
          if (!filled(r + ar, c + ac)) return edge;
          return BLOCK / 2 + (filled(r + ar + dr, c + ac + dc) ? inset : 0);
        };
        const a = -reach(-1);
        const b = reach(1);
        ctx.moveTo(cx + dc * edge + dr * a, cy + dr * edge + dc * a);
        ctx.lineTo(cx + dc * edge + dr * b, cy + dr * edge + dc * b);
      }
    }
  ctx.strokeStyle = ghost.color;
  ctx.lineWidth = ghost.width;
  ctx.setLineDash(ghost.dash);
  ctx.stroke();
  ctx.setLineDash([]);
}
