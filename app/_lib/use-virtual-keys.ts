"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const REPEAT_DELAY_MS = 170;
const REPEAT_INTERVAL_MS = 50;

const NO_KEYS: ReadonlySet<string> = new Set();

/** Los motores escuchan el teclado en `window`: reciben esto igual que una tecla real. */
function send(type: "keydown" | "keyup", code: string, repeat = false) {
  window.dispatchEvent(
    new KeyboardEvent(type, { code, repeat, bubbles: true, cancelable: true }),
  );
}

/**
 * Teclado virtual del gamepad táctil. Con `enabled` en falso no envía `keydown`.
 *
 * Suelta todo al deshabilitarse, al desmontarse y si la página pierde el foco, se
 * oculta o gira. En esos casos llama a `onInterrupt`: el dedo puede seguir en la
 * pantalla y quien usa el hook debe ignorarlo hasta que se levante.
 */
export function useVirtualKeys(enabled: boolean, onInterrupt: () => void) {
  // Tecla pulsada → su temporizador de repetición (`undefined` si no repite).
  const held = useRef(new Map<string, number | undefined>());
  const latestOnInterrupt = useRef(onInterrupt);
  const [pressed, setPressed] = useState(NO_KEYS);

  useEffect(() => {
    latestOnInterrupt.current = onInterrupt;
  });

  const release = useCallback((code: string) => {
    if (!held.current.has(code)) return;
    window.clearTimeout(held.current.get(code));
    held.current.delete(code);
    send("keyup", code);
    setPressed(new Set(held.current.keys()));
  }, []);

  const press = useCallback(
    (code: string, repeat = false) => {
      if (!enabled || held.current.has(code)) return;

      const tick = () => {
        held.current.set(code, window.setTimeout(tick, REPEAT_INTERVAL_MS));
        send("keydown", code, true);
      };
      held.current.set(
        code,
        repeat ? window.setTimeout(tick, REPEAT_DELAY_MS) : undefined,
      );
      setPressed(new Set(held.current.keys()));
      send("keydown", code);
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) return;

    const interrupt = () => {
      latestOnInterrupt.current();
      for (const code of [...held.current.keys()]) release(code);
    };
    const onVisibility = () => {
      if (document.hidden) interrupt();
    };
    const orientation = window.matchMedia("(orientation: portrait)");

    window.addEventListener("blur", interrupt);
    document.addEventListener("visibilitychange", onVisibility);
    orientation.addEventListener("change", interrupt);
    return () => {
      window.removeEventListener("blur", interrupt);
      document.removeEventListener("visibilitychange", onVisibility);
      orientation.removeEventListener("change", interrupt);
      interrupt();
    };
  }, [enabled, release]);

  /** `pressed` son las teclas activas, para pintar los controles. */
  return { pressed, press, release };
}
