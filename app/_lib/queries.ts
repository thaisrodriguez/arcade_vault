import { cacheLife, cacheTag } from "next/cache";
import { formatScoreDate } from "./data";
import type { AccentColor, Category, FeedRow, Game, GameWithStats, ScoreRow } from "./data";
import type { Database } from "./supabase/database.types";
import { createClient as createPublicClient } from "./supabase/public";
import { createClient as createServerClient } from "./supabase/server";

/**
 * Consultas del servidor a Supabase (SPEC 06).
 * - El catálogo (`games`) casi no cambia: se cachea y se lee con el cliente sin cookies.
 * - Las estadísticas dependen de `scores`: no se cachean. Quien las llame debe hacerlo
 *   dentro de un `<Suspense>` (con `cacheComponents`, leer datos sin caché fuera de uno falla el build).
 */

type GameRow = Database["public"]["Tables"]["games"]["Row"];

function toGame(row: GameRow): Game {
  return {
    id: row.id,
    title: row.title,
    short: row.short,
    long: row.long,
    // `category` y `color` tienen un check en la tabla que limita sus valores.
    cat: row.category as Category,
    cover: row.cover,
    color: row.color as AccentColor,
  };
}

/** Catálogo completo en orden de `sort_order`. En caché durante horas. */
export async function getGames(): Promise<Game[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("games");

  const { data, error } = await createPublicClient()
    .from("games")
    .select("*")
    .order("sort_order");
  if (error) throw new Error("No se pudo leer el catálogo de juegos.");
  return data.map(toGame);
}

export async function getGame(id: string): Promise<Game | undefined> {
  const games = await getGames();
  return games.find((g) => g.id === id);
}

/** Catálogo con `best` y `plays` reales. Sin caché: llamar dentro de `<Suspense>`. */
export async function getGamesWithStats(): Promise<GameWithStats[]> {
  const games = await getGames();

  const { data, error } = await createPublicClient()
    .from("game_stats")
    .select("game_id, plays, best");
  if (error)
    throw new Error("No se pudieron leer las estadísticas de los juegos.");

  const stats = new Map(data.map((s) => [s.game_id, s]));
  return games.map((g) => ({
    ...g,
    best: stats.get(g.id)?.best ?? 0,
    plays: stats.get(g.id)?.plays ?? 0,
  }));
}

type LeaderboardRow = Database["public"]["Views"]["game_leaderboard"]["Row"];

function toScoreRow(row: LeaderboardRow): ScoreRow {
  return {
    rank: Number(row.rank ?? 0),
    name: row.player_name ?? "",
    score: row.score ?? 0,
    date: row.created_at ? formatScoreDate(row.created_at) : "",
  };
}

/**
 * Ranking por juego: el mejor puntaje de cada jugador, de mayor a menor, hasta `limit` filas.
 * Un juego sin partidas no aparece en el resultado. Sin caché: llamar dentro de `<Suspense>`.
 */
export async function getLeaderboards(limit: number): Promise<Record<string, ScoreRow[]>> {
  const { data, error } = await createPublicClient()
    .from("game_leaderboard")
    .select("game_id, player_name, score, created_at, rank")
    .lte("rank", limit)
    .order("game_id")
    .order("rank")
    .order("created_at");
  if (error) throw new Error("No se pudo leer el ranking.");

  const byGame: Record<string, ScoreRow[]> = {};
  for (const row of data as LeaderboardRow[]) {
    if (!row.game_id) continue;
    const rows = (byGame[row.game_id] ??= []);
    if (rows.length < limit) rows.push(toScoreRow(row));
  }
  return byGame;
}

/**
 * Mejor marca y posición del usuario en cada juego donde ha jugado. Vacío para invitados
 * (sin sesión o con sesión anónima). Lee la sesión: sin caché, dentro de `<Suspense>`.
 */
export async function getMyBests(): Promise<Record<string, ScoreRow>> {
  const supabase = await createServerClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub || claims.is_anonymous) return {};

  const { data, error } = await supabase
    .from("game_leaderboard")
    .select("game_id, player_name, score, created_at, rank")
    .eq("user_id", claims.sub);
  if (error) throw new Error("No se pudo leer tu mejor marca.");

  const mine: Record<string, ScoreRow> = {};
  for (const row of data as LeaderboardRow[]) {
    if (row.game_id) mine[row.game_id] = toScoreRow(row);
  }
  return mine;
}

type FeedDbRow = Database["public"]["Views"]["scores_feed"]["Row"];

function toFeedRow(row: FeedDbRow): FeedRow {
  return {
    id: row.id ?? "",
    gameId: row.game_id ?? "",
    name: row.player_name ?? "",
    score: row.score ?? 0,
    ageSeconds: Number(row.age_seconds ?? 0),
  };
}

/** Los `limit` mejores puntajes de las últimas 24 h, de cualquier juego. Sin caché: dentro de `<Suspense>`. */
export async function getTopToday(limit: number): Promise<FeedRow[]> {
  const { data, error } = await createPublicClient()
    .from("scores_feed")
    .select("id, game_id, player_name, score, age_seconds")
    .lte("age_seconds", 86400)
    .order("score", { ascending: false })
    .order("created_at")
    .limit(limit);
  if (error) throw new Error("No se pudo leer el top de hoy.");
  return (data as FeedDbRow[]).map(toFeedRow);
}

/** Las últimas `limit` partidas guardadas, de la más reciente a la más antigua. Sin caché: dentro de `<Suspense>`. */
export async function getRecentScores(limit: number): Promise<FeedRow[]> {
  const { data, error } = await createPublicClient()
    .from("scores_feed")
    .select("id, game_id, player_name, score, age_seconds")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error("No se pudo leer la actividad reciente.");
  return (data as FeedDbRow[]).map(toFeedRow);
}
