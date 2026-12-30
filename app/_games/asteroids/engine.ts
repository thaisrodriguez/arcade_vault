import type { SkinId } from "../skins";
import type { GameCallbacks, GameInstance } from "../types";
import {
  Asteroid,
  Bullet,
  dist,
  H,
  Particle,
  POINTS,
  POWERUP_DROP_CHANCE,
  POWERUP_DURATION,
  PowerUp,
  rand,
  Ship,
  W,
  type Keys,
} from "./entities";
import { ASTEROIDS_SKINS } from "./skins";

type State = "playing" | "dead" | "gameover";

// Teclas del juego: se les cancela la acción por defecto (scroll, clic en botón).
const GAME_KEYS = new Set(["ArrowUp", "ArrowLeft", "ArrowRight", "Space"]);

const START_LIVES = 3;
const START_ASTEROIDS = 4;

function isFormTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/**
 * Crea una partida de Asteroids sobre `canvas` (resolución interna 800×600).
 * Todo el estado vive en este cierre. El HUD y el GAME OVER los pinta la
 * plataforma; aquí solo se dibuja el espacio de juego y el contador 3x.
 */
export function createAsteroids(
  canvas: HTMLCanvasElement,
  callbacks: GameCallbacks,
  skin: SkinId,
): GameInstance {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { pause() {}, resume() {}, end() {}, setSkin() {}, destroy() {} };
  }

  // ── Entrada ─────────────────────────────────────────────────────────────────
  const keys: Keys = {};
  const justPressed: Keys = {};

  function pressed(code: string) {
    const val = justPressed[code];
    justPressed[code] = false;
    return val;
  }

  function onKeyDown(e: KeyboardEvent) {
    if (finished || isFormTarget(e.target)) return;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (paused) return;
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
  }

  function onKeyUp(e: KeyboardEvent) {
    if (finished) return;
    keys[e.code] = false; // también si el foco pasó a un campo con la tecla pulsada
    if (isFormTarget(e.target)) return;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
  }

  // ── Estado ──────────────────────────────────────────────────────────────────
  const ship = new Ship();
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  let powerUps: PowerUp[] = [];
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let state: State = "playing";
  let deadTimer = 0;
  let powerUpSpawned = false;
  let killsSinceSpawn = 0;

  let paused = false;
  let finished = false; // la partida terminó: sin teclado, sin puntos
  let destroyed = false;
  let raf = 0;
  let lastTime: number | null = null;
  let lastStats = "";
  let palette = ASTEROIDS_SKINS[skin];

  function emitStats() {
    const key = `${score}|${lives}|${level}`;
    if (key === lastStats) return;
    lastStats = key;
    callbacks.onStats({ score, lives, level });
  }

  function finish() {
    if (finished) return;
    finished = true;
    state = "gameover";
    for (const code of Object.keys(keys)) keys[code] = false;
    callbacks.onGameOver(score);
  }

  function spawnAsteroids(count: number) {
    const SAFE_DIST = 130;
    for (let i = 0; i < count; i++) {
      let x: number, y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }

  function nextLevel() {
    level++;
    bullets = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    ship.reset();
    spawnAsteroids(3 + level);
    emitStats();
  }

  function explode(x: number, y: number, count = 8) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }

  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    emitStats();
    if (lives <= 0) {
      finish();
    } else {
      state = "dead";
      deadTimer = 2;
    }
  }

  // ── Update ──────────────────────────────────────────────────────────────────
  function update(dt: number) {
    if (state === "gameover") {
      particles.forEach((p) => p.update(dt));
      particles = particles.filter((p) => !p.dead);
      return;
    }

    if (state === "dead") {
      deadTimer -= dt;
      particles.forEach((p) => p.update(dt));
      particles = particles.filter((p) => !p.dead);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) {
        state = "playing";
        ship.reset();
      }
      return;
    }

    // Disparar
    if (pressed("Space")) {
      bullets.push(...ship.tryShoot());
    }

    ship.update(dt, keys);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    particles.forEach((p) => p.update(dt));
    powerUps.forEach((p) => p.update(dt));

    bullets = bullets.filter((b) => !b.dead);
    particles = particles.filter((p) => !p.dead);
    powerUps = powerUps.filter((p) => !p.dead);

    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        ship.tripleShot = POWERUP_DURATION;
      }
    }

    // Bala vs asteroide
    const newAsteroids: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          newAsteroids.push(...a.split());
          if (!powerUpSpawned) {
            killsSinceSpawn++;
            const guaranteed = killsSinceSpawn >= 5;
            if (guaranteed || Math.random() < POWERUP_DROP_CHANCE) {
              powerUps.push(new PowerUp(a.x, a.y));
              powerUpSpawned = true;
            }
          }
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(newAsteroids);
    bullets = bullets.filter((b) => !b.dead);
    emitStats();

    // Nave vs asteroide
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
    }

    // Nivel completado
    if (state === "playing" && asteroids.length === 0) nextLevel();
  }

  // ── Draw ────────────────────────────────────────────────────────────────────
  function draw() {
    if (!ctx) return;
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, W, H);

    particles.forEach((p) => p.draw(ctx, palette));
    asteroids.forEach((a) => a.draw(ctx, palette));
    powerUps.forEach((p) => p.draw(ctx, palette));
    bullets.forEach((b) => b.draw(ctx, palette));
    ship.draw(ctx, palette);

    // Único texto del canvas: el contador del power-up (el HUD lo pone la plataforma).
    if (ship.tripleShot > 0 && !finished) {
      ctx.fillStyle = palette.counter;
      ctx.font = "15px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(`3x  ${ship.tripleShot.toFixed(1)}s`, 14, 26);
    }
  }

  // ── Bucle principal ─────────────────────────────────────────────────────────
  function loop(ts: number) {
    if (destroyed) return;
    raf = requestAnimationFrame(loop);
    if (paused) return; // congelado: ni se actualiza ni se redibuja
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
    lastTime = ts;
    update(dt);
    draw();
  }

  // ── API ─────────────────────────────────────────────────────────────────────
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  spawnAsteroids(START_ASTEROIDS);
  emitStats();
  raf = requestAnimationFrame(loop);

  return {
    pause() {
      if (paused || destroyed) return;
      paused = true;
      for (const code of Object.keys(justPressed)) justPressed[code] = false;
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
      palette = ASTEROIDS_SKINS[next];
      draw(); // el bucle no pinta en pausa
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
