import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { GamePlayer } from "../../../_components/game-player";
import { PLAYABLE_GAMES } from "../../../_games/registry";
import { getGame, getGames } from "../../../_lib/queries";

// Un id desconocido debe responder 404 real, no un 200 con la UI de "no encontrado".
export const ensureStatic = "navigation";

// Usa toda la pantalla; el modo táctil respeta la muesca con `env(safe-area-inset-*)`.
// Con el teclado del móvil abierto, la página se encoge y el modal de fin se puede recorrer entero.
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export async function generateStaticParams() {
  const games = await getGames();
  return games.map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/games/[id]/jugar">): Promise<Metadata> {
  const { id } = await params;
  const game = await getGame(id);
  return { title: game ? `Jugando ${game.title} · Arcade Vault` : "Juego no encontrado" };
}

export default async function PlayPage({ params }: PageProps<"/games/[id]/jugar">) {
  const { id } = await params;
  const game = await getGame(id);
  // Un juego sembrado en `games` sin motor registrado no se puede jugar: 404 en vez de una arena vacía.
  if (!game || !Object.hasOwn(PLAYABLE_GAMES, id)) notFound();
  return <GamePlayer game={game} />;
}
