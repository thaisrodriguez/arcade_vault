# SPEC 04 — Integración de Supabase y acceso con correo y contraseña

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-21
> **Objective:** Integrar Supabase en la aplicación de Next.js (clientes de navegador y servidor, proxy de sesión y variables de entorno) y reemplazar el acceso simulado de `/auth` por Supabase Auth con correo y contraseña, sin crear ninguna tabla.

## Por qué existe este spec

La SPEC 01 dejó fuera todo el backend: la sesión es un nombre en `localStorage` y los puntajes también. El proyecto va a usar Supabase para más cosas (base de datos, realtime y edge functions), pero cada una va en su propia spec. Esta deja la integración lista y conecta lo único que ya tiene pantalla: el acceso de los jugadores. La base de datos queda vacía a propósito: puntajes, rankings, catálogo y perfiles son specs futuras.

El proyecto de Supabase ya existe (`jkwzcfambpmtxqwinmzm`) y el MCP de Supabase ya está configurado en `.mcp.json`.

## Alcance

**Dentro:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en `.env.local` y en `.env.example` (sin valores).
- Cliente de navegador en `app/_lib/supabase/client.ts` y cliente de servidor en `app/_lib/supabase/server.ts`, listo para specs futuras.
- `proxy.ts` en la raíz, con la lógica en `app/_lib/supabase/proxy.ts`, que renueva la sesión en cada petición.
- `app/_lib/session.ts` reescrito: `useUser()` lee la sesión de Supabase y `signOut()` la cierra. Se mantiene el contrato `User = { name: string }`, así `nav.tsx`, `game-player.tsx` y `hall-of-fame.tsx` no cambian.
- `/auth` con Supabase Auth: pestaña INICIAR SESIÓN (correo y contraseña) y pestaña CREAR CUENTA (usuario, correo y contraseña), con mensaje de error en pantalla.
- Se quitan de `/auth` los botones de Google y GitHub y el separador "O CONTINÚA CON".
- "Jugar como invitado" se conserva: sigue siendo sin sesión (`useUser()` devuelve `null`).
- Configuración manual en el panel de Supabase: desactivar "Confirm email".

**Fuera de alcance (para specs futuros):**

- Tablas, migraciones, RLS, tipos generados y cualquier dato en la base. La base queda vacía.
- Tabla `profiles` y datos de perfil además del nombre.
- Puntajes, rankings y catálogo de juegos en Postgres. `saveScore` y los rankings simulados siguen como en la SPEC 01.
- Google, GitHub, Facebook y otros proveedores OAuth.
- Confirmación de correo, recuperación de contraseña y cambio de correo o contraseña.
- Invitado real con Anonymous Sign-ins.
- Realtime y edge functions.
- Proteger rutas: todas las páginas siguen siendo públicas.
- Tests automatizados.

## Modelo de datos

Esta spec no crea tablas ni migraciones. Usa solo la tabla interna `auth.users` de Supabase. El contrato de la aplicación no cambia:

```ts
type User = { name: string }; // máximo 10 caracteres, en mayúsculas
```

El nombre se guarda en `user_metadata.name` al crear la cuenta (`supabase.auth.signUp({ email, password, options: { data: { name } } })`) y se muestra recortado a 10 caracteres y en mayúsculas. Si falta `name`, se usa la parte del correo antes de la `@`.

Variables de entorno (públicas por diseño; la clave publicable solo puede lo que permitan las reglas de la base):

```text
NEXT_PUBLIC_SUPABASE_URL=              # URL del proyecto
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=  # clave publicable (sb_publishable_...)
```

Convenciones:

- La clave `service_role` y cualquier clave secreta no se usan ni se guardan en el repositorio.
- Los clientes viven en `app/_lib/supabase/`. `client.ts` exporta `createClient()` con `createBrowserClient`; `server.ts` exporta `createClient()` asíncrono con `createServerClient` y `cookies()` de `next/headers`.
- En el servidor se valida la sesión con `supabase.auth.getClaims()`, nunca con `getSession()`.
- Los mensajes de error de `/auth` están en español y no muestran detalles técnicos.
- `localStorage` deja de guardar el usuario (`av_user`). La clave de puntajes `av_scores` no cambia.

## Plan de implementación

1. Instalar con `npm install @supabase/supabase-js @supabase/ssr`. Pedir al MCP de Supabase la URL (`get_project_url`) y la clave publicable (`get_publishable_keys`), escribirlas en `.env.local` y agregar las dos variables vacías a `.env.example`. En el panel de Supabase, Authentication, desactivar "Confirm email". Prueba: `npm ls @supabase/ssr` lo lista, `git status` muestra `.env.example` modificado y `.env.local` no aparece.
2. Crear `app/_lib/supabase/client.ts` y `app/_lib/supabase/server.ts`. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores.
3. Crear `app/_lib/supabase/proxy.ts` (renovación de sesión con `getClaims()` y cookies) y `proxy.ts` en la raíz con un `matcher` que excluye `_next/static`, `_next/image`, `favicon.ico` y archivos de imagen. Antes de escribirlo, leer `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`. Prueba: `npm run build` sin errores y `/` y `/games` responden 200.
4. Reescribir `app/_lib/session.ts`: `useUser()` lee la sesión con `getSession()` y se suscribe a `onAuthStateChange`, `signOut()` llama a `supabase.auth.signOut()`, se eliminan `signIn` y `USER_KEY`, y `saveScore` queda igual. El primer render y la hidratación siguen viendo `null`. Prueba: `npx tsc --noEmit` falla solo en `auth-form.tsx` (importa `signIn`), que se corrige en el paso 5.
5. Reescribir `app/_components/auth-form.tsx`: INICIAR SESIÓN con correo y contraseña (`signInWithPassword`), CREAR CUENTA con usuario, correo y contraseña (`signUp`), mensaje de error, redirección a `/` al entrar, `JUGAR COMO INVITADO` sin sesión, y sin botones de Google y GitHub. Prueba: crear una cuenta nueva entra a `/` y la barra muestra el nombre.
6. Verificar con el MCP de Supabase que el usuario creado existe y que el esquema `public` no tiene tablas (`list_tables`). Probar `SALIR`, iniciar sesión de nuevo y recargar la página. Prueba: se cumplen los criterios de aceptación.

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y sigue listando `/`, `/games`, `/games/[id]`, `/games/[id]/jugar`, `/about`, `/auth` y `/salon`.
- [ ] `npx eslint app` no reporta errores ni avisos.
- [ ] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr` en las dependencias.
- [ ] `.env.example` lista `NEXT_PUBLIC_SUPABASE_URL=` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=` sin valores, y `git status` no muestra `.env.local`.
- [ ] Ningún archivo del repositorio contiene una clave `service_role` ni una clave secreta de Supabase.
- [ ] `proxy.ts` existe en la raíz y `/`, `/games` y `/about` responden 200 con y sin sesión.
- [ ] `/auth` ya no muestra los botones GOOGLE y GITHUB ni el texto "O CONTINÚA CON".
- [ ] En CREAR CUENTA, enviar usuario, correo y contraseña válidos crea la cuenta, navega a `/` y la barra muestra el usuario en mayúsculas y recortado a 10 caracteres.
- [ ] El usuario creado aparece en la lista de usuarios de Supabase con el correo escrito y `user_metadata.name` igual al usuario.
- [ ] Crear una cuenta con un correo ya registrado muestra un mensaje de error en español y no navega.
- [ ] Una contraseña de menos de 6 caracteres al crear la cuenta muestra un mensaje de error en español y no crea el usuario.
- [ ] En INICIAR SESIÓN, entrar con correo y contraseña correctos navega a `/` y muestra el nombre del usuario.
- [ ] Entrar con una contraseña incorrecta muestra un mensaje de error en español, no navega y no muestra detalles técnicos.
- [ ] Recargar la página con la sesión iniciada sigue mostrando el nombre del usuario.
- [ ] `SALIR` cierra la sesión: la barra vuelve a mostrar el acceso y recargar no restaura al usuario.
- [ ] `JUGAR COMO INVITADO` navega a `/` sin sesión y sin escribir `av_user` en `localStorage`.
- [ ] `localStorage` no contiene `av_user` en ningún momento, con o sin sesión.
- [ ] Con sesión iniciada, terminar una partida en `/games/[id]/jugar` sigue guardando el puntaje en `av_scores` con el nombre del usuario.
- [ ] `list_tables` del MCP de Supabase no devuelve tablas en el esquema `public`.
- [ ] `nav.tsx`, `game-player.tsx` y `hall-of-fame.tsx` no tienen cambios en el diff.

## Decisiones

- **Sí:** Supabase Auth con correo y contraseña, porque es lo más fácil de configurar y ya tiene formulario en `/auth`. Se descartó GitHub: no todos los jugadores tienen cuenta.
- **No:** Google, GitHub y Facebook. Cada uno exige crear una app externa y credenciales; van en otra spec si se necesitan.
- **Sí:** quitar los botones de Google y GitHub de `/auth` en vez de dejarlos inactivos, para que no parezca que funcionan.
- **Sí:** sin confirmación de correo por ahora, para poder probar rápido. Se activa cuando haya dominio y SMTP propios, porque el correo por defecto de Supabase tiene un límite bajo.
- **Sí:** base de datos vacía. El usuario pidió solo la integración; puntajes, rankings, catálogo y perfiles van en specs aparte.
- **No:** tabla `profiles`. El nombre vive en `user_metadata.name` hasta que haya datos que relacionar con puntajes.
- **Sí:** mantener `User = { name: string }` y los nombres `useUser` y `signOut`, para no tocar los componentes que ya los usan.
- **Sí:** el invitado sigue sin sesión (`null`). Es el comportamiento actual: `signIn(null)` solo borraba `av_user`.
- **No:** Anonymous Sign-ins. Un invitado real tiene sentido cuando existan puntajes en la base.
- **Sí:** crear el cliente de servidor y el `proxy.ts` ahora, aunque ninguna página los use todavía, para que las specs de datos, realtime y edge functions partan de una integración completa.
- **Sí:** clave publicable con prefijo `NEXT_PUBLIC_`. Es pública por diseño; la seguridad la dan las reglas de la base (RLS) en las specs de datos.
- **No:** `service_role` en el código de la aplicación. Si una spec futura la necesita, va solo en el servidor y sin prefijo `NEXT_PUBLIC_`.
- **Sí:** `getClaims()` para validar la sesión en el servidor, no `getSession()`, que no verifica el token.
- **Sí:** `useUser()` empieza en `null` en el servidor y en la hidratación, como hoy. Puede haber un parpadeo breve del botón de acceso al cargar; se acepta para no volver dinámicas las páginas con `cacheComponents`.
- **No:** proteger rutas ni redirigir desde el proxy. Todas las páginas siguen públicas.
- **Sí:** hacer la configuración del panel (desactivar "Confirm email") a mano, porque el MCP no la expone, y dejarla en el paso 1 del plan.

## Riesgos

| Riesgo                                                                                                                                     | Mitigación                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Confirm email" sigue activo en el panel y `signUp` no devuelve sesión                                                                     | El paso 1 lo desactiva y un criterio comprueba que crear la cuenta entra a `/`.                                                                            |
| El correo por defecto de Supabase tiene un límite bajo de envíos y, si se activa la confirmación, bloquea registros                        | Queda desactivada por ahora. Al activarla se configura un SMTP propio.                                                                                     |
| Sin RLS ni tablas, un cambio futuro expone datos con la clave publicable                                                                   | Esta spec no crea tablas. Las specs de datos deben activar RLS en cada tabla desde la migración.                                                           |
| El proxy corre en cada petición y puede ralentizar la navegación                                                                           | El `matcher` excluye estáticos e imágenes y solo usa `getClaims()`.                                                                                        |
| `cacheComponents` hace que leer `cookies()` en el servidor vuelva dinámica una página                                                      | Ninguna página usa el cliente de servidor todavía. El proxy solo renueva cookies. Las specs futuras envolverán esa lectura en `<Suspense>`.                |
| El primer render muestra al usuario como no conectado aunque tenga sesión                                                                  | Es el comportamiento actual con `localStorage`. Se acepta un parpadeo breve del botón de acceso.                                                           |
| Dependencias nuevas y regeneración de tipos con `next dev` abierto dejan el CSS de desarrollo desactualizado (ocurrió en las SPEC 01 a 03) | Detener `npm run dev` antes de instalar y reiniciarlo con `rm -rf .next` después. No ejecutar `npm run build` con el servidor abierto en la misma carpeta. |
| Quien clone el repo no sabe qué configurar                                                                                                 | `.env.example` lista las dos variables y se documenta dónde obtenerlas.                                                                                    |

## Qué **no** entra en este spec

- Tablas, migraciones, RLS y tipos generados.
- Perfiles de usuario.
- Puntajes, rankings y catálogo en la base de datos.
- Google, GitHub, Facebook y otros proveedores OAuth.
- Confirmación de correo y recuperación de contraseña.
- Invitado real (Anonymous Sign-ins).
- Realtime y edge functions.
- Protección de rutas.
- Tests automatizados.

Cada uno, si se hace, va en su propio spec.
