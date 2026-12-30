# SPEC GJ-C — Game jam «carretera y río»: Frogger (FROGGER)

> **Status:** Borrador
> **Depends on:** SPEC 01, SPEC 04, SPEC 05, SPEC 06, SPEC 07, SPEC 09
> **Date:** 2026-12-30
> **Objective:** Implementar FROGGER desde cero como módulo TypeScript jugable en `/games/frogger/jugar`, donde cada cruce de carretera y río obliga a elegir entre asegurar puntos o arriesgar la bolsa de insectos y la racha.

## Por qué existe este spec

La plataforma ya tiene el patrón de un juego: módulo con `create` y `destroy` (SPEC 05), catálogo y puntajes en Supabase (SPEC 06) y `GAME_META` por juego (SPEC 07). FROGGER lo aplica por quinta vez. Como en la SPEC 09, **no hay juego de referencia**: las reglas de esta spec son la fuente de verdad.

- **Qué aporta el tema.** La carretera y el río son las dos zonas del tablero. En la carretera los insectos están quietos entre el tráfico. En el río viajan sobre troncos y tortugas.
- **Qué distingue a este enfoque.** Moverse no da puntos. Los insectos van a una **bolsa** que solo se cobra al llegar a un nenúfar, y lo cobrado se multiplica por la **racha** de cruces. Morir vacía la bolsa y devuelve la racha a ×1.

La decisión se repite en cada cruce: cada insecto vale más que el anterior, pero cuesta tiempo y expone todo lo acumulado.

El contrato de plataforma no cambia: `GameStats`, `GameViewProps`, `GameMeta` y `game-player.tsx` sirven tal cual. El cover `.cover-rana` ya existe en `globals.css`.

## Alcance

**Dentro:**

- Motor nuevo en `app/_games/frogger/` con `createFrogger(canvas, callbacks)`, que devuelve `GameInstance`.
- Componente cliente `FroggerView` con un canvas de 800×600.
- Líneas nuevas en `PLAYABLE_GAMES` y `GAME_META` (`registry.ts`).
- Tablero de 20×15 celdas de 40 px, con 5 carriles de carretera y 5 de río.
- Movimiento por casillas con flechas y `WASD`.
- Cuatro insectos por cruce, bolsa, racha de ×1 a ×8 y 5 nenúfares por nivel.
- Tiempo límite por cruce, dibujado en el canvas junto con la bolsa y la racha.
- Todo el arte dibujado con formas en el canvas.
- HUD de la plataforma: `Puntuación`, `Vidas` (3, 2, 1, `—`) y `Nivel`.
- Migración `supabase/migrations/20261230000000_add_frogger_game.sql` con un `insert` en `games`.
- Ficha de FROGGER en `referencias/implemented-games.md`.

**Fuera de alcance (para specs futuras):**

- Sonido, música y botón de silencio.
- Controles táctiles y swipe.
- Vidas extra, power-ups, cocodrilos, serpientes y otros enemigos.
- Puntos por avanzar o por tiempo sobrante.
- Carriles que cambian de tipo, sentido o distribución durante la partida.
- Selector de dificultad y teclas de pausa (`P`, `Escape`).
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

// entities.ts: constantes, LANES, INSECT_PATTERNS y tipos
type Direction = "up" | "down" | "left" | "right";
type LaneKind = "car" | "van" | "racer" | "truck" | "log" | "turtles";
type Lane = {
  row: number;
  kind: LaneKind;
  dir: 1 | -1; // 1 = derecha
  speed: number; // px/s en el nivel 1
  length: number; // px de cada objeto
  spacing: number; // px entre bordes izquierdos consecutivos
  count: number;
  offset: number; // px del objeto 0 al empezar
};
type RoadInsect = { row: number; col: number };
type RiverInsect = { row: number; platform: number; cell: number };
type InsectPattern = {
  road: [RoadInsect, RoadInsect];
  river: [RiverInsect, RiverInsect];
};

// registry.ts
frogger: FroggerView, // PLAYABLE_GAMES
frogger: {
  controls: "FLECHAS O WASD · LLEGA CON 2 INSECTOS PARA SUBIR LA RACHA",
  lives: 3,
}, // GAME_META
```

### Tablero

El origen está arriba a la izquierda. Cada fila mide 40 px.

| Fila   | Zona                                        |
| ------ | ------------------------------------------- |
| 0      | Barra de tiempo. No es jugable              |
| 1      | Orilla con 5 nenúfares y juncos entre ellos |
| 2 a 6  | Río                                         |
| 7      | Mediana segura                              |
| 8 a 12 | Carretera                                   |
| 13     | Salida segura                               |
| 14     | Franja de bolsa y racha. No es jugable      |

Los nenúfares ocupan estos intervalos de `x`: `[40, 120)`, `[200, 280)`, `[360, 440)`, `[520, 600)` y `[680, 760)`.

### Carriles

Velocidades del nivel 1. Este mapa no cambia durante la partida.

| Fila | Objeto             | Sentido | Velocidad | Largo  | Separación | Cantidad | Desfase |
| ---- | ------------------ | ------- | --------- | ------ | ---------- | -------- | ------- |
| 2    | Tronco             | →       | 80 px/s   | 160 px | 320 px     | 3        | 40 px   |
| 3    | Pareja de tortugas | ←       | 70 px/s   | 80 px  | 240 px     | 4        | 80 px   |
| 4    | Tronco largo       | →       | 90 px/s   | 200 px | 360 px     | 3        | 0 px    |
| 5    | Tronco             | ←       | 60 px/s   | 160 px | 320 px     | 3        | 120 px  |
| 6    | Trío de tortugas   | →       | 50 px/s   | 120 px | 240 px     | 4        | 40 px   |
| 8    | Camión             | ←       | 90 px/s   | 120 px | 320 px     | 3        | 80 px   |
| 9    | Deportivo          | →       | 160 px/s  | 40 px  | 480 px     | 2        | 200 px  |
| 10   | Furgoneta          | ←       | 70 px/s   | 80 px  | 320 px     | 3        | 40 px   |
| 11   | Coche              | →       | 80 px/s   | 40 px  | 240 px     | 4        | 120 px  |
| 12   | Coche              | ←       | 60 px/s   | 40 px  | 240 px     | 4        | 0 px    |

- El objeto `i` empieza con el borde izquierdo en `desfase + i × separación`.
- Cada carril es un circuito de `separación × cantidad`: 1080 px en la fila 4 y 960 px en las demás.
- Un objeto que sale por un lado reaparece por el otro, con el borde izquierdo siempre en `[−largo, circuito − largo)`.

### Insectos

El patrón depende de los nenúfares ocupados al empezar el cruce. `P` es el índice del objeto en su carril y `C`, la celda dentro de él; ambos empiezan en 0 por la izquierda del arranque.

| Ocupados | Carretera 1         | Carretera 2        | Río 1          | Río 2          |
| -------- | ------------------- | ------------------ | -------------- | -------------- |
| 0        | fila 12, columna 4  | fila 9, columna 14 | fila 6, P0, C1 | fila 4, P1, C4 |
| 1        | fila 11, columna 15 | fila 8, columna 5  | fila 5, P1, C0 | fila 3, P1, C0 |
| 2        | fila 10, columna 3  | fila 9, columna 16 | fila 6, P2, C2 | fila 2, P0, C3 |
| 3        | fila 12, columna 17 | fila 10, columna 8 | fila 4, P0, C0 | fila 3, P0, C1 |
| 4        | fila 11, columna 2  | fila 8, columna 17 | fila 5, P2, C3 | fila 3, P2, C1 |

- Cada insecto se dibuja en el centro de su celda. Los vehículos pasan por encima sin afectarlo.
- Los del río se mueven con su plataforma, también al dar la vuelta. Si las tortugas se hunden, el insecto queda flotando en su sitio y sigue visible.
- Se recogen al estar en su fila, con el centro de la rana a 20 px o menos del centro del insecto.
- No reaparecen durante el cruce. Los cuatro vuelven a colocarse al empezar el siguiente, tras cobrar o morir.

### Reglas

| Concepto        | Valor                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| Inicio          | Rana en la columna 10 de la fila 13 (`x = 400`). Racha ×1 y bolsa vacía                                      |
| Salto           | 40 px por pulsación, en 4 direcciones. Mantener la tecla no repite                                           |
| Cadencia        | Un salto cada 120 ms. Se guarda 1 salto pendiente. La posición cambia al instante y la animación dura 100 ms |
| Bordes          | Se ignora un salto que saque el centro de la rana del ancho `[0, 800)` o la baje de la fila 13               |
| Deriva          | En el río la rana se mueve con su plataforma, con `x` continua                                               |
| Volver al suelo | Al pasar del río a la mediana, `x` se ajusta a la columna más cercana, entre 0 y 19                          |
| Bolsa           | El 1.º insecto del cruce suma 50, el 2.º 100, el 3.º 150 y el 4.º 200. Máximo 500                            |
| Cobro           | Al llegar a un nenúfar libre: `(50 + bolsa) × racha`, con la racha vigente                                   |
| Racha           | Después de cobrar sube 1 si el cruce llevó 2 insectos o más. Con 0 o 1 se mantiene. Máximo ×8                |
| Nivel           | Al ocupar el 5.º nenúfar sube 1, sin máximo, y los nenúfares se vacían. La racha se conserva                 |
| Velocidad       | Velocidad base × `min(1 + 0,1 × (nivel − 1), 1,9)`. El tope llega en el nivel 10                             |
| Tiempo          | `max(30 − 2 × (nivel − 1), 16)` segundos por cruce. El mínimo llega en el nivel 8                            |
| Primer cruce    | El tiempo del primer cruce de la partida empieza con el primer salto. En los demás, al aparecer la rana      |
| Inmersión       | En la fila 3, los grupos 0 y 2 repiten 6 s: 4 s a flote, 1 s de aviso y 1 s hundidos. No depende del nivel   |
| Muerte          | Atropello, agua, salir de pantalla arrastrada, juncos, nenúfar ocupado o tiempo agotado                      |
| Castigo         | Pierde 1 vida, la bolsa y la racha, que vuelve a ×1. Conserva lo cobrado, el nivel y los nenúfares           |
| Pausas          | 0,5 s tras cobrar y 0,8 s tras morir, sin rana, sin tiempo y sin entrada. Los carriles siguen moviéndose     |
| Fin             | Al perder la 3.ª vida o con `FIN`. No hay vidas extra ni victoria                                            |

Colisiones:

- **Carretera:** muere si la caja `[x + 6, x + 34]` se solapa con el vehículo de su fila.
- **Río:** el centro `x + 20` debe estar dentro de una plataforma a flote. El aviso cuenta como a flote.
- **Orilla:** el centro `x + 20` debe estar dentro de un nenúfar libre.
- **Orden por frame:** mover carriles y rana, aplicar el salto, resolver la orilla, comprobar muertes, recoger insectos y revisar el tiempo. Si coinciden, un choque gana al insecto y una llegada gana al tiempo.

Cobro según los insectos del cruce:

| Insectos | Bolsa | Cobro ×1 | Cobro ×8 | Racha después |
| -------- | ----- | -------- | -------- | ------------- |
| 0        | 0     | 50       | 400      | Igual         |
| 1        | 50    | 100      | 800      | Igual         |
| 2        | 150   | 200      | 1600     | +1            |
| 3        | 300   | 350      | 2800     | +1            |
| 4        | 500   | 550      | 4400     | +1            |

Ejemplo: un nivel 1 perfecto suma `550 × (1 + 2 + 3 + 4 + 5) = 8250` puntos y deja la racha en ×6.

### Indicadores en el canvas

- **Fila 0:** barra de tiempo que se vacía. Con 5 s o menos cambia a magenta.
- **Fila 14:** cuatro huecos que se llenan con insectos, `RACHA ×N` y `AL LLEGAR +N`, donde N es el cobro vigente. El texto mide 24 px en monoespaciada negrita.
- **Al cobrar:** un `+N` flota 0,5 s sobre el nenúfar.
- No se dibujan puntaje total, vidas, nivel, pausa ni GAME OVER.

### Contrato con la plataforma

- `onStats({ score: 0, lives: 3, level: 1 })` al crear el motor, y después solo cuando cambia puntaje, vidas o nivel.
- `score` contiene solo puntos cobrados. Recoger un insecto no llama a `onStats`.
- Al perder la última vida: `onStats` con `lives: 0` y luego `onGameOver(score)`, sin esperar los 0,8 s.
- Con `end()`: `onGameOver(score)`. La bolsa sin cobrar se pierde.
- `onGameOver` se llama una sola vez por partida.

### Convenciones

- Todo el estado vive dentro del cierre de `createFrogger`. No hay variables mutables de módulo.
- El módulo no toca `window` ni `document` al importarse.
- No se usa `Math.random()`: carriles, insectos e inmersiones son iguales para todos los jugadores.
- El bucle usa `requestAnimationFrame` y `dt` con tope de 50 ms. La velocidad no depende de los FPS.
- Las teclas se leen con `event.code` en un `keydown` sobre `window`, que se quita en `destroy()`. Se ignora `event.repeat`.
- `preventDefault()` en flechas y `WASD`, salvo con el foco en `input` o `textarea`, con `Ctrl`, `Meta` o `Alt` pulsados, o tras el fin.
- En pausa se detienen todos los relojes y se ignoran las teclas de dirección.
- El salto pendiente se descarta al cobrar, morir o terminar.

Fila de `games`:

```sql
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'frogger',
  'FROGGER',
  'Cruza, llena la bolsa y no pierdas la racha.',
  'Cruza la carretera y el río con las flechas o WASD antes de que se acabe el tiempo. Atrapa hasta cuatro insectos por cruce: cada uno vale más que el anterior, pero solo cobras al llegar a un nenúfar. Llega con dos o más y tu racha sube hasta multiplicar por 8. Tienes 3 vidas: si caes, pierdes la bolsa y la racha.',
  'ARCADE',
  'cover-rana',
  'green',
  5
);
```

## Plan de implementación

1. Crear `app/_games/frogger/entities.ts` con constantes, tipos, `LANES` e `INSECT_PATTERNS`. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores, con 10 carriles y 5 patrones.
2. Crear `app/_games/frogger/engine.ts` con carriles, dibujo, bucle, `pause`, `resume`, `end`, `destroy` y el primer `onStats`. El aspecto se diseña con `/frontend-design`, en neón sobre fondo oscuro. Prueba: `tsc` y `eslint` sin errores.
3. Crear `app/_games/frogger/view.tsx` con el patrón de efectos de `SnakeView`, y agregar las dos líneas en `registry.ts`. El `aria-label` es `Juego FROGGER: cruza la carretera y el río, junta insectos y cobra en los nenúfares`. Prueba: `tsc` y `eslint` sin errores.
4. Crear la migración `20261230000000_add_frogger_game.sql` y aplicarla con `apply_migration` del MCP de Supabase. Reiniciar `npm run dev` tras `rm -rf .next`. Prueba: `games` tiene 5 filas, `get_advisors` no reporta avisos nuevos y `/games/frogger/jugar` muestra los carriles en movimiento.
5. Agregar al motor el teclado, los saltos, la deriva, las muertes, las vidas y el tiempo. Prueba: la rana cruza hasta la orilla y cada causa de muerte resta 1 vida.
6. Agregar nenúfares, insectos, bolsa, racha, cobro, niveles e indicadores. Prueba: un cruce con 4 insectos a ×1 suma 550 y deja la racha en ×2.
7. Agregar la ficha de FROGGER a `referencias/implemented-games.md`, con el formato de las existentes. Prueba: es el único archivo de `referencias/` con cambios de esta implementación.

## Criterios de aceptación

- [ ] `npm run build`, `npx eslint app` y `npx tsc --noEmit` terminan sin errores.
- [ ] `/games/frogger/jugar` muestra la rana en la salida, 5 carriles de carretera, 5 de río, 5 nenúfares y 4 insectos.
- [ ] El HUD empieza con `Puntuación` 0, `Vidas` ♥ ♥ ♥ y `Nivel` 01.
- [ ] El canvas no muestra puntaje total, vidas, nivel, pausa ni GAME OVER.
- [ ] Flechas y `WASD` mueven la rana 40 px por pulsación, no hacen scroll y no se repiten al mantenerlas.
- [ ] Dos pulsaciones con menos de 120 ms de diferencia producen dos saltos seguidos.
- [ ] En el primer cruce el tiempo no baja hasta el primer salto. En el segundo baja al aparecer la rana.
- [ ] Avanzar y retroceder sin llegar a un nenúfar no cambia `Puntuación`.
- [ ] Recoger un insecto llena un hueco de la bolsa y no cambia `Puntuación`.
- [ ] Con racha ×1, `AL LLEGAR` muestra +50, +100, +200, +350 y +550 con 0, 1, 2, 3 y 4 insectos.
- [ ] Llegar a un nenúfar libre suma exactamente lo que mostraba `AL LLEGAR`.
- [ ] Llegar con 2, 3 o 4 insectos sube la racha en 1. Con 0 o 1 la racha no cambia.
- [ ] Con racha ×2, un cruce con 4 insectos suma 1100.
- [ ] La racha no pasa de ×8.
- [ ] Los insectos recogidos no reaparecen hasta el cruce siguiente.
- [ ] Tras una muerte, el cruce repite el mismo patrón de 4 insectos.
- [ ] Un vehículo, el agua, los juncos, un nenúfar ocupado, el tiempo agotado y salir de pantalla arrastrada restan 1 vida cada uno.
- [ ] Al morir, la bolsa se vacía y la racha vuelve a ×1, pero `Puntuación`, `Nivel` y los nenúfares ocupados se conservan.
- [ ] La rana se mueve con el tronco o las tortugas que pisa, y al volver a la mediana queda alineada a una columna.
- [ ] En la fila 3, dos de los cuatro grupos de tortugas avisan 1 s y se hunden 1 s en cada ciclo de 6 s.
- [ ] Ocupar el quinto nenúfar sube `Nivel` a 02, vacía los nenúfares y conserva la racha.
- [ ] En el nivel 2 el tiempo por cruce es de 28 s y el deportivo va a 176 px/s.
- [ ] El tiempo no baja de 16 s desde el nivel 8 y la velocidad no pasa de 1,9 veces la base desde el nivel 10.
- [ ] Dos partidas nuevas empiezan con los mismos carriles e insectos.
- [ ] Al perder la tercera vida, `Vidas` muestra `—` y se abre `FIN DEL JUEGO` con el puntaje del HUD.
- [ ] `FIN` abre el modal con el puntaje cobrado, sin sumar la bolsa, y el juego deja de responder.
- [ ] `PAUSA` congela carriles, tiempo e inmersiones, las teclas no mueven la rana y `REANUDAR` continúa sin salto.
- [ ] Pulsar `Espacio` justo después de `PAUSA` no produce ninguna acción en el motor del juego.
- [ ] En el campo de nombre del modal se pueden escribir `W`, `A`, `S`, `D` y usar las flechas.
- [ ] `GUARDAR PUNTUACIÓN` crea una fila en `scores` con `game_id = 'frogger'`, con cuenta y como invitado.
- [ ] `JUGAR DE NUEVO` empieza una partida limpia. `SALIR` vuelve a `/games/frogger`.
- [ ] Con React Strict Mode hay un solo juego corriendo, y al salir no quedan listeners, frames ni errores en consola.
- [ ] `/games` y la Home muestran FROGGER con el cover `cover-rana`, en quinto lugar del catálogo.
- [ ] La ficha y `/salon` muestran el estado vacío antes de la primera partida y el puntaje después.
- [ ] Una partida guardada aparece en TOP y ACTIVIDAD de la Home.
- [ ] A 375 px el canvas cabe en el marco en 4:3, sin scroll horizontal, y se leen `RACHA` y `AL LLEGAR`.
- [ ] ASTEROIDES, TETRIS, ARKANOID y SNAKE siguen igual.
- [ ] La implementación no cambia `game-player.tsx`, `types.ts` ni `globals.css`, y en `referencias/` solo cambia `implemented-games.md`.

## Decisiones

- **Sí:** título `FROGGER`. Thais lo eligió y lo confirmó tras avisársele de que es una marca de Konami.
- **Sí:** `Supuesto de la game jam:` id `frogger`. Lo fijó la sesión que coordina, para alinearlo con la ruta. El to-do propone `ranaria`.
- **Sí:** `Supuesto de la game jam:` los puntos solo se cobran al llegar. Así cada insecto es una apuesta y no un ingreso seguro.
- **Sí:** `Supuesto de la game jam:` cada insecto del cruce vale 50 más que el anterior. El último es el más tentador, justo cuando hay más que perder.
- **Sí:** `Supuesto de la game jam:` la racha exige 2 insectos para subir. Cruzar sin riesgo conserva la racha, pero no la hace crecer.
- **Sí:** `Supuesto de la game jam:` tope de ×8. Premia la constancia y evita que un solo cruce decida el ranking.
- **Sí:** `Supuesto de la game jam:` 3 vidas y ninguna extra. Jugar más tiempo exige no fallar.
- **Sí:** `Supuesto de la game jam:` partida sin azar. Dos puntajes se comparan en igualdad y la suerte no reparte insectos fáciles.
- **Sí:** tiempo por cruce. Limita la espera y pone precio a cada desvío.
- **Sí:** cuatro insectos fijos por cruce. Sin reaparición no se puede inflar la bolsa quedándose en una zona segura.
- **No:** puntos por avanzar. Se podrían repetir retrocediendo y restan peso a la bolsa.
- **No:** puntos por tiempo sobrante. Premiarían ir rápido y sin insectos, lo contrario de este enfoque.
- **No:** sumar la bolsa al pulsar `FIN`. Permitiría cobrar sin terminar el cruce.
- **No:** carretera o río que cambian durante la partida. El riesgo viene de lo que el jugador decide llevar.
- **No:** ampliar `GameStats` con racha o tiempo. Son propios del juego y caben en el canvas.
- **No:** sprites ni sonido. Todo el arte es propio y se dibuja con formas.

## Riesgos

| Riesgo                                                               | Mitigación                                                                                                                                                      |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| «Frogger» es una marca registrada de Konami                          | Código, dibujos, mapa, valores y textos son propios. El título visible se cambia en la fila de `games`; el `aria-label` y la documentación se actualizan aparte |
| La dificultad queda mal ajustada: racha imposible o partidas eternas | Los valores viven en `entities.ts`. Antes de publicar se juegan 10 partidas y se comparan los cobros por cruce y el nivel alcanzado                             |
| Cambiar valores después de publicar invalida el ranking              | El ajuste se hace antes de guardar puntajes reales. Un cambio posterior va en otra spec                                                                         |
| Al no haber azar, los jugadores memorizan rutas                      | Es parte de la habilidad. La velocidad y el tiempo cambian el ritmo en cada nivel                                                                               |
| No se entiende por qué el puntaje no sube al tomar un insecto        | `AL LLEGAR +N` muestra el cobro pendiente y la ficha explica la regla                                                                                           |
| Las muertes en el río parecen injustas                               | El apoyo se mide con el centro de la rana y las tortugas avisan 1 s antes de hundirse                                                                           |
| Los indicadores se leen mal a 375 px                                 | Texto de 24 px internos, unos 10 px en pantalla, y revisión visual en ese ancho                                                                                 |
| Strict Mode deja dos juegos corriendo                                | `destroy()` cancela el frame y quita el listener                                                                                                                |
| El catálogo cacheado (`getGames`) no muestra la ficha nueva          | El paso 4 reinicia el servidor. En producción aparece al expirar la caché o al desplegar                                                                        |

## Qué **no** entra en este spec

- Sonido y controles táctiles.
- Vidas extra, power-ups y enemigos nuevos.
- Puntos por avanzar o por tiempo sobrante.
- Carriles que cambian durante la partida, selector de dificultad y teclas de pausa.
- Cambios al contrato de plataforma, al reproductor, a `globals.css` o al esquema.
- Anti-trampas y tests.

Cada uno, si se hace, va en su propio spec.
