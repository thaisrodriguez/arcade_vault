"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PLAYABLE_GAMES } from "../_games/registry";
import type { GameControls, GameStats } from "../_games/types";
import { fmt, type Game } from "../_lib/data";
import { saveScore, useUser } from "../_lib/session";

const LIVES = 3;
const INITIAL_STATS: GameStats = { score: 0, lives: LIVES, level: 1 };

/**
 * Reproductor. Si el juego tiene motor real (`PLAYABLE_GAMES`), el HUD sale de él;
 * si no, la arena es una maqueta y el puntaje sube solo.
 */
export function GamePlayer({ game }: { game: Game }) {
  const user = useUser();
  const GameView = PLAYABLE_GAMES[game.id];
  const controlsRef = useRef<GameControls | null>(null);
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS);
  const [runKey, setRunKey] = useState(0);
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [typedName, setTypedName] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const name = typedName ?? user?.name ?? "INVITADO";
  const hudScore = GameView ? stats.score : score;
  const hudLives = GameView ? stats.lives : LIVES;
  const level = GameView ? stats.level : 1 + Math.floor(score / 2500);

  useEffect(() => {
    if (GameView || over || paused) return;
    const t = setInterval(() => setScore((s) => s + Math.floor(10 + Math.random() * 90)), 220);
    return () => clearInterval(t);
  }, [GameView, over, paused]);

  const restart = () => {
    setStats(INITIAL_STATS);
    setRunKey((k) => k + 1);
    setScore(0);
    setPaused(false);
    setOver(false);
    setSaved(false);
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>{name}</div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{fmt(hudScore)}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(Math.max(hudLives, 0)).trim() || "—"}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button className="btn yellow" onClick={() => setPaused((p) => !p)}>
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button className="btn magenta" onClick={() => (GameView ? controlsRef.current?.end() : setOver(true))}
          >
            FIN
          </button>
          <Link href={`/games/${game.id}`} className="btn ghost">SALIR</Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {GameView ? (
            <GameView
              key={runKey}
              paused={paused}
              controlsRef={controlsRef}
              onStats={setStats}
              onGameOver={(finalScore) => {
                setScore(finalScore);
                setOver(true);
              }}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div className="crt-content" style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}>
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>EN PAUSA</div>
                <div className="mono" style={{ fontSize: 11, color: "var(--ink-dim)", marginTop: 10, letterSpacing: "0.16em" }}>
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {GameView && game.id === "rocas" && (
        <p
          className="mono"
          style={{ fontSize: 11, color: "var(--ink-dim)", letterSpacing: "0.16em", textAlign: "center", marginTop: 16 }}
        >
          ← → ROTAR · ↑ PROPULSAR · ESPACIO DISPARAR
        </p>
      )}

      {over && (
        <div className="modal-bd" role="dialog" aria-modal="true" aria-label="Fin del juego">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{fmt(score)}</div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={name}
                  onChange={(e) => setTypedName(e.target.value.toUpperCase().slice(0, 10))}
                  placeholder="TUS INICIALES"
                  aria-label="Tus iniciales"
                />
                <button
                  className="btn yellow"
                  onClick={() => {
                    saveScore({ game: game.id, score, name });
                    setSaved(true);
                  }}
                >
                  GUARDAR PUNTUACIÓN
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            <div className="actions">
              <button className="btn" onClick={restart}>JUGAR DE NUEVO</button>
              <Link href="/games" className="btn magenta">VOLVER AL VAULT</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
