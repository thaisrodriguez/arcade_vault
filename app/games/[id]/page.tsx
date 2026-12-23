import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GameLeaderboard } from "../../_components/game-leaderboard";
import { GameStatStrip } from "../../_components/game-stat-strip";
import { getGame, getGames } from "../../_lib/queries";

// Un id desconocido debe responder 404 real, no un 200 con la UI de "no encontrado".
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const games = await getGames();
  return games.map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/games/[id]">): Promise<Metadata> {
  const { id } = await params;
  const game = await getGame(id);
  return { title: game ? `${game.title} · Arcade Vault` : "Juego no encontrado" };
}

export default async function GameDetailPage({ params }: PageProps<"/games/[id]">) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) notFound();

  return (
    <div className="av-detail fade-in">
      <div>
        <div className="detail-cover">
          <div className={"cover-bg " + game.cover}></div>
        </div>
        <div style={{ marginTop: 20 }} className="detail-info">
          <div className="detail-tags">
            <span>{game.cat}</span>
            <span>1 JUGADOR</span>
            <span>TECLADO / TÁCTIL</span>
            <span>RETRO 1985</span>
          </div>
          <h2 className="neon-cyan">{game.title}</h2>
          <p>{game.long}</p>
          <GameStatStrip gameId={game.id} />
          <div className="detail-actions">
            <Link href={`/games/${game.id}/jugar`} className="btn xl pulse">▶  JUGAR AHORA</Link>
            <Link href="/games" className="btn ghost lg">VOLVER AL VAULT</Link>
          </div>
        </div>
      </div>

      <aside>
        <div className="leaderboard">
          <h3>MEJORES PUNTUACIONES</h3>
          <GameLeaderboard gameId={game.id} />
        </div>
      </aside>
    </div>
  );
}
