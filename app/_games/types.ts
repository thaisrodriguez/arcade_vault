import type { RefObject } from "react";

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
  /** Quita listeners, cancela el frame y no dispara callbacks. */
  destroy: () => void;
};

/** Lo que el reproductor puede pedirle a un juego montado. */
export type GameControls = { end: () => void };

export type GameViewProps = GameCallbacks & {
  paused: boolean;
  /** El juego registra aquí sus controles al montarse y los limpia al desmontarse. */
  controlsRef: RefObject<GameControls | null>;
};
