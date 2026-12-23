"use client";

import { useEffect, useRef } from "react";
import type { GameInstance, GameViewProps } from "../types";
import { createArkanoid } from "./engine";

/** Monta el canvas de Arkanoid. El motor vive mientras el componente esté montado. */
export function ArkanoidView({
  paused,
  onStats,
  onGameOver,
  controlsRef,
}: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameInstance | null>(null);
  // Los callbacks cambian de identidad en cada render; el motor se crea una sola vez
  // y llama siempre a los últimos.
  const latest = useRef({ onStats, onGameOver });

  useEffect(() => {
    latest.current = { onStats, onGameOver };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createArkanoid(canvas, {
      onStats: (s) => latest.current.onStats(s),
      onGameOver: (score) => latest.current.onGameOver(score),
    });
    gameRef.current = game;
    controlsRef.current = { end: () => game.end() };
    return () => {
      game.destroy();
      gameRef.current = null;
      controlsRef.current = null;
    };
  }, [controlsRef]);

  useEffect(() => {
    if (paused) gameRef.current?.pause();
    else gameRef.current?.resume();
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      width={800}
      height={600}
      aria-label="Juego ARKANOID: rompe los bloques con la bola y la paleta"
      role="img"
    />
  );
}
