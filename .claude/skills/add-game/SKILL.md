---
name: add-game
description: Genera la spec para agregar un juego a Arcade Vault (portado desde referencias/started-games/ o escrito desde cero) con su motor, registro, catálogo en Supabase y leaderboard. Solo escribe la spec, no código.
disable-model-invocation: true
argument-hint: <carpeta de referencias/started-games (ej. 03-tetris) o nombre del juego>
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*)
---

# /add-game — Diseñador de specs de juegos

## Contexto de sesión

Fecha de hoy (úsala en el encabezado de la spec, nunca inventes una):
!`date +%F`

Specs existentes:
!`ls specs/ 2>/dev/null || echo "No existe la carpeta specs/"`

Juegos disponibles en referencias:
!`ls referencias/started-games/ 2>/dev/null || echo "No existe referencias/started-games/"`

Juegos ya integrados en la plataforma:
!`ls app/_games/ 2>/dev/null`

---

## Qué hace esta skill

Produce **una spec** (`specs/NN-<slug>.md`, en estado Borrador) para sumar **un juego** a la plataforma, con motor jugable, registro, ficha en el catálogo y leaderboard.

**No escribe código, migraciones ni toca `app/`, `supabase/` o `referencias/`.** La implementación la hace `/spec-impl NN-slug` cuando la spec esté aprobada.

El formato de la spec **no es propio de esta skill**: lo define `/spec` (`.agents/skills/spec/SKILL.md` y `template.md`). Esta skill solo aporta el conocimiento de cómo se integra un juego, que se decidió en las SPEC 05 (primer juego, ROCAS) y 06 (leaderboard y tabla `games`).

Responde en español.

---

## Fase 1 — Entender el contexto

1. Lee `CLAUDE.md` y `AGENTS.md`. Next.js aquí tiene cambios incompatibles: si la spec va a tocar rutas, caché o `cacheComponents`, anótalo para que el paso de implementación lea la guía en `node_modules/next/dist/docs/`.
2. Lee `specs/05-juego-asteroides.md` y `specs/06-leaderboard-y-tabla-de-juegos.md`: son los **ejemplos de referencia** de una spec hecha con `/spec` para este tema (estructura, nivel de detalle, estilo de Decisiones y Riesgos). Si existen specs posteriores de otros juegos, lee también la más reciente.
3. Lee `references/platform-contract.md` y **verifica que siga vigente** contra el código real: `app/_games/types.ts`, `app/_games/registry.ts`, `app/_components/game-player.tsx` y la última migración en `supabase/migrations/`. Si algo difiere, manda el código y avisa de la diferencia.
4. Detecta el origen del juego a partir de `$ARGUMENTS`:
   - Coincide con una carpeta de `referencias/started-games/` → **portar**. Lee su `CLAUDE.md`, `README.md`, `game.js` y, si existen, `levels.js`, `style.css`, `index.html` y `assets/`. Usa `references/porting-checklist.md`.
   - No coincide → **juego nuevo sin referencia**: el motor se escribe desde cero con el mismo contrato `GameInstance`. La spec debe describir las reglas, entidades y constantes de forma explícita.
5. Si `$ARGUMENTS` viene vacío, pide una descripción del juego en **una sola frase**. Si se piden varios juegos, propón una spec por juego.
6. Ignora cualquier `specs/`, `.agents/` o `CLAUDE.md` que viva dentro de la carpeta de referencia: la spec nueva va en el `specs/` de este repositorio.

## Fase 2 — Aclarar con preguntas (no se salta)

Haz preguntas en bloques de 3 a 5 con `AskUserQuestion`, con tu recomendación primero y etiquetada. No asumas lo que no se confirmó. Cubre siempre:

1. **Catálogo:** `id` (slug en minúscula; se vuelve ruta `/games/<id>` y clave foránea de `scores`), `title`, `short`, `long`, categoría (`ARCADE`, `PUZZLE`, `SHOOTER`, `VERSUS`), color de acento, `sort_order` (es único) y cómo se ve el cover `.cover-<id>`.
2. **HUD:** qué se muestra de `Puntuación`, `Vidas` y `Nivel`. Si el juego no tiene vidas o tiene otra métrica (líneas, combo), decidir si se amplía `GameStats` (con campos opcionales) o el juego se mapea a lo existente. Es el hueco principal del contrato actual.
3. **Reglas:** portar sin cambios de balance (por defecto, como en la SPEC 05) o qué cambia y por qué.
4. **Controles** y la línea de ayuda bajo el marco. Hoy está fija para `rocas` en `game-player.tsx`: decidir si se mueve a datos del registro. Pregunta también por los **controles táctiles** (campo `touch` de `GAME_META`, SPEC 10): qué tecla envía cada dirección, qué hace el botón de acción y con qué texto (7 letras como máximo), qué direcciones repiten al mantenerlas y si hay diagonales. El gamepad tiene 4 direcciones y **un solo botón**: si el juego necesita más acciones, decide cómo se juega en móvil antes de escribir la spec.
5. **Assets y audio:** dentro o fuera de alcance (la SPEC 05 dejó el sonido fuera). Si entran, van a `public/`.
6. **Canvas:** resolución interna, y cómo cabe en el marco CRT 4:3 y a 375 px de ancho. Si el juego necesita paneles extra (por ejemplo «siguiente pieza»), decidir dónde viven.
7. **Riesgos propios del juego:** Strict Mode, `preventDefault` de teclas, foco en botones, tope de `dt`, física dependiente de la tasa de frames.
8. **Fuera de alcance:** gestos sobre el canvas o controles táctiles propios del juego (usa el gamepad común), tests, cambios de balance, otros juegos.

Si una respuesta abre otra caja (por ejemplo «y también multijugador»), señálalo y propón su propia spec.

**Cuándo parar:** cuando puedas responder sin suponer (a) qué archivos aparecen o cambian, (b) cuál es el primer y el último paso ejecutable, (c) cómo se verifica que está terminado.

## Fase 3 — Escribir la spec

**Antes de crear el archivo, lee `.agents/skills/spec/SKILL.md` y `.agents/skills/spec/template.md`** y sigue sus reglas de redacción y guardado (encabezado con una sola frase de objetivo, alcance con «fuera» explícito, plan en pasos con «Prueba», criterios booleanos, decisiones con justificación, riesgos, estado por defecto, dependencias reales). Si algo de esta skill contradice a `/spec` o a su template, manda `/spec`.

Redacta con `references/spec-skeleton.md` como apoyo y las SPEC 05 y 06 como modelo de estilo.

- Con toda la información: escribe la spec completa, sin pedir confirmación por sección.
- Si falta información: ve sección por sección y confirma cada una.
- Los pasos del plan deben dejar el sistema funcional y coincidir con el alcance.
- Los criterios de aceptación deben ser verificables, no aspiracionales.

## Fase 4 — Guardar

1. Número: el mayor de `specs/` más uno, con dos dígitos. Slug en kebab-case derivado del objetivo (por ejemplo `juego-tetris`).
2. Estado `Borrador` (la palabra equivalente que usan las specs vigentes) y la fecha del contexto de sesión.
3. Dependencias en el encabezado: comprueba que cada spec citada existe en `specs/` (como mínimo SPEC 01, 04, 05 y 06). No escribas referencias a specs inexistentes.
4. Escribe el archivo directamente, sin pedir permiso. Solo pregunta si el archivo ya existe. `specs/.spec-config.yml` ya existe: no lo toques.
5. Confirma al usuario: la ruta creada, que está en `Borrador` y debe pasar a `Aprobado` tras releerla, y que el siguiente paso es `/spec-impl NN-slug`.
6. **Detente ahí.** No propongas implementar ni escribas código.

---

## Reglas duras

- Nunca escribir código, SQL ni archivos fuera de `specs/` durante esta skill.
- Nunca proponer implementar la spec después de guardarla.
- Un juego por spec.
- No reabrir decisiones cerradas de las SPEC 05 y 06: sin cambios de balance por defecto, motor con `create/destroy`, HUD de la plataforma como única fuente de puntaje, guardado vía `saveScore`, `PLAYABLE_GAMES` como fuente de qué juego tiene motor.
- Toda spec define el campo `touch` del juego: es obligatorio en `GameMeta` y sin él no compila (SPEC 10).
- No modificar ni mover nada dentro de `referencias/`.
- Nunca asumir decisiones que el usuario no confirmó.
- Si el usuario quiere saltarse la Fase 2, recuérdale que las preguntas ahorran horas después; si insiste, respétalo y deja constancia en Decisiones («Definición rápida sin aclaración detallada»).
- Para la UI nueva que la spec describa (estados vacíos, controles), indica en la spec que el paso de implementación usa `/frontend-design`, como pide `CLAUDE.md`.
