import type { ComponentType } from "react";
import { AsteroidsView } from "./asteroids/view";
import type { GameViewProps } from "./types";

/** Juegos con motor real, por `id` del catálogo. Un juego sin motor aquí responde 404 en `/jugar`. */
export const PLAYABLE_GAMES: Record<string, ComponentType<GameViewProps>> = {
  rocas: AsteroidsView,
};
