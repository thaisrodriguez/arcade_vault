# Contrato de plataforma para un juego (SPEC 05 + SPEC 06)

Resumen técnico de cómo se integra un juego en Arcade Vault. **Verifícalo contra el código antes de usarlo**: si difiere, manda el código.

## Motor — `app/_games/<carpeta>/`

- `engine.ts` exporta `create<Juego>(canvas: HTMLCanvasElement, callbacks: GameCallbacks): GameInstance`.
- `entities.ts` (o archivos equivalentes) para clases y constantes tipadas. Las clases reciben contexto y teclas como argumento (`draw(ctx)`, `update(dt, keys)`); no leen globales.
- Todo el estado vive dentro del cierre de `create<Juego>`. Sin variables de módulo mutables.
- El módulo no toca `window` ni `document` al importarse, solo dentro de `create<Juego>` (el render en servidor no debe fallar).
- Listeners de teclado en `window` al crear el motor, y se quitan en `destroy()`. `preventDefault()` en `keydown` y `keyup` de las teclas del juego, salvo si el foco está en un `input` o `textarea`.
- Bucle con `requestAnimationFrame`; `destroy()` lo cancela. `dt` con tope de 50 ms (evita saltos al volver de otra pestaña).
- `onStats` solo cuando cambia score, vidas o nivel, y al iniciar (no cada frame). `onGameOver` una sola vez por partida. `destroy()` no dispara callbacks.
- Tras `end()` o el fin por derrota, el motor ignora el teclado y no registra más puntos.
- Resolución interna fija; velocidades en píxeles por segundo. El escalado es solo CSS.
- El canvas **no dibuja** HUD (puntaje, vidas, nivel) ni pantallas GAME OVER o PAUSA: son de la plataforma. Solo se queda lo propio del juego (por ejemplo el contador `3x` de ROCAS).

## Tipos — `app/_games/types.ts`

```ts
GameStats      = { score: number; lives: number; level: number }
GameCallbacks  = { onStats(stats); onGameOver(finalScore) }
GameInstance   = { pause(); resume(); end(); destroy() }
GameControls   = { end(): void }
GameViewProps  = GameCallbacks & { paused: boolean; controlsRef: RefObject<GameControls | null> }
```

`GameStats` asume vidas. Un juego sin vidas obliga a decidir en la spec cómo se muestra el HUD.

## Vista — `app/_games/<carpeta>/view.tsx`

Componente cliente (`"use client"`) con el patrón de `app/_games/asteroids/view.tsx`:

- `ref` con los últimos callbacks (cambian de identidad en cada render; el motor se crea una sola vez).
- Un efecto crea el motor y lo destruye en su limpieza (así Strict Mode deja un solo juego corriendo). Registra `controlsRef.current = { end }`.
- Otro efecto llama a `pause()` o `resume()` según `paused`.
- Renderiza `<canvas className="game-canvas" width={W} height={H} role="img" aria-label="…">`.

## Registro — `app/_games/registry.ts`

`PLAYABLE_GAMES: Record<string, ComponentType<GameViewProps>>`. Agregar un juego es **una línea**: `<id>: <Juego>View`. Esta tabla (no la base de datos) es la fuente de qué juegos tienen motor.

## Reproductor — `app/_components/game-player.tsx`

Ya resuelve para cualquier juego registrado: HUD (`Puntuación`, `Vidas`, `Nivel` desde `onStats`), `PAUSA/REANUDAR`, `FIN`, `SALIR`, modal `FIN DEL JUEGO`, guardado con `saveScore`, `JUGAR DE NUEVO` (nuevo `runKey` → motor nuevo).

Limitaciones conocidas que un segundo juego destapa:

- La línea de controles está fija con `game.id === "rocas"`.
- `INITIAL_STATS` tiene 3 vidas y `Vidas` siempre se muestra.
- El texto del marco CRT usa solo `game.title`.

## Catálogo y puntajes — Supabase (SPEC 06)

- Tabla `games(id, title, short, long, category, cover, color, sort_order)`; `sort_order` es único; `category` ∈ ARCADE/PUZZLE/SHOOTER/VERSUS; `color` ∈ cyan/magenta/green/yellow.
- Agregar un juego = **migración nueva** `supabase/migrations/<timestamp>_add_<id>_game.sql` con `insert into public.games …`. Nunca editar `20261222000000_games_scores_profiles.sql`. Se aplica con `apply_migration` del MCP de Supabase y se revisa con `get_advisors`. Los tipos (`app/_lib/supabase/database.types.ts`) solo se regeneran si cambia el esquema.
- `getGames()` usa `"use cache"`, `cacheLife("hours")`, `cacheTag("games")`: un juego recién sembrado puede tardar en verse; la spec debe decir cómo se invalida o que se reinicia el servidor.
- **No requiere cambios**: `scores`, `profiles`, vistas, RLS, `saveScore`, leaderboard de Salón, ficha, Home (TOP y ACTIVIDAD), `generateStaticParams` y el 404 de rutas. Todo lee de `games` y `scores` por `game_id`.
- El ranking es el mejor puntaje por jugador y juego. No hay tope por juego: el insert es directo con RLS (anti-trampas fuera de alcance).

## CSS — `app/globals.css`

- Cover del juego: clase `.cover-<id>` (ver `.cover-rocas`, con `::before` y `::after`). La columna `games.cover` guarda ese nombre.
- Canvas: `.game-canvas` (`aspect-ratio: 4 / 3`, ancho 100 %, `image-rendering` nítido). Un canvas con otra proporción necesita su regla.
- Detener `npm run dev` antes de cambiar `globals.css` en masa y reiniciar con `rm -rf .next`; no correr `npm run build` con el servidor abierto en la misma carpeta.

## Reglas del proyecto que la spec debe respetar

- `next.config.ts` usa `cacheComponents` y `partialPrefetching`; las rutas `/games/[id]` y `/games/[id]/jugar` mantienen `ensureStatic = "navigation"` y `notFound()`.
- Toda UI nueva se diseña con `/frontend-design`.
- No hay tests automatizados en el proyecto hasta ahora.
- `referencias/` no se modifica; `nav.tsx`, `hall-of-fame.tsx`, `session.ts` y la página `jugar` no deberían cambiar para un juego más (criterio útil de diff).
