"use client";

import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { createClient } from "./supabase/client";

export type User = { name: string };

const GUEST_NAME_KEY = "av_guest_name";
const NAME_MAX = 10;

const listeners = new Set<() => void>();
let current: User | null = null;
let started = false;

function toUser(session: Session | null): User | null {
  // Una sesión anónima (invitado que guardó un puntaje) no es una cuenta: sigue siendo invitado.
  if (!session || session.user.is_anonymous) return null;
  const meta = session.user.user_metadata?.name;
  const raw =
    typeof meta === "string" && meta.trim()
      ? meta
      : (session.user.email?.split("@")[0] ?? "PLAYER1");
  return { name: raw.trim().toUpperCase().slice(0, NAME_MAX) };
}

function setCurrent(next: User | null) {
  // Conserva la referencia si el nombre no cambió, para no re-renderizar de más.
  if (current?.name === next?.name) return;
  current = next;
  listeners.forEach((l) => l());
}

function start() {
  if (started) return;
  started = true;
  const supabase = createClient();
  supabase.auth
    .getSession()
    .then(({ data }) => setCurrent(toUser(data.session)));
  supabase.auth.onAuthStateChange((_event, session) =>
    setCurrent(toUser(session)),
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

/** Current user (null for guests). Server render and first hydration see null. */
export function useUser(): User | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

export async function signOut() {
  await createClient().auth.signOut();
}

export type SaveResult =
  | { ok: true }
  | { ok: false; reason: "name-taken" | "error" };

/** Nombre que el invitado escribió la última vez que guardó un puntaje ("" si no hay). */
export function readGuestName(): string {
  try {
    return (localStorage.getItem(GUEST_NAME_KEY) ?? "").slice(0, NAME_MAX);
  } catch {
    return "";
  }
}

/**
 * Guarda un puntaje en `scores`. Con cuenta, `name` debe ser su nombre de usuario (la RLS lo exige).
 * Sin cuenta, antes comprueba que el nombre no sea de un usuario registrado y abre una sesión
 * anónima; el nombre se recuerda en `localStorage` solo si el guardado sale bien.
 */
export async function saveScore(entry: {
  game: string;
  score: number;
  name: string;
}): Promise<SaveResult> {
  const supabase = createClient();
  const name = entry.name.trim().toUpperCase().slice(0, NAME_MAX);
  if (!name) return { ok: false, reason: "error" };

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const session = sessionData.session;
    const isGuest = !session || session.user.is_anonymous;

    if (isGuest) {
      const { data: free, error } = await supabase.rpc("username_available", { name });
      if (error) return { ok: false, reason: "error" };
      if (!free) return { ok: false, reason: "name-taken" };
      if (!session) {
        const { error: anonError } = await supabase.auth.signInAnonymously();
        if (anonError) return { ok: false, reason: "error" };
      }
    }

    const { error } = await supabase
      .from("scores")
      .insert({ game_id: entry.game, score: entry.score, player_name: name });
    if (error) return { ok: false, reason: "error" };

    if (isGuest) {
      try {
        localStorage.setItem(GUEST_NAME_KEY, name);
      } catch {}
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "error" };
  }
}
