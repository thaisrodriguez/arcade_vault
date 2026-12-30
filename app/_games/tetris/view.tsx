"use client";

import { useEffect, useRef } from "react";
import type { GameInstance, GameViewProps } from "../types";
import { createTetris } from "./engine";

/** Monta el tablero y la siguiente pieza de Tetris. El motor vive mientras el componente esté montado. */
export function TetrisView({
  paused,
  skin,
  onStats,
  onGameOver,
  controlsRef,
}: GameViewProps) {
  const boardRef = useRef<HTMLCanvasElement>(null);
  const nextRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameInstance | null>(null);
  // Los callbacks cambian de identidad en cada render; el motor se crea una sola vez
  // y llama siempre a los últimos. La skin viaja aquí para no recrear el motor al cambiarla.
  const latest = useRef({ onStats, onGameOver, skin });

  useEffect(() => {
    latest.current = { onStats, onGameOver, skin };
  });

  useEffect(() => {
    const board = boardRef.current;
    const next = nextRef.current;
    if (!board || !next) return;
    const game = createTetris(
      board,
      next,
      {
        onStats: (s) => latest.current.onStats(s),
        onGameOver: (score) => latest.current.onGameOver(score),
      },
      latest.current.skin,
    );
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

  useEffect(() => {
    gameRef.current?.setSkin?.(skin);
  }, [skin]);

  return (
    <>
      <canvas
        ref={boardRef}
        className="tetris-board"
        width={300}
        height={600}
        aria-label="Juego TETRIS: encaja las piezas para limpiar líneas"
        role="img"
      />
      <div className="tetris-next">
        <span className="tetris-next-label">SIGUIENTE</span>
        <canvas
          ref={nextRef}
          width={120}
          height={120}
          aria-label="Siguiente pieza"
          role="img"
        />
      </div>
    </>
  );
}
