# SPEC GJ-B — Game jam «carretera y río»: Frogger (FROGGER)

> **Status:** Borrador
> **Depends on:** SPEC 01, SPEC 04, SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-12-30
> **Objective:** Implementar desde cero un Frogger jugable en `/games/frogger/jugar` en el que el río se desborda cada 28 segundos sobre la carretera y convierte los vehículos en balsas, con ficha en el catálogo, HUD, pausa, fin de partida y leaderboard reales, sin cambiar los otros juegos.

## Por qué existe este spec

La plataforma ya tiene el patrón de un juego: módulo con `create` y `destroy` (SPEC 05), catálogo y puntajes en Supabase (SPEC 06) y `GAME_META` por juego (SPEC 07). Frogger lo aplica por quinta vez.

Como en SNAKE, **no hay juego de referencia**. Las reglas y constantes de esta spec son la fuente de verdad. El código, los dibujos, el mapa de carriles, los valores y los textos son propios.

El tema «carretera y río» suele repartirse en dos mitades fijas: abajo se esquiva, arriba se flota. Este enfoque **mueve la frontera entre ambas**. Un dique las separa, y sus compuertas se abren siguiendo un ciclo fijo:

- Carril **seco**: el vehículo mata y el asfalto es seguro.
- Carril **inundado**: el vehículo flota y te lleva, y el agua mata.

Los vehículos no cambian de sitio, tamaño ni velocidad. Solo se invierte lo que significan. El ciclo es idéntico en cada vuelta, un medidor lo muestra completo y cada carril avisa 2 segundos antes de cambiar. El jugador decide si cruza en seco, espera o usa los vehículos como balsas.

El contrato de plataforma no cambia: `GameStats`, `GameViewProps`, `game-player.tsx` y `GameMeta` sirven tal cual. El cover `.cover-rana` ya existe en `globals.css`.

## Alcance

**Dentro:**

- Motor nuevo en `app/_games/frogger/` con `createFrogger(canvas, callbacks)`, que devuelve `GameInstance`.
- Componente cliente `FroggerView` con un canvas de 800×600.
- Líneas nuevas en `PLAYABLE_GAMES` y `GAME_META` (`registry.ts`).
- Tablero de 20×15 casillas de 40 px: 5 carriles de carretera, dique, 5 corrientes de río y 5 nenúfares.
- Ciclo de crecida de 28 s que inunda 2 carriles en el nivel 1 y 3 desde el nivel 2.
- Salto casilla a casilla con flechas y `WASD`.
- 3 vidas, 30 s por rana y niveles sin máximo.
- Medidor de crecida y barra de tiempo dibujados en el canvas, sin texto.
- HUD de la plataforma: `Puntuación`, `Vidas` y `Nivel`.
- Todo dibujado con formas del canvas, sin imágenes.
- Migración `supabase/migrations/20261230000000_add_frogger_game.sql` con un `insert` en `games`.
- Ficha del juego en `referencias/implemented-games.md`, como pide `CLAUDE.md`.

**Fuera de alcance (para specs futuras):**

- Sonido, música y botón de silencio.
- Controles táctiles y swipe.
- Rachas, multiplicadores, bono por tiempo, vidas extra y objetos que recoger.
- Balsas que se hunden, depredadores y otros enemigos.
- Sequías, corrientes que cambian de sentido, semáforos y crecidas al azar.
- Teclas de pausa (`P`, `Escape`).
- Cambios a `GameStats`, `GameViewProps`, `GameMeta`, `game-player.tsx` o `globals.css`.
- Anti-trampas y cambios de esquema en Supabase.
- Tests automatizados.

## Modelo de datos

El juego no persiste nada nuevo. Los puntajes usan el `saveScore` de la SPEC 06 con `game_id = 'frogger'`.

```ts
// engine.ts
export function createFrogger(
  canvas: HTMLCanvasElement, // 800×600
  callbacks: GameCallbacks,
): GameInstance;

// entities.ts: constantes, LANES (10 filas), FLOOD (3 carriles), PADS y tipos
type LaneDef = {
  row: number; // 2..6 río, 8..12 carretera
  kind: "river" | "road";
  dir: 1 | -1; // 1 = derecha
  speed: number; // px/s en el nivel 1
  length: number; // casillas que ocupa cada objeto
  gap: number; // casillas de inicio a inicio
  count: number;
};
type FloodState = "dry" | "warnRise" | "puddle" | "flooded" | "warnFall";

/** Estado de un carril según el segundo del ciclo. Función pura. */
export function floodState(row: number, t: number, level: number): FloodState;

// registry.ts
frogger: FroggerView, // PLAYABLE_GAMES
frogger: { controls: "FLECHAS O WASD SALTAR · CARRIL INUNDADO: SÚBETE A LOS COCHES", lives: 3 }, // GAME_META
```

### Tablero

Casillas de 40 px, 20 columnas (0 a 19) y 15 filas (0 a 14). Origen arriba a la izquierda.

| Fila   | Contenido                                        |
| ------ | ------------------------------------------------ |
| 0      | Medidor de crecida                               |
| 1      | Nenúfares (meta)                                 |
| 2 a 6  | Río, siempre agua                                |
| 7      | Dique con compuertas, siempre seguro             |
| 8 a 12 | Carretera. Las filas 8, 9 y 10 se pueden inundar |
| 13     | Orilla de salida, siempre segura                 |
| 14     | Barra de tiempo                                  |

### Carriles

Longitud y separación en casillas. La separación va de inicio a inicio.

| Fila | Objeto       | Sentido   | Velocidad (nivel 1) | Longitud | Separación | Cantidad |
| ---- | ------------ | --------- | ------------------- | -------- | ---------- | -------- |
| 2    | Tronco       | Izquierda | 60 px/s             | 5        | 9          | 3        |
| 3    | Tronco       | Derecha   | 70 px/s             | 4        | 7          | 4        |
| 4    | Tronco largo | Izquierda | 80 px/s             | 6        | 10         | 3        |
| 5    | Balsa        | Derecha   | 50 px/s             | 3        | 6          | 4        |
| 6    | Tronco       | Izquierda | 60 px/s             | 4        | 8          | 3        |
| 8    | Autobús      | Derecha   | 60 px/s             | 4        | 8          | 3        |
| 9    | Furgoneta    | Izquierda | 80 px/s             | 3        | 7          | 4        |
| 10   | Camión       | Derecha   | 70 px/s             | 3        | 8          | 3        |
| 11   | Coche        | Izquierda | 110 px/s            | 2        | 6          | 4        |
| 12   | Coche        | Derecha   | 90 px/s             | 2        | 7          | 4        |

Al crear la partida, el objeto `i` empieza con su borde izquierdo en la columna `i × separación`. Cada carril da la vuelta con un recorrido de `separación × cantidad` casillas, siempre igual o mayor que `20 + longitud`. Así ningún objeto aparece ni desaparece a la vista.

### Ciclo de crecida

El reloj `t` va de 0 a 28 s y vuelve a 0. Los tiempos no cambian con el nivel. El agua sube desde el dique hacia abajo y se retira al revés.

| Fila | Seco   | Aviso de subida | Encharcado | Inundado  | Aviso de bajada | Encharcado | Seco      |
| ---- | ------ | --------------- | ---------- | --------- | --------------- | ---------- | --------- |
| 8    | 0 a 4  | 4 a 6           | 6 a 7,5    | 7,5 a 22  | 22 a 24         | 24 a 25,5  | 25,5 a 28 |
| 9    | 0 a 7  | 7 a 9           | 9 a 10,5   | 10,5 a 19 | 19 a 21         | 21 a 22,5  | 22,5 a 28 |
| 10   | 0 a 10 | 10 a 12         | 12 a 13,5  | 13,5 a 16 | 16 a 18         | 18 a 19,5  | 19,5 a 28 |

Cada intervalo incluye su inicio y excluye su final. La fila 10 solo se inunda desde el nivel 2. En el nivel 1 está siempre seca.

| Estado          | Vehículo                 | Suelo           |
| --------------- | ------------------------ | --------------- |
| Seco            | Mata                     | Seguro          |
| Aviso de subida | Mata                     | Seguro          |
| Encharcado      | Lleva a la rana, no mata | Seguro          |
| Inundado        | Lleva a la rana, no mata | Mata (se ahoga) |
| Aviso de bajada | Lleva a la rana, no mata | Mata (se ahoga) |

El estado encharcado dura 1,5 s y es el margen para adaptarse. Al subir el agua hay que montarse en un vehículo o salir del carril. Al bajar hay que dejar el vehículo.

### Reglas

| Concepto           | Valor                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Rana               | Fila entera y centro `x` continuo en px. Aparece en la fila 13 con centro `x = 420`                                   |
| Salto              | 1 fila o 40 px a un lado. Dura 0,12 s                                                                                 |
| En el aire         | No la arrastra nada ni choca. Las reglas se aplican al aterrizar, siempre antes del siguiente salto                   |
| Teclas             | Un salto por pulsación. Se ignora la repetición (`event.repeat`). Se guarda 1 salto pendiente                         |
| Límites            | Se ignora un salto por debajo de la fila 13 o con el centro de destino fuera de 0 a 800                               |
| Atropello          | La rana mide 24 px (centro ± 12). Muere si toca el vehículo, recortado 4 px por cada extremo                          |
| Apoyo              | Va sobre un objeto si su centro está entre los dos extremos sin recortar. Se mueve con la velocidad del objeto        |
| Río                | Sin apoyo en las filas 2 a 6, se ahoga                                                                                |
| Arrastre           | Muere si un objeto lleva su centro fuera de 0 a 800                                                                   |
| Nenúfares          | 5, con centros en `x = 80, 240, 400, 560, 720` y 80 px de ancho                                                       |
| Llegada            | Válida si el centro queda a 32 px o menos del centro de un nenúfar libre. Si no, o si está ocupado, muere             |
| Puntos por avance  | +10 al aterrizar viva en una fila de la 12 a la 2 que esa rana no había alcanzado                                     |
| Puntos por llegada | +90 al ocupar un nenúfar. Un cruce completo suma `11 × 10 + 90 = 200`                                                 |
| Nivel              | Sube 1 al llenar los 5 nenúfares, sin máximo. Un nivel completo sin perder ranas suma 1000 puntos                     |
| Velocidad          | Factor `min(1 + 0,1 × (nivel − 1), 1,8)` en todos los carriles. El tope se alcanza en el nivel 9                      |
| Tiempo             | 30 s por rana. Al llegar a 0 muere                                                                                    |
| Vidas              | 3. Cada muerte resta 1                                                                                                |
| Tras morir         | 0,9 s de animación y aparece otra rana. Los nenúfares ocupados se conservan                                           |
| Tras llegar        | 0,6 s y aparece otra rana                                                                                             |
| Cambio de nivel    | Al aparecer la rana siguiente: sube `Nivel`, se vacían los nenúfares, cambia la velocidad y el ciclo vuelve a `t = 0` |
| Arranque           | Los carriles se mueven desde el inicio. El tiempo y el ciclo esperan al primer salto de la partida                    |
| Durante las pausas | En los 0,9 s y 0,6 s el tiempo de la rana se detiene. El tráfico y el ciclo siguen, y se ignoran las teclas           |
| Fin                | Perder la tercera vida o pulsar `FIN`. No hay victoria                                                                |

En cada frame el orden es: reloj y carriles, aterrizaje, apoyo o choque, tiempo. Si la rana ocupa un nenúfar en el mismo frame en que se agota el tiempo, la llegada vale.

### Lo que se ve

- **Medidor de crecida (fila 0):** gráfica escalonada de 760 px de ancho desde `x = 20`. Muestra el ciclo entero, con una altura por cada carril inundado, los tramos encharcados a media intensidad y un marcador que avanza de izquierda a derecha.
- **Barra de tiempo (fila 14):** 760×12 px desde `x = 20`. Se vacía hacia la izquierda. Verde, amarilla con 10 s o menos y magenta con 5 s o menos.
- **Código común:** lo que sostiene a la rana lleva contorno verde y lo que mata, contorno magenta. Vale para troncos, balsas y vehículos.
- **Aviso:** galones en los bordes del carril, que parpadean a 2 Hz. Apuntan hacia abajo si el agua sube y hacia arriba si baja.
- **Encharcado:** charcos sobre el asfalto y vehículos con contorno verde.
- **Inundado:** el carril se dibuja como el río, con olas, y los vehículos se balancean 2 px. El balanceo es solo visual.
- **Dique:** 5 compuertas, abiertas mientras la fila 8 no esté seca ni en aviso de subida.

### Contrato con la plataforma

- `onStats({ score: 0, lives: 3, level: 1 })` al crear el motor, y después solo cuando cambia puntaje, vidas o nivel.
- Al perder la última vida: `onStats` con `lives: 0` y enseguida `onGameOver(score)`, sin esperar la animación.
- Con `end()`: `onGameOver(score)`. Se llama una sola vez por partida.
- `destroy()` no dispara callbacks.

### Convenciones

- Todo el estado vive dentro del cierre de `createFrogger`. No hay variables mutables de módulo.
- El módulo no toca `window` ni `document` al importarse.
- El bucle usa `requestAnimationFrame` y `dt` con tope de 50 ms. Las velocidades van en px/s y no dependen de los FPS.
- Las teclas se leen con `event.code` en un `keydown` sobre `window`, que se quita en `destroy()`.
- `preventDefault()` en flechas y `WASD`, también en repeticiones. No se aplica con el foco en `input` o `textarea`, con `Ctrl`, `Meta` o `Alt` pulsados, o tras el fin.
- `pause()` congela carriles, ciclo, tiempo y animaciones, y borra el salto pendiente. En pausa se ignoran las teclas.
- El canvas no dibuja puntaje, vidas, nivel, GAME OVER, pausa ni texto alguno.

### Fila de `games`

```sql
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'frogger',
  'FROGGER',
  'Cruza la carretera antes de que sea río.',
  'Salta casilla a casilla por cinco carriles y cinco corrientes hasta llenar los cinco nenúfares. Cada 28 segundos el río se desborda sobre la carretera: el asfalto se vuelve agua y los coches que te aplastaban pasan a ser balsas. El medidor de arriba te dice cuándo. Tienes 3 vidas y 30 segundos por rana.',
  'ARCADE',
  'cover-rana',
  'green',
  5
);
```

## Plan de implementación

1. Crear `app/_games/frogger/entities.ts` con constantes, tipos, `LANES`, `PADS`, la tabla `FLOOD` y `floodState`. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores, y los valores coinciden con las tablas de esta spec.
2. Crear `app/_games/frogger/engine.ts` con el bucle, el movimiento de los carriles, `pause`, `resume`, `end`, `destroy` y un dibujo provisional. Crear `view.tsx` con el patrón de efectos de `SnakeView` y agregar las dos líneas en `registry.ts`. Prueba: `tsc` y `eslint` sin errores y los otros cuatro juegos funcionan igual.
3. Crear la migración `20261230000000_add_frogger_game.sql` y aplicarla con `apply_migration` del MCP de Supabase. Reiniciar `npm run dev` tras `rm -rf .next` para renovar el catálogo cacheado. Prueba: `games` tiene 5 filas, `get_advisors` no reporta avisos nuevos y `/games/frogger/jugar` muestra los carriles en movimiento.
4. Agregar la rana: teclado, salto, atropello, apoyo, arrastre, nenúfares, puntos, vidas, tiempo y niveles, con la carretera siempre seca. Prueba: se puede completar el nivel 1 y perder una partida, y el HUD coincide con las reglas.
5. Agregar la crecida: reloj del ciclo, estados por carril y reglas invertidas. Prueba: con un cronómetro, los cambios de las filas 8 y 9 coinciden con la tabla del ciclo.
6. Diseñar el aspecto final con `/frontend-design`: neón sobre fondo oscuro, medidor, barra de tiempo, avisos, compuertas, rana y objetos. Prueba: los cinco estados de un carril se distinguen en una captura en escala de grises.
7. Verificar en el navegador los criterios, incluido el ancho de 375 px, y agregar la ficha de FROGGER a `referencias/implemented-games.md`. Prueba: la ficha del documento coincide con la fila de `games` y con `registry.ts`.

## Criterios de aceptación

**Plataforma**

- [ ] `npm run build`, `npx eslint app` y `npx tsc --noEmit` terminan sin errores.
- [ ] El HUD empieza con `Puntuación` 0, `Vidas` `♥ ♥ ♥` y `Nivel` 01.
- [ ] El canvas no muestra texto, puntaje, vidas ni nivel.
- [ ] `PAUSA` congela rana, tráfico, ciclo y tiempo, y `REANUDAR` continúa sin salto.
- [ ] Las teclas pulsadas en pausa no mueven la rana, ni entonces ni al reanudar.
- [ ] `FIN` abre el modal con el puntaje actual y el juego deja de responder.
- [ ] En el campo de nombre del modal se pueden escribir `W`, `A`, `S`, `D` y usar las flechas.
- [ ] `GUARDAR PUNTUACIÓN` crea una fila en `scores` con `game_id = 'frogger'`, con cuenta y como invitado.
- [ ] `JUGAR DE NUEVO` empieza una partida limpia. `SALIR` vuelve a `/games/frogger`.
- [ ] Con React Strict Mode hay un solo juego corriendo, y al salir no quedan listeners, frames ni errores en consola.
- [ ] `/games` y la Home muestran FROGGER en quinto lugar con el cover `cover-rana`.
- [ ] La ficha y `/salon` muestran el estado vacío antes de la primera partida y el puntaje después.
- [ ] Una partida guardada aparece en TOP y ACTIVIDAD de la Home.
- [ ] A 375 px el canvas cabe en el marco en 4:3, sin scroll horizontal.
- [ ] ASTEROIDES, TETRIS, ARKANOID y SNAKE siguen igual.
- [ ] La implementación no cambia `game-player.tsx`, `types.ts` ni `globals.css`, y en `referencias/` solo cambia `implemented-games.md`.

**Movimiento y cruce**

- [ ] Flechas y `WASD` mueven la rana una casilla por pulsación y las flechas no hacen scroll.
- [ ] Mantener pulsada una tecla produce un solo salto.
- [ ] El tiempo y el ciclo no avanzan hasta el primer salto de la partida.
- [ ] Tocar un vehículo en un carril seco cuesta una vida.
- [ ] Caer al río sin un tronco o balsa debajo cuesta una vida.
- [ ] Un tronco o balsa lleva a la rana, y salir así por un lateral cuesta una vida.
- [ ] Llegar a un nenúfar libre lo marca como ocupado. Fallar o repetir nenúfar cuesta una vida.
- [ ] La barra se vacía en 30 s, y al agotarse la rana pierde una vida.

**Crecida**

- [ ] En el nivel 1 se inundan las filas 8 y 9, y la fila 10 sigue seca.
- [ ] Desde el nivel 2 se inundan las filas 8, 9 y 10, en ese orden, y se secan en el orden inverso.
- [ ] Cada carril muestra el aviso durante 2 s antes de encharcarse, al subir y al bajar.
- [ ] En un carril encharcado la rana no muere ni sobre el suelo ni sobre un vehículo.
- [ ] En un carril inundado, subirse a un vehículo no mata y lleva a la rana.
- [ ] En un carril inundado, caer entre vehículos cuesta una vida.
- [ ] Si la rana sigue sobre un vehículo cuando el carril queda seco, pierde una vida.
- [ ] Los vehículos conservan posición y velocidad al cambiar el estado del carril.
- [ ] El marcador del medidor recorre la gráfica en 28 s y coincide con lo que pasa en los carriles.
- [ ] Perder una vida no reinicia el ciclo. Subir de nivel lo devuelve a `t = 0`.

**Puntos, niveles y fin**

- [ ] Cada fila nueva de la 12 a la 2 suma 10 puntos, incluido el dique.
- [ ] Retroceder y volver a avanzar con la misma rana no suma puntos.
- [ ] Llegar a un nenúfar suma 90 puntos, y un cruce completo suma 200.
- [ ] Llenar los 5 nenúfares sube `Nivel` a 02, los vacía y acelera los carriles un 10 %.
- [ ] La velocidad no pasa de 1,8 veces la inicial a partir del nivel 9.
- [ ] Al perder la tercera vida, `Vidas` muestra `—` y se abre `FIN DEL JUEGO` con el puntaje del HUD.

## Decisiones

- **Sí:** la crecida invierte el papel de los vehículos. Cambia cómo se cruza la carretera sin agregar objetos ni controles.
- **No:** semáforo. Detener el tráfico solo haría la carretera más fácil a ratos, y no uniría carretera y río.
- **No:** crecidas al azar. La regla debe poder anticiparse y el puntaje debe premiar la habilidad.
- **Sí:** ciclo fijo de 28 s en todos los niveles. Se aprende una vez, y la dificultad sube por velocidad y por el tercer carril.
- **Sí:** estado encharcado de 1,5 s sin muertes. Sin él, el cambio sería injusto para quien ya está en el carril.
- **Sí:** 30 s por rana. Esperar a que baje el agua puede costar hasta 19,5 s y deja poco margen para el río.
- **Sí:** dique y dos carriles siempre secos. La rana siempre tiene dónde esperar y la carretera sigue siendo carretera.
- **Sí:** puntaje fijo de 10 por fila y 90 por nenúfar. Es fácil de leer, y sumar más exige sobrevivir más niveles.
- **No:** bono por tiempo, rachas ni multiplicador por nivel. Este enfoque cambia la mecánica, no la puntuación.
- **Sí:** las reglas se aplican al aterrizar. Coincide con lo que el jugador ve.
- **Sí:** medidor y barra de tiempo en el canvas. `GameStats` no los contempla y no repiten el HUD.
- **Sí:** título `FROGGER`, elegido por Thais tras avisarle de que es una marca de Konami.
- **Sí:** `ARCADE`, `green`, `sort_order: 5` y el cover `cover-rana`, que ya existe.
- **No:** sonido, como en los otros juegos.
- **Supuesto de la game jam:** el id es `frogger`, y no `ranaria` como en el to-do, para alinearlo con la ruta. Lo fijó la sesión que coordina la jam. Es la clave de `scores.game_id`, así que conviene confirmarlo antes de aplicar la migración.
- **Supuesto de la game jam:** 3 vidas y ninguna vida extra.
- **Supuesto de la game jam:** el nivel 1 ya inunda 2 carriles, para que la mecánica se vea en la primera partida.
- **Supuesto de la game jam:** las velocidades, longitudes y tiempos se calcularon sobre el papel. Si al probar hay que ajustarlos, se cambia también esta spec.

## Riesgos

| Riesgo                                                                        | Mitigación                                                                                                                                             |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| «Frogger» es una marca registrada de Konami                                   | Thais eligió el título sabiéndolo. Se puede cambiar en la columna `title` de `games` sin tocar el `id`. También aparece en el `aria-label` de la vista |
| El juego se parece demasiado al de 1981                                       | Código, dibujos, mapa de carriles, valores y textos son propios. No se usan sprites ni audio originales                                                |
| No se entiende que el coche pasa de matar a salvar                            | Contorno verde o magenta, galones de aviso, medidor, línea de controles y texto de la ficha                                                            |
| Los colores no bastan para personas con daltonismo                            | Cada estado tiene además una forma propia: galones, charcos u olas. El paso 6 lo comprueba en escala de grises                                         |
| La dificultad queda mal ajustada, sobre todo en la fila 10 y desde el nivel 9 | Todos los valores están en `entities.ts`. El hueco más rápido (160 px a 198 px/s) deja unos 0,7 s para un salto de 0,12 s                              |
| Esperar siempre a la carretera seca anula la mecánica                         | Los 30 s por rana. La espera más larga desde que se encharca la fila 8 es de 19,5 s y deja 10,5 s para cruzar                                          |
| El medidor y el estado real de los carriles se desincronizan                  | Ambos leen el mismo reloj y la misma función `floodState`                                                                                              |
| Los objetos se ven pequeños a 375 px (casilla de unos 18 px)                  | Contornos gruesos y revisión visual en ese ancho                                                                                                       |
| Strict Mode deja dos juegos corriendo                                         | `destroy()` cancela el frame y quita el listener                                                                                                       |
| El catálogo cacheado (`getGames`) no muestra la ficha nueva                   | El paso 3 reinicia el servidor. En producción aparece al expirar la caché o al desplegar                                                               |

## Qué **no** entra en este spec

- Sonido y controles táctiles.
- Rachas, multiplicadores, bono por tiempo, vidas extra y objetos que recoger.
- Balsas que se hunden, depredadores y otros enemigos.
- Sequías, cambios de corriente, semáforos y crecidas al azar.
- Teclas de pausa.
- Cambios al contrato de plataforma, al reproductor, al CSS o al esquema.
- Anti-trampas y tests.

Cada uno, si se hace, va en su propio spec.
