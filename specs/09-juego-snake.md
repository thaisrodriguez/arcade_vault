# SPEC 09 — Cuarto juego real: Snake (SNAKE)

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 04, SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-12-28
> **Objective:** Implementar Snake desde cero como módulo TypeScript jugable en `/games/snake/jugar`, con sprites de frutas, ficha en el catálogo de Supabase, HUD, pausa, fin de partida y leaderboard reales, sin cambiar los otros juegos.

## Por qué existe este spec

La plataforma ya tiene el patrón de un juego: módulo con `create` y `destroy` (SPEC 05), catálogo y puntajes en Supabase (SPEC 06) y `GAME_META` por juego (SPEC 07). Snake lo aplica por cuarta vez.

A diferencia de los anteriores, **no hay juego de referencia**. Las reglas y constantes de esta spec son la fuente de verdad. Solo existen los assets de `referencias/snake-assets/`:

- `fruits.png` (3790×442, fondo transparente) con tres filas de dibujos.
- `sprites.js`, un atlas de la fila del medio (pixel art). Sus 22 recortes son correctos, pero **los nombres están cruzados** (por ejemplo, `banana` recorta la manzana). Esta spec fija los nombres correctos.

El contrato de plataforma no cambia: `GameStats`, `GameViewProps`, `game-player.tsx` y `GameMeta` sirven tal cual. El cover `.cover-snake` ya existe en `globals.css`.

## Alcance

**Dentro:**

- Motor nuevo en `app/_games/snake/` con `createSnake(canvas, callbacks)`, que devuelve `GameInstance`.
- Componente cliente `SnakeView` con un canvas de 800×600.
- Líneas nuevas en `PLAYABLE_GAMES` y `GAME_META` (`registry.ts`).
- Tablero de 32×24 celdas de 25 px.
- Control con flechas y `WASD`.
- Una pieza de comida a la vez, con uno de los 22 sprites al azar. Todas valen lo mismo.
- `fruits.png` copiado a `public/games/snake/fruits.png`.
- HUD de la plataforma: `Puntuación`, `Vidas` (♥ y luego `—`) y `Nivel`.
- Migración `supabase/migrations/20261228000000_add_snake_game.sql` con un `insert` en `games`.

**Fuera de alcance (para specs futuras):**

- Sonido, música y botón de silencio.
- Controles táctiles y swipe.
- Frutas con distinto valor, power-ups, obstáculos, niveles con mapas y modo de paredes que envuelven.
- Las filas plana y fotográfica de `fruits.png`.
- Teclas de pausa (`P`, `Escape`).
- Cambios a `GameStats`, `GameViewProps`, `GameMeta`, `game-player.tsx` o `globals.css`.
- Anti-trampas y cambios de esquema en Supabase.
- Tests automatizados.
- Modificar o mover archivos de `referencias/`.

## Modelo de datos

El juego no persiste nada nuevo. Los puntajes usan el `saveScore` de la SPEC 06 con `game_id = 'snake'`.

```ts
// engine.ts
export function createSnake(
  canvas: HTMLCanvasElement, // 800×600
  callbacks: GameCallbacks,
): GameInstance;

// entities.ts: constantes, FRUITS (22 recortes) y tipos
type Cell = { x: number; y: number }; // x: 0..31, y: 0..23
type Direction = "up" | "down" | "left" | "right";
type FruitSprite = { name: string; x: number; w: number }; // y = 136, h = 160 en todos

// registry.ts
snake: SnakeView, // PLAYABLE_GAMES
snake: { controls: "FLECHAS O WASD · PULSA UNA DIRECCIÓN PARA EMPEZAR", lives: 1 }, // GAME_META
```

Reglas:

| Concepto  | Valor                                                                                  |
| --------- | -------------------------------------------------------------------------------------- |
| Tablero   | 32×24 celdas de 25 px. Origen arriba a la izquierda                                    |
| Inicio    | Serpiente de 3 celdas: cabeza en `(16, 12)`, cuerpo en `(15, 12)` y `(14, 12)`         |
| Arranque  | Quieta hasta la primera dirección válida: arriba, abajo o derecha. Izquierda se ignora |
| Giros     | No se permite girar 180°. Se guardan hasta 2 giros pendientes y se aplica uno por paso |
| Comer     | La serpiente crece 1 celda y aparece otra pieza en una celda libre al azar             |
| Puntos    | `10 × nivel` por pieza, con el nivel vigente al comerla                                |
| Nivel     | `1 + floor(piezas / 5)`, sin máximo                                                    |
| Velocidad | `min(8 + (nivel − 1), 18)` celdas/s. El tope se alcanza en el nivel 11                 |
| Muerte    | Salir del tablero o chocar con el cuerpo. 1 vida                                       |
| Cola      | Entrar en la celda que la cola libera en ese mismo paso no es choque                   |
| Victoria  | Si la serpiente llena las 768 celdas, termina la partida                               |

Sprites, de izquierda a derecha en la fila del medio (`nombre x/w`):

`apple 34/110`, `banana 186/150`, `pineapple 378/110`, `grape 540/130`, `pumpkin 712/130`, `turnip 894/110`, `eggplant 1066/110`, `strawberry 1228/130`, `cherry 1400/130`, `carrot 1582/110`, `mushroom 1734/150`, `broccoli 1906/150`, `watermelon 2068/170`, `pepper 2250/140`, `kiwi 2432/130`, `lemon 2604/130`, `orange 2786/110`, `peach 2948/130`, `peanut 3110/150`, `raspberry 3302/110`, `tomato 3454/150`, `bowl 3637/130`.

Contrato con la plataforma:

- `onStats({ score, lives: 1, level: 1 })` al crear el motor, y después solo cuando cambia puntaje, nivel o vida.
- Al morir: `onStats` con `lives: 0` y luego `onGameOver(score)`.
- En victoria o con `end()`: `onGameOver(score)`. Se llama una sola vez por partida.

Convenciones:

- Todo el estado vive dentro del cierre de `createSnake`. No hay variables mutables de módulo.
- El módulo no toca `window`, `document` ni `Image` al importarse.
- El `Image` se crea dentro de `createSnake`. El bucle empieza al cargar. Si `destroy()` llega antes, no arranca nada. Si la carga falla, se escribe un error en consola.
- El avance usa `requestAnimationFrame` con acumulador de tiempo y `dt` con tope de 50 ms. La velocidad no depende de los FPS.
- Las teclas se leen con `event.code` en un `keydown` sobre `window`, que se quita en `destroy()`.
- `preventDefault()` en flechas y `WASD`, salvo con el foco en `input` o `textarea`, con `Ctrl`, `Meta` o `Alt` pulsados, o tras el fin.
- En pausa el motor ignora las teclas de dirección.
- El canvas no dibuja HUD, GAME OVER, pausa ni texto de inicio.
- La pieza se dibuja centrada en su celda, ajustada a una caja de 30×30 px sin deformar y sin suavizado.

Fila de `games`:

```sql
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'snake',
  'SNAKE',
  'Come, crece y no te muerdas la cola.',
  'Guía a la serpiente con las flechas o WASD para devorar frutas y verduras. Cada bocado la alarga y cada cinco subes de nivel: se mueve más rápido y cada pieza vale más. Tienes una sola vida: si chocas con un muro o contigo mismo, la partida termina.',
  'ARCADE',
  'cover-snake',
  'green',
  4
);
```

## Plan de implementación

1. Copiar `referencias/snake-assets/fruits.png` a `public/games/snake/fruits.png` con `cp`. Prueba: el archivo pesa 585771 bytes y `npm run dev` lo sirve en `/games/snake/fruits.png`.
2. Crear `app/_games/snake/entities.ts` con constantes, tipos y `FRUITS`. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores, y `FRUITS` tiene 22 entradas.
3. Crear `app/_games/snake/engine.ts` con la carga de imagen, el estado, las reglas, el teclado, el bucle, `pause`, `resume`, `end`, `destroy` y los callbacks. El aspecto de tablero y serpiente se diseña con `/frontend-design`, en verde neón sobre fondo oscuro. Prueba: `tsc` y `eslint` sin errores.
4. Crear `app/_games/snake/view.tsx` con el patrón de efectos de `ArkanoidView` y agregar las dos líneas en `registry.ts`. Prueba: `tsc` y `eslint` sin errores y los otros tres juegos funcionan igual.
5. Crear la migración `20261228000000_add_snake_game.sql` y aplicarla con `apply_migration` del MCP de Supabase. Prueba: `games` tiene 4 filas y `get_advisors` no reporta avisos nuevos.
6. Reiniciar `npm run dev` tras `rm -rf .next` para renovar el catálogo cacheado y verificar en el navegador los criterios, incluido el ancho de 375 px.

## Criterios de aceptación

- [ ] `npm run build`, `npx eslint app` y `npx tsc --noEmit` terminan sin errores.
- [ ] `/games/snake/jugar` muestra la serpiente de 3 celdas quieta, una pieza de comida y ningún texto en el canvas.
- [ ] El HUD empieza con `Puntuación` 0, `Vidas` ♥ y `Nivel` 01.
- [ ] La serpiente no se mueve hasta pulsar arriba, abajo o derecha.
- [ ] Flechas y `WASD` la dirigen y las flechas no hacen scroll.
- [ ] Pulsar la dirección opuesta a la actual no la mata ni la invierte.
- [ ] Dos giros rápidos dentro del mismo paso se aplican en dos pasos seguidos.
- [ ] Cada pieza alarga la serpiente 1 celda y aparece otra fuera del cuerpo.
- [ ] Las piezas 1 a 5 suman 10 puntos cada una y la 6 suma 20.
- [ ] Al comer la quinta pieza, `Nivel` pasa a 02 y la serpiente acelera de 8 a 9 celdas/s.
- [ ] La velocidad no pasa de 18 celdas/s a partir del nivel 11.
- [ ] Cada sprite se ve completo, sin deformar y sin restos del sprite vecino.
- [ ] Salir por cualquiera de los cuatro bordes termina la partida.
- [ ] Chocar con el cuerpo termina la partida, y seguir a la cola no.
- [ ] Al morir, `Vidas` muestra `—` y se abre `FIN DEL JUEGO` con el puntaje del HUD.
- [ ] `PAUSA` congela el juego, las teclas no cambian la dirección y `REANUDAR` continúa sin salto.
- [ ] `FIN` abre el modal con el puntaje actual y el juego deja de responder.
- [ ] En el campo de nombre del modal se pueden escribir `W`, `A`, `S`, `D` y usar las flechas.
- [ ] `GUARDAR PUNTUACIÓN` crea una fila en `scores` con `game_id = 'snake'`, con cuenta y como invitado.
- [ ] `JUGAR DE NUEVO` empieza una partida limpia. `SALIR` vuelve a `/games/snake`.
- [ ] Con React Strict Mode hay una sola serpiente, y al salir no quedan listeners, frames ni errores en consola.
- [ ] `/games` y la Home muestran SNAKE en cuarto lugar con el cover `cover-snake`.
- [ ] La ficha y `/salon` muestran el estado vacío antes de la primera partida y el puntaje después.
- [ ] Una partida guardada aparece en TOP y ACTIVIDAD de la Home.
- [ ] A 375 px el canvas cabe en el marco en 4:3, sin scroll horizontal.
- [ ] ASTEROIDES, TETRIS y ARKANOID siguen igual.
- [ ] La implementación no cambia `referencias/`, `game-player.tsx`, `types.ts` ni `globals.css`.

## Decisiones

- **Sí:** choque con pared o cuerpo, con 1 vida. Es el Snake clásico y el HUD ya lo soporta.
- **No:** paredes que envuelven ni 3 vidas.
- **Sí:** nivel cada 5 piezas, `10 × nivel` puntos y aceleración de 8 a 18 celdas/s.
- **No:** puntos distintos por tipo de pieza.
- **Sí:** tablero de 32×24. El usuario lo prefirió frente a 20×15 por tener más espacio, con sprites más pequeños.
- **Sí:** caja de 30×30 px para la pieza, algo mayor que la celda, para mejorar su legibilidad.
- **Sí:** flechas y `WASD`.
- **Sí:** esperar la primera tecla antes de moverse.
- **Sí:** los 22 sprites de pixel art al azar, incluidas verduras, seta y cuenco.
- **Sí:** corregir los nombres en `entities.ts`. `referencias/` queda intacta.
- **Sí:** id `snake`, título `SNAKE`, `ARCADE`, `green`, `sort_order: 4` y el cover existente.
- **No:** sonido, como en los otros juegos.

## Riesgos

| Riesgo                                                                                         | Mitigación                                                                                                                                           |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| El arte viene del Snake de Google (vía spriters-resource) y no consta licencia para publicarlo | El usuario eligió usarlo sabiendo esto. La imagen está aislada en `public/games/snake/` y `FRUITS`, así que se puede reemplazar sin tocar las reglas |
| Las piezas se ven muy pequeñas a 375 px (celda de unos 10 px)                                  | Caja de 30×30 px y revisión visual en ese ancho                                                                                                      |
| Strict Mode deja dos juegos corriendo                                                          | `destroy()` cancela el frame, quita el listener y anula la carga de imagen pendiente                                                                 |
| La imagen (586 KB) tarda en cargar                                                             | El juego no arranca hasta tenerla. El HUD ya muestra el estado inicial                                                                               |
| Giros rápidos causan una reversa sobre el cuello                                               | Cada giro pendiente se valida contra el anterior de la cola                                                                                          |
| El catálogo cacheado (`getGames`) no muestra la ficha nueva                                    | El paso 6 reinicia el servidor. En producción aparece al expirar la caché o al desplegar                                                             |
| `generateStaticParams` necesita la fila antes del build                                        | La migración se aplica en el paso 5                                                                                                                  |

## Qué **no** entra en este spec

- Sonido y controles táctiles.
- Power-ups, obstáculos, mapas y frutas con distinto valor.
- Cambios al contrato de plataforma, al reproductor o al esquema.
- Anti-trampas y tests.

Cada uno, si se hace, va en su propio spec.
