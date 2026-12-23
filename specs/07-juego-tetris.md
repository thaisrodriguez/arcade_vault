# SPEC 07 — Segundo juego real: Tetris (TETRIS)

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 04, SPEC 05, SPEC 06
> **Date:** 2026-12-23
> **Objective:** Portar el juego de `referencias/started-games/03-tetris/` a un módulo TypeScript y jugarlo en `/games/tetris/jugar`, con ficha en el catálogo de Supabase, HUD, pausa, fin de partida y leaderboard reales, sin cambiar ROCAS.

## Por qué existe este spec

La SPEC 05 portó ROCAS y fijó el patrón (módulo con `create` y `destroy`, registro `PLAYABLE_GAMES`, HUD de la plataforma). La SPEC 06 conectó el catálogo y los puntajes a Supabase: un juego sembrado en `games` y registrado en `PLAYABLE_GAMES` ya tiene ficha, ranking, Salón, TOP y ACTIVIDAD sin más código. Esta spec aplica ese patrón por segunda vez, con Tetris.

El `game.js` original no se puede montar tal cual en React: usa variables globales, busca dos canvas y un HUD con `document.getElementById`, registra un `keydown` en `document` que nunca quita, lleva su propio `requestAnimationFrame` (con `cancelAnimationFrame` solo al pausar o terminar), dibuja su overlay de PAUSA y GAME OVER, y trae un selector de tema claro/oscuro. Por eso se porta a un módulo con ciclo de vida.

Tetris es el primer juego que no encaja del todo en el contrato de ROCAS:

- **Sin vidas.** La decisión es tratarlo como un juego de **una vida**: el HUD muestra `♥` y, al bloquearse el tablero, pasa a `—` y termina la partida. `GameStats` no cambia.
- **Dos canvas.** El tablero es 300×600 (1:2) y el marco CRT es 4:3. El tablero va centrado y la «siguiente pieza» en un segundo `<canvas>` a la derecha, sin alinear con el tablero.
- **Hay que sacar del reproductor lo que está fijo para ROCAS** (la línea de controles con `game.id === "rocas"` y las 3 vidas iniciales), porque con dos juegos deja de ser válido.

El catálogo ya no tiene la ficha antigua `caida` (SPEC 06 la quitó), así que Tetris entra como ficha nueva.

## Alcance

**Dentro:**

- Motor en `app/_games/tetris/`, portado de `game.js` con las mismas reglas: tablero 10×20, 8 piezas (I, O, T, S, Z, J, L y la «N» tipo tuerca 3×3 con hueco), rotación horaria con _wall kicks_ `[0, -1, 1, -2, 2]`, caída automática, soft drop, hard drop, pieza fantasma, vista previa de la siguiente pieza, limpieza de líneas, niveles cada 10 líneas y velocidad por nivel.
- API `createTetris(canvas, nextCanvas, callbacks)` que devuelve `GameInstance` (`pause`, `resume`, `end`, `destroy`), con el mismo `GameCallbacks` de la SPEC 05.
- Componente cliente `TetrisView` que monta los dos `<canvas>`, crea el motor al montar y lo destruye al desmontar. Cumple `GameViewProps` sin cambios.
- Línea nueva en `PLAYABLE_GAMES` (`registry.ts`): `tetris: TetrisView`.
- Datos por juego en el registro para lo que hoy está fijo a ROCAS: la línea de controles y las vidas iniciales del HUD (`GAME_META`). `game-player.tsx` los lee en lugar de `game.id === "rocas"` y de `INITIAL_STATS` con 3 vidas.
- HUD de la plataforma alimentado por el juego: `Puntuación`, `Vidas` (una sola `♥`) y `Nivel` reales. Se quitan del canvas el HUD, `LINES`, el panel de controles y el overlay de PAUSA y GAME OVER. Las líneas no se muestran.
- Una sola vida: al bloquearse el tablero (la pieza nueva colisiona al aparecer) se reporta `lives: 0` y se abre el modal `FIN DEL JUEGO` con el puntaje real.
- `PAUSA`, `REANUDAR`, `FIN` y `JUGAR DE NUEVO` funcionan igual que en ROCAS. La tecla `P` del original no se porta: la pausa es solo el botón de la plataforma.
- Ficha en el catálogo: migración `supabase/migrations/20261223000100_add_tetris_game.sql` con un `insert` en `games` (`id: tetris`, `title: TETRIS`, categoría `PUZZLE`, color `magenta`, cover `cover-tetro`, `sort_order: 2`) aplicada con el MCP de Supabase.
- Layout del juego dentro del marco CRT: el tablero centrado a toda la altura de la pantalla 4:3 y el canvas de «siguiente pieza» más a la derecha, a otra altura, con una etiqueta `SIGUIENTE` en HTML. Reglas CSS nuevas al final de `app/globals.css`.
- Línea de controles bajo el marco: `← → MOVER · ↑ ROTAR · ↓ BAJAR · ESPACIO CAÍDA`.
- Diseño de la etiqueta `SIGUIENTE` y de la posición del segundo canvas con `/frontend-design` (CLAUDE.md).

**Fuera de alcance (para specs futuras):**

- Selector de tema claro/oscuro del original (la plataforma ya tiene su tema CRT) y su clave `tetris-theme` en `localStorage`.
- Panel lateral de controles y botón «Reiniciar» del original: los sustituyen la línea de controles bajo el marco y `JUGAR DE NUEVO`.
- La tecla `P` para pausar.
- Mostrar `LINES` en el HUD o ampliar `GameStats`.
- Controles táctiles y cualquier ajuste móvil más allá de que el tablero escale y quepa.
- Sonido, música y efectos de audio.
- Cambios de reglas o de balance respecto al original (incluidos puntos, velocidades y la pieza «N»).
- Los otros juegos pendientes (Arkanoid).
- Anti-trampas, topes de puntaje por juego y cualquier cambio en el esquema de Supabase más allá del `insert` en `games`.
- Tests automatizados.
- Modificar o mover `referencias/started-games/03-tetris/`.

## Modelo de datos

El juego no persiste nada nuevo. Los puntajes se guardan con el `saveScore` de la SPEC 06 en `scores`, con `game_id = 'tetris'`. No hay cambios de esquema.

El contrato `GameStats`, `GameCallbacks`, `GameInstance`, `GameControls` y `GameViewProps` de `app/_games/types.ts` **no cambia**. Tetris reporta:

```ts
onStats({ score, lives, level });
// lives: 1 durante la partida, 0 al terminar (antes de onGameOver)
// level: Math.floor(lines / 10) + 1
```

Motor en `app/_games/tetris/`:

```ts
// engine.ts
export function createTetris(
  canvas: HTMLCanvasElement, // tablero 300×600
  nextCanvas: HTMLCanvasElement, // siguiente pieza 120×120
  callbacks: GameCallbacks,
): GameInstance;

// entities.ts: COLS, ROWS, BLOCK, COLORS, PIECES, LINE_SCORES y los tipos Piece, Board
```

Datos por juego en `app/_games/registry.ts` (junto a `PLAYABLE_GAMES`):

```ts
export type GameMeta = {
  controls: string; // línea bajo el marco
  lives: number; // vidas iniciales del HUD antes del primer onStats
};
export const GAME_META: Record<string, GameMeta>;
// rocas:  { controls: "← → ROTAR · ↑ PROPULSAR · ESPACIO DISPARAR", lives: 3 }
// tetris: { controls: "← → MOVER · ↑ ROTAR · ↓ BAJAR · ESPACIO CAÍDA", lives: 1 }
```

Fila de `games` (migración nueva, no se edita la de la SPEC 06):

```sql
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'tetris',
  'TETRIS',
  'Encaja las piezas antes de que el techo te aplaste.',
  'Piezas geométricas descienden desde la oscuridad, incluida una tuerca con hueco. Muévelas, rótalas y encájalas para limpiar líneas. Cada 10 líneas subes de nivel y la caída se acelera. Tienes una sola vida: si el tablero se llena, la partida termina.',
  'PUZZLE',
  'cover-tetro',
  'magenta',
  2
);
```

Reglas portadas del original (sin cambios):

| Concepto              | Valor                                                  |
| --------------------- | ------------------------------------------------------ |
| Tablero               | 10 columnas × 20 filas, celda de 30 px (300×600)       |
| Piezas                | 8 tipos, elegidos al azar de forma uniforme            |
| Puntos por líneas     | `[0, 100, 300, 500, 800][líneas] × nivel`              |
| Soft drop (`↓`)       | +1 punto por fila; si no puede bajar, bloquea la pieza |
| Hard drop (`Espacio`) | +2 puntos por celda recorrida y bloquea la pieza       |
| Nivel                 | `floor(líneas / 10) + 1`                               |
| Intervalo de caída    | `max(100, 1000 − (nivel − 1) × 90)` ms                 |
| Fin                   | la pieza nueva colisiona al aparecer                   |
| Fantasma              | misma pieza proyectada abajo con `globalAlpha = 0.2`   |

Convenciones:

- Resolución interna fija: tablero 300×600 y siguiente 120×120. El escalado es solo CSS.
- Todo el estado vive dentro del cierre de `createTetris`. No hay variables globales de módulo mutables.
- Las clases y funciones reciben contexto y estado como argumento, no leen globales.
- El módulo no toca `window` ni `document` al importarse, solo dentro de `createTetris`.
- Los listeners de teclado se registran en `window` y se quitan en `destroy()`. `preventDefault()` en `keydown` y `keyup` de `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight` y `Space`, salvo si el foco está en un `input` o `textarea`.
- El color de la cuadrícula, que el original leía de una variable CSS del tema, pasa a una constante (`#22222e`).
- `onStats` se llama al iniciar y solo cuando cambia score, vidas o nivel, no en cada frame.
- `dt` con tope de 50 ms (convención de la SPEC 05), para que volver de otra pestaña no encadene caídas.
- Tras `end()` o el fin por tablero lleno, el motor ignora el teclado y no suma más puntos.
- La partida empieza en el estado del original: tablero vacío, puntaje 0, nivel 1, una pieza activa y una siguiente.

## Plan de implementación

1. Crear `app/_games/tetris/entities.ts` con `COLS`, `ROWS`, `BLOCK`, `COLORS`, `PIECES` y `LINE_SCORES` y los tipos de pieza y tablero, portados de `game.js` (líneas 1 a 35 y las funciones puras `createBoard`, `randomPiece`, `rotateCW`). Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores.
2. Crear `app/_games/tetris/engine.ts` con `createTetris`: estado en el cierre, `collide`, `tryRotate`, `merge`, `clearLines`, `ghostY`, `hardDrop`, `softDrop`, `lockPiece`, `spawn`, dibujo del tablero y de la siguiente pieza, teclado con `preventDefault`, bucle con `requestAnimationFrame`, `pause`, `resume`, `end` y `destroy`. Se llama a `onStats` y `onGameOver` (con `lives: 0` antes de `onGameOver`). Prueba: `tsc` y `eslint` sin errores y revisar que `destroy()` cancela el frame y quita los listeners.
3. Crear `app/_games/tetris/view.tsx` (`TetrisView`) con los dos `<canvas>` (`width={300} height={600}` y `width={120} height={120}`), la etiqueta `SIGUIENTE` y el mismo patrón de efectos que `AsteroidsView`. Agregar al final de `app/globals.css` las reglas del tablero (altura 100 % del `.crt-screen`, proporción 1:2, centrado en horizontal), de la siguiente pieza (a la derecha, a otra altura) y de la etiqueta. Antes de escribir, volver a mirar cómo `.crt-screen` y `.game-canvas` fijan el tamaño. Prueba: `tsc` y `eslint` sin errores; la app se ve igual porque nadie usa aún el módulo.
4. Agregar `tetris: TetrisView` a `PLAYABLE_GAMES` y `GAME_META` en `app/_games/registry.ts`. Modificar `app/_components/game-player.tsx` para leer la línea de controles y las vidas iniciales de `GAME_META[game.id]` en lugar de `game.id === "rocas"` y de `INITIAL_STATS` con 3 vidas. Prueba: `tsc` y `eslint` sin errores y ROCAS se ve y se juega igual (3 vidas, línea de controles de ROCAS).
5. Crear `supabase/migrations/20261223000100_add_tetris_game.sql` con el `insert` en `games` y aplicarla con `apply_migration` del MCP de Supabase. Sin regenerar tipos (no cambia el esquema). Prueba: `list_tables` muestra `games` con 2 filas (`rocas`, `tetris`) y `get_advisors` de seguridad no reporta avisos nuevos.
6. Verificar en el navegador los criterios de aceptación, incluido el ancho de 375 px, el guardado de un puntaje y su aparición en ficha, Salón y Home, y limpiar lo que sobre. Antes, reiniciar `npm run dev` con `rm -rf .next` para que el catálogo cacheado (`getGames`, horas) incluya la ficha nueva. Prueba: se cumplen todos los criterios.

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y lista `/`, `/games`, `/games/[id]`, `/games/[id]/jugar`, `/about`, `/auth` y `/salon`.
- [ ] `npx eslint app` no reporta errores ni avisos y `npx tsc --noEmit` no reporta errores.
- [ ] `supabase/migrations/20261223000100_add_tetris_game.sql` existe en el repositorio y `list_tables` del MCP muestra `games` con 2 filas (`rocas` y `tetris`).
- [ ] `get_advisors` de seguridad no reporta avisos nuevos.
- [ ] `/games/tetris/jugar` muestra el tablero 10×20 centrado en el marco, una pieza cayendo, la «siguiente pieza» en un segundo canvas más a la derecha y sin alinear con el tablero, y ningún texto dibujado en los canvas.
- [ ] La partida empieza con `Puntuación` 0, `Vidas` ♥ (una sola) y `Nivel` 01 en el HUD de la plataforma, sin parpadeo de tres corazones al cargar.
- [ ] `←` y `→` mueven la pieza, `↑` y `X` la rotan, `↓` la baja una fila y `Espacio` la deja caer. Pulsar flechas y `Espacio` no hace scroll en la página.
- [ ] `↓` suma 1 punto por fila y `Espacio` suma 2 puntos por celda recorrida, visibles en el HUD.
- [ ] Limpiar 1, 2, 3 y 4 líneas a la vez suma 100, 300, 500 y 800 puntos multiplicados por el nivel actual.
- [ ] Al limpiar 10 líneas `Nivel` sube a 02 y la caída se acelera según `max(100, 1000 − (nivel − 1) × 90)` ms.
- [ ] La pieza fantasma se ve con transparencia donde aterrizaría la pieza actual.
- [ ] La rotación pegada a una pared se desplaza hasta 2 columnas (wall kick) en lugar de bloquearse cuando hay espacio.
- [ ] Aparecen las 8 piezas, incluida la «N» (tuerca 3×3 con hueco).
- [ ] Pulsar `P` no hace nada.
- [ ] `PAUSA` congela el juego: dos capturas del canvas con 2 s de diferencia son idénticas, la pieza no cae y las teclas no la mueven. `REANUDAR` lo continúa sin salto.
- [ ] Pulsar `Espacio` justo después de hacer clic en `PAUSA` no activa el botón ni deja caer la pieza.
- [ ] Al llenarse el tablero (la pieza nueva colisiona al aparecer) `Vidas` pasa a `—` y se abre el modal `FIN DEL JUEGO` con el puntaje que mostraba el HUD.
- [ ] `FIN` abre el mismo modal con el puntaje actual y el juego deja de responder al teclado.
- [ ] Escribir un nombre con espacios en el campo del modal no mueve ni deja caer nada en el juego.
- [ ] `GUARDAR PUNTUACIÓN` crea una fila en `scores` con `game_id = 'tetris'`, el puntaje real y el nombre (con cuenta y como invitado).
- [ ] `JUGAR DE NUEVO` cierra el modal y empieza una partida nueva con puntaje 0, 1 vida y nivel 01.
- [ ] `SALIR` vuelve a `/games/tetris` y, al regresar a `/games/tetris/jugar`, la partida empieza de cero.
- [ ] Al salir del reproductor no quedan listeners de teclado del juego ni un frame pendiente: tras navegar a `/`, pulsar flechas y `Espacio` no tiene efecto y la consola no muestra errores.
- [ ] En desarrollo, con React Strict Mode activo, hay un solo juego corriendo (una sola pieza, caída a velocidad normal) y no hay errores en la consola.
- [ ] La línea `← → MOVER · ↑ ROTAR · ↓ BAJAR · ESPACIO CAÍDA` aparece bajo el marco en `/games/tetris/jugar`, y en `/games/rocas/jugar` sigue la línea de ROCAS.
- [ ] `/games/rocas/jugar` sigue igual: 3 vidas, línea de controles de ROCAS y puntos 20, 50 y 100.
- [ ] `/games` y la Home muestran las tarjetas de ROCAS y TETRIS (ese orden), con el cover `cover-tetro`.
- [ ] La ficha `/games/tetris` carga con `Partidas` 0 y `Mejor global` `—` y, sin partidas, muestra «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA» en el top.
- [ ] `/salon` muestra la pestaña TETRIS con el estado vacío antes de la primera partida y, tras guardar una, muestra al jugador en el podio.
- [ ] Tras guardar una partida de Tetris, aparece en TOP (si es de las últimas 24 h) y en ACTIVIDAD de la Home con el nombre del juego.
- [ ] Con un ancho de 375 px el tablero y la siguiente pieza caben en el marco, mantienen su proporción y no hay scroll horizontal.
- [ ] `git status` no muestra cambios dentro de `referencias/`.
- [ ] `nav.tsx`, `hall-of-fame.tsx`, `session.ts`, `app/games/[id]/jugar/page.tsx`, `app/_games/types.ts` y `app/_games/asteroids/` no tienen cambios en el diff.

## Decisiones

- **Sí:** portar `game.js` a un módulo TypeScript con `create` y `destroy`, igual que en la SPEC 05. Es lo único que permite pausar, destruir y sobrevivir al Strict Mode.
- **Sí:** ficha nueva `tetris` con título `TETRIS`, en lugar de reactivar la antigua `caida`. Es el nombre reconocible y el id queda alineado con la ruta `/games/tetris`.
- **Sí:** reusar el cover `cover-tetro` que ya existe en `globals.css`. Evita CSS nuevo para la tarjeta y el `.cover-tetro` ya representa piezas cayendo.
- **Sí:** categoría `PUZZLE`, color `magenta` y `sort_order: 2`. Es la categoría de la ficha antigua y rellena el filtro que quedó vacío con un solo juego.
- **Sí:** una sola vida. El usuario indicó que todos los juegos tienen vidas y que Tetris solo tiene una: al perderla termina la partida. Mantiene `GameStats` y el HUD sin cambios y reporta `lives: 1` y luego `0`.
- **No:** ampliar `GameStats` con `lines` o con `lives` opcional. Era la alternativa para ocultar `Vidas`, pero cambiaría el contrato de la SPEC 05 y el HUD de ROCAS. Las líneas no se muestran.
- **Sí:** `GAME_META` en el registro con la línea de controles y las vidas iniciales de cada juego. Lo que estaba fijo para ROCAS en `game-player.tsx` deja de valer con dos juegos, y así el próximo juego solo agrega dos líneas.
- **No:** dejar la línea de controles con `game.id === "rocas"` y agregar otro `if` para Tetris. No escala y repite el hueco.
- **Sí:** dos `<canvas>` (tablero y siguiente pieza), como pidió el usuario: el principal centrado y el secundario más a la derecha, sin alinear. El motor recibe los dos, así que la firma es `createTetris(canvas, nextCanvas, callbacks)`.
- **No:** dibujar la siguiente pieza dentro de un único canvas 800×600. Habría mantenido `.game-canvas`, pero no es lo que se pidió.
- **Sí:** etiqueta `SIGUIENTE` en HTML dentro de la vista y no dibujada en el canvas. Mantiene los canvas sin texto, como en la SPEC 05.
- **Sí:** respetar las reglas y el balance del original, incluidas las 8 piezas, los puntos (100/300/500/800 por nivel, +1 y +2) y la velocidad. Cualquier ajuste va en otra spec.
- **Sí:** portar la pieza fantasma y la pieza «N». Son parte de las reglas del original.
- **No:** portar la tecla `P`. La plataforma ya tiene `PAUSA` y evitar dos controles obliga a sincronizar estado entre motor y reproductor con un callback nuevo.
- **No:** portar el selector de tema claro/oscuro. La plataforma tiene su propio tema CRT y la clave `tetris-theme` sería un `localStorage` huérfano.
- **Sí:** conservar el comportamiento del original con teclas repetidas (mantener `←`, `→` o `↓` repite la acción) y el bloqueo inmediato al pulsar `↓` sin espacio. Es parte de cómo se siente el juego.
- **Sí:** tope de `dt` a 50 ms. Es la convención de la SPEC 05 para que volver de otra pestaña no encadene caídas.
- **Sí:** reiniciar creando un motor nuevo (`runKey`), no reseteando el estado, igual que en la SPEC 05.
- **Sí:** un `insert` en una migración nueva para sembrar `tetris`, sin tocar la migración de la SPEC 06. El esquema queda versionado y no cambia.
- **Sí:** sin cambios en `scores`, `profiles`, vistas, RLS ni `saveScore`. La SPEC 06 ya hace que ficha, Salón y Home lean cualquier `game_id` de `games`.
- **No:** controles táctiles, sonido, tests ni cambios de balance. Van en sus propias specs, como en la SPEC 05.
- **Sí:** el diseño de la etiqueta y de la posición del segundo canvas usa `/frontend-design`, según `CLAUDE.md`.

## Riesgos

| Riesgo                                                                                                                                     | Mitigación                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| React Strict Mode monta, desmonta y vuelve a montar el efecto y deja dos juegos corriendo (con dos canvas, dos bucles)                     | El efecto crea el motor y lo destruye en su limpieza. `destroy()` cancela el frame y quita los listeners. Un criterio lo comprueba.                                                  |
| `Espacio` activa el botón que tenía el foco (`PAUSA`, `FIN`) y a la vez deja caer la pieza                                                 | `preventDefault` en `keydown` y `keyup` de `Space`. Si no basta, quitar el foco del botón tras el clic. Un criterio lo comprueba.                                                    |
| Con `Espacio` mantenido, la repetición del teclado encadena hard drops y pierde la partida de golpe (comportamiento del original)          | Se conserva por decisión (sin cambios de balance). Si molesta, se ajusta en otra spec.                                                                                               |
| El tablero 1:2 no encaja en el marco 4:3 y se ve estirado, cortado o muy pequeño a 375 px                                                  | El tablero toma el 100 % de la altura del `.crt-screen` con proporción 1:2 fija y se centra; la siguiente pieza se escala con porcentajes. Revisión visual a 375 px y en escritorio. |
| El segundo canvas se solapa con el tablero en pantallas estrechas                                                                          | La posición de la siguiente pieza se define con `/frontend-design` y un criterio comprueba 375 px.                                                                                   |
| El catálogo está cacheado (`getGames`, `cacheLife("hours")`) y la ficha nueva no aparece de inmediato                                      | El paso 6 reinicia `npm run dev` con `rm -rf .next`. En producción la ficha aparece al expirar la caché o con un nuevo despliegue.                                                   |
| `npm run build` y `generateStaticParams` necesitan que `tetris` exista en `games` antes de construir                                       | La migración se aplica en el paso 5, antes de la verificación y del build.                                                                                                           |
| Cambiar `GAME_META` o `INITIAL_STATS` rompe el HUD de ROCAS (3 vidas)                                                                      | Un criterio comprueba que ROCAS sigue igual y que `AsteroidsView` y `asteroids/` no tienen cambios.                                                                                  |
| Quien juega con teclado ve moverse el scroll de la página en pantallas pequeñas                                                            | `preventDefault` en las teclas del juego. El scroll con el mouse no cambia.                                                                                                          |
| Dependencias nuevas o regeneración de tipos con `next dev` abierto dejan el CSS de desarrollo desactualizado (ocurrió en las SPEC 01 a 06) | Detener `npm run dev` antes de cambiar `globals.css` en masa y reiniciarlo con `rm -rf .next`. No ejecutar `npm run build` con el servidor abierto en la misma carpeta.              |
| Perder el estado al portar de globales a un cierre (nombres repetidos, `dropAccum` y `lastTime` mal reiniciados al reanudar)               | Se porta sin cambiar la lógica, con los criterios de puntos, niveles y fin que la fijan. El original queda en `referencias/` para comparar.                                          |

## Qué **no** entra en este spec

- Selector de tema claro/oscuro, panel lateral de controles y botón «Reiniciar» del original.
- La tecla `P`.
- Mostrar `LINES` en el HUD y cambios al contrato `GameStats`.
- Controles táctiles.
- Sonido y música.
- Cambios de reglas o de balance.
- Arkanoid y cualquier otro juego.
- Anti-trampas y cambios de esquema en Supabase.
- Tests automatizados.
- Cualquier cambio dentro de `referencias/started-games/03-tetris/`.

Cada uno, si se hace, va en su propio spec.
