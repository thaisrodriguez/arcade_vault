import type { RefObject } from "react";
import type { SkinId } from "./skins";

export type GameStats = { score: number; lives: number; level: number };

export type GameCallbacks = {
  /** Al iniciar y cada vez que cambia score, vidas o nivel (no en cada frame). */
  onStats: (stats: GameStats) => void;
  /** Una sola vez por partida: por quedarse sin vidas o por `end()`. */
  onGameOver: (finalScore: number) => void;
};

export type GameInstance = {
  pause: () => void;
  resume: () => void;
  /** Termina con el puntaje actual y dispara `onGameOver`. */
  end: () => void;
  /** Cambia la apariencia y redibuja al momento, también en pausa o tras el fin. */
  setSkin?(skin: SkinId): void;
  /** Quita listeners, cancela el frame y no dispara callbacks. */
  destroy: () => void;
};

/** Lo que el reproductor puede pedirle a un juego montado. */
export type GameControls = { end: () => void };

export type GameViewProps = GameCallbacks & {
  paused: boolean;
  /** Los juegos sin skins la ignoran. */
  skin: SkinId;
  /** El juego registra aquí sus controles al montarse y los limpia al desmontarse. */
  controlsRef: RefObject<GameControls | null>;
};

export type TouchDirection = "up" | "down" | "left" | "right";

/** Qué tecla envía cada control del gamepad táctil. */
export type TouchControls = {
  /** Tecla (`event.code`) de cada dirección. Una dirección ausente se ve atenuada y no responde. */
  directions: Partial<Record<TouchDirection, string>>;
  /** Botón de la derecha. Sin `action` no se muestra. */
  action?: { code: string; label: string };
  /** Direcciones que repiten `keydown` mientras se mantienen pulsadas. */
  repeat?: TouchDirection[];
  /** Permite dos direcciones contiguas a la vez. */
  diagonals?: true;
};
