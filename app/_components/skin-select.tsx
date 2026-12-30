"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { SKIN_IDS, SKIN_LABELS } from "../_games/skins";
import { setSkin, useSkin } from "../_lib/use-skin";

const optionId = (index: number) => `skin-option-${SKIN_IDS[index]}`;

/**
 * Desplegable de skin. No es un `<select>` porque su menú lo dibuja el sistema
 * operativo y no admite los estilos de la página. El foco se queda en el botón y,
 * al cerrar, se suelta para que el teclado vuelva al juego.
 */
export function SkinSelect() {
  const skin = useSkin();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const blurOnKeyUp = useRef(false);

  const show = () => {
    setActive(SKIN_IDS.indexOf(skin));
    setOpen(true);
    triggerRef.current?.focus(); // Safari no enfoca los botones al hacer clic
  };

  const close = () => {
    setOpen(false);
    triggerRef.current?.blur();
  };

  const choose = (index: number) => {
    setSkin(SKIN_IDS[index]);
    close();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return;
      setOpen(false);
      triggerRef.current?.blur();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Tab") return;
    e.stopPropagation(); // el juego escucha en window: aquí no debe moverse ni disparar

    const last = SKIN_IDS.length - 1;
    switch (e.key) {
      case "Enter":
      case " ":
        if (e.repeat) break;
        if (open) {
          // El foco se suelta con la tecla: si no, su repetición llegaría al juego.
          setSkin(SKIN_IDS[active]);
          setOpen(false);
          blurOnKeyUp.current = true;
        } else show();
        break;
      case "ArrowDown":
        if (open) setActive(Math.min(active + 1, last));
        else show();
        break;
      case "ArrowUp":
        if (open) setActive(Math.max(active - 1, 0));
        else show();
        break;
      case "Home":
        setActive(0);
        break;
      case "End":
        setActive(last);
        break;
      case "Escape":
        close();
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  return (
    <div className="skin-select" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="btn"
        role="combobox"
        aria-label="Skin del juego"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="skin-options"
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => {
          if (e.key === " ") e.preventDefault(); // Firefox haría clic otra vez
          if (blurOnKeyUp.current && (e.key === " " || e.key === "Enter"))
            e.currentTarget.blur();
        }}
        onBlur={() => {
          setOpen(false);
          blurOnKeyUp.current = false;
        }}
      >
        <span className="skin-select-label" aria-hidden="true">
          SKIN
        </span>
        <span className="skin-select-value">{SKIN_LABELS[skin]}</span>
      </button>
      <ul
        id="skin-options"
        role="listbox"
        aria-label="Skin del juego"
        hidden={!open}
        onMouseDown={(e) => e.preventDefault()} // conserva el foco en el botón
      >
        {SKIN_IDS.map((id, index) => (
          <li
            key={id}
            id={optionId(index)}
            role="option"
            aria-selected={id === skin}
            className={index === active ? "active" : undefined}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(index)}
          >
            {SKIN_LABELS[id]}
          </li>
        ))}
      </ul>
    </div>
  );
}
