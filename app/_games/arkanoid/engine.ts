import type { GameCallbacks, GameInstance } from "../types";
import {
  BALL_SIZE,
  BASE_BALL_VX,
  BASE_BALL_VY,
  BLOCKS_ORIGIN_X,
  BLOCKS_ORIGIN_Y,
  BLOCK_H,
  BLOCK_W,
  CANVAS_H,
  CANVAS_W,
  EXPLOSION_DURATION,
  EXPLOSION_FRAMES,
  INITIAL_LIVES,
  LEVELS,
  MAX_BOUNCE_DEG,
  PADDLE_H,
  PADDLE_SPEED,
  PADDLE_W,
  PADDLE_Y,
  POINTS_PER_BLOCK,
  SPRITES,
  SPRITESHEET_URL,
  type Ball,
  type Block,
  type Explosion,
  type Paddle,
  type SpriteRect,
} from "./entities";

// Teclas del juego: se les cancela la acción por defecto (scroll, foco).
const GAME_KEYS = new Set(["ArrowLeft", "ArrowRight"]);

const MAX_DT_MS = 50;
const BASE_SPEED = Math.hypot(BASE_BALL_VX, BASE_BALL_VY);

function isTextTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
  );
}

function collideAABB(ball: Ball, block: Block) {
  return (
    ball.x < block.x + block.w &&
    ball.x + ball.w > block.x &&
    ball.y < block.y + block.h &&
    ball.y + ball.h > block.y
  );
}

/**
 * Crea una partida de Arkanoid sobre `canvas` (800×600). Todo el estado vive en este
 * cierre. El HUD, el GAME OVER, la victoria y la pausa los pinta la plataforma.
 * El bucle arranca cuando termina de cargar el spritesheet.
 */
export function createArkanoid(
  canvas: HTMLCanvasElement,
  callbacks: GameCallbacks,
): GameInstance {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { pause() {}, resume() {}, end() {}, destroy() {} };
  }

  // ── Estado ──────────────────────────────────────────────────────────────────
  const paddle: Paddle = {
    x: (CANVAS_W - PADDLE_W) / 2,
    y: PADDLE_Y,
    w: PADDLE_W,
    h: PADDLE_H,
  };
  const ball: Ball = {
    x: 0,
    y: 0,
    w: BALL_SIZE,
    h: BALL_SIZE,
    vx: 0,
    vy: 0,
  };
  let blocks: Block[] = [];
  let explosions: Explosion[] = [];
  let score = 0;
  let lives = INITIAL_LIVES;
  let level = 1;
  const keys = { ArrowLeft: false, ArrowRight: false };

  let paused = false;
  let finished = false; // la partida terminó: sin teclado, sin mouse, sin puntos
  let destroyed = false;
  let ready = false; // el spritesheet ya cargó
  let raf = 0;
  let lastTime: number | null = null;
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
    keys.ArrowLeft = false;
    keys.ArrowRight = false;
    emitStats();
    callbacks.onGameOver(score);
  }

  // ── Reglas ──────────────────────────────────────────────────────────────────
  function initBall() {
    const speed = LEVELS[level - 1].speed;
    ball.x = paddle.x + (paddle.w - ball.w) / 2;
    ball.y = paddle.y - ball.h;
    ball.vx = BASE_BALL_VX * speed;
    ball.vy = BASE_BALL_VY * speed;
  }

  function loadLevel(n: number) {
    level = n;
    blocks = LEVELS[n - 1].blocks.map((b) => ({
      x: BLOCKS_ORIGIN_X + b.col * BLOCK_W,
      y: BLOCKS_ORIGIN_Y + b.row * BLOCK_H,
      w: BLOCK_W,
      h: BLOCK_H,
      color: b.color,
      alive: true,
    }));
    explosions = [];
    initBall();
  }

  /** Rebote en la paleta: el ángulo depende del punto de impacto (SPEC 08). */
  function bounceOffPaddle() {
    const speed = BASE_SPEED * LEVELS[level - 1].speed;
    const offset = Math.max(
      -1,
      Math.min(
        1,
        (ball.x + ball.w / 2 - (paddle.x + paddle.w / 2)) / (paddle.w / 2),
      ),
    );
    const angle = (offset * MAX_BOUNCE_DEG * Math.PI) / 180;
    ball.y = paddle.y - ball.h;
    ball.vx = speed * Math.sin(angle);
    ball.vy = -speed * Math.cos(angle);
  }

  function update(dt: number) {
    // Paleta
    if (keys.ArrowLeft) paddle.x = Math.max(0, paddle.x - PADDLE_SPEED * dt);
    if (keys.ArrowRight)
      paddle.x = Math.min(CANVAS_W - paddle.w, paddle.x + PADDLE_SPEED * dt);

    // Bola
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Paredes (izquierda, derecha y techo)
    if (ball.x <= 0) {
      ball.x = 0;
      ball.vx = Math.abs(ball.vx);
    }
    if (ball.x + ball.w >= CANVAS_W) {
      ball.x = CANVAS_W - ball.w;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y <= 0) {
      ball.y = 0;
      ball.vy = Math.abs(ball.vy);
    }

    // Paleta
    if (
      ball.vy > 0 &&
      ball.x + ball.w > paddle.x &&
      ball.x < paddle.x + paddle.w &&
      ball.y + ball.h >= paddle.y &&
      ball.y + ball.h <= paddle.y + paddle.h + 8
    ) {
      bounceOffPaddle();
    }

    // Bloques: uno por frame
    for (const block of blocks) {
      if (!block.alive || !collideAABB(ball, block)) continue;
      block.alive = false;
      explosions.push({
        x: block.x,
        y: block.y,
        w: block.w,
        h: block.h,
        color: block.color,
        elapsed: 0,
      });
      score += POINTS_PER_BLOCK;
      ball.vy = -ball.vy;
      if (blocks.every((b) => !b.alive)) {
        if (level < LEVELS.length) loadLevel(level + 1);
        else {
          emitStats();
          finish(); // victoria: mismo modal que al perder
          return;
        }
      }
      break;
    }

    // Explosiones
    for (const exp of explosions) exp.elapsed += dt * 1000;
    explosions = explosions.filter((exp) => exp.elapsed < EXPLOSION_DURATION);

    // Bola perdida
    if (ball.y > CANVAS_H) {
      lives--;
      if (lives <= 0) {
        lives = 0;
        finish();
        return;
      }
      initBall();
    }

    emitStats();
  }

  // ── Entrada ─────────────────────────────────────────────────────────────────
  function onKeyDown(e: KeyboardEvent) {
    if (finished || isTextTarget(e.target)) return;
    if (!GAME_KEYS.has(e.code)) return;
    e.preventDefault();
    keys[e.code as keyof typeof keys] = true;
  }

  function onKeyUp(e: KeyboardEvent) {
    if (finished || isTextTarget(e.target)) return;
    if (!GAME_KEYS.has(e.code)) return;
    e.preventDefault();
    keys[e.code as keyof typeof keys] = false;
  }

  function onBlur() {
    keys.ArrowLeft = false;
    keys.ArrowRight = false;
  }

  function onMouseMove(e: MouseEvent) {
    if (paused || finished) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    const mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    paddle.x = Math.max(
      0,
      Math.min(CANVAS_W - paddle.w, mouseX - paddle.w / 2),
    );
  }

  // ── Dibujo ──────────────────────────────────────────────────────────────────
  function drawRect(
    rect: SpriteRect,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    ctx!.drawImage(sheet, rect.sx, rect.sy, rect.sw, rect.sh, x, y, w, h);
  }

  function draw() {
    if (!ctx) return;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    if (!ready) return;

    for (const b of blocks)
      if (b.alive) drawRect(SPRITES.blocks[b.color], b.x, b.y, b.w, b.h);

    for (const exp of explosions) {
      const i = Math.min(Math.floor((exp.elapsed / EXPLOSION_DURATION) * 4), 3);
      drawRect(EXPLOSION_FRAMES[exp.color][i], exp.x, exp.y, exp.w, exp.h);
    }

    drawRect(SPRITES.paddle, paddle.x, paddle.y, paddle.w, paddle.h);
    drawRect(SPRITES.ball, ball.x, ball.y, ball.w, ball.h);
  }

  // ── Bucle principal ─────────────────────────────────────────────────────────
  function loop(ts: number) {
    if (destroyed) return;
    raf = requestAnimationFrame(loop);
    if (paused) return; // congelado: ni se actualiza ni se redibuja
    const dt =
      lastTime === null ? 0 : Math.min(ts - lastTime, MAX_DT_MS) / 1000;
    lastTime = ts;
    if (!finished) update(dt);
    draw();
  }

  // ── API ─────────────────────────────────────────────────────────────────────
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  canvas.addEventListener("mousemove", onMouseMove);

  loadLevel(1);
  emitStats();
  draw();

  sheet.onload = () => {
    if (destroyed) return; // Strict Mode o salida antes de cargar: no arrancar nada
    ready = true;
    raf = requestAnimationFrame(loop);
  };
  sheet.onerror = () => {
    if (!destroyed) console.error("Arkanoid: no se pudo cargar el spritesheet");
  };
  sheet.src = SPRITESHEET_URL;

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
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("mousemove", onMouseMove);
    },
  };
}
