"use client";

import Link from "next/link";
import { useState } from "react";
import { fmt, type Game, type ScoreRow } from "../_lib/data";

const EMPTY_MESSAGE = "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA";

function HallHead() {
  return (
    <div className="hall-head">
      <h1>SALÓN DE LA FAMA</h1>
      <p className="pixel" style={{ fontSize: 10 }}>LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA</p>
    </div>
  );
}

/** Estado de carga de `/salon`: la cabecera real y un panel mientras llegan los puntajes. */
export function HallFallback() {
  return (
    <div className="av-hall fade-in">
      <HallHead />
      <div className="hall-empty" role="status" aria-live="polite">
        <span className="pixel">
          CARGANDO SALÓN<span className="blink">_</span>
        </span>
      </div>
    </div>
  );
}

type SlotKind = "gold" | "silver" | "bronze";

function PodiumSlot({ kind, place, row }: { kind: SlotKind; place: string; row: ScoreRow | undefined }) {
  const champion = kind === "gold";
  if (!row) {
    return (
      <div className={`podium-slot ${kind} empty`}>
        <div className="rank-num">{place}</div>
        <div className="empty-msg">{EMPTY_MESSAGE}</div>
      </div>
    );
  }
  return (
    <div className={`podium-slot ${kind}`}>
      {champion && (
        <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>CAMPEÓN</div>
      )}
      <div className="rank-num" style={champion ? { fontSize: 36, marginTop: 4 } : undefined}>{place}</div>
      <div className="name">{row.name}</div>
      <div className="score" style={champion ? { fontSize: 20 } : undefined}>{fmt(row.score)}</div>
      <div className="date">{row.date}</div>
    </div>
  );
}

export function HallOfFame({
  games,
  leaderboards,
  myBests,
}: {
  games: Game[];
  leaderboards: Record<string, ScoreRow[]>;
  myBests: Record<string, ScoreRow>;
}) {
  const [tab, setTab] = useState(games[0]?.id ?? "");
  const game = games.find((g) => g.id === tab) ?? games[0];
  const rows = leaderboards[tab] ?? [];
  const mine = myBests[tab];

  const medal = (i: number) => (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "");

  return (
    <div className="av-hall fade-in">
      <HallHead />

      <div className="hall-tabs">
        {games.map((g) => (
          <button
            key={g.id}
            className={"chip" + (tab === g.id ? " active" : "")}
            onClick={() => setTab(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="hall-empty">
          <span className="pixel">{EMPTY_MESSAGE}</span>
        </div>
      ) : (
        <>
          <div className="podium">
            <PodiumSlot kind="silver" place="02" row={rows[1]} />
            <PodiumSlot kind="gold" place="01" row={rows[0]} />
            <PodiumSlot kind="bronze" place="03" row={rows[2]} />
          </div>

          <div className="hall-table">
            <div className="th">
              <div>RANGO</div>
              <div>JUGADOR</div>
              <div>PUNTUACIÓN</div>
              <div>FECHA</div>
            </div>
            {rows.map((r, i) => (
              <div
                key={r.name + i}
                className={"tr" + medal(i)}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
                <div className="pl">{r.name}</div>
                <div className="sc">{fmt(r.score)}</div>
                <div className="dt">{r.date}</div>
              </div>
            ))}
            {mine && game && (
              <>
                <div className="tr you-label">▸ TU MEJOR MARCA EN {game.title}</div>
                <div className="tr you" style={{ animationDelay: `${rows.length * 50 + 50}ms` }}>
                  <div className="rk" style={{ color: "var(--yellow)" }}>#{String(mine.rank).padStart(2, "0")}</div>
                  <div className="pl" style={{ color: "var(--yellow)" }}>{mine.name}</div>
                  <div className="sc" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
                    {fmt(mine.score)}
                  </div>
                  <div className="dt">{mine.date}</div>
                </div>
              </>
            )}
          </div>
        </>
      )}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/games" className="btn lg">VOLVER A LA BIBLIOTECA</Link>
      </div>
    </div>
  );
}
