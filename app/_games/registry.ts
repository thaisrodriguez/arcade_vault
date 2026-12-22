import type { ComponentType } from "react";
import { AsteroidsView } from "./asteroids/view";
import type { GameViewProps } from "./types";

/** Juegos con motor real, por `id` del catálogo. Los demás usan la maqueta del reproductor. */
export const PLAYABLE_GAMES: Record<string, ComponentType<GameViewProps>> = {
  rocas: AsteroidsView,
};
