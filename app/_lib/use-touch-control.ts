"use client";

import { useSyncExternalStore } from "react";

/** Variantes del control de movimiento del gamepad táctil. */
export const TOUCH_CONTROL_IDS = ["arrows", "joystick"] as const;

export type TouchControlId = (typeof TOUCH_CONTROL_IDS)[number];

/** Textos del selector del panel de pausa. */
export const TOUCH_CONTROL_LABELS: Record<TouchControlId, string> = {
  arrows: "FLECHAS",
  joystick: "JOYSTICK",
};

export const DEFAULT_TOUCH_CONTROL: TouchControlId = "arrows";

const TOUCH_CONTROL_KEY = "av_touch_control";

const listeners = new Set<() => void>();
let current: TouchControlId | null = null; // null: aún no se leyó del navegador

function readTouchControl(): TouchControlId {
  if (current) return current;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(TOUCH_CONTROL_KEY);
  } catch {}
  current =
    TOUCH_CONTROL_IDS.find((id) => id === stored) ?? DEFAULT_TOUCH_CONTROL;
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Cambia el control de todos los juegos. Sin `localStorage`, dura hasta recargar. */
export function setTouchControl(next: TouchControlId) {
  current = next;
  try {
    localStorage.setItem(TOUCH_CONTROL_KEY, next);
  } catch {}
  listeners.forEach((l) => l());
}

/** Control elegido. El servidor y la primera hidratación ven `DEFAULT_TOUCH_CONTROL`. */
export function useTouchControl(): TouchControlId {
  return useSyncExternalStore(
    subscribe,
    readTouchControl,
    () => DEFAULT_TOUCH_CONTROL,
  );
}
