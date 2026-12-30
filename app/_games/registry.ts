import type { ComponentType } from "react";
import { AsteroidsView } from "./asteroids/view";
import { ArkanoidView } from "./arkanoid/view";
import { SnakeView } from "./snake/view";
import { TetrisView } from "./tetris/view";
import type { GameViewProps, TouchControls } from "./types";

/** Juegos con motor real, por `id` del catálogo. Un juego sin motor aquí responde 404 en `/jugar`. */
export const PLAYABLE_GAMES: Record<string, ComponentType<GameViewProps>> = {
  rocas: AsteroidsView,
  tetris: TetrisView,
  arkanoid: ArkanoidView,
  snake: SnakeView,
};

/** Lo que el reproductor necesita saber de cada juego y no sale del catálogo. */
export type GameMeta = {
  /** Línea de controles bajo el marco. */
  controls: string;
  /** Vidas iniciales del HUD, antes del primer `onStats`. */
  lives: number;
  /** Solo en los juegos con las tres skins hechas: muestra el selector. */
  skins?: true;
  /** Teclas del gamepad táctil. */
  touch: TouchControls;
};

export const GAME_META: Record<string, GameMeta> = {
  rocas: {
    controls: "← → ROTAR · ↑ PROPULSAR · ESPACIO DISPARAR",
    lives: 3,
    skins: true,
    touch: {
      directions: { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp" },
      action: { code: "Space", label: "DISPARO" },
      diagonals: true,
    },
  },
  tetris: {
    controls: "← → MOVER · ↑ ROTAR · ↓ BAJAR · ESPACIO CAÍDA",
    lives: 1,
    skins: true,
    touch: {
      // En táctil el botón rota y ↑ hace la caída, al revés que en teclado.
      directions: {
        left: "ArrowLeft",
        right: "ArrowRight",
        up: "Space",
        down: "ArrowDown",
      },
      action: { code: "ArrowUp", label: "ROTAR" },
      repeat: ["left", "right", "down"],
    },
  },
  arkanoid: {
    controls: "MOUSE O ← → MOVER LA PALETA",
    lives: 3,
    skins: true,
    touch: {
      directions: { left: "ArrowLeft", right: "ArrowRight" },
    },
  },
  snake: {
    controls: "FLECHAS O WASD · PULSA UNA DIRECCIÓN PARA EMPEZAR",
    lives: 1,
    skins: true,
    touch: {
      directions: {
        left: "ArrowLeft",
        right: "ArrowRight",
        up: "ArrowUp",
        down: "ArrowDown",
      },
    },
  },
};
