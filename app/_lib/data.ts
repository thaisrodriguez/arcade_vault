export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type AccentColor = "cyan" | "magenta" | "green" | "yellow";

/** Una partida de `scores_feed`. `ageSeconds` lo calcula la base: el servidor no lee la hora. */
export type FeedRow = {
  id: string;
  gameId: string;
  name: string;
  score: number;
  ageSeconds: number;
};

/** Ficha de catálogo tal como sale de la tabla `games`. */
export type Game = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;
  color: AccentColor;
};

/** Ficha con las estadísticas reales de `game_stats`. `best` 0 = sin partidas. */
export type GameWithStats = Game & { best: number; plays: number };

export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string;
};

export const CATS = ["TODOS", "ARCADE", "PUZZLE", "SHOOTER", "VERSUS"] as const;
export type CategoryFilter = (typeof CATS)[number];

export const fmt = (n: number) => n.toLocaleString("es-ES");

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** «hace N min» (u horas o días) a partir de una antigüedad en segundos. */
export function formatAge(seconds: number): string {
  if (seconds < 60) return "hace unos segundos";
  if (seconds < 3600) return `hace ${Math.floor(seconds / 60)} min`;
  if (seconds < 86400) return `hace ${Math.floor(seconds / 3600)} h`;
  return `hace ${Math.floor(seconds / 86400)} d`;
}

/** `dd/mm/aaaa` en UTC, igual en servidor y navegador. Recibe una fecha ISO dada, nunca la hora actual. */
export const formatScoreDate = (iso: string) => dateFormat.format(new Date(iso));
