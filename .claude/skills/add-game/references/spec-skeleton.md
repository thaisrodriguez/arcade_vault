# Esqueleto de spec para un juego

Apoyo específico de juegos. **El formato lo define `/spec`** (`.agents/skills/spec/SKILL.md` y `template.md`); si esto los contradice, mandan ellos. Modelos de estilo: `specs/05-juego-asteroides.md` y `specs/06-leaderboard-y-tabla-de-juegos.md`.

Los textos entre `<…>` se rellenan con las respuestas de la Fase 2. No copies literalmente: adapta.

## Encabezado

```markdown
# SPEC NN — Juego <Nombre> (<ID en mayúsculas>)

> **Status:** Borrador
> **Depends on:** SPEC 01, SPEC 04, SPEC 05, SPEC 06<, SPEC … de juegos previos>
> **Date:** <fecha de la sesión>
> **Objective:** Portar <origen> a un módulo TypeScript y jugarlo en `/games/<id>/jugar`, con HUD, pausa, fin de partida, guardado de puntaje y ficha en el catálogo, sin cambiar los otros juegos.
```

Si es un juego nuevo sin referencia, el objetivo dice «Implementar <juego> …» en lugar de «Portar».

## Secciones

1. **Por qué existe** — qué patrón sigue (SPEC 05/06) y qué tiene de distinto este juego (sin vidas, assets, otro tamaño de canvas…).
2. **Alcance**
   - _Dentro:_ motor en `app/_games/<carpeta>/`, API `create<Juego>(canvas, callbacks)`, vista, línea en `PLAYABLE_GAMES`, entrada en `GAME_META` con `touch`, HUD alimentado por el juego, controles, cover `.cover-<id>`, migración con el `insert` en `games`, textos del catálogo.
   - _Fuera:_ los demás juegos, gestos o controles táctiles propios, sonido (salvo decisión), cambios de balance, tests, cambios en `referencias/`, Supabase fuera del `insert` en `games`.
3. **Modelo de datos** — firma del motor, qué reportan `onStats` y `onGameOver`, fila exacta de `games`, convenciones (estado en el cierre, listeners, `preventDefault`, resolución interna) y el valor de `touch`: tecla de cada dirección, acción con su texto, `repeat` y `diagonals`. Si se amplía `GameStats`, mostrar el tipo nuevo.
4. **Plan de implementación** — pasos numerados, cada uno con «Prueba»:
   1. Tipos y entidades portadas (`tsc` y `eslint` limpios). Si se amplía `GameStats`, va aquí.
   2. `engine.ts`: estado, reglas, teclado, bucle, `pause/resume/end/destroy`, callbacks.
   3. `view.tsx` + línea en `registry.ts` y entrada en `GAME_META` (con `touch`) + reglas CSS del canvas.
   4. Integración en `game-player.tsx`: HUD del juego, línea de controles (sin fijarla a un `id`), sin cambiar el comportamiento de los otros juegos.
   5. Migración `…_add_<id>_game.sql` aplicada con el MCP, cover `.cover-<id>`, `get_advisors`.
   6. Verificación en el navegador de los criterios, incluido 375 px, y limpieza.
5. **Criterios de aceptación** — checklist booleano (ver base abajo).
6. **Decisiones** — «Sí/No» con una justificación breve, incluidas las respuestas de la Fase 2 y las descartadas.
7. **Riesgos** — tabla riesgo / mitigación (Strict Mode, foco en botones, `dt`, caché de `getGames`, CSS de desarrollo desactualizado, y los propios del juego).
8. **Qué no entra** — repite el «fuera» de Alcance.

## Criterios de aceptación base (parametrizar por juego)

- [ ] `npm run build` termina sin errores y lista `/`, `/games`, `/games/[id]`, `/games/[id]/jugar`, `/about`, `/auth` y `/salon`.
- [ ] `npx eslint app` sin errores ni avisos, y `npx tsc --noEmit` sin errores.
- [ ] `/games/<id>/jugar` muestra el canvas con el estado inicial del juego y ningún HUD ni GAME OVER dibujado en el canvas.
- [ ] La partida empieza con el HUD de la plataforma correcto (`Puntuación` 0 y los demás campos del juego).
- [ ] Las teclas del juego funcionan y no hacen scroll en la página.
- [ ] **Reglas de puntos del juego** (una línea por regla, con el número exacto del original).
- [ ] **Mecánicas propias** del juego (una línea por mecánica verificable).
- [ ] `PAUSA` congela el juego (dos capturas con 2 s de diferencia son idénticas) y `REANUDAR` continúa sin salto.
- [ ] Pulsar `Espacio` justo después de `PAUSA` no activa el botón ni actúa en el juego.
- [ ] Terminar la partida (por derrota o `FIN`) abre `FIN DEL JUEGO` con el puntaje que mostraba el HUD, y el juego deja de responder al teclado.
- [ ] Escribir un nombre con espacios en el modal no mueve nada en el juego.
- [ ] `GUARDAR PUNTUACIÓN` crea una fila en `scores` con `game_id = '<id>'` y el puntaje real (con cuenta y como invitado).
- [ ] `JUGAR DE NUEVO` empieza una partida limpia; `SALIR` vuelve a `/games/<id>` y al regresar la partida empieza de cero.
- [ ] Al salir del reproductor no quedan listeners ni frame pendiente, y la consola no muestra errores.
- [ ] Con React Strict Mode en desarrollo hay un solo juego corriendo.
- [ ] El juego aparece en `/games` y en la Home, la ficha `/games/<id>` carga con `Partidas` y `Mejor global`, y `/salon` muestra su pestaña con el estado vacío «SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA» antes de la primera partida.
- [ ] Tras guardar una partida, aparece en el top de la ficha, en `/salon` y en TOP y ACTIVIDAD de la Home.
- [ ] Los demás juegos registrados siguen funcionando igual.
- [ ] En un dispositivo táctil, el juego se controla por completo con el gamepad, con `FLECHAS` y con `JOYSTICK`, en vertical y en horizontal.
- [ ] Las direcciones sin uso se ven atenuadas y el botón de acción solo aparece si el juego lo define.
- [ ] Con 375 px de ancho el canvas cabe en el marco, mantiene la proporción y no hay scroll horizontal.
- [ ] `git status` no muestra cambios dentro de `referencias/`.
- [ ] `nav.tsx`, `hall-of-fame.tsx`, `session.ts` y `app/games/[id]/jugar/page.tsx` no tienen cambios en el diff (salvo que la spec lo justifique).
