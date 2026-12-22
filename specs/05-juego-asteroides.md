# SPEC 05 — Primer juego real: Asteroides (ROCAS)

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 04
> **Date:** 2026-12-22
> **Objective:** Portar el juego de `referencias/started-games/02-asteroids/` a un módulo TypeScript y jugarlo en `/games/rocas/jugar`, conectado al HUD, la pausa, el fin de partida y el guardado de puntaje del reproductor, sin cambiar los otros 7 juegos del catálogo.

## Por qué existe este spec

Hasta ahora el reproductor (`app/_components/game-player.tsx`) es una maqueta: una arena decorativa y un puntaje que sube solo. Esta es la primera spec con un juego jugable y fija el patrón para los siguientes (Tetris y Arkanoid ya están en `referencias/started-games/`).

El `game.js` original no se puede montar tal cual en React. Usa variables globales, busca el canvas con `document.getElementById`, registra listeners en `window` que nunca quita, lleva su propio `requestAnimationFrame` sin forma de detenerlo, dibuja su propio HUD y reinicia con Espacio. Por eso se porta a un módulo con ciclo de vida (`create` y `destroy`) y con callbacks hacia la plataforma.

El catálogo ya tiene la ficha `rocas` (SHOOTER, "Pulveriza asteroides en gravedad cero"), así que no se agrega un juego nuevo al catálogo: se le pone motor a uno existente.

## Alcance

**Dentro:**

- Motor del juego en `app/_games/asteroids/`, portado de `game.js` con las mismas reglas: física, vidas (3), niveles, división de asteroides, puntos (grande 20, mediano 50, pequeño 100), invencibilidad al reaparecer y power-up de disparo triple.
- API `createAsteroids(canvas, callbacks)` que devuelve `{ pause, resume, end, destroy }`.
- Componente cliente `AsteroidsView` que monta el canvas, crea el motor al montar y lo destruye al desmontar.
- Registro `id → componente de juego` en `app/_games/registry.ts`. Solo `rocas` está registrado.
- `GamePlayer` usa el juego real cuando el `id` está en el registro y conserva la arena decorativa y el puntaje simulado para los demás.
- HUD de la plataforma alimentado por el juego: `Puntuación`, `Vidas` y `Nivel` reales. Se quitan del canvas el HUD (SCORE, NIVEL, iconos de vida) y la pantalla GAME OVER. El contador del power-up `3x` se queda en el canvas.
- `PAUSA` y `REANUDAR` congelan y reanudan el juego de verdad. `FIN` termina la partida con el puntaje actual. `JUGAR DE NUEVO` crea una partida nueva.
- Al perder la última vida se abre el modal `FIN DEL JUEGO` con el puntaje real, y `GUARDAR PUNTUACIÓN` escribe en `av_scores` con `game: "rocas"`.
- Canvas con resolución interna 800×600 y escalado por CSS a 4:3 dentro del marco CRT.
- Línea de controles bajo el marco: `← → ROTAR · ↑ PROPULSAR · ESPACIO DISPARAR`.
- Corregir el campo `long` de `rocas` en `app/_lib/data.ts`: se quita la mención a OVNIs y se explica el power-up de disparo triple.
- Estilos del canvas al final de `app/globals.css`.

**Fuera de alcance (para specs futuros):**

- Los otros 7 juegos del catálogo, incluidos Tetris y Arkanoid.
- Controles táctiles y cualquier ajuste móvil más allá de que el canvas escale y quepa.
- Puntajes, rankings y estadísticas en Supabase: `saveScore` sigue en `localStorage` (`av_scores`) y los rankings siguen simulados.
- Sonido, música y efectos de audio.
- OVNIs y otros enemigos o power-ups nuevos. Solo se porta lo que ya tiene el juego.
- Cambios de reglas o de balance respecto al original.
- Pausa automática al cambiar de pestaña. El tope de `dt` a 50 ms del original ya evita saltos.
- Tests automatizados.
- Modificar o mover `referencias/started-games/02-asteroids/`.

## Modelo de datos

El juego no persiste nada nuevo. El único dato guardado sigue siendo la entrada de `av_scores` que ya escribe `saveScore` (SPEC 01), con `game: "rocas"`.

Contrato entre el motor y la plataforma, definido en `app/_games/types.ts`:

```ts
export type GameStats = { score: number; lives: number; level: number };

export type GameCallbacks = {
  onStats: (stats: GameStats) => void; // al cambiar score, vidas o nivel, y al iniciar
  onGameOver: (finalScore: number) => void; // una sola vez por partida
};

export type GameInstance = {
  pause: () => void;
  resume: () => void;
  end: () => void; // termina con el puntaje actual y dispara onGameOver
  destroy: () => void; // quita listeners, cancela el frame y no dispara callbacks
};
```

Motor en `app/_games/asteroids/`:

```ts
// engine.ts
export function createAsteroids(
  canvas: HTMLCanvasElement,
  callbacks: GameCallbacks,
): GameInstance;

// entities.ts: Bullet, Asteroid, PowerUp, Ship, Particle y las constantes (RADII, SPEEDS, POINTS, ...)
```

Registro en `app/_games/registry.ts`:

```ts
export const PLAYABLE_GAMES: Record<string, ComponentType<GameViewProps>>; // { rocas: AsteroidsView }
```

Convenciones:

- Resolución interna fija 800×600. Origen arriba a la izquierda, velocidades en píxeles por segundo, como en el original.
- Todo el estado del juego vive dentro del cierre de `createAsteroids`. No hay variables globales de módulo mutables.
- Las clases reciben el contexto y las teclas como argumento (`draw(ctx)`, `update(dt, keys)`) en lugar de leer globales.
- El módulo no toca `window` ni `document` al importarse, solo dentro de `createAsteroids`, para que el render en servidor no falle.
- Los listeners de teclado se registran en `window` al crear el motor y se quitan en `destroy()`. Se llama a `preventDefault()` en `keydown` y `keyup` de `ArrowUp`, `ArrowLeft`, `ArrowRight` y `Space`, salvo si el foco está en un `input` o `textarea`.
- Tras `end()` o el fin por vidas, el motor ignora el teclado y no registra más puntos.
- La partida empieza en `playing` con 3 vidas, nivel 1 y 4 asteroides grandes, igual que el original.

## Plan de implementación

1. Crear `app/_games/types.ts` con `GameStats`, `GameCallbacks`, `GameInstance` y `GameViewProps`, y `app/_games/asteroids/entities.ts` con las clases y constantes portadas de `game.js` (líneas 1 a 292), tipadas y sin globales. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores.
2. Crear `app/_games/asteroids/engine.ts` con `createAsteroids`: estado, `update` (colisiones, niveles, vidas), teclado con `preventDefault`, bucle con `requestAnimationFrame`, `pause`, `resume`, `end` y `destroy`. Se llama a `onStats` y `onGameOver`. Dibuja solo el espacio de juego y el contador `3x`. Prueba: `tsc` y `eslint` sin errores y revisar que `destroy()` cancela el frame y quita los listeners.
3. Crear `app/_games/asteroids/view.tsx` (`AsteroidsView`): un `<canvas width={800} height={600}>` que crea el motor en un efecto, lo destruye al desmontar y reacciona a `paused`. Crear `app/_games/registry.ts` con `{ rocas: AsteroidsView }`. Agregar al final de `app/globals.css` las reglas del canvas (`aspect-ratio: 4 / 3`, ancho 100 %, `image-rendering` nítido). Antes de escribir, ver cómo `.crt-screen` y `.game-arena` fijan el tamaño. Prueba: `tsc` y `eslint` sin errores; la app se ve igual porque nadie usa aún el registro.
4. Modificar `app/_components/game-player.tsx`: si `PLAYABLE_GAMES[game.id]` existe, renderizar el juego real en lugar de la arena y desactivar el temporizador simulado. `Puntuación`, `Vidas` y `Nivel` salen de `onStats`, `onGameOver` abre el modal, `PAUSA` pausa el motor, `FIN` llama a `end()` y `JUGAR DE NUEVO` crea una partida nueva. Mostrar la línea de controles. Los demás juegos conservan el comportamiento actual. Prueba: en `/games/rocas/jugar` la nave responde a las teclas; en `/games/caida/jugar` todo sigue igual.
5. Corregir el campo `long` de `rocas` en `app/_lib/data.ts`. Prueba: `/games/rocas` muestra el texto nuevo, sin OVNIs.
6. Verificar en el navegador los criterios de aceptación, incluido el ancho de 375 px, y limpiar lo que sobre. Prueba: se cumplen todos los criterios.

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y lista `/`, `/games`, `/games/[id]`, `/games/[id]/jugar`, `/about`, `/auth` y `/salon`.
- [ ] `npx eslint app` no reporta errores ni avisos.
- [ ] `npx tsc --noEmit` no reporta errores.
- [ ] `/games/rocas/jugar` muestra un canvas con la nave en el centro, 4 asteroides grandes y ningún texto dibujado en el canvas salvo el contador `3x` cuando está activo.
- [ ] La partida empieza con `Puntuación` 0, `Vidas` ♥ ♥ ♥ y `Nivel` 01 en el HUD de la plataforma.
- [ ] `←` y `→` rotan la nave, `↑` la propulsa y `Espacio` dispara. Pulsar esas teclas no hace scroll en la página.
- [ ] Destruir un asteroide grande suma 20 puntos al HUD, uno mediano 50 y uno pequeño 100.
- [ ] Un asteroide grande destruido se divide en dos medianos, y uno mediano en dos pequeños. Uno pequeño no se divide.
- [ ] Chocar con un asteroide resta una vida del HUD, la nave reaparece a los 2 s en el centro y parpadea mientras es invencible.
- [ ] Destruir todos los asteroides sube `Nivel` a 02 y aparecen 5 asteroides grandes.
- [ ] Un power-up `3x` recogido activa el disparo triple durante 5 s y el contador se ve en el canvas.
- [ ] La nave, las balas y los asteroides aparecen por el borde opuesto al cruzar un borde del canvas.
- [ ] `PAUSA` congela el juego: dos capturas del canvas con 2 s de diferencia son idénticas y las teclas no mueven la nave. `REANUDAR` lo continúa sin salto.
- [ ] Pulsar `Espacio` justo después de hacer clic en `PAUSA` no activa el botón ni dispara.
- [ ] Perder la última vida abre el modal `FIN DEL JUEGO` con el puntaje que mostraba el HUD.
- [ ] `FIN` abre el mismo modal con el puntaje actual y el juego deja de responder al teclado.
- [ ] Escribir un nombre con espacios en el campo del modal no dispara ni mueve nada en el juego.
- [ ] `GUARDAR PUNTUACIÓN` agrega a `localStorage.av_scores` una entrada con `game: "rocas"`, el puntaje real y el nombre escrito.
- [ ] `JUGAR DE NUEVO` cierra el modal y empieza una partida nueva con puntaje 0, 3 vidas y nivel 01.
- [ ] `SALIR` vuelve a `/games/rocas` y, al regresar a `/games/rocas/jugar`, la partida empieza de cero.
- [ ] Al salir del reproductor no quedan listeners de teclado del juego ni un frame pendiente: tras navegar a `/`, pulsar flechas y Espacio no tiene efecto y la consola no muestra errores.
- [ ] En desarrollo, con React Strict Mode activo, hay un solo juego corriendo (una sola nave, velocidad normal) y no hay errores en la consola.
- [ ] `/games/caida/jugar` y los demás juegos distintos de `rocas` siguen mostrando la arena decorativa y el puntaje simulado, sin cambios.
- [ ] La línea `← → ROTAR · ↑ PROPULSAR · ESPACIO DISPARAR` aparece bajo el marco en `/games/rocas/jugar` y no en los otros juegos.
- [ ] Con un ancho de 375 px el canvas cabe en el marco, mantiene la proporción 4:3 y no hay scroll horizontal.
- [ ] La ficha de `/games/rocas` ya no menciona OVNIs y sí menciona el disparo triple.
- [ ] `git status` no muestra cambios dentro de `referencias/`.
- [ ] `nav.tsx`, `hall-of-fame.tsx`, `session.ts` y `app/games/[id]/jugar/page.tsx` no tienen cambios en el diff.

## Decisiones

- **Sí:** portar `game.js` a un módulo TypeScript con `create` y `destroy`. Es lo único que permite pausar, destruir y sobrevivir al Strict Mode de React sin duplicar bucles ni listeners.
- **No:** iframe con el HTML original. El HUD, la pausa y el puntaje final dependerían de `postMessage` y el foco del teclado sería frágil.
- **No:** cargar `game.js` con una etiqueta `<script>`. No se puede pausar ni destruir, y se rompe al navegar entre páginas.
- **Sí:** HUD de la plataforma como única fuente de puntaje, vidas y nivel. Mantiene la consistencia con los otros juegos y deja el canvas solo para el juego.
- **No:** duplicar el HUD en el canvas y en HTML. Mostraría la misma información dos veces.
- **Sí:** el contador del power-up `3x` se queda en el canvas. La plataforma no tiene dónde mostrarlo y es información propia de este juego.
- **Sí:** al perder la última vida se abre el modal de la plataforma. Así el guardado del puntaje no depende de que la persona pulse `FIN`.
- **No:** conservar el GAME OVER del canvas con reinicio por Espacio. Competiría con el modal y haría fácil perder el puntaje sin guardarlo.
- **Sí:** reiniciar creando un motor nuevo, no reseteando el estado. Garantiza una partida limpia y reutiliza el mismo camino que el montaje inicial.
- **Sí:** registro `PLAYABLE_GAMES` por `id`. Cada juego futuro se agrega con una línea y los no portados siguen con la maqueta.
- **No:** quitar del catálogo los 7 juegos no jugables. Cambia Home, Biblioteca y Salón, y sale de este alcance.
- **Sí:** carpeta `app/_games/asteroids/`. El prefijo `_` evita que el App Router la trate como ruta y agrupa el motor de cada juego.
- **No:** mover o borrar `referencias/started-games/02-asteroids/`. Queda como fuente original para comparar.
- **Sí:** canvas 800×600 interno escalado por CSS a 4:3. La física no cambia y el juego cabe en el marco fluido y en 375 px.
- **No:** canvas de tamaño variable. Obligaría a reescribir distancias, velocidades y radios.
- **Sí:** solo teclado. Los controles táctiles son una UI nueva y merecen su propia spec.
- **Sí:** `preventDefault` en las teclas del juego, salvo con el foco en un `input` o `textarea`. Sin eso las flechas y el Espacio hacen scroll y el Espacio activa el último botón pulsado.
- **No:** pausa automática al cambiar de pestaña. El tope de `dt` a 50 ms ya evita saltos y la pausa manual existe.
- **Sí:** corregir el `long` de `rocas`. La ficha prometía OVNIs que el juego no tiene. Cambia un solo campo del catálogo.
- **Sí:** respetar las reglas y el balance del original, incluidos los puntos 20, 50 y 100. Ajustar la dificultad va en otra spec.
- **Sí:** `saveScore` y `av_scores` sin cambios. La persistencia de puntajes en Supabase y los rankings reales son spec futura.

## Riesgos

| Riesgo                                                                                                                                     | Mitigación                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Strict Mode monta, desmonta y vuelve a montar el efecto en desarrollo y deja dos juegos corriendo                                    | El efecto crea el motor y lo destruye en su limpieza. `destroy()` cancela el frame y quita los listeners. Un criterio lo comprueba.                                     |
| `Espacio` activa por teclado el botón que tenía el foco (`PAUSA`, `FIN`) y a la vez dispara                                                | `preventDefault` en `keydown` y `keyup` de `Space` mientras el motor está activo. Si no basta, quitar el foco del botón tras el clic.                                   |
| Escribir el nombre en el modal (con espacios) manda teclas al juego                                                                        | Tras terminar, el motor ignora el teclado y además no intercepta teclas si el foco está en un `input`. Un criterio lo comprueba.                                        |
| El módulo toca `window` o `document` al importarse y rompe el render en servidor con `cacheComponents`                                     | El motor solo accede al navegador dentro de `createAsteroids`, que se llama desde un efecto del componente cliente.                                                     |
| Perder el estado al portar de globales a un cierre (nombres duplicados, `justPressed` mal consumido)                                       | Se porta sin cambiar la lógica, con los criterios de puntos, división, niveles y vidas que la fijan. El original queda en `referencias/` para comparar.                 |
| Los callbacks `onStats` en cada frame provocan renders de más en `GamePlayer`                                                              | `onStats` se llama solo cuando cambia score, vidas o nivel, no en cada frame.                                                                                           |
| El canvas escalado con CSS se ve borroso o desbordado en el marco CRT                                                                      | Resolución interna fija, `aspect-ratio: 4 / 3` y revisión visual a 375 px y en escritorio.                                                                              |
| Quien juega con teclado ve el scroll de la página moverse en pantallas pequeñas                                                            | `preventDefault` en las teclas del juego. El scroll con el mouse no cambia.                                                                                             |
| Dependencias nuevas o regeneración de tipos con `next dev` abierto dejan el CSS de desarrollo desactualizado (ocurrió en las SPEC 01 a 04) | Detener `npm run dev` antes de cambiar `globals.css` en masa y reiniciarlo con `rm -rf .next`. No ejecutar `npm run build` con el servidor abierto en la misma carpeta. |

## Qué **no** entra en este spec

- Los otros 7 juegos del catálogo, incluidos Tetris y Arkanoid.
- Controles táctiles.
- Puntajes y rankings en Supabase.
- Sonido y música.
- OVNIs, power-ups nuevos y cambios de balance.
- Pausa automática al cambiar de pestaña.
- Tests automatizados.
- Cualquier cambio dentro de `referencias/started-games/02-asteroids/`.

Cada uno, si se hace, va en su propio spec.
