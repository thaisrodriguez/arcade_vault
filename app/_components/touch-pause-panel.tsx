"use client";

import Link from "next/link";
import { SKIN_IDS, SKIN_LABELS } from "../_games/skins";
import { setSkin, useSkin } from "../_lib/use-skin";
import {
  setTouchControl,
  TOUCH_CONTROL_IDS,
  TOUCH_CONTROL_LABELS,
  useTouchControl,
} from "../_lib/use-touch-control";

/** Opciones excluyentes, todas a la vista: se eligen con un toque. */
function Choice<T extends string>({
  legend,
  name,
  ids,
  labels,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  ids: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="pause-choice">
      <legend>{legend}</legend>
      <div>
        {ids.map((id) => (
          <label key={id}>
            <input
              type="radio"
              name={name}
              checked={id === value}
              onChange={() => onChange(id)}
            />
            <span>{labels[id]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Pausa del modo táctil: reúne lo que no cabe en la barra. El CSS la oculta con ratón. */
export function TouchPausePanel({
  exitHref,
  hasSkins,
  onResume,
  onEnd,
}: {
  exitHref: string;
  hasSkins: boolean;
  onResume: () => void;
  onEnd: () => void;
}) {
  const skin = useSkin();
  const control = useTouchControl();

  return (
    <div
      className="touch-pause-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="touch-pause-title"
    >
      <div className="pause-body">
        <h2 id="touch-pause-title">EN PAUSA</h2>
        <button
          type="button"
          className="btn yellow pause-resume"
          autoFocus
          onClick={onResume}
        >
          REANUDAR
        </button>
        <div className="pause-options">
          {hasSkins && (
            <Choice
              legend="Skin"
              name="pause-skin"
              ids={SKIN_IDS}
              labels={SKIN_LABELS}
              value={skin}
              onChange={setSkin}
            />
          )}
          <Choice
            legend="Control"
            name="pause-control"
            ids={TOUCH_CONTROL_IDS}
            labels={TOUCH_CONTROL_LABELS}
            value={control}
            onChange={setTouchControl}
          />
        </div>
        <div className="pause-exit">
          <button type="button" className="btn magenta" onClick={onEnd}>
            FIN
          </button>
          <Link href={exitHref} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>
    </div>
  );
}
