"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_SKIN, SKIN_IDS, type SkinId } from "../_games/skins";

const SKIN_KEY = "av_skin";

const listeners = new Set<() => void>();
let current: SkinId | null = null; // null: aún no se leyó del navegador

function readSkin(): SkinId {
  if (current) return current;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(SKIN_KEY);
  } catch {}
  current = SKIN_IDS.find((id) => id === stored) ?? DEFAULT_SKIN;
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Cambia la skin de todos los juegos. Sin `localStorage`, dura hasta recargar. */
export function setSkin(next: SkinId) {
  current = next;
  try {
    localStorage.setItem(SKIN_KEY, next);
  } catch {}
  listeners.forEach((l) => l());
}

/** Skin elegida. El servidor y la primera hidratación ven `DEFAULT_SKIN`. */
export function useSkin(): SkinId {
  return useSyncExternalStore(subscribe, readSkin, () => DEFAULT_SKIN);
}
