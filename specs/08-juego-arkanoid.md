# SPEC 08 — Tercer juego real: Arkanoid (ARKANOID)

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 04, SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-12-23
> **Objective:** Portar el juego de `referencias/started-games/04-arkanoid/` a un módulo TypeScript y jugarlo en `/games/arkanoid/jugar`, con ficha en el catálogo de Supabase, HUD, pausa, fin de partida y leaderboard reales, sin cambiar ASTEROIDES ni TETRIS.

## Por qué existe este spec

La SPEC 05 portó ASTEROIDES (id `rocas`) y fijó el patrón: módulo con `create` y `destroy`, registro `PLAYABLE_GAMES` y HUD de la plataforma. La SPEC 06 conectó catálogo y puntajes a Supabase y la SPEC 07 agregó `GAME_META` (controles y vidas iniciales por juego). Un juego sembrado en `games` y registrado en `PLAYABLE_GAMES` y `GAME_META` ya tiene ficha, ranking, Salón, TOP y ACTIVIDAD sin más código. Esta spec aplica ese patrón por tercera vez.

El `game.js` original no se puede montar tal cual en React: usa variables globales, busca el canvas con `document.getElementById`, registra `keydown` y `keyup` en `document` que nunca quita, lleva su propio `requestAnimationFrame` sin forma de detenerlo, crea los `Audio` al cargar, dibuja su propio HUD, GAME OVER, victoria y overlay de pausa con selector de nivel, y depende de `spritesheet.js` y `levels.js` como scripts globales. Por eso se porta a un módulo con ciclo de vida.

Arkanoid se diferencia de los dos juegos anteriores en cuatro puntos:

- **Sprites.** Usa un spritesheet PNG que vive en `referencias/` (solo lectura). Se **copia** a `public/` y se carga con un `Image` creado dentro del motor, no al importar el módulo.
- **Mouse.** Además de `←` y `→`, la paleta sigue al mouse sobre el canvas.
- **Final por victoria.** Al romper el último bloque del nivel 5 la partida termina y se abre el mismo modal `FIN DEL JUEGO`. No hace falta UI nueva ni ampliar `GameStats`.
- **Un cambio de balance pedido.** La bola rebota en la paleta con un ángulo que depende del punto de impacto. El original siempre la devuelve hacia arriba con el mismo `vx`. Es el único cambio de reglas.

El contrato de plataforma no cambia: `GameStats`, `GameCallbacks`, `GameInstance`, `GameViewProps`, `game-player.tsx` y `GAME_META` ya sirven tal cual (3 vidas y una línea de controles por juego). El catálogo ya tiene `cover-bricks` en `globals.css`, así que no hace falta CSS nuevo.

## Alcance

**Dentro:**

- Motor en `app/_games/arkanoid/`, portado de `game.js` y `levels.js` con las mismas reglas: lienzo 800×600, bloques de 64×24 en una parrilla de 10×6, 5 niveles con sus patrones y multiplicador de velocidad, paleta de 81×14, bola de 16×16, 3 vidas, 10 puntos por bloque, explosión de 4 frames al romper un bloque y un bloque por frame.
- API `createArkanoid(canvas, callbacks)` que devuelve `GameInstance` (`pause`, `resume`, `end`, `destroy`), con el mismo `GameCallbacks` de la SPEC 05.
- Componente cliente `ArkanoidView` que monta el `<canvas className="game-canvas" width={800} height={600}>`, crea el motor al montar y lo destruye al desmontar. Cumple `GameViewProps` sin cambios.
- Línea nueva en `PLAYABLE_GAMES` y en `GAME_META` (`registry.ts`): `arkanoid`, con `lives: 3` y la línea de controles.
- Spritesheet copiado a `public/games/arkanoid/spritesheet-breakout.png`. Los sprites (paleta, bola, 7 colores de bloque y los frames de explosión) se dibujan desde ahí.
- HUD de la plataforma alimentado por el juego: `Puntuación`, `Vidas` (3, 2, 1, `—`) y `Nivel` (01 a 05) reales. Se quitan del canvas `Score:`, `Nivel:`, las bolas de vidas, el GAME OVER, el texto de victoria y el overlay de pausa con selector de nivel.
- Rebote en la paleta con ángulo según el punto de impacto (único cambio de balance, ver Modelo de datos).
- Control de la paleta con `←` y `→` (400 px/s) y con el mouse sobre el canvas. El mouse se ignora en pausa y tras el fin de la partida.
- Fin de partida por victoria: al romper el último bloque del nivel 5 se reporta `onGameOver(score)`, igual que al perder la última vida.
- `PAUSA`, `REANUDAR`, `FIN` y `JUGAR DE NUEVO` funcionan igual que en los otros juegos. La pausa es solo el botón de la plataforma.
- Ficha en el catálogo: migración `supabase/migrations/20261223000200_add_arkanoid_game.sql` con un `insert` en `games` (`id: arkanoid`, `title: ARKANOID`, categoría `ARCADE`, color `cyan`, cover `cover-bricks`, `sort_order: 3`) aplicada con el MCP de Supabase.
- Línea de controles bajo el marco: `MOUSE O ← → MOVER LA PALETA`.

**Fuera de alcance (para specs futuras):**

- Sonido y música, incluidos `ball-bounce.mp3` y `break-sound.mp3` del original, y cualquier botón de silencio. Los mp3 no se copian a `public/`.
- Las teclas `P` y `Escape` para pausar y el selector de nivel (1 a 5) del overlay de pausa.
- Controles táctiles y cualquier ajuste móvil más allá de que el canvas escale y quepa.
- Cambios de reglas o de balance distintos del ángulo de rebote en la paleta (puntos, velocidades por nivel, tamaño de paleta, patrones de nivel, vidas).
- Power-ups, bloques de varios golpes, bola extra y niveles nuevos.
- Ampliar `GameStats`, `GameViewProps` o `GameMeta`, y cualquier cambio en `game-player.tsx`.
- Anti-trampas, topes de puntaje por juego y cualquier cambio en el esquema de Supabase más allá del `insert` en `games`.
- Tests automatizados.
- Modificar o mover `referencias/started-games/04-arkanoid/`, incluidos sus `specs/`, `.agents/` y `CLAUDE.md`, que se ignoran.

## Modelo de datos

El juego no persiste nada nuevo. Los puntajes se guardan con el `saveScore` de la SPEC 06 en `scores`, con `game_id = 'arkanoid'`. No hay cambios de esquema.

El contrato de `app/_games/types.ts` **no cambia**. Arkanoid reporta:

```ts
onStats({ score, lives, level });
// lives: 3 al iniciar, baja de 1 en 1 hasta 0 (antes de onGameOver)
// level: 1 a 5 (el nivel actual); no sube tras ganar
onGameOver(score);
// al perder la última vida, al ganar el nivel 5 o con end()
```

Motor en `app/_games/arkanoid/`:

```ts
// engine.ts
export function createArkanoid(
  canvas: HTMLCanvasElement, // 800×600
  callbacks: GameCallbacks,
): GameInstance;

// entities.ts: constantes (CANVAS_W, CANVAS_H, PADDLE_*, BLOCK_*, BALL_*, BASE_BALL_VX, BASE_BALL_VY,
// MAX_BOUNCE_DEG, POINTS_PER_BLOCK, EXPLOSION_DURATION, SPRITES, EXPLOSION_FRAMES, SPRITESHEET_URL),
// LEVELS (5 niveles con speed y blocks[]) y los tipos Paddle, Ball, Block, Explosion, BlockColor, LevelDef
```

Datos por juego en `app/_games/registry.ts` (dos líneas nuevas, el tipo `GameMeta` no cambia):

```ts
// PLAYABLE_GAMES
arkanoid: ArkanoidView,
// GAME_META
arkanoid: { controls: "MOUSE O ← → MOVER LA PALETA", lives: 3 },
```

Fila de `games` (migración nueva, no se edita ninguna anterior):

```sql
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'arkanoid',
  'ARKANOID',
  'Rompe todos los bloques sin dejar caer la bola.',
  'Mueve la paleta con el mouse o las flechas para rebotar la bola y derribar los bloques de cinco niveles con patrones distintos. El punto de la paleta donde golpea la bola cambia su ángulo, y cada nivel la acelera un 10 %. Tienes 3 vidas: si la bola cae, pierdes una.',
  'ARCADE',
  'cover-bricks',
  'cyan',
  3
);
```

Reglas portadas del original (sin cambios salvo la fila marcada):

| Concepto            | Valor                                                                                                                         |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Lienzo              | 800×600 interno, escalado por CSS a 4:3                                                                                       |
| Bloques             | 64×24, parrilla de 10 columnas × 6 filas, origen `x = 80`, `y = 80`                                                           |
| Niveles             | 5 patrones: parrilla (60 bloques), pirámide (40), ajedrez (30), filas con huecos (39), marco con cruz (39). Total 208 bloques |
| Velocidad por nivel | multiplicador `1.00`, `1.10`, `1.21`, `1.33`, `1.46` sobre `vx = 200`, `vy = −300` px/s                                       |
| Paleta              | 81×14 en `y = 560`, empieza centrada, 400 px/s con teclas, sigue al mouse (limitada a `[0, 800 − 81]`)                        |
| Bola                | 16×16; al iniciar nivel o perder una vida sale pegada a la paleta con `vx = 200·m`, `vy = −300·m`                             |
| Puntos              | 10 por bloque, sin bonus por nivel. Puntaje máximo de una victoria: 2080                                                      |
| Vidas               | 3. Se pierde una cuando `ball.y > 600`. Con 0 termina la partida                                                              |
| Paredes             | rebote en izquierda, derecha y techo                                                                                          |
| Bloques             | un bloque por frame; `vy = −vy`; explosión de 4 frames durante 150 ms; el color `gray` usa los frames de `red`                |
| Paleta (zona)       | rebota si `vy > 0`, hay solapamiento horizontal y `ball.y + 16` está entre `paleta.y` y `paleta.y + 14 + 8`                   |
| **Rebote (cambio)** | La bola sale con ángulo según el punto de impacto: ver abajo. **El original** devolvía `vy = −\|vy\|` y mantenía `vx`.        |

Rebote en la paleta (único cambio de balance):

```ts
// v = hypot(BASE_BALL_VX, BASE_BALL_VY) * LEVELS[level - 1].speed   (velocidad total, constante en el nivel)
// offset = clamp((centroBola − centroPaleta) / (paleta.w / 2), −1, 1)
// ángulo = offset × MAX_BOUNCE_DEG            // MAX_BOUNCE_DEG = 60, medido desde la vertical
// vx = v · sin(ángulo);  vy = −v · cos(ángulo)
```

Convenciones:

- Resolución interna fija 800×600. Origen arriba a la izquierda, velocidades en píxeles por segundo, como en el original.
- Todo el estado vive dentro del cierre de `createArkanoid`. No hay variables globales de módulo mutables (el `Image` del spritesheet incluido).
- Las constantes y los niveles viven en `entities.ts`. `LEVELS` se construye con funciones puras, sin leer globales.
- El módulo no toca `window`, `document` ni `Image` al importarse, solo dentro de `createArkanoid`, para que el render en servidor no falle.
- El `Image` se crea dentro de `createArkanoid` con `SPRITESHEET_URL = "/games/arkanoid/spritesheet-breakout.png"`. El bucle empieza al cargar la imagen. Si `destroy()` se llama antes, la carga termina sin arrancar nada. Si la imagen falla, se escribe un error en consola y el juego no arranca.
- Los listeners de `keydown`, `keyup` y `blur` van en `window`; el de `mousemove` va en el canvas. Todos se quitan en `destroy()`.
- `preventDefault()` en `keydown` y `keyup` de `ArrowLeft` y `ArrowRight`, salvo si el foco está en un `input` o `textarea`. `Espacio`, `P` y `Escape` no son teclas del juego y no se interceptan.
- `keydown` y `keyup` actualizan siempre el estado de las teclas, también en pausa, para que soltar una flecha durante la pausa no deje la paleta pegada. `blur` suelta todas las teclas.
- La posición del mouse se convierte con `getBoundingClientRect()` y la razón `canvas.width / rect.width`. La paleta queda centrada en el cursor.
- `onStats` se llama al crear el motor y solo cuando cambia score, vidas o nivel, no en cada frame.
- `dt` con tope de 50 ms (convención de la SPEC 05). El original no lo tiene.
- Tras `end()` o el fin por derrota o victoria, el motor ignora teclado y mouse y no suma más puntos. `onGameOver` se llama una sola vez.
- La partida empieza como el original: nivel 1, 3 vidas, puntaje 0, paleta centrada y bola pegada a la paleta lanzada hacia arriba y a la derecha.

## Plan de implementación

1. Copiar `referencias/started-games/04-arkanoid/assets/spritesheet-breakout.png` a `public/games/arkanoid/spritesheet-breakout.png` con `cp` (sin mover ni borrar el original ni copiar `.DS_Store` ni los mp3). Prueba: el archivo existe en `public/` con el mismo tamaño (30714 bytes), `npm run dev` lo sirve en `/games/arkanoid/spritesheet-breakout.png` y `git status` no muestra cambios en `referencias/`.
2. Crear `app/_games/arkanoid/entities.ts` con las constantes, `SPRITES`, `EXPLOSION_FRAMES`, `LEVELS` y los tipos, portados de `game.js` (líneas 1 a 16), `levels.js` y `assets/spritesheet.js` (tablas de sprites). Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores, y un recuento de `LEVELS` da 60, 40, 30, 39 y 39 bloques.
3. Crear `app/_games/arkanoid/engine.ts` con `createArkanoid`: estado en el cierre, carga del `Image`, `loadLevel`, `initBall`, `update` (paleta, bola, paredes, rebote con ángulo, bloques, explosiones, pérdida de bola, victoria), `draw` solo del juego (fondo, bloques, explosiones, paleta y bola), teclado, mouse, bucle con `requestAnimationFrame`, `pause`, `resume`, `end` y `destroy`. Llama a `onStats` y a `onGameOver` (con `lives: 0` antes de `onGameOver` al perder). Prueba: `tsc` y `eslint` sin errores y revisar que `destroy()` cancela el frame, quita los listeners y que una carga de imagen que termina después de `destroy()` no arranca el bucle.
4. Crear `app/_games/arkanoid/view.tsx` (`ArkanoidView`) con el mismo patrón de efectos que `AsteroidsView`, y agregar `arkanoid: ArkanoidView` a `PLAYABLE_GAMES` y la entrada de `arkanoid` a `GAME_META` en `app/_games/registry.ts`. Antes de escribir, volver a mirar cómo `.crt-screen` y `.game-canvas` fijan el tamaño (no se espera CSS nuevo). Prueba: `tsc` y `eslint` sin errores y ASTEROIDES y TETRIS se ven y se juegan igual.
5. Crear `supabase/migrations/20261223000200_add_arkanoid_game.sql` con el `insert` en `games` y aplicarla con `apply_migration` del MCP de Supabase. Sin regenerar tipos (no cambia el esquema). Prueba: `list_tables` muestra `games` con 3 filas (`rocas`, `tetris`, `arkanoid`) y `get_advisors` de seguridad no reporta avisos nuevos.
6. Verificar en el navegador los criterios de aceptación, incluido el ancho de 375 px, el guardado de un puntaje y su aparición en ficha, Salón y Home, y limpiar lo que sobre. Antes, reiniciar `npm run dev` con `rm -rf .next` para que el catálogo cacheado (`getGames`, horas) incluya la ficha nueva. Prueba: se cumplen todos los criterios.

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y lista `/`, `/games`, `/games/[id]`, `/games/[id]/jugar`, `/about`, `/auth` y `/salon`.
- [ ] `npx eslint app` no reporta errores ni avisos y `npx tsc --noEmit` no reporta errores.
- [ ] `supabase/migrations/20261223000200_add_arkanoid_game.sql` existe en el repositorio y `list_tables` del MCP muestra `games` con 3 filas (`rocas`, `tetris` y `arkanoid`).
- [ ] `get_advisors` de seguridad no reporta avisos nuevos.
- [ ] `public/games/arkanoid/spritesheet-breakout.png` existe y `public/` no contiene los mp3 del original.
- [ ] `/games/arkanoid/jugar` muestra el canvas con 60 bloques de 6 colores (nivel 1), la paleta centrada abajo y la bola sobre ella, con sprites del spritesheet, y ningún texto dibujado en el canvas.
- [ ] La partida empieza con `Puntuación` 0, `Vidas` ♥ ♥ ♥ y `Nivel` 01 en el HUD de la plataforma.
- [ ] `←` y `→` mueven la paleta sin salir del canvas y pulsarlas no hace scroll ni mueve el foco de la página.
- [ ] El mouse sobre el canvas mueve la paleta centrada en el cursor, sin salir del canvas, y escalado correcto con el marco a distintos tamaños.
- [ ] Romper un bloque suma exactamente 10 puntos al HUD y muestra la explosión de 4 frames durante 150 ms.
- [ ] La bola rebota en las paredes izquierda y derecha y en el techo.
- [ ] Golpear la bola con el centro de la paleta la manda casi en vertical, con el borde izquierdo hacia la izquierda y con el borde derecho hacia la derecha, y el ángulo máximo desde la vertical es 60°.
- [ ] La velocidad total de la bola no cambia con el rebote en la paleta (solo su dirección).
- [ ] Dejar caer la bola resta una vida en el HUD y la bola vuelve a salir pegada a la paleta sin perder los bloques ya rotos.
- [ ] Romper los 60 bloques del nivel 1 sube `Nivel` a 02, aparece la pirámide de 40 bloques, la bola vuelve a la paleta y es un 10 % más rápida.
- [ ] Los niveles 3, 4 y 5 muestran el ajedrez (30 bloques), las filas con huecos (39) y el marco con cruz (39), con multiplicadores 1.21, 1.33 y 1.46.
- [ ] Romper el último bloque del nivel 5 abre el modal `FIN DEL JUEGO` con `PUNTUACIÓN FINAL` 2080, sin importar cuántas vidas se perdieron, y el juego deja de responder al teclado y al mouse.
- [ ] No existe sonido: ninguna acción del juego reproduce audio.
- [ ] Pulsar `P` o `Escape` no hace nada.
- [ ] `PAUSA` congela el juego: dos capturas del canvas con 2 s de diferencia son idénticas, la bola no se mueve y ni las flechas ni el mouse mueven la paleta. `REANUDAR` lo continúa sin salto.
- [ ] Mantener una flecha pulsada, pausar y soltarla durante la pausa no deja la paleta moviéndose al reanudar.
- [ ] Perder la última vida deja `Vidas` en `—` y abre el modal `FIN DEL JUEGO` con el puntaje que mostraba el HUD.
- [ ] `FIN` abre el mismo modal con el puntaje actual y el juego deja de responder al teclado y al mouse.
- [ ] Escribir en el campo de nombre del modal y pulsar `←` y `→` dentro del campo no mueve la paleta.
- [ ] `GUARDAR PUNTUACIÓN` crea una fila en `scores` con `game_id = 'arkanoid'`, el puntaje real y el nombre (con cuenta y como invitado).
- [ ] `JUGAR DE NUEVO` cierra el modal y empieza una partida nueva en el nivel 1 con puntaje 0, 3 vidas y los 60 bloques.
- [ ] `SALIR` vuelve a `/games/arkanoid` y, al regresar a `/games/arkanoid/jugar`, la partida empieza de cero.
- [ ] Al salir del reproductor no quedan listeners del juego ni un frame pendiente: tras navegar a `/`, pulsar flechas no tiene efecto y la consola no muestra errores.
- [ ] En desarrollo, con React Strict Mode activo, hay un solo juego corriendo (una sola bola, velocidad normal) y no hay errores en la consola, incluido al salir antes de que cargue el spritesheet.
- [ ] La línea `MOUSE O ← → MOVER LA PALETA` aparece bajo el marco en `/games/arkanoid/jugar`, y las de `/games/rocas/jugar` y `/games/tetris/jugar` siguen igual.
- [ ] `/games/rocas/jugar` y `/games/tetris/jugar` siguen igual: vidas iniciales (3 y 1) y controles.
- [ ] `/games` y la Home muestran las tarjetas de ASTEROIDES, TETRIS y ARKANOID (ese orden), con el cover `cover-bricks`.
- [ ] La ficha `/games/arkanoid` carga con `Partidas` 0 y `Mejor global` `—` y, sin partidas, muestra «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA» en el top.
- [ ] `/salon` muestra la pestaña ARKANOID con el estado vacío antes de la primera partida y, tras guardar una, muestra al jugador en el podio.
- [ ] Tras guardar una partida de Arkanoid, aparece en TOP (si es de las últimas 24 h) y en ACTIVIDAD de la Home con el nombre del juego.
- [ ] Con un ancho de 375 px el canvas cabe en el marco, mantiene la proporción 4:3 y no hay scroll horizontal.
- [ ] `git status` no muestra cambios dentro de `referencias/`.
- [ ] `nav.tsx`, `hall-of-fame.tsx`, `session.ts`, `game-player.tsx`, `app/games/[id]/jugar/page.tsx`, `app/_games/types.ts`, `app/_games/asteroids/`, `app/_games/tetris/` y `app/globals.css` no tienen cambios en el diff.

## Decisiones

- **Sí:** portar `game.js` a un módulo TypeScript con `create` y `destroy`, igual que en las SPEC 05 y 07. Es lo único que permite pausar, destruir y sobrevivir al Strict Mode.
- **Sí:** ficha nueva `arkanoid` con título `ARKANOID`, categoría `ARCADE`, color `cyan` y `sort_order: 3`. El id queda alineado con la ruta `/games/arkanoid`; el color cyan se acerca a la paleta de los bloques. `ARCADE` es la categoría del cover de ladrillos.
- **Sí:** reusar el cover `cover-bricks` que ya existe en `globals.css`. Evita CSS nuevo y ya representa filas de ladrillos de colores.
- **Sí:** copiar el spritesheet a `public/games/arkanoid/` y dibujar con sprites. Mantiene el aspecto del original. Se copia, no se mueve, porque `referencias/` es solo lectura.
- **No:** dibujar todo con rectángulos y círculos de colores. Se descartó porque el juego se vería distinto del original.
- **No:** sonido. El usuario eligió primero incluirlo con un botón de silencio y luego lo revirtió: «como los demás no tienen sonido, mejor sin sonido también Arkanoid». Los mp3 no se copian, no hay botón de silencio y no se toca `GameViewProps`, `GameMeta` ni `game-player.tsx`. Un sonido global con mute va en su propia spec para todos los juegos.
- **Sí:** mouse y `←` `→` para mover la paleta, como el original. El mouse se escucha solo sobre el canvas y se ignora en pausa y tras el fin (el original lo permitía en pausa). No hay listeners globales de mouse.
- **No:** `P`, `Escape` ni selector de nivel. La plataforma ya tiene `PAUSA`, y el selector dejaría saltar al nivel 5 sin jugar y reconstruirlo como UI de la plataforma es una pieza nueva de interfaz.
- **Sí:** al ganar el nivel 5 se llama a `onGameOver(score)` y se abre el modal de la plataforma, sin pantalla de victoria propia ni cambio en `GameStats`. El puntaje de una victoria siempre es 2080 (208 bloques × 10).
- **No:** reiniciar en el nivel 1 con el puntaje acumulado tras ganar. Cambia las reglas del original y permitiría puntajes sin tope.
- **Sí:** HUD de la plataforma como única fuente de puntaje, vidas y nivel. Se quitan del canvas `Score:`, `Nivel:` y las bolas de vidas, como pide la decisión cerrada de la SPEC 05.
- **Sí:** `GAME_META.arkanoid = { controls: "MOUSE O ← → MOVER LA PALETA", lives: 3 }` y una línea en `PLAYABLE_GAMES`. `game-player.tsx` ya lee `GAME_META` desde la SPEC 07, así que no cambia.
- **Sí:** rebote en la paleta con ángulo lineal según el punto de impacto, máximo 60° desde la vertical y velocidad total constante. Lo pidió el usuario; el original solo devolvía la bola hacia arriba. Es el único cambio de balance y por eso tiene criterios propios. Se descartó 75°, que deja la bola casi horizontal en los bordes, y la variante que solo invierte `vx`, que no resuelve el problema del control.
- **Sí:** el lanzamiento de la bola al iniciar un nivel o tras perder una vida conserva `vx = 200·m`, `vy = −300·m`, como en el original. El ángulo nuevo solo aplica al rebote en la paleta.
- **Sí:** mantener el resto del balance del original: 10 puntos por bloque, velocidades por nivel (1.00 a 1.46), paleta de 81×14 a 400 px/s, un bloque por frame y `vy = −vy` contra bloques. Cualquier otro ajuste va en otra spec.
- **Sí:** paleta de 81 px de ancho, el tamaño con que el original la dibuja, aunque el sprite sea de 162 px. El `README` del original dice 162 y el código 81: manda el código.
- **Sí:** tope de `dt` a 50 ms, convención de la SPEC 05. Sin él, volver de otra pestaña haría atravesar bloques a la bola (el original no lo tiene).
- **Sí:** el motor crea el `Image` dentro de `createArkanoid` y arranca el bucle al cargar. Así el módulo se importa en servidor sin tocar `Image` y `destroy()` puede cancelar una carga en curso.
- **Sí:** no interceptar `Espacio`, `P` ni `Escape`. No son teclas del juego, y `preventDefault` en `Espacio` solo servía en los juegos que lo usan. Pulsar `Espacio` con el foco en `PAUSA` vuelve a activar el botón, que es el comportamiento normal del navegador.
- **Sí:** reiniciar creando un motor nuevo (`runKey`), no reseteando el estado, igual que en las SPEC 05 y 07.
- **Sí:** un `insert` en una migración nueva para sembrar `arkanoid`, sin tocar migraciones anteriores. El esquema queda versionado y no cambia.
- **Sí:** sin cambios en `scores`, `profiles`, vistas, RLS ni `saveScore`. La SPEC 06 ya hace que ficha, Salón y Home lean cualquier `game_id` de `games`.
- **No:** controles táctiles, power-ups, niveles nuevos, tests ni otros cambios de balance. Van en sus propias specs.
- **Sí:** esta spec no introduce UI nueva (ni HUD, ni botones, ni estados vacíos): reutiliza el reproductor, el modal y el cover existentes. Si durante la implementación aparece cualquier UI nueva, se diseña con `/frontend-design`, según `CLAUDE.md`.
- **Sí:** no se tocan rutas, caché ni `cacheComponents`. Solo se agrega un archivo estático en `public/` y una fila en `games`, que `getGames` leerá al expirar su caché.

## Riesgos

| Riesgo                                                                                                                                     | Mitigación                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Strict Mode monta, desmonta y vuelve a montar el efecto y deja dos juegos corriendo, o arranca el bucle de un motor ya destruido     | El efecto crea el motor y lo destruye en su limpieza. `destroy()` cancela el frame, quita los listeners y marca el motor como destruido para que el `onload` del `Image` no arranque nada. Dos criterios lo comprueban. |
| El spritesheet tarda o falla al cargar y el canvas queda negro                                                                             | El HUD ya muestra 0, 3 vidas y nivel 1. Si falla se escribe un error en consola y el juego no arranca. Al estar en `public/` y ser de 30 KB, el caso se espera solo con la red caída.                                   |
| La bola atraviesa un bloque o la paleta en un frame largo (el original no limita `dt`)                                                     | Tope de `dt` a 50 ms. A la mayor velocidad (360,6 × 1,46 ≈ 526 px/s) la bola avanza como máximo ≈ 26 px por frame, menos que el alto de un bloque más la bola.                                                          |
| El ángulo de rebote deja la bola casi horizontal y la partida se alarga                                                                    | Máximo 60° desde la vertical, con `vy = −v·cos(60°) = −0,5·v`. Un criterio comprueba el ángulo máximo y que la velocidad total se conserva.                                                                             |
| Una flecha pulsada se queda «pegada» si se suelta fuera de la ventana o durante la pausa                                                   | `keyup` actualiza el estado también en pausa y `blur` suelta todas las teclas. Un criterio lo comprueba.                                                                                                                |
| El mouse mueve la paleta mal por el escalado CSS o durante la pausa                                                                        | Coordenadas con `getBoundingClientRect()` y `canvas.width / rect.width`; el mouse se ignora en pausa y tras el fin. Criterios y revisión a 375 px.                                                                      |
| Escribir el nombre en el modal con `←` y `→` mueve la paleta                                                                               | Tras terminar, el motor ignora el teclado y no intercepta teclas con el foco en un `input`. Un criterio lo comprueba.                                                                                                   |
| Probar el nivel 5 y la victoria obliga a jugar los 5 niveles (no hay selector de nivel)                                                    | Es una consecuencia de la decisión de quitar el selector. Los criterios sobre niveles y victoria (2080 puntos) se verifican jugando, y la bola es lenta en los niveles iniciales.                                       |
| El catálogo está cacheado (`getGames`, `cacheLife("hours")`) y la ficha nueva no aparece de inmediato                                      | El paso 6 reinicia `npm run dev` con `rm -rf .next`. En producción la ficha aparece al expirar la caché o con un nuevo despliegue.                                                                                      |
| `npm run build` y `generateStaticParams` necesitan que `arkanoid` exista en `games` antes de construir                                     | La migración se aplica en el paso 5, antes de la verificación y del build.                                                                                                                                              |
| Copiar el PNG a `public/` toca `referencias/` o arrastra archivos de más (`.DS_Store`, mp3)                                                | Se copia solo el PNG con `cp`. Un criterio comprueba que `git status` no muestra cambios en `referencias/` y que `public/` no tiene los mp3.                                                                            |
| Dependencias nuevas o regeneración de tipos con `next dev` abierto dejan el CSS de desarrollo desactualizado (ocurrió en las SPEC 01 a 07) | Detener `npm run dev` antes de cambios en masa y reiniciarlo con `rm -rf .next`. No ejecutar `npm run build` con el servidor abierto en la misma carpeta.                                                               |
| Perder el estado al portar de globales a un cierre (`lastTime` mal reiniciado al reanudar, `currentLevel` y `ball` desfasados)             | Se porta sin cambiar la lógica salvo el rebote, con los criterios de puntos, niveles, vidas y victoria que la fijan. El original queda en `referencias/` para comparar.                                                 |

## Qué **no** entra en este spec

- Sonido, música y botón de silencio.
- `P`, `Escape` y el selector de nivel del overlay de pausa.
- Controles táctiles.
- Cambios de reglas o de balance distintos del ángulo de rebote en la paleta.
- Power-ups, bloques de varios golpes, bola extra y niveles nuevos.
- Cambios al contrato `GameStats`, `GameViewProps` o `GameMeta`, y a `game-player.tsx`.
- Anti-trampas y cambios de esquema en Supabase.
- Tests automatizados.
- Cualquier otro juego.
- Cualquier cambio dentro de `referencias/started-games/04-arkanoid/`.

Cada uno, si se hace, va en su propio spec.
