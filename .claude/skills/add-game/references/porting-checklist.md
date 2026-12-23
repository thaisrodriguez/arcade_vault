# Checklist de portado desde `referencias/started-games/`

Cada juego de referencia es HTML + JS puro con variables globales. No se puede montar tal cual en React: no se puede pausar, destruir ni sobrevivir a Strict Mode. Se porta a un módulo con ciclo de vida (SPEC 05).

La spec debe dejar claras estas decisiones; no las resuelvas tú.

## Qué cambia al portar

| En el original                                             | En el módulo                                                          |
| ---------------------------------------------------------- | --------------------------------------------------------------------- |
| Variables globales (`score`, `state`, `ship`…)             | Estado dentro del cierre de `create<Juego>`                           |
| `document.getElementById('canvas')`                        | `canvas` recibido como argumento                                      |
| `window.addEventListener` que nunca se quita               | Listeners nombrados, quitados en `destroy()`                          |
| `requestAnimationFrame` sin forma de detenerlo             | Guardar el id y `cancelAnimationFrame` en `destroy()`                 |
| HUD dibujado en el canvas o en el DOM (`#score`, `#lines`) | `onStats` hacia el HUD de la plataforma                               |
| Pantallas GAME OVER y PAUSA propias                        | Se eliminan: `onGameOver` abre el modal; la pausa es de la plataforma |
| Reinicio con una tecla (Espacio, Enter)                    | Se elimina: `JUGAR DE NUEVO` crea un motor nuevo                      |
| `justPressed` consumido al leer                            | Se conserva la lógica, sin cambiarla                                  |
| Clases que leen `ctx` y `keys` globales                    | `draw(ctx)`, `update(dt, keys)`                                       |
| Constantes sueltas                                         | Constantes exportadas y tipadas en `entities.ts`                      |

## Qué se conserva

Reglas, física, velocidades, puntos y balance, **sin cambios** (se compara contra el original, que queda en `referencias/` solo lectura). Cualquier ajuste va en otra spec.

## Qué debe quedar en el canvas

Solo información propia del juego que la plataforma no tiene dónde mostrar (por ejemplo el contador `3x` de ROCAS). Todo lo que sea puntaje, vidas, nivel o estado de fin se quita.

## Notas por referencia (verificar leyendo la carpeta)

**02-asteroids** — ya integrado como `rocas` (SPEC 05). Es el modelo.

**03-tetris**

- `index.html` define `<canvas id="board">` de 300×600 y un `next-canvas` de 120×120 más un HUD en DOM (`#score`, `#lines`, `#level`) y un overlay compartido para PAUSA y GAME OVER. `style.css` aporta el tema retro.
- Sin vidas: decidir cómo se muestra `Vidas` en el HUD (¿se oculta, se amplía `GameStats`?). Hay `lines`, que no existe en `GameStats`.
- Canvas vertical (1:2) frente al marco CRT 4:3: decidir cómo encaja, y dónde va «siguiente pieza».
- Puntos: `LINE_SCORES × nivel`, caída suave +1 por fila, caída dura +2 por celda; velocidad por nivel `max(100, 1000 − (nivel−1)×90)` ms. Anotar los números exactos en los criterios.
- Rotación con wall kicks `[0, ±1, ±2]`, fantasma de la pieza a `globalAlpha = 0.2`.
- El juego termina cuando una pieza nueva no cabe (`endGame`).

**04-arkanoid**

- `game.js` + `levels.js` (5 niveles con `blocks[]` y `ballSpeedMultiplier`) + `assets/spritesheet.js` y `assets/` con el spritesheet y dos mp3 (`ball-bounce`, `break-sound`). Canvas de 800×600.
- 3 vidas; estados `playing`, `paused`, `gameover`, `win`. Decidir qué pasa al ganar el último nivel (¿`onGameOver` con el puntaje? ¿modal?).
- Los sprites y sonidos viven en `referencias/`, que no se toca: decidir si se copian a `public/` o se reemplazan por dibujo en canvas, y si el sonido entra o se deja fuera como en la SPEC 05.
- Trae su propio `specs/`, `.agents/` y `CLAUDE.md`: ignorarlos. La spec nueva va en el `specs/` de este repo.

## Juego sin referencia

El motor se escribe desde cero con el mismo contrato (`GameInstance`, `GameCallbacks`). La spec debe listar de forma explícita, porque no hay original con qué comparar:

- Reglas y condiciones de fin de partida.
- Entidades, tamaños y constantes (velocidades, radios, tiempos, puntos).
- Controles.
- Qué reporta `onStats` y qué cuenta como `level` y `lives` (o por qué no aplican).
- Cómo se verifica cada regla en el navegador.

## Trampas conocidas

- **Strict Mode:** el efecto monta, desmonta y vuelve a montar. Sin `destroy()` correcto quedan dos juegos y velocidad doble.
- **Foco en botones:** `Espacio` activa el último botón pulsado. Hace falta `preventDefault` en `keydown` y `keyup`, y si no basta, quitar el foco del botón tras el clic.
- **Campo de nombre del modal:** el motor, tras terminar, ignora el teclado y no intercepta teclas con el foco en un `input`.
- **Renders de más:** `onStats` solo al cambiar un valor, no en cada frame.
- **Servidor:** nada de `window`, `document` ni `Image` al importar el módulo.
- **Canvas borroso o desbordado:** resolución interna fija, `aspect-ratio` en CSS y revisión a 375 px.
