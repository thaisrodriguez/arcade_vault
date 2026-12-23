import Link from "next/link";
import { fmt, formatAge, type FeedRow, type Game } from "../_lib/data";
import { getGames, getRecentScores, getTopToday } from "../_lib/queries";

const EMPTY_MESSAGE = "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA";

const rankClass = (i: number) => (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "");

function ActivityShell({ ticker, top }: { ticker: React.ReactNode; top: React.ReactNode }) {
  return (
    <div className="activity-grid">
      <div className="activity-card">
        <div className="ac-head">
          <div className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</div>
        </div>
        {ticker}
      </div>

      <div className="activity-card">
        <div className="ac-head">
          <div className="ac-title pixel neon-magenta">▸ TOP JUGADORES · HOY</div>
          <Link href="/salon" className="lb-link">VER SALÓN →</Link>
        </div>
        {top}
      </div>
    </div>
  );
}

/** Estado de carga del bloque de actividad: mismas tarjetas, sin datos. */
export function HomeActivityFallback() {
  const loading = (
    <div className="lb-empty" role="status" aria-live="polite">
      CARGANDO<span className="blink">_</span>
    </div>
  );
  return <ActivityShell ticker={loading} top={loading} />;
}

/**
 * Últimas partidas y TOP de las últimas 24 h, con datos reales de `scores_feed`.
 * Sin caché: la Home la envuelve en `<Suspense>`.
 */
export async function HomeActivity() {
  const [games, top, recent] = await Promise.all([getGames(), getTopToday(5), getRecentScores(7)]);
  const byId = new Map<string, Game>(games.map((g) => [g.id, g]));
  const gameTitle = (r: FeedRow) => byId.get(r.gameId)?.title ?? r.gameId.toUpperCase();
  const best = top[0]?.score || 1;

  const ticker =
    recent.length === 0 ? (
      <div className="lb-empty">{EMPTY_MESSAGE}</div>
    ) : (
      <div className="ticker">
        {recent.map((r, i) => (
          <div key={r.id} className="tick-row" style={{ animationDelay: i * 60 + "ms" }}>
            <span className={"tk-p neon-" + (byId.get(r.gameId)?.color ?? "cyan")}>{r.name}</span>
            <span className="tk-mid">▸ {gameTitle(r)}</span>
            <span className="tk-s">+{fmt(r.score)}</span>
            <span className="tk-t">{formatAge(r.ageSeconds)}</span>
          </div>
        ))}
      </div>
    );

  const topList =
    top.length === 0 ? (
      <div className="lb-empty">{EMPTY_MESSAGE}</div>
    ) : (
      <div className="top-list">
        {top.map((r, i) => (
          <div key={r.id} className={"top-row" + rankClass(i)}>
            <span className="tp-rk">#{String(i + 1).padStart(2, "0")}</span>
            <span className="tp-bar">
              <span className="tp-fill" style={{ width: Math.max(4, Math.round((r.score / best) * 100)) + "%" }}></span>
            </span>
            <span className="tp-p">{r.name}</span>
            <span className="tp-g">{gameTitle(r)}</span>
            <span className="tp-s">{fmt(r.score)}</span>
          </div>
        ))}
      </div>
    );

  return <ActivityShell ticker={ticker} top={topList} />;
}
