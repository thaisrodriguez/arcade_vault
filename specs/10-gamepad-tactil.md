# SPEC 10 — Gamepad táctil y pantalla de juego móvil

> **Status:** Implementado
> **Depends on:** SPEC 05, SPEC 07, SPEC 08, SPEC 09
> **Date:** 2026-12-30
> **Objective:** Hacer jugables todos los juegos en móviles y tablets táctiles, con el juego arriba y un gamepad común abajo que caben en la pantalla sin scroll.

## Por qué existe este spec

Los cuatro juegos solo se manejan con teclado (y ratón en Arkanoid), así que en un teléfono no se pueden jugar. Además, el nav, el HUD y los botones ocupan casi media pantalla antes del juego. La referencia es `referencias/idea-canvas-controls.png`.

El gamepad es **uno solo y vive en el reproductor**, no en cada juego. Emite los mismos eventos de teclado que los motores ya escuchan en `window`, así que ningún motor cambia y un juego nuevo solo declara qué tecla corresponde a cada control.

La disposición final difiere de la referencia por decisión de Thais: el movimiento va a la **izquierda**, con flechas o joystick a elección, y la acción a la **derecha**.

Esta spec también parte de las skins (`skins.ts`, `use-skin.ts`, `skin-select.tsx`), que no tienen spec numerada. Al escribirla están en la rama `03-agente-skin-designer` y no en `main`.

## Alcance

**Dentro:**

- Modo táctil del reproductor en `/games/[id]/jugar`, activo cuando el puntero principal es táctil: `@media (pointer: coarse)`. Incluye teléfonos y tablets, sin mirar el ancho.
- Componente `TouchGamepad`, igual en diseño, tamaño y ubicación en todos los juegos.
- Control de movimiento a la izquierda, en dos variantes: `FLECHAS` (por defecto) y `JOYSTICK`.
- Botón de acción a la derecha. En Arkanoid y Snake no se muestra y su hueco queda vacío.
- Barra compacta con puntuación, vidas, nivel y botón de pausa.
- Panel de pausa a pantalla completa con `REANUDAR`, skin, tipo de control, `FIN` y `SALIR`.
- Vertical: barra, juego y gamepad, de arriba abajo. Horizontal: movimiento a la izquierda, juego al centro y acción a la derecha, con la barra encima del juego.
- Nav y footer ocultos mientras se juega en modo táctil.
- Preferencia de control guardada en el dispositivo y común a todos los juegos.
- Modal `FIN DEL JUEGO` utilizable en pantallas bajas, con scroll interno si no cabe.
- Campo `touch` obligatorio en `GameMeta`, para que ningún juego nuevo se registre sin controles táctiles.

**Fuera de alcance (para specs futuras):**

- Arrastrar el dedo sobre el juego, swipe y cualquier gesto sobre el canvas.
- Mover, redimensionar o invertir los controles (modo zurdo).
- Vibración, sonido, mandos Bluetooth y API de pantalla completa.
- PWA e instalación en el dispositivo.
- Cambios de reglas, velocidad o balance para móvil.
- Cambios en `engine.ts`, `entities.ts`, `draw.ts`, `skins.ts` o `view.tsx` de los juegos.
- Rediseño móvil del resto de páginas.
- Cambios en el reproductor de escritorio.
- Tests automatizados.

## Modelo de datos

No hay cambios en Supabase. Lo nuevo es la configuración por juego y una preferencia en `localStorage`.

```ts
// app/_games/types.ts
export type TouchDirection = "up" | "down" | "left" | "right";

export type TouchControls = {
  /** Tecla (`event.code`) de cada dirección. Una dirección ausente se ve atenuada y no responde. */
  directions: Partial<Record<TouchDirection, string>>;
  /** Botón de la derecha. Sin `action` no se muestra. */
  action?: { code: string; label: string };
  /** Direcciones que repiten `keydown` mientras se mantienen pulsadas. */
  repeat?: TouchDirection[];
  /** Permite dos direcciones contiguas a la vez. */
  diagonals?: true;
};

// app/_games/registry.ts: GameMeta gana un campo obligatorio
touch: TouchControls;

// app/_lib/use-touch-control.ts, con el patrón de use-skin.ts
export type TouchControlId = "arrows" | "joystick"; // por defecto: "arrows"
// clave de localStorage: "av_touch_control"
```

Asignación por juego:

| `id`       | ←           | →            | ↑         | ↓           | Acción (derecha)    | `repeat`                | `diagonals` |
| ---------- | ----------- | ------------ | --------- | ----------- | ------------------- | ----------------------- | ----------- |
| `rocas`    | `ArrowLeft` | `ArrowRight` | `ArrowUp` | —           | `Space` · `DISPARO` | —                       | Sí          |
| `tetris`   | `ArrowLeft` | `ArrowRight` | `Space`   | `ArrowDown` | `ArrowUp` · `ROTAR` | `left`, `right`, `down` | No          |
| `arkanoid` | `ArrowLeft` | `ArrowRight` | —         | —           | —                   | —                       | No          |
| `snake`    | `ArrowLeft` | `ArrowRight` | `ArrowUp` | `ArrowDown` | —                   | —                       | No          |

En Tetris táctil el botón de acción rota y `↑` hace la caída. En teclado no cambia nada.

### Reglas de entrada

- Al pulsar se envía `new KeyboardEvent("keydown", { code, bubbles: true, cancelable: true })` a `window`. Al soltar, un `keyup` con el mismo `code`.
- Se usan Pointer Events con captura. Cada zona sigue su propio puntero, así que mover y disparar a la vez funciona.
- Las direcciones de `repeat` esperan 170 ms y después repiten cada 50 ms, con `repeat: true`. Las demás envían un solo `keydown` por pulsación.
- `FLECHAS` permite deslizar el dedo de una flecha a otra sin levantarlo: suelta la anterior y pulsa la nueva.
- Con `diagonals`, `FLECHAS` y `JOYSTICK` reconocen 8 sectores. Sin él, solo 4, por el eje dominante.
- `JOYSTICK` tiene una zona muerta del 30 % del radio. Dentro de ella no hay dirección pulsada.
- Sin `diagonals`, el sector de `↑` del joystick mide 60° y los laterales absorben el resto. Reduce las caídas accidentales en Tetris.
- La caída de Tetris se envía una vez por gesto. Para repetirla hay que soltar, volver a la zona muerta o cambiar de dirección.
- Todas las teclas pulsadas se sueltan con `pointerup`, `pointercancel`, `lostpointercapture`, pausa, fin de partida, pérdida de foco, página oculta, cambio de orientación, cambio de control y desmontaje.
- El gamepad no envía nada en pausa ni con el modal de fin abierto.

### Reglas de disposición

- La altura del modo táctil es `100dvh`, menos las zonas seguras (`env(safe-area-inset-*)`). `jugar/page.tsx` exporta `viewport` con `viewportFit: "cover"`.
- El juego conserva 4:3 y crece hasta el máximo que permitan el ancho y la altura libres.
- La barra mide 48 px de alto en vertical y 40 px en horizontal.
- El gamepad reserva al menos 152 px de alto en vertical, y cada columna lateral al menos 152 px de ancho en horizontal.
- Cada flecha mide al menos 48×48 px. La acción y el joystick miden al menos 72 px y 136 px de diámetro.
- En tablets los controles crecen con tope: flechas de 72 px, acción de 112 px y joystick de 200 px. Se colocan junto a los bordes, al alcance de los pulgares.
- El marco `.crt` pierde relleno en modo táctil. `.crt-bottom` y la línea de controles de teclado no se muestran.
- El tamaño mínimo soportado es de 320×480 px en vertical y 568×256 px en horizontal, medido como área visible del navegador.
- Girar el dispositivo solo cambia el CSS. La vista del juego no se desmonta y la partida sigue.

### Convenciones

- `TouchGamepad` se renderiza siempre y el CSS decide si se ve, para no provocar diferencias de hidratación.
- El reproductor marca `<html data-playing>` en un efecto y lo quita en su limpieza. No se usa `:has(.av-player)`: con `cacheComponents`, Next conserva ocultas las rutas anteriores y el nav desaparecería en otras páginas.
- El gamepad usa `touch-action: none` y `user-select: none`, y anula el menú contextual. El canvas usa `pointer-events: none` en modo táctil para que un toque no mueva la paleta de Arkanoid.
- Los botones del gamepad son `<button>` con `aria-label` en español y no retienen el foco.

## Plan de implementación

1. Agregar `TouchDirection` y `TouchControls` a `types.ts`, y el campo `touch` de los cuatro juegos en `registry.ts`. Prueba: `npx tsc --noEmit` sin errores y los juegos funcionan igual.
2. Crear `app/_lib/use-touch-control.ts` con el patrón de `use-skin.ts`. Prueba: `tsc` y `eslint` sin errores.
3. Crear `app/_lib/use-virtual-keys.ts`: pulsar, soltar, repetir y soltar todo. Prueba: `tsc` y `eslint` sin errores.
4. Crear `app/_components/touch-gamepad.tsx` con el botón de acción y las `FLECHAS`, diseñados con `/frontend-design`, y montarlo en `game-player.tsx`. Prueba: con emulación táctil se juega a los cuatro juegos y en escritorio no aparece.
5. Agregar la variante `JOYSTICK` al gamepad. Prueba: con `av_touch_control = "joystick"` en `localStorage`, los cuatro juegos responden.
6. Agregar en `globals.css` y `game-player.tsx` la barra compacta, `data-playing` y la disposición vertical, y exportar `viewport` en `jugar/page.tsx`. Prueba: a 320×480 y 390×664 todo cabe sin scroll.
7. Crear `app/_components/touch-pause-panel.tsx` con reanudar, skin, tipo de control, `FIN` y `SALIR`. Prueba: cambiar cada opción y reanudar la misma partida.
8. Agregar la disposición horizontal y el ajuste del modal de fin. Prueba: girar a mitad de partida y guardar un puntaje como invitado a 568×256.
9. Ajustar los tamaños en tablet. Prueba: 768×1024 y 1024×768.
10. Actualizar `CLAUDE.md` (convención de juegos nuevos) y `.claude/skills/add-game/` para que cada juego nuevo defina `touch`. Prueba: ambos textos nombran el campo.

## Criterios de aceptación

**General**

- [ ] `npm run build`, `npx eslint app` y `npx tsc --noEmit` terminan sin errores.
- [ ] En escritorio con ratón no aparecen el gamepad, la barra compacta ni el panel de pausa táctil, aunque la ventana mida 375 px de ancho.
- [ ] En escritorio, el teclado, el HUD y la pausa funcionan igual que antes.
- [ ] No cambia ningún archivo dentro de las carpetas `app/_games/<juego>/`.

**Disposición**

- [ ] En vertical, el juego queda arriba y el gamepad abajo en los cuatro juegos, con la misma posición y tamaño.
- [ ] En horizontal, el juego queda al centro, el movimiento a la izquierda y la acción a la derecha.
- [ ] No hay scroll vertical ni horizontal al jugar a 320×480, 360×640, 390×664, 430×740, 768×1024, 568×256, 844×340 y 1024×768.
- [ ] En esos tamaños el gamepad no tapa el juego y el canvas se ve completo en 4:3.
- [ ] En un teléfono con muesca, ningún control queda debajo de ella ni de la barra de gestos.
- [ ] El nav y el footer no se ven al jugar en modo táctil y reaparecen al salir a cualquier otra página.
- [ ] Girar el dispositivo a mitad de partida conserva el puntaje, las vidas y el nivel.

**Controles**

- [ ] En Asteroides se puede rotar, propulsar y disparar al mismo tiempo.
- [ ] En Tetris el botón de acción rota una vez por toque y `↑` hace una sola caída por gesto.
- [ ] En Tetris, mantener `←`, `→` o `↓` repite el movimiento.
- [ ] En Arkanoid `←` y `→` mueven la paleta mientras se mantienen, y tocar el canvas no la mueve.
- [ ] En Snake cualquier dirección válida inicia la partida y los giros responden.
- [ ] Arkanoid y Snake no muestran el botón de acción y el control de movimiento no cambia de lugar.
- [ ] Las direcciones sin uso se ven atenuadas en Asteroides (`↓`) y Arkanoid (`↑` y `↓`).
- [ ] Los cuatro juegos se pueden jugar con `FLECHAS` y con `JOYSTICK`.
- [ ] Al pausar, girar o cambiar de aplicación con un control pulsado, ninguna tecla queda activa.
- [ ] Mantener pulsado un control no hace zoom, no selecciona texto y no abre el menú contextual.

**Pausa y fin**

- [ ] La barra muestra puntuación, vidas, nivel y pausa.
- [ ] El panel de pausa permite reanudar, cambiar skin, cambiar control, terminar y salir.
- [ ] La primera vez el control es `FLECHAS`. La elección se mantiene al recargar y al cambiar de juego.
- [ ] Cambiar skin o control en pausa no reinicia la partida.
- [ ] `FIN` abre el modal con el puntaje actual.
- [ ] Un invitado puede escribir su nombre y guardar su puntaje con el teclado del móvil abierto, en vertical y en horizontal.

**Dispositivos reales**

- [ ] Se juega una partida de cada juego en un Android con Chrome, en vertical y en horizontal.
- [ ] Se juega una partida de cada juego en un iPhone con Safari, en vertical y en horizontal.

## Decisiones

- **Sí:** movimiento a la izquierda y acción a la derecha, como en un mando clásico. La primera versión iba al revés, y se invirtió tras probarla en un teléfono real.
- **Sí:** elegir entre flechas y joystick, en el panel de pausa y con flechas por defecto, que son más precisas en Tetris y Snake.
- **No:** los cuatro botones derechos de la referencia. Los juegos usan una sola acción.
- **Sí:** ocultar la acción en Arkanoid y Snake. El hueco se conserva para que el movimiento no cambie de lugar.
- **Sí:** en Tetris táctil, el botón de acción rota y `↑` hace la caída.
- **No:** arrastrar el dedo en Arkanoid. Todos los juegos se controlan igual.
- **Sí:** barra compacta, con skin, `FIN` y `SALIR` en el panel de pausa. Da más espacio al juego.
- **Sí:** disposición horizontal propia. Se descartó pedir al jugador que gire el teléfono.
- **Sí:** detectar con `pointer: coarse`. Se descartó añadir `hover: none` porque algunos Android informan que admiten hover, y se descartó el ancho porque excluye tablets.
- **Sí:** eventos de teclado sintéticos. Se descartó ampliar `GameInstance` con un método de entrada porque obligaría a tocar los cuatro motores.
- **Sí:** `touch` obligatorio en `GameMeta`. TypeScript avisa si a un juego nuevo le faltan los controles.
- **Sí:** girar no pausa la partida. Solo se sueltan las teclas.
- **Sí:** `allowedDevOrigins: ["192.168.*.*"]` en `next.config.ts`. Añadido durante la implementación: sin él, `next dev` bloquea el JavaScript al abrir la página desde un móvil por la red local y el juego no arranca. No afecta a producción.
- **Sí:** `interactiveWidget: "resizes-content"` en el `viewport` de `jugar/page.tsx`. Añadido durante la implementación: en Android la página se encoge con el teclado abierto y se llega a `GUARDAR PUNTUACIÓN`.

## Riesgos

| Riesgo                                                              | Mitigación                                                                                      |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| En Tetris con joystick, un desvío hacia arriba provoca una caída    | Sector de `↑` de 60°, zona muerta y una caída por gesto. Las flechas son el control por defecto |
| Una tecla queda pulsada si se pierde el `pointerup`                 | Se sueltan todas en cada evento listado en «Reglas de entrada»                                  |
| La barra del navegador móvil cambia la altura visible               | `100dvh` y tamaños mínimos que caben con la barra visible                                       |
| El gesto «atrás» del sistema compite con controles pegados al borde | Separación mínima de 16 px respecto al borde, más la zona segura                                |
| Un portátil con pantalla táctil y ratón no muestra el gamepad       | Es el comportamiento elegido: su puntero principal es el ratón y tiene teclado                  |
| Una tablet con ratón conectado puede dejar de mostrar el gamepad    | Se acepta. Al desconectar el ratón, el CSS lo vuelve a mostrar sin recargar                     |
| `SIGUIENTE` de Tetris se lee mal con el juego pequeño               | Revisión visual a 320×480 y 568×256. El ajuste, si hace falta, va en `globals.css`              |
| La rama de implementación sale de `main` sin las skins              | Integrar antes `03-agente-skin-designer` en `main` o partir de esa rama                         |

## Qué **no** entra en este spec

- Gestos sobre el canvas ni arrastre en Arkanoid.
- Personalizar posición o tamaño de los controles y modo zurdo.
- Vibración, sonido, mandos físicos, pantalla completa y PWA.
- Cambios en los motores o en las reglas de los juegos.
- Cambios en el escritorio o en otras páginas.

Cada uno, si se hace, va en su propio spec.
