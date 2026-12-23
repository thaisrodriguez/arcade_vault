"use client";

import { useEffect, useState } from "react";
import { fmt, formatScoreDate, type ScoreRow } from "../_lib/data";
import { createClient } from "../_lib/supabase/client";

const TOP = 10;
const EMPTY_MESSAGE = "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA";

/**
 * Top 10 de la ficha. Se lee desde el navegador porque la ficha exporta
 * `ensureStatic = "navigation"` y no admite datos sin caché en el servidor.
 */
export function GameLeaderboard({ gameId }: { gameId: string }) {
  const [rows, setRows] = useState<ScoreRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    createClient()
      .from("game_leaderboard")
      .select("player_name, score, created_at, rank")
      .eq("game_id", gameId)
      .lte("rank", TOP)
      .order("rank")
      .order("created_at")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) return setFailed(true);
        setRows(
          data.slice(0, TOP).map((r) => ({
            rank: Number(r.rank ?? 0),
            name: r.player_name ?? "",
            score: r.score ?? 0,
            date: r.created_at ? formatScoreDate(r.created_at) : "",
          })),
        );
      });
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  if (failed) {
    return (
      <div className="lb-empty" role="alert">
        NO SE PUDO CARGAR EL RANKING. RECARGA LA PÁGINA.
      </div>
    );
  }
  if (!rows) {
    return (
      <div className="lb-empty" role="status" aria-live="polite">
        CARGANDO<span className="blink">_</span>
      </div>
    );
  }
  if (rows.length === 0) return <div className="lb-empty">{EMPTY_MESSAGE}</div>;

  return (
    <>
      {rows.map((r, i) => (
        <div
          key={r.name + i}
          className={"lb-row" + (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")}
        >
          <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
          <div className="pl">
            {r.name}
            <div style={{ fontSize: 10, color: "var(--ink-faint)", letterSpacing: "0.1em" }}>{r.date}</div>
          </div>
          <div className="sc">{fmt(r.score)}</div>
        </div>
      ))}
    </>
  );
}
