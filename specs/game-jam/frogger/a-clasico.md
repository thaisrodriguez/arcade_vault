# SPEC GJ-A — Game jam «carretera y río»: Frogger (FROGGER)

> **Status:** Borrador
> **Depends on:** SPEC 01, SPEC 04, SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-12-30
> **Objective:** Implementar FROGGER, un juego de cruce por saltos con diseño propio, como módulo TypeScript jugable en `/games/frogger/jugar`, con ficha en el catálogo, HUD, pausa, fin de partida y leaderboard reales, sin cambiar los otros juegos.

## Por qué existe este spec

La plataforma ya tiene el patrón de un juego: módulo con `create` y `destroy` (SPEC 05), catálogo y puntajes en Supabase (SPEC 06) y `GAME_META` por juego (SPEC 07). Esta spec lo aplica por quinta vez.

**Comparte el género y el título con el Frogger de 1981, pero no copia su contenido.** El género es saltar de casilla en casilla, cruzar una carretera y un río y llegar a la meta a tiempo. El código, el personaje, el mapa, los valores, los textos y el aspecto son propios.

**El tema en el juego.** Hay un apagón en el estanque. Una rana de cristal, casi transparente y con un farolillo en la espalda, sale a encender cuatro nenúfares. Primero cruza una carretera nocturna y luego un río con troncos y camalotes, unas plantas flotantes que a veces se hunden. Cada nenúfar alcanzado queda encendido.

**Qué distingue a este enfoque.** Es la versión pura del género: sin power-ups, rachas, multiplicadores ni entorno cambiante. Toda la dificultad sale de leer los carriles, y cada nivel la sube con una tabla fija y predecible.

No hay juego de referencia: las reglas de esta spec son la fuente de verdad. El contrato de plataforma no cambia y el cover `.cover-rana` ya existe en `globals.css`.

## Alcance

**Dentro:**

- Motor nuevo en `app/_games/frogger/` con `createFrogger(canvas, callbacks)`, que devuelve `GameInstance`.
- Componente cliente `FroggerView` con un canvas de 800×600.
- Líneas nuevas en `PLAYABLE_GAMES` y `GAME_META` (`registry.ts`).
- Tablero de 16×12 celdas de 50 px, con 4 carriles de carretera, 4 de río y 4 nenúfares de meta.
- Control con flechas y `WASD`, un salto por pulsación.
- Tiempo límite por rana, dibujado como barra en la última fila del canvas.
- Progresión por niveles: velocidad, tiempo, camalotes que se hunden y densidad de los carriles.
- Dibujo solo con formas en el canvas, diseñado con `/frontend-design`.
- HUD de la plataforma: `Puntuación`, `Vidas` (3, 2, 1 y `—`) y `Nivel`.
- Migración `supabase/migrations/20261230000000_add_frogger_game.sql` con un `insert` en `games`.
- Entrada de FROGGER en `referencias/implemented-games.md`.

**Fuera de alcance (para specs futuras):**

- Sonido, música y botón de silencio.
- Controles táctiles y swipe.
- Vidas extra, power-ups, objetos recogibles, rachas y multiplicadores.
- Enemigos que persiguen, clima, mareas y cambios del mapa durante un nivel.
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

// entities.ts: constantes, LANES y funciones puras de nivel
type Direction = "up" | "down" | "left" | "right";
type ObjectKind =
  "furgoneta" | "escuter" | "cisterna" | "deportivo" | "tronco" | "camalote";
type Lane = {
  row: number;
  kind: ObjectKind;
  dir: 1 | -1; // 1 = derecha, -1 = izquierda
  speed: number; // px/s en el nivel 1
  length: number; // en celdas
  starts: readonly number[]; // celda inicial de cada objeto en el bucle de 20
};

// registry.ts
frogger: FroggerView, // PLAYABLE_GAMES
frogger: { controls: "FLECHAS O WASD · UN SALTO POR PULSACIÓN", lives: 3 }, // GAME_META
```

### Mapa

Columnas de 0 a 15 y filas de 0 a 11, con origen arriba a la izquierda.

| Fila  | Zona                                                                            |
| ----- | ------------------------------------------------------------------------------- |
| 0     | Orilla de juncos con 4 nenúfares, en las columnas 1, 5, 10 y 14                 |
| 1 a 4 | Río                                                                             |
| 5     | Isla, segura                                                                    |
| 6 a 9 | Carretera                                                                       |
| 10    | Orilla de salida, segura. La rana aparece en la columna 7 (centro en `x = 375`) |
| 11    | Barra de tiempo. No es transitable                                              |

### Carriles en el nivel 1

| Fila | Objeto    | Sentido   | Velocidad | Largo    | Celdas iniciales |
| ---- | --------- | --------- | --------- | -------- | ---------------- |
| 1    | camalote  | izquierda | 65 px/s   | 2 celdas | 0, 5, 10, 15     |
| 2    | tronco    | derecha   | 95 px/s   | 3 celdas | 0, 6, 13         |
| 3    | camalote  | izquierda | 75 px/s   | 3 celdas | 0, 5, 10, 15     |
| 4    | tronco    | derecha   | 60 px/s   | 4 celdas | 0, 7, 14         |
| 6    | deportivo | derecha   | 170 px/s  | 2 celdas | 0, 10            |
| 7    | cisterna  | izquierda | 80 px/s   | 3 celdas | 0, 9             |
| 8    | escúter   | derecha   | 100 px/s  | 1 celda  | 0, 5, 10, 15     |
| 9    | furgoneta | izquierda | 70 px/s   | 2 celdas | 0, 7, 13         |

Cada carril es un bucle de 20 celdas (1000 px): `x = ((inicio × 50 + dir × velocidad × t) mod 1000) − 200`, con módulo siempre positivo y `t` en segundos desde el inicio del nivel. El objeto más largo mide 200 px, así que sale del canvas antes de reaparecer.

### Reglas

| Concepto           | Valor                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Salto              | 1 celda (50 px) en 110 ms. Una pulsación, un salto: se ignora `event.repeat`                                                          |
| Salto pendiente    | Se guarda como máximo 1 durante un salto y se ejecuta al aterrizar                                                                    |
| Bordes             | Se ignora el salto lateral que saque el centro del canvas y el salto hacia abajo desde la fila 10                                     |
| Atropello          | Caja de la rana de 30×30 px centrada contra la caja del vehículo, recortada 4 px por lado. Pierde la vida                             |
| Atropello en salto | Cuenta el carril de origen en la primera mitad del salto y el de destino en la segunda                                                |
| Río                | Al aterrizar y mientras esté quieta, el centro de la rana debe estar sobre un objeto a flote, con 8 px de margen por lado. Si no, cae |
| Arrastre           | Quieta sobre un objeto, la rana se mueve con él. Si su centro sale de `0..800`, pierde la vida                                        |
| Salto en el río    | El destino se fija al despegar: misma `x`, o `x ± 50`. En el aire no hay arrastre                                                     |
| Volver a la isla   | Al saltar a la fila 5, `x` se ajusta a la columna más cercana                                                                         |
| Nenúfar            | La rana lo alcanza si su centro queda a 20 px o menos del centro del nenúfar. Se enciende y la rana encaja en él                      |
| Orilla de juncos   | Saltar a la fila 0 fuera de un nenúfar, o a uno ya encendido, pierde la vida                                                          |
| Tiempo             | `max(30 − (nivel − 1), 20)` s por rana. Corre desde que aparece. Al llegar a 0 pierde la vida                                         |
| Vidas              | 3, sin vidas extra. Al perder una, los nenúfares encendidos se conservan                                                              |
| Reaparición        | 700 ms después de perder una vida y 400 ms después de encender un nenúfar, con el tiempo completo                                     |
| Nivel superado     | Con los 4 nenúfares encendidos. Tras 1000 ms empieza el siguiente, con los nenúfares apagados y `t = 0`                               |
| Fin                | Al perder la tercera vida o con `FIN`. No hay victoria: los niveles no tienen máximo                                                  |

Durante las esperas los carriles siguen en marcha, el tiempo de la rana se detiene y se ignoran los saltos.

### Puntos

| Acción              | Puntos                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------- |
| Fila nueva          | 10 por cada fila de la 9 a la 1 que esta rana pisa viva por primera vez (90 como máximo) |
| Encender un nenúfar | `100 + 5 × floor(segundos restantes)`                                                    |
| Superar un nivel    | `300 × nivel`, con el nivel recién superado                                              |

Retroceder y volver a avanzar no suma. Ejemplo: una rana que enciende un nenúfar con 20,4 s restantes suma `90 + 100 + 100 = 290`. En el nivel 1, cuatro ranas así y el nivel superado dan `4 × 290 + 300 = 1460`.

### Progresión

| Concepto                | Valor                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Velocidad               | Todas × `min(1 + 0,08 × (nivel − 1), 1,8)`. El tope se alcanza en el nivel 11                                                        |
| Tiempo por rana         | De 30 s en el nivel 1 a 20 s desde el nivel 11                                                                                       |
| Camalotes que se hunden | Nivel 1: ninguno. Niveles 2 y 3: fila 3, inicio 5. Niveles 4 a 6: fila 3, inicios 5 y 15. Desde el 7: también fila 1, inicios 5 y 15 |
| Cisternas (fila 7)      | Desde el nivel 5, tres por bucle: inicios 0, 7 y 14                                                                                  |
| Troncos (fila 4)        | Desde el nivel 8, dos por bucle: inicios 0 y 10                                                                                      |

Un camalote que se hunde repite un ciclo de 6 s: 3,5 s a flote, 1 s temblando como aviso (aún sostiene) y 1,5 s hundido (cuenta como agua). Los de inicio 5 empiezan el ciclo en 0 s y los de inicio 15 en 3 s, para que no se hundan a la vez.

### Contrato con la plataforma

- `onStats({ score: 0, lives: 3, level: 1 })` al crear el motor, y después solo cuando cambia puntaje, vidas o nivel.
- El HUD sube de nivel al empezar el nivel nuevo, no durante la espera.
- Al perder la última vida: `onStats` con `lives: 0` y, enseguida, `onGameOver(score)`. Queda dibujada la rana caída.
- Con `end()`: `onGameOver(score)`. Se llama una sola vez por partida.

### Convenciones

- Todo el estado vive dentro del cierre de `createFrogger`. No hay variables mutables de módulo.
- El módulo no toca `window` ni `document` al importarse.
- El avance usa `requestAnimationFrame` con `dt` en segundos y tope de 50 ms. A 306 px/s, el máximo posible, un vehículo avanza 15,3 px por frame y no atraviesa a la rana.
- Las teclas se leen con `event.code` en un `keydown` sobre `window`, que se quita en `destroy()`.
- `preventDefault()` en flechas y `WASD`, salvo con el foco en `input` o `textarea`, con `Ctrl`, `Meta` o `Alt` pulsados, o tras el fin.
- En pausa el motor ignora los saltos.
- El canvas no dibuja puntaje, vidas, nivel, GAME OVER ni pausa. La barra de tiempo es el único indicador propio.

Aspecto: noche con neón sobre fondo oscuro. La rana es un cuerpo translúcido verde claro con un farolillo amarillo. Los vehículos son siluetas geométricas con faros y un color por tipo. Los troncos son ámbar apagado y los camalotes, rosetas verdes con flor magenta. La barra de tiempo es verde y pasa a magenta en los últimos 5 s.

Fila de `games`:

```sql
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'frogger',
  'FROGGER',
  'Cruza la carretera y el río antes de que se agote el tiempo.',
  'Hay un apagón en el estanque y tu rana de cristal lleva la luz. Salta con las flechas o WASD entre el tráfico, cruza el río sobre troncos y camalotes y enciende los cuatro nenúfares para subir de nivel. Cada nivel es más rápido y da menos tiempo. Tienes 3 vidas: cuidado con los camalotes que tiemblan, están a punto de hundirse.',
  'ARCADE',
  'cover-rana',
  'green',
  5
);
```

## Plan de implementación

1. Crear `app/_games/frogger/entities.ts` con constantes, tipos, `LANES` y las funciones puras que dan velocidad, tiempo, inicios y camalotes que se hunden por nivel. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores.
2. Crear `app/_games/frogger/engine.ts` con mapa, carriles, bucle, `pause`, `resume`, `end` y `destroy`. El aspecto se diseña con `/frontend-design`. Prueba: `tsc` y `eslint` sin errores.
3. Crear `app/_games/frogger/view.tsx` con el patrón de efectos de `SnakeView` y agregar las dos líneas en `registry.ts`. El `aria-label` es `Juego FROGGER: cruza la carretera y el río y enciende los cuatro nenúfares`. Prueba: `tsc` y `eslint` sin errores y los otros cuatro juegos funcionan igual.
4. Crear la migración `20261230000000_add_frogger_game.sql` y aplicarla con `apply_migration` del MCP de Supabase. Reiniciar `npm run dev` tras `rm -rf .next`. Prueba: `games` tiene 5 filas, `get_advisors` no reporta avisos nuevos y `/games/frogger/jugar` muestra los carriles en movimiento.
5. Agregar al motor los saltos, el salto pendiente, el atropello, el río, el arrastre y la pérdida de vidas. Prueba: se puede cruzar hasta la fila 1 y cada causa de muerte resta una vida.
6. Agregar nenúfares, tiempo, puntos, niveles y fin de partida. Prueba: encender los 4 nenúfares lleva al nivel 02 y perder 3 vidas abre el modal.
7. Agregar los camalotes que se hunden y los cambios de densidad por nivel. Prueba: cambiar en local el nivel inicial a 2, 4, 5, 7, 8 y 11, comparar con la tabla de progresión y devolverlo a 1.
8. Agregar FROGGER a `referencias/implemented-games.md` y verificar los criterios en el navegador, incluido el ancho de 375 px. Prueba: el archivo lista 5 juegos y todos los criterios se cumplen.

## Criterios de aceptación

- [ ] `npm run build`, `npx eslint app` y `npx tsc --noEmit` terminan sin errores.
- [ ] `/games/frogger/jugar` muestra 4 nenúfares apagados, 4 carriles de río, la isla, 4 de carretera, la rana en la columna 7 y la barra de tiempo llena.
- [ ] El HUD empieza con `Puntuación` 0, `Vidas` ♥ ♥ ♥ y `Nivel` 01.
- [ ] Flechas y `WASD` mueven la rana una celda por pulsación y las flechas no hacen scroll.
- [ ] Mantener una tecla pulsada produce un solo salto.
- [ ] Una segunda pulsación durante un salto se ejecuta al aterrizar.
- [ ] La rana no sale por los lados saltando ni baja de la fila 10.
- [ ] Tocar un vehículo quita una vida.
- [ ] Caer al agua quita una vida.
- [ ] Troncos y camalotes arrastran a la rana, y salir del canvas sobre uno quita una vida.
- [ ] Cada fila nueva de la 9 a la 1 suma 10 puntos, y repetirla con la misma rana no suma.
- [ ] Encender un nenúfar suma 100 más 5 por cada segundo entero restante.
- [ ] Saltar a los juncos o a un nenúfar encendido quita una vida.
- [ ] Perder una vida conserva los nenúfares encendidos y devuelve la rana a la salida con el tiempo completo.
- [ ] La barra se vacía en 30 s en el nivel 1, pasa a magenta en los últimos 5 s y al agotarse quita una vida.
- [ ] Encender el cuarto nenúfar suma además `300 × nivel` y, tras 1 s, empieza el nivel siguiente con los nenúfares apagados.
- [ ] En el nivel 2 las velocidades son un 8 % mayores y el tiempo es de 29 s.
- [ ] Desde el nivel 11 la velocidad se queda en × 1,8 y el tiempo en 20 s.
- [ ] En el nivel 1 no se hunde ningún camalote. En el 2 se hunde uno de la fila 3, que tiembla 1 s antes.
- [ ] Desde el nivel 4 se hunden dos camalotes de la fila 3 y, desde el 7, también dos de la fila 1.
- [ ] Desde el nivel 5 la fila 7 lleva 3 cisternas y, desde el 8, la fila 4 lleva 2 troncos.
- [ ] Al perder la tercera vida, `Vidas` muestra `—` y se abre `FIN DEL JUEGO` con el puntaje del HUD.
- [ ] El canvas no muestra puntaje, vidas, nivel, GAME OVER ni pausa.
- [ ] `PAUSA` congela carriles y tiempo, los saltos se ignoran y `REANUDAR` continúa sin salto.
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

## Decisiones

- **Sí:** título `FROGGER`, elegido por Thais tras avisarle de que es una marca de Konami.
- **Supuesto de la game jam:** el id es `frogger`, y no `ranaria` como en el to-do, para alinearlo con la ruta. Lo fijó la sesión que coordina la jam.
- **Sí:** mapa propio de 16×12, con 4 carriles por zona y 4 nenúfares. Las celdas de 50 px se leen mejor en pantallas pequeñas.
- **Sí:** camalotes en lugar de tortugas. Cumplen el mismo papel, un apoyo que se hunde, con un elemento propio del estanque.
- **Sí:** tabla de progresión fija y sin azar. Se puede aprender, y el puntaje mide habilidad.
- **Sí:** primer nivel sin camalotes que se hunden, para aprender el arrastre antes.
- **Sí:** topes de velocidad y tiempo en el nivel 11. Así los niveles altos siguen siendo posibles.
- **Sí:** puntos por fila solo la primera vez por rana. Evita sumar yendo y viniendo.
- **No:** vidas extra, rachas ni multiplicadores. El enfoque es la versión pura.
- **No:** saltos repetidos al mantener la tecla. Una pulsación por salto da control exacto.
- **No:** sonido, como en los otros juegos.
- **Supuesto de la game jam:** 3 vidas, 30 s iniciales y los valores de puntos de esta spec.
- **Supuesto de la game jam:** el tiempo corre desde que aparece la rana, sin esperar la primera tecla.

## Riesgos

| Riesgo                                                              | Mitigación                                                                                                                                                                                                        |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| «Frogger» es una marca registrada de Konami                         | Thais eligió el título sabiéndolo. Personaje, mapa, valores, textos y dibujos son propios. El título se cambia en la columna `title` de `games` sin tocar el `id`; también aparece en el `aria-label` de la vista |
| La dificultad queda mal ajustada                                    | Los valores están en `entities.ts`. El paso 7 prueba los niveles donde cambia una regla                                                                                                                           |
| Acertar en el nenúfar resulta frustrante, porque la fila 1 se mueve | Margen de 20 px por lado: unos 0,6 s de ventana en el nivel 1 y 0,3 s en el tope                                                                                                                                  |
| La rana muere sobre un objeto por errores de redondeo               | Margen de 8 px por lado, y el arrastre usa la misma velocidad y `dt` que el carril                                                                                                                                |
| No se nota que un camalote va a hundirse                            | Tiembla y cambia de brillo durante 1 s, no solo de color                                                                                                                                                          |
| La barra de tiempo pasa desapercibida                               | Ocupa la última fila completa y cambia de color en los últimos 5 s                                                                                                                                                |
| Strict Mode deja dos juegos corriendo                               | `destroy()` cancela el frame y quita el listener                                                                                                                                                                  |
| El catálogo cacheado (`getGames`) no muestra la ficha nueva         | El paso 4 reinicia el servidor. En producción aparece al expirar la caché o al desplegar                                                                                                                          |
| `generateStaticParams` necesita la fila antes del build             | La migración se aplica en el paso 4                                                                                                                                                                               |

## Qué **no** entra en este spec

- Sonido, controles táctiles y teclas de pausa.
- Vidas extra, power-ups, objetos recogibles, rachas y multiplicadores.
- Enemigos que persiguen, clima, mareas y mapas que cambian durante un nivel.
- Cambios al contrato de plataforma, al reproductor, a `globals.css` o al esquema.
- Anti-trampas y tests.

Cada uno, si se hace, va en su propio spec.
