# SPEC 06 — Leaderboard real, tabla de juegos y nombres de usuario únicos en Supabase

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 04, SPEC 05
> **Date:** 2026-12-22
> **Objective:** Crear las tablas `games`, `scores` y `profiles` en Supabase y reemplazar el catálogo y los rankings simulados por datos reales en Home, Biblioteca, ficha, Salón y reproductor, guardando el puntaje con el nombre de usuario único de cada cuenta o con el nombre libre del invitado.

## Por qué existe este spec

La SPEC 04 dejó la base vacía a propósito y la SPEC 05 dejó un juego jugable (ROCAS) que guarda su puntaje en `localStorage` (`av_scores`), donde ninguna pantalla lo lee. Mientras tanto el catálogo vive en el arreglo `GAMES` de `app/_lib/data.ts`, y `best`, `plays`, el Salón de la fama, el top de la ficha, el TOP y la ACTIVIDAD de la Home salen de `seededScores()` o de arreglos inventados.

Esta spec conecta todo: el catálogo pasa a una tabla `games`, los puntajes a una tabla `scores` y los nombres de usuario a una tabla `profiles` con nombre único, y cada pantalla lee de ahí. Se hace en una sola spec porque el ranking necesita la clave foránea a `games`, porque el nombre que aparece en el ranking debe ser único para no confundir jugadores, y porque Home, Biblioteca, ficha y reproductor dejan de leer `GAMES` al mismo tiempo.

El catálogo queda solo con los juegos jugables, hoy únicamente ROCAS. Los otros 7 juegos del catálogo simulado no tienen motor, así que sus fichas, su ranking y su reproductor de maqueta mostrarían datos y partidas que no existen. Cada juego vuelve al catálogo en la spec que lo porte. Esto revierte la decisión de la SPEC 05 de conservar los 7 juegos no jugables.

Cambia además cómo cargan las páginas: Home, Biblioteca y Salón son hoy componentes cliente que leen un arreglo estático. Con `cacheComponents` activo, leer de Postgres exige decidir qué se cachea y qué va dentro de `<Suspense>`.

## Alcance

**Dentro:**

- Migración `supabase/migrations/20261222000000_games_scores_profiles.sql` aplicada con el MCP de Supabase: tablas `games`, `scores` y `profiles`, RLS, índices, la función `username_available`, el trigger que crea el perfil al registrarse y las vistas `game_stats`, `game_leaderboard` y `scores_feed`.
- Siembra de `games` solo con los juegos jugables: `rocas`, con el mismo texto, categoría, cover y color que en `data.ts`. Los otros 7 juegos no se siembran.
- El reproductor `/games/[id]/jugar` responde 404 si el juego no está registrado en `PLAYABLE_GAMES`, y `game-player.tsx` pierde la arena decorativa, el temporizador de puntaje simulado y las ramas para juegos sin motor.
- Relleno de `profiles` para las cuentas ya creadas en la SPEC 04.
- `app/_lib/supabase/database.types.ts` generado con el MCP y usado como genérico en los clientes de `app/_lib/supabase/`.
- Cliente sin sesión `app/_lib/supabase/public.ts` para leer datos públicos en caché.
- `app/_lib/queries.ts` con las consultas del servidor: catálogo, estadísticas, rankings, mejores marcas del usuario y feeds de la Home.
- Catálogo desde `games` en Home (vista previa de juegos), Biblioteca, ficha `/games/[id]` y `/games/[id]/jugar`.
- `best` y `plays` reales derivados de `scores`. Con 0 partidas se muestra `—` en `best` y `0` en `plays`.
- Registro con nombre de usuario único: en CREAR CUENTA de `/auth`, el usuario se comprueba con `username_available` al salir del campo y al enviar, y si está tomado se muestra un mensaje en español y no se crea la cuenta.
- Modal `FIN DEL JUEGO`:
  - Con cuenta: muestra el nombre de usuario de la cuenta, sin poder editarlo, y guarda con ese nombre.
  - Invitado: muestra un campo de texto para escribir el nombre que quiera (máximo 10 caracteres, mayúsculas), lo recuerda en `localStorage` (`av_guest_name`) y lo rellena la próxima vez para que solo pulse `GUARDAR PUNTUACIÓN`.
- Guardado de invitados con Anonymous Sign-ins: al pulsar `GUARDAR PUNTUACIÓN` sin cuenta se crea una sesión anónima y el puntaje se guarda con su `user_id`. Se rechaza un nombre que ya pertenece a un usuario registrado.
- `useUser()` trata una sesión anónima como invitado (`null`), así la barra de navegación sigue mostrando el acceso.
- `saveScore` escribe en `scores` (Supabase) y deja de escribir en `av_scores`.
- Salón de la fama (`/salon`) con el ranking real por juego (mejor puntaje por jugador) y la fila «TU MEJOR MARCA» con la posición real, solo para cuentas registradas.
- Ficha `/games/[id]` con el top 10, `Partidas` y `Mejor global` reales, leídos desde el navegador para que la ficha siga siendo estática (404 real).
- Home: TOP con los 5 mejores puntajes de las últimas 24 h de cualquier juego (con el juego al lado) y ACTIVIDAD con las últimas 7 partidas reales.
- Estados vacíos, de carga (`<Suspense>`) y de error de guardado, diseñados con `/frontend-design`. Ningún ranking, podio, TOP ni ACTIVIDAD muestra datos de relleno: donde no hay puntajes reales se muestra el mensaje «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA».
- Eliminar de `data.ts` `GAMES`, `seededScores`, `gameSeed` y `PLAYERS`, y de `home.tsx` los arreglos `ACTIVITY` y `TOP_TODAY`.
- Configuración manual en el panel de Supabase: activar Anonymous Sign-ins.

**Fuera de alcance (para specs futuras):**

- Columna `playable` en `games`: el registro `PLAYABLE_GAMES` sigue siendo la fuente de qué juegos tienen motor.
- Cambiar el nombre de usuario después de registrarse y otros datos de perfil además de `username`.
- Reservar el nombre de un invitado: dos invitados pueden usar el mismo nombre libre.
- Convertir la sesión anónima en cuenta al registrarse: los puntajes del invitado quedan con su usuario anónimo.
- Limpieza automática de usuarios anónimos y captcha.
- Anti-trampas: edge function o Server Action que valide el puntaje. El insert es directo con RLS.
- Migrar los puntajes viejos de `av_scores`. Se descartan.
- Las cifras `STATS` de la Home («12+ JUEGOS», «MILES DE PARTIDAS»), que son texto de marketing.
- Realtime: el ranking se ve al abrir o recargar la página, no en vivo.
- Paginación del ranking más allá del top 12, y filtros por fecha en el Salón.
- Agregar los otros 7 juegos al catálogo: cada uno se siembra en `games` y se registra en `PLAYABLE_GAMES` en la spec que lo porte.
- Borrar el CSS que quede sin uso (`.game-arena` y los covers de los otros 7 juegos).
- Editar el catálogo desde la aplicación (no hay panel de administración).
- Tests automatizados.
- Cualquier cambio en `app/_games/` (motor de ROCAS) y en `referencias/`.

## Modelo de datos

Esquema de la migración (resumen; el SQL completo va en el archivo de migración):

```sql
create table public.games (
  id         text primary key,                 -- 'rocas', 'caida', ...
  title      text not null,
  short      text not null,
  long       text not null,
  category   text not null check (category in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover      text not null,                    -- clase CSS: 'cover-rocas'
  color      text not null check (color in ('cyan','magenta','green','yellow')),
  sort_order int  not null unique              -- orden en el catálogo: rocas = 1
);

create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique
             check (char_length(username) between 1 and 10 and username = upper(username)),
  created_at timestamptz not null default now()
);
-- username siempre en mayúsculas: el unique es insensible a mayúsculas.

create table public.scores (
  id          uuid primary key default gen_random_uuid(),
  game_id     text not null references public.games(id),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  player_name text not null
              check (char_length(player_name) between 1 and 10 and player_name = upper(player_name)),
  score       integer not null check (score >= 0),
  created_at  timestamptz not null default now()
);
-- índices: scores (game_id, score desc), scores (user_id, game_id), scores (created_at desc)
```

Función y trigger:

- `public.username_available(name text) returns boolean`: `true` si no existe un `profiles.username` igual a `upper(trim(name))`. Ejecutable por `anon` y `authenticated`.
- Trigger `on_auth_user_created` en `auth.users` (función `security definer`): si el usuario no es anónimo, inserta en `profiles` el nombre de `raw_user_meta_data->>'name'` en mayúsculas y recortado a 10 caracteres, o la parte del correo antes de la `@` si falta (misma regla que `toUser` de la SPEC 04). Los usuarios anónimos no tienen perfil.

RLS (activo en las tres tablas):

- `games` y `profiles`: `select` para `anon` y `authenticated`. Sin `insert`, `update` ni `delete` desde el cliente.
- `scores`: `select` para `anon` y `authenticated`. `insert` solo para `authenticated` (las sesiones anónimas también tienen ese rol) con `auth.uid() = user_id` y además:
  - si la sesión no es anónima: `player_name` debe ser igual a su `profiles.username`;
  - si la sesión es anónima: `player_name` no puede existir en `profiles.username`.
- `scores` sin `update` ni `delete`.

Vistas, todas con `security_invoker = true`:

```sql
-- una fila por juego, incluidos los que no tienen partidas
game_stats(game_id, plays bigint, best integer)

-- mejor puntaje de cada jugador por juego, con su posición (empates comparten rank)
game_leaderboard(game_id, user_id, player_name, score, created_at, rank bigint)

-- todas las partidas, con la antigüedad calculada en SQL para no usar Date en el servidor
scores_feed(id, game_id, player_name, score, created_at, age_seconds bigint)
```

Tipos de la aplicación en `app/_lib/data.ts` (se conservan los nombres de campo de los componentes):

```ts
export type Game = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;
  color: AccentColor;
};
export type GameWithStats = Game & { best: number; plays: number }; // best 0 = sin partidas
export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string;
}; // date ya formateada dd/mm/aaaa
export type FeedRow = {
  id: string;
  gameId: string;
  name: string;
  score: number;
  ageSeconds: number;
};
```

Consultas en `app/_lib/queries.ts`:

```ts
getGames(): Promise<Game[]>                                  // "use cache", cacheLife("hours"), cacheTag("games"), cliente public.ts
getGame(id: string): Promise<Game | undefined>
getGamesWithStats(): Promise<GameWithStats[]>                // catálogo cacheado + game_stats sin caché
getLeaderboards(limit: number): Promise<Record<string, ScoreRow[]>> // game_leaderboard con rank <= limit
getMyBests(): Promise<Record<string, ScoreRow>>              // fila propia por juego; {} sin cuenta (server.ts + getClaims())
getTopToday(limit: number): Promise<FeedRow[]>               // scores_feed, age_seconds <= 86400, por score desc
getRecentScores(limit: number): Promise<FeedRow[]>           // scores_feed por created_at desc
```

Contrato de guardado en `app/_lib/session.ts`:

```ts
saveScore(entry: { game: string; score: number; name: string }):
  Promise<{ ok: true } | { ok: false; reason: "name-taken" | "error" }>
```

Convenciones:

- Los datos públicos y cacheables (`games`) se leen con `public.ts`, que no usa cookies. Las lecturas que dependen de la sesión usan `server.ts` y `getClaims()`, nunca `getSession()`.
- Los puntajes no se cachean: se consultan en cada petición, dentro de `<Suspense>`. No hay `cacheTag` que invalidar tras guardar.
- El título y el color de un juego en los feeds se resuelven con `getGames()`, no con un join.
- Las páginas son Server Components que consultan y pasan los datos como props a los componentes cliente (`Home`, `Library`, `HallOfFame`, `GamePlayer`).
- El servidor no llama a `Date` ni `Date.now()`: la antigüedad sale de `age_seconds`. La fecha de una fila se formatea con una zona fija (`UTC`) para que servidor y cliente coincidan.
- `saveScore` inserta `{ game_id, score, player_name }` desde el navegador; `user_id` lo pone la base con `auth.uid()`. Si no hay sesión, antes llama a `supabase.auth.signInAnonymously()`.
- Con cuenta, `player_name` es `User.name` (máximo 10 caracteres, mayúsculas, SPEC 04), que coincide con `profiles.username` porque el trigger aplica la misma regla.
- Un invitado escribe el nombre en mayúsculas y de hasta 10 caracteres. Antes de guardar se llama a `username_available`; si devuelve `false`, `saveScore` responde `name-taken`.
- `av_guest_name` se escribe solo tras un guardado correcto y se lee al abrir el modal, nunca durante el render del servidor.
- `useUser()` devuelve `null` si `session.user.is_anonymous` es `true`.
- Las variables de entorno no cambian: se usan las dos de la SPEC 04.
- Los mensajes de error están en español y no muestran detalles técnicos.
- `localStorage.av_scores` deja de escribirse y de leerse. `localStorage.av_user` sigue sin existir (SPEC 04).

## Plan de implementación

1. Crear `supabase/migrations/20261222000000_games_scores_profiles.sql` con tablas, función, trigger, relleno de `profiles` para las cuentas existentes, RLS, índices, vistas y el juego `rocas` sembrado (copiar sus textos de `app/_lib/data.ts`). En el panel de Supabase, Authentication, activar Anonymous Sign-ins. Aplicar la migración con `apply_migration` y generar `app/_lib/supabase/database.types.ts` con `generate_typescript_types`. La app no cambia. Prueba: `list_tables` muestra `games` con 1 fila (`rocas`), `profiles` con una fila por cuenta existente y `scores` con 0, todas con RLS activo, y `get_advisors` de seguridad no reporta avisos nuevos.
2. Pasar el genérico `Database` a `createClient` en `app/_lib/supabase/client.ts` y `server.ts`, y crear `app/_lib/supabase/public.ts` con `createClient` de `@supabase/supabase-js` sin cookies. Antes de escribir, leer en `node_modules/next/dist/docs/` la guía de `cacheComponents` y de la directiva `use cache`. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores.
3. Crear `app/_lib/queries.ts` con `getGames`, `getGame` y `getGamesWithStats`, y agregar `GameWithStats` a `data.ts` sin quitar `GAMES` todavía. Prueba: `tsc` y `eslint` sin errores; la app se ve igual porque nadie usa aún las consultas.
4. Biblioteca: `app/games/page.tsx` consulta `getGamesWithStats()` dentro de `<Suspense>` y `Library` recibe `games` por props. `best` en 0 muestra `—`. Prueba: `/games` muestra solo la tarjeta de ROCAS, la búsqueda sigue funcionando, una categoría sin juegos muestra `NO HAY RESULTADOS` y `MEJOR PUNTUACIÓN` muestra `—`.
5. Home, vista previa de juegos: `app/page.tsx` consulta `getGames()` y `Home` recibe `games` por props y muestra todos los del catálogo (sin `slice(0, 6)`). Prueba: `/` muestra solo la tarjeta de ROCAS en «JUEGOS DISPONIBLES AHORA».
6. Ficha y reproductor: `app/games/[id]/page.tsx` y `app/games/[id]/jugar/page.tsx` usan `getGame(id)`; `generateStaticParams` sale de `getGames()`. Se conserva `ensureStatic = "navigation"` y `notFound()`. La ficha no puede leer datos sin caché en el servidor con `"navigation"`: `Partidas` y `Mejor global` las lee el componente cliente `app/_components/game-stats.tsx` desde el navegador (`game_stats` con `client.ts`) y muestran `—` mientras cargan o si la lectura falla, y `/jugar` también llama a `notFound()` si `PLAYABLE_GAMES[id]` no existe. En `game-player.tsx` se quitan la arena decorativa, el temporizador de puntaje simulado y las ramas `GameView ? … : …`. Prueba: `/games/rocas` y `/games/rocas/jugar` cargan y ROCAS se juega igual que antes, `/games/caida` y `/games/no-existe` responden 404 y `npm run build` lista `/games/[id]` y `/games/[id]/jugar`.
7. Registro y sesión: en `app/_components/auth-form.tsx`, CREAR CUENTA comprueba `username_available` al salir del campo y al enviar, y muestra «ESE NOMBRE DE USUARIO YA ESTÁ EN USO» sin crear la cuenta. En `app/_lib/session.ts`, `toUser` devuelve `null` para sesiones anónimas. Prueba: crear una cuenta con un nombre libre crea su fila en `profiles`; repetir el mismo nombre en otra casilla (con otra capitalización) muestra el error y no crea usuario.
8. Guardado y modal: `saveScore` en `session.ts` pasa a `async` con el contrato de arriba. En `game-player.tsx`: con cuenta el modal muestra el nombre de usuario sin campo editable; el invitado ve el campo de texto rellenado con `av_guest_name`; ambos ven `GUARDANDO…` y el error en español si falla o si el nombre está tomado. Usar `/frontend-design` para los estados nuevos. Prueba: con cuenta, jugar ROCAS, perder y guardar crea una fila en `scores` con su `username`; como invitado, guardar con un nombre libre crea una fila con ese nombre y, al volver a perder, el campo ya trae ese nombre.
9. Salón: agregar `getLeaderboards(12)` y `getMyBests()` a `queries.ts`; `app/salon/page.tsx` los consulta dentro de `<Suspense>` y `HallOfFame` recibe `leaderboards` y `myBests` por props. El podio y la tabla soportan 0, 1 o 2 filas: cada puesto del podio sin jugador y el juego sin partidas muestran «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA», sin nombres ni puntajes de relleno. «TU MEJOR MARCA» usa la fila real. Prueba: `/salon` con el puntaje del paso 8 muestra el nombre en el podio y antes de guardar la primera partida, ROCAS muestra el estado vacío.
10. Ficha: agregar el top 10 real a la ficha con un componente cliente (`app/_components/game-leaderboard.tsx`) que lee `game_leaderboard` desde el navegador (`rank <= 10`, mismo mensaje de estado vacío y estado de carga), porque `ensureStatic = "navigation"` prohíbe leer datos sin caché en el servidor. Prueba: la ficha de `rocas` sin partidas muestra el estado vacío y, tras guardar una, muestra la partida.
11. Home: agregar `getTopToday(5)` y `getRecentScores(7)`; `app/page.tsx` los consulta dentro de `<Suspense>` y `Home` recibe `top` y `activity` por props, con formato «hace N min» calculado desde `ageSeconds` y el mismo mensaje de estado vacío cuando no hay datos. Se borran `ACTIVITY` y `TOP_TODAY` de `home.tsx`. Prueba: `/` muestra la partida del paso 8 en el TOP y en ACTIVIDAD.
12. Limpieza: borrar de `data.ts` `GAMES`, `seededScores`, `gameSeed`, `PLAYERS`, `ScoreRow` obsoleto y los campos `best`/`plays` de `Game`, y quitar los comentarios «Maqueta» que ya no apliquen. Prueba: `npx tsc --noEmit`, `npx eslint app` y `grep -rn "seededScores\|gameSeed\|av_scores\|TOP_TODAY\|ACTIVITY" app` no devuelven nada.

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y lista `/`, `/games`, `/games/[id]`, `/games/[id]/jugar`, `/about`, `/auth` y `/salon`.
- [ ] `npx eslint app` no reporta errores ni avisos y `npx tsc --noEmit` no reporta errores.
- [ ] `supabase/migrations/20261222000000_games_scores_profiles.sql` existe en el repositorio y su contenido coincide con el esquema aplicado en el proyecto.
- [ ] `list_tables` del MCP muestra `games` con 1 fila (`rocas`), `profiles` y `scores`, todas con RLS activo.
- [ ] `profiles` tiene una fila por cada cuenta no anónima de `auth.users`.
- [ ] `get_advisors` de seguridad no reporta avisos de las tablas, las funciones ni las vistas nuevas.
- [ ] Un `insert` en `scores` como `anon` (sin sesión) falla por RLS.
- [ ] Un `insert` como usuario autenticado con el `user_id` de otro usuario falla por RLS.
- [ ] Un `insert` de una cuenta registrada con un `player_name` distinto de su `username` falla por RLS.
- [ ] Un `insert` de una sesión anónima con un `player_name` que ya es un `username` falla por RLS.
- [ ] Un `insert` con `score = -1`, con `player_name` de 11 caracteres o en minúsculas falla por las restricciones de la tabla.
- [ ] Ningún cliente puede hacer `insert`, `update` ni `delete` en `profiles` ni en `games`.
- [ ] Ningún archivo del repositorio contiene una clave `service_role` o secreta de Supabase, y no hay variables de entorno nuevas.
- [ ] En CREAR CUENTA, escribir un usuario que ya existe (también con otra capitalización) muestra un mensaje en español al salir del campo y al enviar, y no crea el usuario.
- [ ] Crear una cuenta con un usuario libre crea su fila en `profiles` con ese nombre en mayúsculas y recortado a 10 caracteres.
- [ ] `/games` muestra solo la tarjeta de ROCAS, la búsqueda sigue funcionando y una categoría sin juegos (por ejemplo `PUZZLE`) muestra `NO HAY RESULTADOS`.
- [ ] La Home muestra solo ROCAS en «JUEGOS DISPONIBLES AHORA».
- [ ] `/games/caida`, `/games/caida/jugar` y los demás ids de los 7 juegos no sembrados responden 404.
- [ ] `game-player.tsx` ya no contiene la arena decorativa ni el temporizador de puntaje simulado (`grep -n "game-arena\|setInterval" app/_components/game-player.tsx` no devuelve nada).
- [ ] Sin partidas guardadas, `MEJOR PUNTUACIÓN` muestra `—` en Biblioteca y la ficha muestra `Partidas` 0.
- [ ] `/games/no-existe` y `/games/no-existe/jugar` responden 404.
- [ ] Con cuenta, el modal `FIN DEL JUEGO` muestra el nombre de usuario de la cuenta, sin campo editable, y `GUARDAR PUNTUACIÓN` crea una fila en `scores` con `game_id = 'rocas'`, el puntaje del HUD, su `user_id` y su `username`.
- [ ] Como invitado, el modal muestra un campo de texto editable (máximo 10 caracteres, mayúsculas) y `GUARDAR PUNTUACIÓN` crea una fila en `scores` con el nombre escrito.
- [ ] Tras guardar como invitado, `localStorage.av_guest_name` contiene ese nombre, y en la partida siguiente el campo ya lo trae y basta pulsar `GUARDAR PUNTUACIÓN`.
- [ ] Un invitado que escribe el nombre de un usuario registrado ve un mensaje en español, no se guarda nada y puede escribir otro nombre.
- [ ] Guardar como invitado no cambia la barra de navegación: sigue mostrando el acceso y no el nombre.
- [ ] Mientras se guarda, el botón muestra `GUARDANDO…` y no se puede pulsar de nuevo; al terminar aparece `PUNTUACIÓN GUARDADA` y no se crea una segunda fila.
- [ ] Si el guardado falla por un error de red, el modal muestra un mensaje en español sin detalles técnicos, no marca la partida como guardada y permite reintentar.
- [ ] `JUGAR DE NUEVO` y `SALIR` siguen funcionando con cuenta y como invitado.
- [ ] Tras guardar, recargar `/salon` muestra el puntaje de inmediato, sin esperar.
- [ ] En `/salon`, la única pestaña, ROCAS, muestra al jugador en el podio con un puntaje real y, antes de la primera partida, muestra el estado vacío, sin errores en la consola.
- [ ] `/salon` no falla con 0, 1 ni 2 filas en un juego.
- [ ] En un juego sin partidas, `/salon` muestra «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA» y ningún nombre ni puntaje.
- [ ] Con 1 fila en un juego, el podio muestra solo al campeón y los puestos 2 y 3 muestran «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA», sin nombres ni puntajes de relleno.
- [ ] Con menos de 12 filas, la tabla muestra solo las filas reales, sin filas de relleno.
- [ ] Ninguna pantalla muestra nombres como NEONFOX o PX_KAI ni puntajes que no salgan de `scores`.
- [ ] Un mismo jugador con dos partidas (100 y 300) aparece una sola vez en el ranking con 300, y `Partidas` de la ficha muestra 2.
- [ ] «TU MEJOR MARCA» aparece solo con cuenta y solo si el usuario tiene al menos una partida en ese juego, y muestra su mejor puntaje y su posición real.
- [ ] La ficha `/games/rocas` muestra, una vez cargada en el navegador, el top 10 real, `Partidas` y `Mejor global` reales (con `—` mientras carga), y la ficha de un juego sin partidas muestra «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA».
- [ ] El TOP de la Home muestra solo puntajes de las últimas 24 h, ordenados de mayor a menor, con el nombre del juego al lado, y «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA» si no hay ninguno.
- [ ] Con 0 partidas, la ACTIVIDAD de la Home muestra «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA» y no filas de ejemplo.
- [ ] La ACTIVIDAD de la Home muestra hasta 7 partidas, de la más reciente a la más antigua, con «hace N min» (u hora o día según la antigüedad).
- [ ] Recargar cualquier página con datos reales no produce errores de hidratación ni avisos en la consola.
- [ ] `grep -rn "seededScores\|gameSeed\|av_scores\|TOP_TODAY\|ACTIVITY" app` no devuelve resultados.
- [ ] `data.ts` ya no exporta `GAMES`.
- [ ] `git status` no muestra cambios en `referencias/` ni en `app/_games/`.

## Decisiones

- **Sí:** tabla `games` como fuente única del catálogo. El usuario pidió una «tabla de juegos» y es la clave foránea natural de `scores`.
- **No:** tabla `games` solo con `id` y título. Dejaría dos fuentes del catálogo (BD y `data.ts`) que se desincronizan.
- **No:** columna `playable`. Todo lo que está en `games` es jugable, y qué juego tiene motor es código (`PLAYABLE_GAMES`), no dato; duplicarlo desincronizaría BD y código.
- **Sí:** catálogo solo con los juegos jugables. Evita fichas, rankings y reproductores de maqueta para juegos que no existen, y los datos mostrados son todos reales. Revierte la decisión de la SPEC 05 de conservar los 7 juegos no jugables, que cambiaba Home, Biblioteca y Salón: esta spec ya los cambia.
- **No:** sembrar los 7 juegos sin motor y ocultarlos con una bandera. Es el `playable` descartado arriba. Cada juego se siembra en la spec que lo porta.
- **Sí:** `/games/[id]/jugar` responde 404 si el juego no está en `PLAYABLE_GAMES`. Un juego sembrado sin motor no debe mostrar una arena vacía.
- **Sí:** quitar la arena decorativa y el puntaje simulado de `game-player.tsx`. Sin juegos de maqueta quedan sin uso; mantenerlos sería código muerto.
- **Sí:** los textos de los 7 juegos no sembrados se pierden de `data.ts` al borrar `GAMES`, pero quedan en el historial de git y en `referencias/`. La spec que porte cada juego los recupera.
- **Sí:** tabla `profiles` con `username` único. El usuario quiere que, al registrarse, el nombre esté disponible; sin una restricción en la base solo se puede comprobar, no garantizar. Reemplaza la decisión de la SPEC 04 de no tener `profiles`, que se tomó cuando no había nada que relacionar con los puntajes.
- **Sí:** `username` siempre en mayúsculas con `unique`. Hace la unicidad insensible a mayúsculas sin índices sobre `lower()` y coincide con cómo ya se muestra el nombre.
- **Sí:** comprobar la disponibilidad con `username_available` antes de `signUp`, además de la restricción `unique`. Da un mensaje claro en vez de un error genérico del trigger.
- **Sí:** el invitado puede guardar con el nombre que quiera, como pidió el usuario. Reemplaza la decisión anterior de que solo guarden las cuentas.
- **Sí:** Anonymous Sign-ins para el invitado que guarda. Mantiene la regla `auth.uid() = user_id` y deja un rastro por navegador. Se descartó el insert anónimo con `user_id` nulo porque cualquiera con la clave publicable llenaría el ranking sin ningún límite.
- **Sí:** la sesión anónima se crea al pulsar `GUARDAR PUNTUACIÓN`, no al cargar la página. Así solo se crean usuarios cuando hay un puntaje que guardar.
- **Sí:** `useUser()` trata la sesión anónima como invitado. Si no, la barra mostraría un nombre de invitado como si fuera una cuenta.
- **Sí:** el nombre libre del invitado no puede coincidir con un `username` registrado, y la base lo exige con RLS. Evita que un invitado suplante a un jugador registrado en el ranking.
- **No:** reservar el nombre de un invitado. Dos invitados pueden coincidir; quien quiera un nombre propio se registra.
- **Sí:** con cuenta, el nombre del modal es el `username` y no se edita. Garantiza que el ranking muestre siempre el nombre único del jugador. La RLS lo impone.
- **Sí:** recordar el nombre del invitado en `localStorage` (`av_guest_name`) y rellenarlo al abrir el modal, para que guardar sea un solo clic.
- **No:** conservar `av_scores` como respaldo. Ninguna pantalla lo lee, así que sería código sin efecto visible.
- **Sí:** insert directo desde el navegador con RLS y restricciones (`score >= 0`, nombre de 1 a 10 caracteres en mayúsculas). Es lo más simple y se acepta en esta etapa.
- **No:** edge function ni Server Action de validación. Habría que definir un tope por juego, y no hay anti-trampas infalible con juegos que corren en el navegador. Va en otra spec si hace falta.
- **Sí:** ranking con el mejor puntaje por jugador (`user_id`). Evita que una persona ocupe todo el top 10.
- **Sí:** `best` y `plays` derivados de `scores` en la vista `game_stats`, en vez de columnas fijas, para no repetir datos falsos.
- **No:** guardar `best` y `plays` como columnas de `games`. Habría que mantenerlas sincronizadas con un trigger.
- **Sí:** el catálogo se cachea con `"use cache"` y `cacheLife("hours")`, porque casi no cambia. Los puntajes no se cachean, para que se vean al recargar sin invalidar nada.
- **No:** caché de 60 s en los rankings. Quien acaba de jugar creería que su puntaje no se guardó.
- **Sí:** leer en el servidor con `server.ts` y pasar props a los componentes cliente, en lugar de consultar desde el navegador. Evita pantallas de carga con parpadeo y mantiene la prerrenderización del resto de la página.
- **Sí:** `public.ts` sin cookies para el catálogo. Una función con `"use cache"` no puede leer `cookies()`, y `generateStaticParams` también lo necesita en el build.
- **Sí:** `age_seconds` calculado en SQL (`scores_feed`) en vez de usar `Date` en el servidor. Con `cacheComponents`, leer la hora antes de un acceso sin caché falla el build y causaría diferencias de hidratación.
- **Sí:** títulos y colores de los feeds resueltos con `getGames()`, no con un join. PostgREST no siempre infiere relaciones a través de vistas.
- **Sí:** el TOP de la Home toma las últimas 24 h de cualquier juego y muestra el juego al lado, respetando el título «HOY». Mezcla escalas de puntaje distintas, y hoy solo ROCAS es jugable.
- **Sí:** sin datos de relleno en ninguna pantalla: lo que no existe en `scores` se muestra vacío con el mensaje «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA». Un ranking con nombres inventados engaña a quien lo mira y compite contra ellos.
- **No:** sembrar puntajes de ejemplo en la base. Quedarían mezclados con los reales y habría que borrarlos a mano.
- **Sí:** ACTIVIDAD de la Home con las últimas 7 partidas reales, como pidió el usuario, porque reutiliza `scores_feed`.
- **No:** reemplazar `STATS` de la Home. Es texto de marketing («12+ JUEGOS») y no un dato que salga de las tablas.
- **Sí:** las tablas, la función, el trigger y las vistas se crean con un archivo SQL en `supabase/migrations/` aplicado con el MCP. El esquema queda versionado y reproducible.
- **Sí:** generar `database.types.ts` ahora. La SPEC 04 dejó los tipos generados para la primera spec con tablas, que es esta.
- **Sí:** mantener `ensureStatic = "navigation"` y `notFound()` en las rutas dinámicas, para que un id desconocido siga respondiendo 404 real.
- **Sí:** en la ficha, `Partidas`, `Mejor global` y el top 10 se leen desde el navegador. `ensureStatic = "navigation"` no admite datos sin caché en el servidor, ni dentro de `<Suspense>`. Se probó `"shell"` y `/games/no-existe` y `/games/caida` pasan a responder 200 con la UI de no encontrado, así que se descarta. Es la única pantalla que lee puntajes desde el navegador y la única excepción a la decisión de leer en el servidor.
- **No:** cachear las estadísticas de la ficha 5 minutos para que `"navigation"` las admita. Tras guardar una partida tardarían hasta ese tiempo en verse.
- **Sí:** los puntajes viejos de `av_scores` se descartan sin migrarlos ni borrarlos. No contienen datos reales de otros jugadores y ninguna pantalla los usa.
- **Sí:** esta spec modifica `auth-form.tsx` y `session.ts` de la SPEC 04 y el modal de `game-player.tsx` de la SPEC 05. El criterio de la SPEC 05 sobre escribir un nombre en el modal queda reemplazado por los de esta spec.

## Riesgos

| Riesgo                                                                                                                                     | Mitigación                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cualquier sesión (incluida una anónima) puede insertar un puntaje inventado desde la consola del navegador                                 | Se acepta en esta etapa y está en la sección de decisiones. La RLS limita el daño a filas propias, con `score >= 0`, un juego existente y un nombre válido. La validación va en otra spec. |
| Un invitado crea sesiones anónimas sin límite y llena `auth.users`                                                                         | Se crea una sola por navegador y solo al guardar. Supabase limita las altas anónimas por IP. La limpieza y el captcha van en otra spec.                                                    |
| Un invitado puede cambiar de nombre en cada puntaje y aparecer con nombres distintos                                                       | Se acepta: el ranking cuenta el mejor puntaje por `user_id` y muestra el nombre de esa fila.                                                                                               |
| Si Anonymous Sign-ins no está activo en el panel, el invitado no puede guardar                                                             | El paso 1 lo activa a mano y un criterio comprueba el guardado como invitado.                                                                                                              |
| Cuentas ya creadas en la SPEC 04 sin `profiles` o con nombres repetidos al recortarse a 10 caracteres                                      | La migración rellena `profiles` con la misma regla del trigger y el paso 1 comprueba que haya una fila por cuenta; si dos nombres chocan, se renombra uno a mano antes de aplicar.         |
| El trigger falla si el nombre ya existe y `signUp` devuelve un error genérico                                                              | El formulario comprueba `username_available` antes. Un criterio comprueba que el mensaje sea claro.                                                                                        |
| Dos registros simultáneos con el mismo nombre pasan la comprobación previa                                                                 | El `unique` de `profiles.username` hace fallar al segundo y el formulario muestra el error genérico en español.                                                                            |
| `useUser()` devuelve `null` para una sesión anónima, pero el invitado ya registrado luego pierde sus puntajes anónimos                     | Se acepta: convertir la sesión anónima en cuenta queda fuera de alcance.                                                                                                                   |
| Con `cacheComponents`, acceder a datos sin caché fuera de `<Suspense>` hace fallar el build                                                | Cada consulta de puntajes va dentro de `<Suspense>`. El paso 2 manda leer la guía antes de escribir y `npm run build` es un criterio.                                                      |
| `npm run build` y `generateStaticParams` ahora necesitan llegar a Supabase                                                                 | Si la base no responde, el build falla de forma visible. Las variables ya están en `.env.local` (SPEC 04) y se deben definir también en el entorno de despliegue.                          |
| Las vistas sin `security_invoker` saltan la RLS de `scores`                                                                                | Las tres vistas se crean con `security_invoker = true` y `get_advisors` es un criterio.                                                                                                    |
| La función `security definer` del trigger se puede abusar si no fija el `search_path`                                                      | La función se crea con `set search_path = ''` y `get_advisors` es un criterio.                                                                                                             |
| La vista `game_leaderboard` calcula `rank` para todos los puntajes en cada consulta                                                        | Con el volumen actual es despreciable. Si crece, se agrega paginación o una vista materializada en otra spec.                                                                              |
| El podio actual (`rows[1].name`) falla con menos de 3 filas                                                                                | El paso 9 lo reescribe para soportar 0, 1 o 2 filas, y un criterio lo comprueba.                                                                                                           |
| Empates en puntaje: dos jugadores comparten `rank` y el podio tiene dos «primeros»                                                         | Se acepta y se ordena por `created_at` ascendente para que gane quien lo logró antes.                                                                                                      |
| El puntaje solo se guarda al pulsar `GUARDAR PUNTUACIÓN` y se pierde si se cierra la pestaña                                               | Se acepta, igual que hoy.                                                                                                                                                                  |
| El texto «12+ JUEGOS» de las cifras `STATS` de la Home no encaja con un catálogo de un juego | Se deja fuera de esta spec por decisión anterior. Conviene ajustarlo en otra spec o al portar más juegos. |
| Las pestañas del Salón y los filtros por categoría de la Biblioteca quedan casi vacíos con un solo juego | Se aceptan: `NO HAY RESULTADOS` y el estado vacío ya existen, y se llenan al sumar juegos. |
| Alguien siembra un juego en `games` sin registrarlo en `PLAYABLE_GAMES` | El reproductor responde 404 para ese juego en vez de mostrar una arena vacía. |
| La Home hace dos consultas de puntajes sin caché en cada visita                                                                            | Cada una devuelve 5 y 7 filas con índice. Si la carga crece, se pasa a una caché corta en otra spec.                                                                                       |
| La migración se aplica directo al único proyecto de Supabase                                                                               | Solo crea objetos nuevos y rellena `profiles`. El SQL queda en el repositorio para recrearlo.                                                                                              |
| Dependencias nuevas y regeneración de tipos con `next dev` abierto dejan el CSS de desarrollo desactualizado (ocurrió en las SPEC 01 a 05) | Detener `npm run dev` antes de cambiar `globals.css` en masa y reiniciarlo con `rm -rf .next`. No ejecutar `npm run build` con el servidor abierto en la misma carpeta.                    |

## Qué **no** entra en este spec

- Columna `playable` y editor de catálogo.
- Cambiar el nombre de usuario y otros datos de perfil.
- Reservar nombres de invitado y convertir la sesión anónima en cuenta.
- Limpieza de usuarios anónimos y captcha.
- Validación anti-trampas de puntajes.
- Migración de `av_scores`.
- Las cifras `STATS` de la Home.
- Realtime, paginación y filtros de fecha en el ranking.
- Los otros 7 juegos.
- Tests automatizados.
- Cualquier cambio en `app/_games/` y en `referencias/`.

Cada uno, si se hace, va en su propio spec.
