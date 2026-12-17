# SPEC 03 — Acerca de y Contacto con envío por correo

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-17
> **Objective:** Implementar la página Acerca de y Contacto de `referencias/home-about/` en `/about`, con un formulario que envía el mensaje por correo mediante Resend.

## Por qué existe este spec

La SPEC 01 dejó fuera todo el backend y la SPEC 02 fue solo visual. Esta es la primera spec que ejecuta código en el servidor (una Server Action) y la primera que usa un servicio externo y un secreto (la API key de Resend). En la referencia el formulario no envía nada: solo muestra una terminal de éxito. Aquí sí envía el correo, pero sigue sin guardar mensajes en ninguna base de datos ni en el navegador.

## Alcance

**Dentro:**

- Ruta `/about` con dos bloques de `referencias/home-about/about.jsx`: "ACERCA DE ARCADE VAULT" (misión y 3 destacados) y "CONTÁCTANOS" (texto, 3 avisos y formulario), separados por el banner de píxeles.
- Formulario con tres campos (nombre, correo electrónico y mensaje) y un campo trampa oculto.
- Server Action `sendContactMessage` en `app/about/actions.ts` que valida los datos y envía el correo con Resend.
- Estados del formulario: normal, enviado (terminal "MENSAJE RECIBIDO") y error (terminal "NO SE PUDO ENVIAR" con reintento).
- Enlace "Acerca de" en la barra y en el panel móvil, como anticipó la SPEC 02.
- Reglas CSS del about y del contacto, agregadas al final de `app/globals.css`, más el estilo mínimo del estado de error.
- `useReveal` extraído a `app/_lib/use-reveal.ts` y usado por Home y About.
- Dependencia `resend`, variables `RESEND_API_KEY` y `CONTACT_TO_EMAIL` en `.env.local`, y un `.env.example` sin valores.
- Textos de la referencia tal cual, incluidos los avisos "RESPUESTA EN 24-48H" y "SIN SPAM, JAMÁS", como maqueta.

**Fuera de alcance (para specs futuros):**

- Dominio propio y remitente verificado en Resend.
- Límite de envíos por IP (necesita almacenamiento) y CAPTCHA.
- Guardar los mensajes en base de datos o en `localStorage`.
- Correo de confirmación a quien escribe, adjuntos y plantilla HTML del correo.
- Mensajes de error por campo: la validación del cliente es solo el temblor de la referencia.
- Rellenar el nombre con el usuario de la sesión.
- Tests automatizados e internacionalización.

## Modelo de datos

Esta spec no persiste nada. El estado del formulario y los límites viven en `app/about/actions.ts`:

```ts
export type ContactState = {
  status: "idle" | "sent" | "error";
  name?: string; // solo en "sent": nombre ya recortado, para saludar en la terminal
};

export const CONTACT_LIMITS = { name: 80, email: 120, message: 2000 } as const;
```

Campos del `FormData`: `name`, `email`, `message` y `website` (campo trampa: si llega con texto, el correo se descarta en silencio y el estado es `sent`).

Variables de entorno, solo del servidor y sin prefijo `NEXT_PUBLIC_`:

```text
RESEND_API_KEY=      # clave de la cuenta de Resend
CONTACT_TO_EMAIL=    # correo de la cuenta de Resend, destino de los mensajes
```

Convenciones:

- Remitente fijo en el código: `Arcade Vault <onboarding@resend.dev>`.
- Asunto del correo: `Arcade Vault · Mensaje de {nombre}`, en texto plano, con `replyTo` igual al correo de la persona.
- El nombre se muestra en mayúsculas en la terminal de éxito, como en la referencia.
- Si falta una variable de entorno o Resend responde con error, el estado es `error`. La pantalla no muestra detalles técnicos y el servidor no registra los datos de la persona ni la clave.

## Plan de implementación

1. Extraer `useReveal` de `app/_components/home.tsx` a `app/_lib/use-reveal.ts` y hacer que Home lo importe. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores, y en `/` las secciones siguen apareciendo al hacer scroll.
2. Instalar `resend` con `npm install resend`, crear `.env.example` con las dos variables vacías y agregar `!.env.example` a `.gitignore`. Prueba: `npm ls resend` lo lista, `git status` muestra `.env.example` como archivo nuevo y un `.env.local` de prueba no aparece.
3. Agregar al final de `app/globals.css` las reglas del about y del contacto de `referencias/home-about/styles.css` (sección "ABOUT PAGE", líneas 1071 a 1147) y el estilo mínimo del estado de error. Dejar fuera el gamepad y el resto. Prueba: el CSS compila sin errores y las páginas existentes se ven igual.
4. Crear `app/about/actions.ts` con `ContactState`, `CONTACT_LIMITS` y la Server Action `sendContactMessage`: validar y recortar los campos, descartar el envío si el campo trampa viene lleno, y enviar con Resend. Prueba: `npx tsc --noEmit` y `npx eslint app` sin errores.
5. Crear `app/_components/about.tsx` con el bloque "ACERCA DE" (misión, 3 destacados con `HighlightIcon` y banner de píxeles) y `app/about/page.tsx` con el título "Acerca de · Arcade Vault". Prueba: `/about` muestra el título, los 3 destacados y el banner.
6. Agregar a `about.tsx` el bloque "CONTÁCTANOS": texto, 3 avisos y el formulario con `useActionState`, el temblor con campos vacíos, la terminal de éxito y la de error con reintento. Prueba: con campos vacíos el formulario tiembla, y con datos válidos y la clave configurada llega el correo.
7. Agregar el enlace "Acerca de" a la barra y al panel móvil de `app/_components/nav.tsx`, activo en `/about*`. Prueba: la barra muestra cuatro enlaces y solo "Acerca de" está activo en `/about`.

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y lista `/about` además de `/`, `/games`, `/games/[id]`, `/games/[id]/jugar`, `/auth` y `/salon`.
- [ ] `npx eslint app` no reporta errores ni avisos.
- [ ] `/about` responde 200 y su título de pestaña es "Acerca de · Arcade Vault".
- [ ] La barra muestra Inicio, Biblioteca, Salón de la Fama y Acerca de, y en `/about` solo "Acerca de" está activo.
- [ ] El panel móvil lista Inicio, Biblioteca, Salón de la Fama, Acerca de e Iniciar Sesión.
- [ ] `/about` muestra el título "ACERCA DE ARCADE VAULT", el texto de la misión y los 3 destacados: "HECHO CON ❤️ PARA JUGADORES", "JUEGOS EN HTML — CORREN EN CUALQUIER NAVEGADOR" y "PROYECTO EN CONSTANTE CRECIMIENTO".
- [ ] El banner de píxeles lleva `aria-hidden="true"` y 24 cuadros.
- [ ] La sección de contacto muestra "CONTÁCTANOS", los avisos "RESPUESTA EN 24-48H", "SUGERENCIAS BIENVENIDAS" y "SIN SPAM, JAMÁS", y los campos NOMBRE, CORREO ELECTRÓNICO y MENSAJE.
- [ ] El campo trampa no se ve ni recibe el foco con el teclado.
- [ ] Pulsar `▶  ENVIAR MENSAJE` con algún campo vacío hace temblar el formulario y no envía ningún correo.
- [ ] Con las variables bien configuradas, enviar datos válidos muestra la terminal con "MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, " seguido del nombre en mayúsculas.
- [ ] Ese envío entrega un correo en `CONTACT_TO_EMAIL`, desde `onboarding@resend.dev`, con el asunto `Arcade Vault · Mensaje de {nombre}`, el nombre, el correo y el mensaje en el cuerpo, y con `Reply-To` igual al correo escrito.
- [ ] `ENVIAR OTRO MENSAJE` vuelve al formulario con los tres campos vacíos.
- [ ] Sin `RESEND_API_KEY` o con una clave inválida, el envío muestra la terminal con "NO SE PUDO ENVIAR" y un botón `REINTENTAR`, y no aparece ningún detalle técnico ni la clave.
- [ ] Tras un error, el formulario conserva el nombre, el correo y el mensaje escritos.
- [ ] Con el campo trampa lleno se ve la terminal de éxito pero no llega ningún correo.
- [ ] El servidor rechaza un mensaje de 2001 caracteres, un nombre de 81 o un correo de 121, aunque se quite el `maxLength` desde las herramientas del navegador: no envía correo y muestra el estado de error.
- [ ] El valor de `RESEND_API_KEY` no aparece en el HTML de `/about` ni en ningún archivo de `.next/static`.
- [ ] `git status` no muestra `.env.local`, y `.env.example` queda registrado con `RESEND_API_KEY=` y `CONTACT_TO_EMAIL=` sin valores.
- [ ] `package.json` incluye `resend` en las dependencias.
- [ ] `home.tsx` ya no define `useReveal` y lo importa de `app/_lib/use-reveal.ts`.
- [ ] En `/` y en `/about`, las secciones con `.reveal` reciben la clase `in` al hacer scroll.
- [ ] Con un ancho de 375 px no hay scroll horizontal en `/about`, los destacados van en 1 columna y el contacto en 1 columna.
- [ ] `app/globals.css` contiene reglas `.about` y `.contact`, y no contiene reglas del gamepad (`.gp`).

## Decisiones

- **Sí:** ruta `/about`. Es coherente con `/games` y con la decisión de la SPEC 02 de usar rutas en inglés para lo nuevo. `/salon` y `/auth` no cambian.
- **No:** `/acerca-de`. Mezclaría estilos de ruta.
- **Sí:** Resend para el envío, por decisión del proyecto.
- **No:** `mailto:` y SMTP propio. Ya se eligió Resend.
- **Sí:** Server Action con `useActionState` y `<form action>`. Es el patrón de la guía de formularios de Next 16 y no necesita un endpoint aparte.
- **No:** Route Handler (`app/api/contact/route.ts`). Añadiría un archivo y una llamada `fetch` sin ventaja para un solo formulario.
- **Sí:** remitente `onboarding@resend.dev` y destino `CONTACT_TO_EMAIL` igual al correo de la cuenta de Resend. Es lo que permite el remitente de prueba y no exige dominio.
- **No:** dominio propio ni remitente verificado. Va en un spec posterior.
- **Sí:** secretos y destinatario solo en `.env.local`, sin `NEXT_PUBLIC_`, así no llegan al navegador y la dirección no entra en el código ni en esta spec.
- **Sí:** `.env.example` sin valores con la excepción `!.env.example` en `.gitignore`. Quien clone el repo sabe qué configurar.
- **Sí:** campo trampa y límites de longitud (nombre 80, correo 120, mensaje 2000), validados también en el servidor. Frenan el abuso sin servicios extra.
- **No:** límite de envíos por IP y CAPTCHA. Necesitan almacenamiento o un tercero y merecen su propia spec.
- **Sí:** validación del cliente como la referencia (solo el temblor y la validación nativa de `type="email"`). El servidor valida de nuevo.
- **No:** mensajes de error por campo. No están en la referencia.
- **Sí:** estado de error en la terminal con reintento. La referencia no lo tiene, pero sin él, un fallo del envío sería indistinguible de un campo vacío.
- **Sí:** correo en texto plano con `replyTo` igual al correo de la persona, para poder responderle directamente.
- **No:** Zod u otra librería de validación. Son tres campos y no justifican otra dependencia.
- **Sí:** extraer `useReveal` a `app/_lib/use-reveal.ts`. Evita duplicar el código de Home. Toca `home.tsx` de la SPEC 02.
- **Sí:** copiar los textos de la referencia como maqueta, incluidos los avisos de plazos y de spam. No son compromisos reales.
- **Sí:** agregar a `globals.css` solo las reglas del about y del contacto, como en la SPEC 02.
- **No:** guardar mensajes en `localStorage` ni en base de datos. Sin backend de datos no tendría quien los lea.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El remitente de prueba de Resend solo entrega al correo de la cuenta; con otro destino, Resend rechaza el envío | `CONTACT_TO_EMAIL` debe ser el correo de la cuenta. `.env.example` lo indica en un comentario. El rechazo se ve como estado de error. |
| La API key se filtra al repositorio o al navegador | `.env*` está en `.gitignore`, la variable no lleva `NEXT_PUBLIC_` y un criterio busca el valor en `.next/static`. Si se filtra, se rota la clave desde el panel de Resend. |
| Abuso del formulario (spam de correos) sin límite por IP | Campo trampa y límites de longitud. La cuota del plan gratuito de Resend acota el daño. El límite por IP queda para otra spec. |
| El envío real no se puede probar sin clave | Se verifica en local con una clave real en `.env.local`. El build no la necesita, porque la acción lee `process.env` al ejecutarse. |
| React vacía los campos controlados tras la acción y se pierde lo escrito cuando falla el envío | Si ocurre, devolver los valores en el estado de la acción y usarlos como `defaultValue`. Un criterio lo comprueba. |
| `npm install resend` o la regeneración de tipos con `next dev` abierto deja el CSS de desarrollo desactualizado (ya ocurrió en la SPEC 01 y 02) | Detener `npm run dev` antes de instalar y reiniciarlo con `rm -rf .next` después. No ejecutar `npm run build` en esa misma carpeta con el servidor abierto. |
| Los datos de quien escribe (nombre, correo, mensaje) viajan a un tercero, Resend | Es el propósito del formulario. No se guardan en la aplicación y el servidor no los registra. |
| Los avisos "RESPUESTA EN 24-48H" y "SIN SPAM, JAMÁS" se tomen por compromisos reales | Son texto de la referencia. Se revisan antes de publicar el sitio. |

## Qué **no** entra en este spec

- Dominio propio y remitente verificado en Resend.
- Límite de envíos por IP y CAPTCHA.
- Guardar mensajes en base de datos o en `localStorage`.
- Correo de confirmación, adjuntos y plantilla HTML del correo.
- Mensajes de error por campo.
- Tests automatizados e internacionalización.

Cada uno, si se hace, va en su propio spec.
