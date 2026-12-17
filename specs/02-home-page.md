# SPEC 02 — Página de inicio (home) de Arcade Vault

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-17
> **Objective:** Implementar la página de inicio de `referencias/home-about/` (home.jsx y la barra de nav.jsx, sin Acerca de ni Contacto) en `/`, y mover la biblioteca y el catálogo de juegos a `/games`.

## Por qué existe este spec

Hoy `/` es la biblioteca. La referencia separa Inicio (portada de marketing con siete secciones) de Biblioteca (el catálogo). Para que el home sea la portada, el catálogo cambia de ruta, y eso toca rutas que la SPEC 01 dejó cerradas: la biblioteca pasa de `/` a `/games` y el detalle y el reproductor pasan de `/juegos/[id]` a `/games/[id]`. Esta spec reemplaza esas rutas y la decisión "rutas en español" de la SPEC 01 para el catálogo. La SPEC 01 no se edita: queda como registro histórico y sus criterios de rutas ya no aplican.

## Alcance

**Dentro:**

- Ruta `/` con la página de inicio, con las siete secciones de `home.jsx` en este orden: hero, "¿POR QUÉ ARCADE VAULT?", "JUEGOS DISPONIBLES AHORA", estadísticas, "ACTIVIDAD EN VIVO", "PRECIOS" y llamada final.
- Hero con ocho siluetas pixel decorativas flotantes y sugerencia "DESLIZA".
- Animación de aparición al hacer scroll (`.reveal`) en las secciones, con `IntersectionObserver`.
- Carril de los primeros 6 juegos de `GAMES`, con enlaces a `/games/[id]`.
- Biblioteca movida a `/games`, sin cambios de comportamiento.
- Detalle y reproductor movidos a `/games/[id]` y `/games/[id]/jugar`. Los enlaces internos se actualizan.
- Barra de navegación con tres enlaces: Inicio (`/`), Biblioteca (`/games`) y Salón de la Fama (`/salon`), en la barra superior y en el panel móvil.
- Reglas CSS del home agregadas al final de `app/globals.css`, tomadas de `referencias/home-about/styles.css`.
- Textos y cifras de la referencia tal cual: son maqueta, igual que los rankings simulados de la SPEC 01.

**Fuera de alcance (para specs futuros):**

- Pantalla Acerca de, formulario de Contacto y el enlace "Acerca de" de la barra. Van en la SPEC 03.
- Las reglas CSS del about y del contacto de `referencias/home-about/styles.css`.
- Datos reales para actividad, top de jugadores y estadísticas. Hoy son texto fijo.
- Redirecciones de `/juegos/...` a `/games/...`.
- Cambiar la redirección tras iniciar sesión o entrar como invitado: sigue siendo `/`.
- Tema claro, internacionalización y tests automatizados.
- Editar la SPEC 01.

## Modelo de datos

Esta spec no introduce datos persistentes ni toca `localStorage`. Reutiliza `Game`, `GAMES` y `fmt` de `app/_lib/data.ts`. Las secciones de marketing usan constantes locales en `app/_components/home.tsx`:

```ts
type Feature = { icon: "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET"; title: string; desc: string; color: AccentColor };
type Stat = { n: string; unit: string; sub: string };
type ActivityRow = { player: string; game: string; score: number; when: string; color: AccentColor };
type TopRow = { rank: number; player: string; score: number };
type Faq = { q: string; a: string };
```

Convenciones:

- Los textos son los de `referencias/home-about/home.jsx`, sin cambios.
- Los números se formatean con `fmt()`.
- Cada sección de marketing con datos inventados lleva un comentario que diga que es maqueta.
- Las rutas del catálogo son `/games`, `/games/[id]` y `/games/[id]/jugar`. `/salon` y `/auth` no cambian.

## Plan de implementación

1. Mover el catálogo a `/games`. Renombrar `app/juegos` a `app/games` con `git mv`, cambiar los tipos `PageProps<"/juegos/...">` por `PageProps<"/games/...">` y conservar `export const ensureStatic = "navigation"`. Crear `app/games/page.tsx` con `<Library />` y título "Biblioteca · Arcade Vault". Actualizar los enlaces: tarjeta en `library.tsx` a `/games/${id}`, `JUGAR AHORA` a `/games/${id}/jugar`, `SALIR` a `/games/${id}`, y los tres `VOLVER...` (detalle, modal del reproductor y salón) a `/games`. `/` sigue mostrando la biblioteca hasta el paso 4. Prueba: `npm run build` lista `/games`, `/games/[id]` y `/games/[id]/jugar`, y `/games/caida` carga.
2. Actualizar la barra en `app/_components/nav.tsx`: agregar el enlace Inicio (`/`), apuntar Biblioteca a `/games`, mantener el logo en `/`, y marcar como activo Inicio solo en `/`, Biblioteca en `/games*` y Salón en `/salon*`. Aplicarlo también al panel móvil. Prueba: la barra muestra tres enlaces y el activo cambia al navegar.
3. Agregar a `app/globals.css`, después de las reglas actuales, las reglas del home de `referencias/home-about/styles.css`: `.home*`, `.hero-*`, `.section-*`, `.feature-*`, `.mini-*`, `.home-stats`, `.stat-*`, `.activity-*`, `.ticker`, `.tick-*`, `.top-*`, `.tp-*`, `.pricing-*`, `.price-*`, `.pc-*`, `.faq-*`, `.home-final`, `.final-*`, `.reveal`, `@keyframes float` y `@keyframes bounce`. Añadir una regla `@media (prefers-reduced-motion: reduce)` que deje `.reveal` visible. Dejar fuera `.about*` y `.contact*`. Prueba: `npm run build` sin errores y las páginas existentes se ven igual.
4. Crear `app/_components/home.tsx` con el hook `useReveal`, las 8 siluetas (`FloatingSilhouettes`) y la sección hero con sus dos botones. Hacer que `app/page.tsx` renderice `<Home />`. Prueba: `/` muestra el hero con "EL ARCADE / CLÁSICO ESTÁ / DE VUELTA" y `/games` conserva la biblioteca.
5. En `home.tsx`, agregar `FeatureIcon` y las secciones "¿POR QUÉ ARCADE VAULT?" (4 tarjetas) y "JUEGOS DISPONIBLES AHORA" (carril con `GAMES.slice(0, 6)` y botón `VER TODOS LOS JUEGOS →`). Las tarjetas del carril son `Link` a `/games/[id]`. Prueba: las 4 tarjetas aparecen y cada juego del carril abre su detalle.
6. En `home.tsx`, agregar la sección de estadísticas (3 bloques) y "ACTIVIDAD EN VIVO" (7 filas de últimas puntuaciones y top de 5 con barras, más el enlace `VER SALÓN →`). Prueba: ambas secciones se ven y `VER SALÓN →` abre `/salon`.
7. En `home.tsx`, agregar la sección "PRECIOS" (tarjeta "JUGADOR VAULT" y 3 preguntas frecuentes) y la llamada final "¿LISTO PARA JUGAR?". Prueba: `EMPEZAR GRATIS →` abre `/auth` e `INSERTAR MONEDA →` abre `/games`.

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y lista `/`, `/games`, `/games/[id]`, `/games/[id]/jugar`, `/auth` y `/salon`, sin ninguna ruta `/juegos`.
- [ ] `npx eslint app` no reporta errores ni avisos.
- [ ] `/juegos/caida` devuelve 404.
- [ ] `/games/nope` devuelve 404 en la primera petición.
- [ ] `/games` muestra 8 tarjetas, escribir "caída" deja solo CAÍDA y la categoría SHOOTER deja INVASORES y ROCAS.
- [ ] Pulsar una tarjeta de `/games` navega a `/games/[id]`, y `JUGAR AHORA` navega a `/games/[id]/jugar`.
- [ ] `SALIR` en el reproductor vuelve a `/games/[id]`.
- [ ] `VOLVER AL VAULT` en el detalle y en el modal del reproductor, y `VOLVER A LA BIBLIOTECA` en `/salon`, navegan a `/games`.
- [ ] `/` muestra el título en tres líneas: "EL ARCADE", "CLÁSICO ESTÁ", "DE VUELTA".
- [ ] `EXPLORAR JUEGOS` navega a `/games` y `CREAR CUENTA` navega a `/auth`.
- [ ] `/` muestra las siete secciones en este orden: hero, ¿POR QUÉ ARCADE VAULT?, JUEGOS DISPONIBLES AHORA, estadísticas, ACTIVIDAD EN VIVO, PRECIOS y ¿LISTO PARA JUGAR?.
- [ ] La sección "¿POR QUÉ ARCADE VAULT?" muestra 4 tarjetas: JUEGOS CLÁSICOS, 100% GRATIS, LADDER BOARDS y SIEMPRE CRECIENDO.
- [ ] El carril muestra exactamente BLOQUE BUSTER, CAÍDA, SERPENTINA, GLOTÓN, INVASORES y ROCAS, cada uno enlazado a su `/games/[id]`.
- [ ] `VER TODOS LOS JUEGOS →` e `INSERTAR MONEDA →` navegan a `/games`.
- [ ] Las estadísticas muestran los 3 bloques "12+ JUEGOS", "MILES DE PARTIDAS" y "GLOBAL RANKING".
- [ ] "ACTIVIDAD EN VIVO" muestra 7 filas de últimas puntuaciones y un top de 5 jugadores, y `VER SALÓN →` navega a `/salon`.
- [ ] "PRECIOS" muestra "$0 / SIEMPRE", una lista de 6 ventajas y 3 preguntas frecuentes, y `EMPEZAR GRATIS →` navega a `/auth`.
- [ ] La barra muestra Inicio, Biblioteca y Salón de la Fama, y no muestra "Acerca de".
- [ ] En `/` solo Inicio está activo, en `/games` y `/games/caida` solo Biblioteca, y en `/salon` solo Salón de la Fama.
- [ ] El logo navega a `/`.
- [ ] Entrar en `/auth` con el usuario "kai" redirige a `/` y la barra muestra `KAI ▾`.
- [ ] Las 8 siluetas del hero tienen `aria-hidden="true"`.
- [ ] Al hacer scroll, cada sección `.reveal` recibe la clase `in` al entrar en pantalla.
- [ ] Con `prefers-reduced-motion: reduce`, las secciones `.reveal` son visibles sin hacer scroll.
- [ ] Con un ancho de 375 px no hay scroll horizontal en `/`, las tarjetas de "¿POR QUÉ ARCADE VAULT?" van en 1 columna y el carril en 2 columnas.
- [ ] En 375 px el botón `≡` abre un panel con Inicio, Biblioteca, Salón de la Fama e Iniciar Sesión.
- [ ] `app/globals.css` no contiene reglas `.about` ni `.contact`.

## Decisiones

- **Sí:** Inicio en `/` y catálogo en `/games`. El home es la portada, como en la referencia, y `/games` es la ruta que se eligió para la biblioteca.
- **Sí:** detalle y reproductor bajo `/games/[id]` y `/games/[id]/jugar`. Deja todo el catálogo bajo una sola ruta y evita mezclar `/games` con `/juegos`. Reemplaza la decisión "rutas en español" de la SPEC 01 para el catálogo.
- **No:** dejar `/juegos/[id]` como estaba. Mezclaría dos idiomas de ruta para el mismo catálogo.
- **No:** redirecciones de `/juegos/...` a `/games/...`. El sitio no está publicado y no hay enlaces externos que preservar.
- **Sí:** solo el home en esta spec. Acerca de y Contacto van en la SPEC 03, porque suman una ruta y un formulario con estado.
- **Sí:** copiar los textos y las cifras de la referencia como maqueta (actividad, top, estadísticas y precios). Es coherente con los rankings simulados de la SPEC 01. Sustituirlos por datos reales va en un spec de backend.
- **No:** derivar la actividad y el contador de `data.ts`. Se aleja de la referencia sin aportar valor mientras no haya datos reales.
- **Sí:** agregar al final de `app/globals.css` solo las reglas del home. Conserva el bloque `@theme` y las variables de fuente, y evita traer CSS que aún no se usa.
- **No:** reemplazar `globals.css` por el `styles.css` de la referencia. Obligaría a reaplicar a mano el bloque `@theme` y las variables de `next/font`.
- **Sí:** el carril usa `GAMES.slice(0, 6)` y `Link`, como en la SPEC 01. Las tarjetas son enlaces accesibles y se precargan.
- **Sí:** respetar `prefers-reduced-motion` en `.reveal`. Es un añadido a la referencia: sin él, las secciones se quedan invisibles para quien no quiere animaciones.
- **Sí:** mantener la redirección a `/` tras iniciar sesión o entrar como invitado. Ahora lleva al Inicio, que es la portada.
- **No:** editar la SPEC 01. Sus criterios de rutas quedan reemplazados por los de esta spec.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `.reveal` empieza con `opacity: 0` y las secciones quedan invisibles si falla JavaScript o el observador | El hero no usa `.reveal`. La regla `prefers-reduced-motion` las deja visibles. Aceptado para el MVP visual. |
| `@keyframes bounce` de la referencia choca con el de Tailwind, que ya existe en el CSS generado | Verificar que la flecha "DESLIZA" rebota 6 px. Si gana el de Tailwind, renombrar el de la referencia a `av-bounce` y actualizar `.hero-scroll .arrow`. |
| Los tipos `PageProps<"/games/...">` no existen hasta que Next regenera los tipos de rutas | Ejecutar `npm run build` o `npx next typegen` tras mover las carpetas, antes de correr `tsc`. |
| Los criterios de rutas de la SPEC 01 dejan de cumplirse y alguien los verifica por error | La sección "Por qué existe este spec" lo indica. Esta spec trae sus propios criterios. |
| Cifras y promesas inventadas ("12+ JUEGOS", "Sin anuncios", PRECIOS) confundidas con datos reales | Cada sección lleva un comentario de maqueta en `home.tsx`. Hoy hay 8 juegos en `GAMES`, no 12. |
| Ejecutar `npm run build` con `npm run dev` abierto deja el CSS de desarrollo roto (ya ocurrió con la SPEC 01) | Detener `npm run dev` antes del build, o reiniciarlo con `rm -rf .next` después. |

## Qué **no** entra en este spec

- Pantalla Acerca de, formulario de Contacto y el enlace "Acerca de" de la barra.
- Datos reales de actividad, top de jugadores y estadísticas.
- Redirecciones desde las rutas `/juegos/...`.
- Cambios en `/auth` y `/salon`, salvo el enlace `VOLVER A LA BIBLIOTECA`.
- Juegos jugables, autenticación real, base de datos y tests automatizados.
- Tema claro e internacionalización.

Cada uno, si se hace, va en su propio spec.
