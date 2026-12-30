"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GAME_META, PLAYABLE_GAMES } from "../_games/registry";
import type { GameControls, GameStats } from "../_games/types";
import { fmt, type Game } from "../_lib/data";
import {
  readGuestName,
  saveScore,
  useUser,
  type SaveResult,
} from "../_lib/session";
import { useSkin } from "../_lib/use-skin";
import { SkinSelect } from "./skin-select";
import { TouchGamepad } from "./touch-gamepad";
import { TouchPausePanel } from "./touch-pause-panel";

const initialStats = (lives: number): GameStats => ({
  score: 0,
  lives,
  level: 1,
});

/**
 * Reproductor. Todo juego del catálogo tiene motor en `PLAYABLE_GAMES` (la página
 * responde 404 si no) y el HUD sale de él.
 */
export function GamePlayer({ game }: { game: Game }) {
  const user = useUser();
  const skin = useSkin();
  const GameView = PLAYABLE_GAMES[game.id];
  const meta = GAME_META[game.id];
  const controlsRef = useRef<GameControls | null>(null);
  const [stats, setStats] = useState<GameStats>(() => initialStats(meta.lives));
  const [runKey, setRunKey] = useState(0);
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [typedName, setTypedName] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Oculta el nav y el footer en modo táctil. Va en un efecto porque Next conserva
  // montadas las rutas anteriores: al ocultarlas, solo corre esta limpieza.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.playing = "";
    return () => {
      delete root.dataset.playing;
    };
  }, []);

  // Con cuenta, el nombre es el usuario y no se edita. El invitado escribe el suyo.
  const name = user ? user.name : (typedName ?? guestName);

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    const result: SaveResult = await saveScore({ game: game.id, score, name });
    setSaving(false);
    if (result.ok) setSaved(true);
    else
      setSaveError(
        result.reason === "name-taken"
          ? "ESE NOMBRE PERTENECE A UN JUGADOR REGISTRADO. ESCRIBE OTRO."
          : "NO SE PUDO GUARDAR TU PUNTUACIÓN. INTÉNTALO DE NUEVO.",
      );
  };

  const restart = () => {
    setStats(initialStats(meta.lives));
    setRunKey((k) => k + 1);
    setScore(0);
    setPaused(false);
    setOver(false);
    setSaved(false);
    setSaving(false);
    setSaveError(null);
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {user?.name ?? "INVITADO"}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{fmt(stats.score)}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">
              {"♥ ".repeat(Math.max(stats.lives, 0)).trim() || "—"}
            </div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(stats.level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          {meta.skins && <SkinSelect />}
          <button className="btn yellow" onClick={() => setPaused((p) => !p)}>
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            className="btn magenta"
            onClick={() => controlsRef.current?.end()}
          >
            FIN
          </button>
          <Link href={`/games/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      <div className="touch-bar">
        <div className="hud-stat">
          <div className="l">Puntos</div>
          <div className="v">{fmt(stats.score)}</div>
        </div>
        <div className="hud-stat lives">
          <div className="l">Vidas</div>
          <div className="v">
            {stats.lives > 3
              ? `♥×${stats.lives}`
              : "♥".repeat(Math.max(stats.lives, 0)) || "—"}
          </div>
        </div>
        <div className="hud-stat level">
          <div className="l">Nivel</div>
          <div className="v">{String(stats.level).padStart(2, "0")}</div>
        </div>
        <button
          type="button"
          className="touch-pause"
          aria-label={paused ? "Reanudar" : "Pausar"}
          data-paused={paused || undefined}
          onClick={() => setPaused((p) => !p)}
        />
      </div>

      <div className="crt">
        <div className="crt-screen">
          <GameView
            key={runKey}
            paused={paused}
            skin={skin}
            controlsRef={controlsRef}
            onStats={setStats}
            onGameOver={(finalScore) => {
              setScore(finalScore);
              setGuestName(readGuestName());
              setOver(true);
            }}
          />
          {paused && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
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

      <TouchGamepad touch={meta.touch} enabled={!paused && !over} />

      {paused && !over && (
        <TouchPausePanel
          exitHref={`/games/${game.id}`}
          hasSkins={!!meta.skins}
          onResume={() => setPaused(false)}
          onEnd={() => controlsRef.current?.end()}
        />
      )}

      <p
        className="mono player-controls"
        style={{
          fontSize: 11,
          color: "var(--ink-dim)",
          letterSpacing: "0.16em",
          textAlign: "center",
          marginTop: 16,
        }}
      >
        {meta.controls}
      </p>

      {over && (
        <div
          className="modal-bd"
          role="dialog"
          aria-modal="true"
          aria-label="Fin del juego"
        >
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{fmt(score)}</div>
            {saved ? (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            ) : (
              <>
                {user && (
                  <>
                    <div className="final-label">GUARDAR COMO</div>
                    <div className="final-name">{user.name}</div>
                  </>
                )}
                <div className="input-row">
                  {!user && (
                    <input
                      value={name}
                      onChange={(e) => {
                        setTypedName(e.target.value.toUpperCase().slice(0, 10));
                        setSaveError(null);
                      }}
                      placeholder="TU NOMBRE"
                      aria-label="Tu nombre"
                      aria-invalid={saveError ? true : undefined}
                      disabled={saving}
                    />
                  )}
                  <button
                    className="btn yellow"
                    onClick={save}
                    disabled={saving || !name.trim()}
                  >
                    {saving ? "GUARDANDO…" : "GUARDAR PUNTUACIÓN"}
                  </button>
                </div>
                {saveError && (
                  <div role="alert" className="save-error">
                    {saveError}
                  </div>
                )}
              </>
            )}
            <div className="actions">
              <button className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/games" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
