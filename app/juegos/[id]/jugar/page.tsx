import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GamePlayer } from "../../../_components/game-player";
import { GAMES, getGame } from "../../../_lib/data";

// Un id desconocido debe responder 404 real, no un 200 con la UI de "no encontrado".
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/juegos/[id]/jugar">): Promise<Metadata> {
  const { id } = await params;
  const game = getGame(id);
  return { title: game ? `Jugando ${game.title} · Arcade Vault` : "Juego no encontrado" };
}

export default async function PlayPage({ params }: PageProps<"/juegos/[id]/jugar">) {
  const { id } = await params;
  const game = getGame(id);
  if (!game) notFound();
  return <GamePlayer game={game} />;
}
