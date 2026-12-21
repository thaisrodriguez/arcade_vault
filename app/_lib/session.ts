"use client";

import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { createClient } from "./supabase/client";

export type User = { name: string };

const SCORES_KEY = "av_scores";
const NAME_MAX = 10;

const listeners = new Set<() => void>();
let current: User | null = null;
let started = false;

function toUser(session: Session | null): User | null {
  if (!session) return null;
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

export function saveScore(entry: {
  game: string;
  score: number;
  name: string;
}) {
  try {
    const all = JSON.parse(localStorage.getItem(SCORES_KEY) || "[]");
    all.push({ ...entry, at: Date.now() });
    localStorage.setItem(SCORES_KEY, JSON.stringify(all));
  } catch {}
}
