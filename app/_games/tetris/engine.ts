import type { SkinId } from "../skins";
import type { GameCallbacks, GameInstance } from "../types";
import { drawBoard, drawNextPiece } from "./draw";
import {
  COLS,
  LINE_SCORES,
  ROWS,
  createBoard,
  randomPiece,
  rotateCW,
  type Board,
  type Piece,
  type Shape,
} from "./entities";
import { TETRIS_SKINS } from "./skins";

// Teclas del juego: se les cancela la acción por defecto (scroll, clic en botón).
const GAME_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

const MAX_DT_MS = 50;

function isTextTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
  );
}

/**
 * Crea una partida de Tetris sobre `canvas` (tablero 300×600) y `nextCanvas`
 * (siguiente pieza, 120×120). Una sola vida: al llenarse el tablero termina.
 * Todo el estado vive en este cierre. El HUD y el GAME OVER los pinta la plataforma.
 */
export function createTetris(
  canvas: HTMLCanvasElement,
  nextCanvas: HTMLCanvasElement,
  callbacks: GameCallbacks,
  skin: SkinId,
): GameInstance {
  const ctx = canvas.getContext("2d");
  const nextCtx = nextCanvas.getContext("2d");
  if (!ctx || !nextCtx) {
    return { pause() {}, resume() {}, end() {}, setSkin() {}, destroy() {} };
  }

  // ── Estado ──────────────────────────────────────────────────────────────────
  const board: Board = createBoard();
  let current: Piece = randomPiece();
  let next: Piece = randomPiece();
  let score = 0;
  let lines = 0;
  let level = 1;
  let lives = 1;
  let dropInterval = 1000;
  let dropAccum = 0;

  let paused = false;
  let finished = false; // la partida terminó: sin teclado, sin puntos
  let destroyed = false;
  let raf = 0;
  let lastTime: number | null = null;
  let lastStats = "";
  let palette = TETRIS_SKINS[skin];

  function emitStats() {
    const key = `${score}|${lives}|${level}`;
    if (key === lastStats) return;
    lastStats = key;
    callbacks.onStats({ score, lives, level });
  }

  function finish() {
    if (finished) return;
    finished = true;
    lives = 0;
    emitStats();
    callbacks.onGameOver(score);
  }

  // ── Reglas ──────────────────────────────────────────────────────────────────
  function collide(shape: Shape, ox: number, oy: number) {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = ox + c;
        const ny = oy + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
      }
    }
    return false;
  }

  function tryRotate() {
    const rotated = rotateCW(current.shape);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collide(rotated, current.x + kick, current.y)) {
        current.shape = rotated;
        current.x += kick;
        return;
      }
    }
  }

  function merge() {
    for (let r = 0; r < current.shape.length; r++)
      for (let c = 0; c < current.shape[r].length; c++)
        if (current.shape[r][c])
          board[current.y + r][current.x + c] = current.shape[r][c];
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((v) => v !== 0)) {
        board.splice(r, 1);
        board.unshift(new Array<number>(COLS).fill(0));
        cleared++;
        r++;
      }
    }
    if (cleared) {
      lines += cleared;
      score += (LINE_SCORES[cleared] || 0) * level;
      level = Math.floor(lines / 10) + 1;
      dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    }
  }

  function ghostY() {
    let gy = current.y;
    while (!collide(current.shape, current.x, gy + 1)) gy++;
    return gy;
  }

  function spawn() {
    current = next;
    next = randomPiece();
    if (collide(current.shape, current.x, current.y)) finish();
    drawNext();
  }

  function lockPiece() {
    merge();
    clearLines();
    spawn();
    emitStats();
  }

  function hardDrop() {
    const gy = ghostY();
    score += (gy - current.y) * 2;
    current.y = gy;
    lockPiece();
  }

  function softDrop() {
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      score += 1;
      emitStats();
    } else {
      lockPiece();
    }
  }

  // ── Entrada ─────────────────────────────────────────────────────────────────
  function onKeyDown(e: KeyboardEvent) {
    if (finished || isTextTarget(e.target)) return;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (paused) return;
    switch (e.code) {
      case "ArrowLeft":
        if (!collide(current.shape, current.x - 1, current.y)) current.x--;
        break;
      case "ArrowRight":
        if (!collide(current.shape, current.x + 1, current.y)) current.x++;
        break;
      case "ArrowDown":
        softDrop();
        break;
      case "ArrowUp":
      case "KeyX":
        tryRotate();
        break;
      case "Space":
        hardDrop();
        break;
    }
  }

  function onKeyUp(e: KeyboardEvent) {
    if (finished || isTextTarget(e.target)) return;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
  }

  // ── Dibujo ──────────────────────────────────────────────────────────────────
  function draw() {
    if (!ctx) return;
    drawBoard(ctx, { board, current, ghostY: ghostY() }, palette);
  }

  function drawNext() {
    if (!nextCtx) return;
    drawNextPiece(nextCtx, next, palette);
  }

  // ── Bucle principal ─────────────────────────────────────────────────────────
  function loop(ts: number) {
    if (destroyed) return;
    raf = requestAnimationFrame(loop);
    if (paused) return; // congelado: ni se actualiza ni se redibuja
    const dt = lastTime === null ? 0 : Math.min(ts - lastTime, MAX_DT_MS);
    lastTime = ts;
    if (!finished) {
      dropAccum += dt;
      if (dropAccum >= dropInterval) {
        dropAccum = 0;
        if (!collide(current.shape, current.x, current.y + 1)) current.y++;
        else lockPiece();
      }
    }
    draw();
  }

  // ── API ─────────────────────────────────────────────────────────────────────
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  drawNext();
  emitStats();
  raf = requestAnimationFrame(loop);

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
    setSkin(nextSkin) {
      if (destroyed) return;
      palette = TETRIS_SKINS[nextSkin];
      draw(); // el bucle no pinta en pausa
      drawNext();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    },
  };
}
