"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { TouchControls, TouchDirection } from "../_games/types";
import {
  useTouchControl,
  type TouchControlId,
} from "../_lib/use-touch-control";
import { useVirtualKeys } from "../_lib/use-virtual-keys";

const DIRECTIONS: { id: TouchDirection; label: string }[] = [
  { id: "up", label: "Arriba" },
  { id: "left", label: "Izquierda" },
  { id: "right", label: "Derecha" },
  { id: "down", label: "Abajo" },
];

/** Sectores de 45° en el sentido de las agujas del reloj, desde la derecha (el eje y crece hacia abajo). */
const SECTORS_8: TouchDirection[][] = [
  ["right"],
  ["right", "down"],
  ["down"],
  ["down", "left"],
  ["left"],
  ["left", "up"],
  ["up"],
  ["up", "right"],
];

/** Centro de cada control sin dirección, en proporción a su radio. */
const DEAD_ZONE: Record<TouchControlId, number> = {
  arrows: 0.2,
  joystick: 0.3,
};

/** Medio sector de ↑ en el joystick sin diagonales: 60° en total, para no soltar piezas de Tetris sin querer. */
const STICK_UP_HALF_ANGLE = Math.PI / 6;

/** Recorrido máximo de la palanca, en proporción al radio de la base. */
const STICK_TRAVEL = 0.5;

const CENTER = { x: 0, y: 0 };

/** Direcciones que marca un punto, con `x` e `y` relativos al centro y al radio del control. */
function directionsAt(
  x: number,
  y: number,
  control: TouchControlId,
  diagonals: boolean,
): TouchDirection[] {
  if (Math.hypot(x, y) < DEAD_ZONE[control]) return [];
  if (diagonals) {
    const sector = Math.round(Math.atan2(y, x) / (Math.PI / 4));
    return SECTORS_8[(sector + 8) % 8];
  }
  if (control === "joystick" && y < 0) {
    if (Math.atan2(Math.abs(x), -y) <= STICK_UP_HALF_ANGLE) return ["up"];
    return [x < 0 ? "left" : "right"];
  }
  if (Math.abs(x) >= Math.abs(y)) return [x < 0 ? "left" : "right"];
  return [y < 0 ? "up" : "down"];
}

/**
 * Gamepad común a todos los juegos: movimiento a la izquierda y acción a la derecha.
 * Se renderiza siempre y el CSS lo muestra solo si el puntero principal es táctil.
 */
export function TouchGamepad({
  touch,
  enabled,
}: {
  touch: TouchControls;
  /** Falso en pausa y tras el fin de la partida. */
  enabled: boolean;
}) {
  const control = useTouchControl();
  const [stick, setStick] = useState(CENTER);

  // Cada zona sigue a un solo dedo. `null`: ninguno, o uno que hay que ignorar hasta que se levante.
  const movePointer = useRef<number | null>(null);
  const actionPointer = useRef<number | null>(null);
  const active = useRef<TouchDirection[]>([]);

  const { pressed, press, release } = useVirtualKeys(enabled, () => {
    movePointer.current = null;
    actionPointer.current = null;
    active.current = [];
    setStick(CENTER);
  });

  const { action, directions } = touch;
  const isOn = (id: TouchDirection) => {
    const code = directions[id];
    return code !== undefined && pressed.has(code);
  };

  const moveTo = (next: TouchDirection[]) => {
    const previous = active.current;
    active.current = next;
    for (const id of previous) {
      const code = directions[id];
      if (code && !next.includes(id)) release(code);
    }
    for (const id of next) {
      const code = directions[id];
      if (code && !previous.includes(id))
        press(code, touch.repeat?.includes(id));
    }
  };

  const track = (e: PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const radius = rect.width / 2;
    const x = (e.clientX - rect.left - radius) / radius;
    const y = (e.clientY - rect.top - radius) / radius;
    moveTo(directionsAt(x, y, control, !!touch.diagonals));
    if (control === "joystick") {
      const scale = STICK_TRAVEL / Math.max(STICK_TRAVEL, Math.hypot(x, y));
      setStick({ x: x * scale, y: y * scale });
    }
  };

  const onMoveEnd = (e: PointerEvent) => {
    if (movePointer.current !== e.pointerId) return;
    movePointer.current = null;
    moveTo([]);
    setStick(CENTER);
  };

  const onActionEnd = (e: PointerEvent) => {
    if (!action || actionPointer.current !== e.pointerId) return;
    actionPointer.current = null;
    release(action.code);
  };

  const moveHandlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      e.preventDefault();
      if (!enabled || movePointer.current !== null) return;
      movePointer.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      track(e);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (movePointer.current === e.pointerId) track(e);
    },
    onPointerUp: onMoveEnd,
    onPointerCancel: onMoveEnd,
    onLostPointerCapture: onMoveEnd,
  };

  return (
    <div
      className="touch-gamepad"
      role="group"
      aria-label="Controles táctiles"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="touch-move-zone">
        {control === "arrows" ? (
          <div className="touch-pad" {...moveHandlers}>
            {/* La pieza se inclina, pero la zona táctil no: las medidas salen de .touch-pad. */}
            <div
              className="touch-cross"
              style={{
                transform: `perspective(400px) rotateX(${(isOn("up") ? 9 : 0) - (isOn("down") ? 9 : 0)}deg) rotateY(${(isOn("right") ? 9 : 0) - (isOn("left") ? 9 : 0)}deg)`,
              }}
            >
              {DIRECTIONS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  tabIndex={-1}
                  className={`touch-arrow ${id}`}
                  aria-label={label}
                  disabled={!directions[id]}
                  data-on={isOn(id) || undefined}
                />
              ))}
            </div>
          </div>
        ) : (
          <div
            className="touch-stick"
            role="group"
            aria-label="Joystick"
            {...moveHandlers}
          >
            {DIRECTIONS.map(({ id }) => (
              <span
                key={id}
                className={`touch-stick-mark ${id}`}
                data-off={!directions[id] || undefined}
                data-on={isOn(id) || undefined}
              />
            ))}
            {/* La palanca mide la mitad que la base: su 100 % es el radio. */}
            <div
              className="touch-stick-knob"
              data-held={stick !== CENTER || undefined}
              style={{
                transform: `translate(${stick.x * 100}%, ${stick.y * 100}%)`,
              }}
            />
          </div>
        )}
      </div>

      <div className="touch-action-zone">
        {action && (
          <button
            type="button"
            tabIndex={-1}
            className="touch-action"
            data-on={pressed.has(action.code) || undefined}
            onPointerDown={(e) => {
              e.preventDefault(); // no toma el foco
              if (!enabled || actionPointer.current !== null) return;
              actionPointer.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              press(action.code);
            }}
            onPointerUp={onActionEnd}
            onPointerCancel={onActionEnd}
            onLostPointerCapture={onActionEnd}
          >
            {action.label}
          </button>
        )}
      </div>
    </div>
  );
}
