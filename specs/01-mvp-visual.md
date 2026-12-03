# SPEC 01 — MVP visual de Arcade Vault

> **Status:** Implementado
> **Depends on:** ninguna
> **Date:** 2026-12-03
> **Objective:** Implementar las 5 pantallas de `referencias/templates1/` (biblioteca, detalle, reproductor, acceso y salón de la fama) como rutas de Next.js con el tema retro-neón del template, solo la parte visual y sin ningún juego real.

## Por qué existe este spec

Las pantallas ya se construyeron en la rama `02-spec-mvp` antes de escribir este documento. El spec documenta el estado resultante para que `/spec-impl` lo verifique contra los criterios de aceptación y para que los siguientes specs partan de un contrato explícito.

## Alcance

**Dentro:**

- Tema global tomado de `referencias/templates1/styles.css`, copiado sin cambios de estilo en `app/globals.css`.
- Fuentes del template (Press Start 2P, JetBrains Mono, Courier Prime) autoalojadas con `next/font/google` en `app/layout.tsx`.
- Fondo (`.av-bg`, `.av-noise`), barra de navegación con menú móvil y pie de página compartidos en `app/layout.tsx`.
- Cinco pantallas con rutas reales:
  - `/` biblioteca, con búsqueda por nombre y filtro por categoría.
  - `/juegos/[id]` detalle del juego con ranking.
  - `/juegos/[id]/jugar` reproductor con HUD, pausa, fin de partida y guardado de puntaje.
  - `/auth` iniciar sesión, crear cuenta y jugar como invitado.
  - `/salon` salón de la fama con podio y tabla por juego.
- 8 juegos de ejemplo y rankings simulados con semilla fija.
- Sesión y puntajes simulados en `localStorage`.
- Diseño adaptable a móvil (breakpoints del CSS del template).

**Fuera de alcance (para specs futuros):**

- Cualquier juego jugable. El reproductor muestra una arena decorativa y un puntaje que sube solo.
- Autenticación real (correo, contraseña, OAuth). Los botones de Google y GitHub no hacen nada.
- Base de datos o API para usuarios, puntajes y rankings.
- Tests automatizados (E2E o unitarios).
- Internacionalización. Toda la interfaz está en español.
- Ajuste de vidas en el reproductor: quedan fijas en 3.

## Modelo de datos

Definido en `app/_lib/data.ts` y `app/_lib/session.ts`.

```ts
type Game = {
  id: string;            // slug de la URL, p. ej. "bloque-buster"
  title: string;         // en mayúsculas, p. ej. "BLOQUE BUSTER"
  short: string;         // descripción de la tarjeta
  long: string;          // descripción del detalle
  cat: "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
  cover: string;         // clase CSS de portada, p. ej. "cover-bricks"
  color: "cyan" | "magenta" | "green" | "yellow";
  best: number;          // mejor puntuación global (simulada)
  plays: string;         // partidas, texto, p. ej. "12.4K"
};

type ScoreRow = { rank: number; name: string; score: number; date: string }; // date: "DD/MM/2026"

type User = { name: string }; // máximo 10 caracteres, en mayúsculas
```

Persistencia en `localStorage`:

- `av_user`: JSON de `User`. Ausente significa invitado.
- `av_scores`: arreglo JSON de `{ game, score, name, at }`, donde `at` es `Date.now()`.

Convenciones:

- `seededScores(seed, count)` es determinista: la misma semilla produce siempre las mismas filas.
- Los números se formatean con `toLocaleString("es-ES")` mediante `fmt()`.
- El nivel del reproductor se calcula como `1 + floor(score / 2500)`.

## Plan de implementación

1. Copiar `styles.css` a `app/globals.css` con `@import "tailwindcss"` y un bloque `@theme inline`, y cargar las tres fuentes en `app/layout.tsx`. Prueba: `npm run dev` muestra fondo oscuro con cuadrícula y fuentes pixel.
2. Crear `app/_lib/data.ts` con `GAMES`, `CATS`, `getGame`, `seededScores` y `fmt`. Prueba: `npx tsc --noEmit` sin errores.
3. Crear `app/_lib/session.ts` con `useUser`, `signIn`, `signOut` y `saveScore` sobre `localStorage`. Prueba: `npx tsc --noEmit` sin errores.
4. Crear `app/_components/nav.tsx` y montar `Nav`, `main.av-main` y el pie de página en `app/layout.tsx`. Prueba: la barra se ve en `/` y el menú móvil abre en pantalla estrecha.
5. Crear `app/_components/library.tsx` y usarlo en `app/page.tsx`. Prueba: filtrar por categoría y buscar por nombre cambia las tarjetas.
6. Crear `app/juegos/[id]/page.tsx` con `generateStaticParams`, metadatos y `notFound()`. Prueba: `/juegos/caida` muestra el detalle y `/juegos/nope` da 404.
7. Crear `app/_components/game-player.tsx` y `app/juegos/[id]/jugar/page.tsx`. Prueba: el puntaje sube, la pausa lo detiene y `FIN` abre el modal.
8. Crear `app/_components/auth-form.tsx` y `app/auth/page.tsx`. Prueba: entrar con un usuario muestra su nombre en la barra.
9. Crear `app/_components/hall-of-fame.tsx` y `app/salon/page.tsx`. Prueba: cambiar de juego actualiza podio y tabla.

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y lista las rutas `/`, `/auth`, `/salon`, `/juegos/[id]` y `/juegos/[id]/jugar`.
- [ ] `npx eslint app` no reporta errores ni avisos.
- [ ] `/` muestra 8 tarjetas de juego y escribir "caída" en el buscador deja solo la tarjeta de CAÍDA.
- [ ] Elegir la categoría SHOOTER en `/` deja exactamente INVASORES y ROCAS.
- [ ] Una búsqueda sin coincidencias muestra el texto "NO HAY RESULTADOS".
- [ ] Pulsar una tarjeta navega a `/juegos/[id]` del juego elegido.
- [ ] `/juegos/[id]` muestra descripción, tres estadísticas y 10 filas de ranking, con las tres primeras en oro, plata y bronce.
- [ ] `/juegos/nope` devuelve 404.
- [ ] `JUGAR AHORA` en el detalle navega a `/juegos/[id]/jugar`.
- [ ] En el reproductor el puntaje aumenta solo y `PAUSA` lo detiene hasta pulsar `REANUDAR`.
- [ ] `FIN` abre el modal con la puntuación final y `GUARDAR PUNTUACIÓN` escribe una entrada en `localStorage.av_scores`.
- [ ] `JUGAR DE NUEVO` reinicia el puntaje a 0 y cierra el modal.
- [ ] `SALIR` en el reproductor vuelve a `/juegos/[id]`.
- [ ] En `/auth`, enviar el formulario con el usuario "kai" guarda `{"name":"KAI"}` en `localStorage.av_user`, redirige a `/` y la barra muestra `KAI ▾`.
- [ ] La pestaña `CREAR CUENTA` agrega el campo de correo electrónico.
- [ ] `JUGAR COMO INVITADO` elimina `av_user` y redirige a `/`.
- [ ] Pulsar `KAI ▾` en la barra cierra la sesión y vuelve a mostrar `Iniciar Sesión`.
- [ ] `/salon` muestra podio, tabla de 12 filas y un chip por cada uno de los 8 juegos; elegir otro chip cambia los nombres del podio.
- [ ] Con sesión iniciada, `/salon` muestra la fila "TU MEJOR MARCA" y sin sesión no la muestra.
- [ ] Con un ancho de 375 px no hay scroll horizontal, los enlaces de la barra se ocultan y el botón `≡` abre el panel lateral.
- [ ] Las fuentes se sirven desde el propio dominio y no hay peticiones a `fonts.googleapis.com`.

## Decisiones

- **Sí:** rutas reales (`/juegos/[id]`) en lugar del `#hash` del template. Dan URLs compartibles, botón atrás nativo y renderizado estático con `generateStaticParams`.
- **No:** rutas en inglés. El producto y su interfaz están en español.
- **Sí:** copiar `styles.css` casi sin cambios, con clases globales (`.card`, `.btn`, `.chip`). Garantiza que el resultado sea idéntico al template.
- **No:** reescribir el tema como utilidades de Tailwind. Cambiaría el aspecto y multiplicaría el trabajo sin valor para el MVP.
- **Sí:** `next/font/google` para las tres fuentes. Se autoalojan y evitan peticiones externas.
- **Sí:** `Link` para tarjetas y botones de navegación. Son enlaces accesibles y se precargan, a diferencia de `div` con `onClick`.
- **Sí:** `useSyncExternalStore` para leer `av_user`. El servidor y la primera hidratación ven invitado y no hay desajuste de hidratación.
- **Sí:** calcular el nivel como `1 + floor(score / 2500)`. El efecto del template podía sumar niveles de más y obligaba a cambiar estado dentro de un efecto.
- **Sí:** vidas fijas en 3. No hay juego que las consuma.
- **Sí:** `localStorage` para sesión y puntajes. Basta para el MVP visual, sin consultas ni datos sensibles.
- **No:** backend ni autenticación real. Van en un spec posterior.
- **No:** tests E2E. La verificación es una lista manual más `build` y `eslint`.
- **No:** commitear `AGENTS.md` con el bloque de feedback que `next dev` regenera.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `localStorage` bloqueado (modo privado) | Las lecturas y escrituras van en `try/catch`. La sesión no persiste, pero la app funciona. |
| Clases globales del template pisan utilidades de Tailwind | Usar clases del template para la interfaz y reservar Tailwind para casos nuevos. |
| `cacheComponents` activo exige rutas dinámicas conocidas en build | `generateStaticParams` devuelve los 8 ids de `GAMES`. Un id nuevo en `data.ts` se incluye solo. |
| Datos simulados confundidos con datos reales | Rankings y estadísticas salen de `data.ts`. El spec de backend los reemplaza. |

## Qué **no** entra en este spec

- Juegos jugables de cualquier tipo.
- Autenticación real y proveedores OAuth.
- Base de datos, API y rankings reales.
- Tests automatizados.
- Internacionalización.
- Vidas dinámicas en el reproductor.

Cada uno, si se hace, va en su propio spec.
