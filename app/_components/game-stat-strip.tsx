"use client";

import { useEffect, useState } from "react";
import { fmt } from "../_lib/data";
import { createClient } from "../_lib/supabase/client";

type Stats = { plays: number; best: number };

/**
 * Franja de estadísticas de la ficha. `Partidas` y `Mejor global` se leen desde el navegador
 * porque la ficha exporta `ensureStatic = "navigation"` y no admite datos sin caché en el servidor.
 * Muestra `—` mientras carga o si la lectura falla.
 */
export function GameStatStrip({ gameId }: { gameId: string }) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    createClient()
      .from("game_stats")
      .select("plays, best")
      .eq("game_id", gameId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data) setStats({ plays: data.plays ?? 0, best: data.best ?? 0 });
      });
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  return (
    <div className="stat-strip">
      <div>
        <div className="l">Partidas</div>
        <div className="v">{stats ? fmt(stats.plays) : "—"}</div>
      </div>
      <div>
        <div className="l">Mejor global</div>
        <div className="v" style={{ color: "var(--magenta)", textShadow: "0 0 6px rgba(255,0,110,0.5)" }}>
          {stats && stats.best > 0 ? fmt(stats.best) : "—"}
        </div>
      </div>
      <div>
        <div className="l">Dificultad</div>
        <div className="v" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
          ★ ★ ★ ☆ ☆
        </div>
      </div>
    </div>
  );
}
