---
name: game-jam
description: Organiza una game jam a partir de un tema. Elige un juego de referencias/to-do.md, lanza 3 agentes game-jam en paralelo que escriben 3 specs distintas en specs/game-jam/<game-id>/ y, cuando Thais elige una, la convierte en spec numerada. Úsala cuando se pida una game jam, varias propuestas de spec para un tema o elegir la ganadora de una jam. Solo escribe specs, no código.
argument-hint: <tema> | elegir <game-id> <a|b|c>
---

# /game-jam — Tres specs de un juego para un tema

Argumentos: `$ARGUMENTS`

- Si empiezan por `elegir`, o Thais pide quedarse con una propuesta de una jam: **modo elegir**.
- En otro caso, son el tema: **modo jam**. Si no hay tema, pídelo y detente.

Responde en español. Esta skill se ejecuta en la sesión principal, porque los agentes no pueden hacer preguntas.

---

## Modo jam

### 1. Elegir el juego

Lee `referencias/to-do.md`, `app/_games/registry.ts` y los nombres de `specs/` y `specs/game-jam/`.

Son candidatos los juegos de «Siguiente», «Pendientes» y «Aprobados» que no tengan motor en `PLAYABLE_GAMES` ni spec numerada. Los aplazados y rechazados no entran.

- Si Thais nombró un juego en su mensaje, usa ese. Si no está entre los candidatos, dilo y pregunta.
- Si no, elige el que mejor aproveche el tema: aquel donde el tema puede cambiar las reglas, no solo los colores. Si varios empatan, prefiere «Aprobados», luego «Siguiente» y luego el de menor esfuerzo.
- No inventes juegos fuera del to-do. Si ninguno encaja bien, usa el más cercano y avísalo.
- Si `specs/game-jam/<game-id>/` ya tiene specs, no las sobrescribas. Si elegiste tú, toma el siguiente candidato; si lo nombró Thais, pregunta qué hacer.

Di en una frase qué juego elegiste y por qué, y sigue sin esperar confirmación.

### 2. Fijar los datos comunes

Las tres specs deben poder compararse, así que comparten:

- **Fecha:** `date +%F`.
- **`id`, categoría y color:** los del to-do.
- **Cover:** la clase `.cover-*` de `app/globals.css` que ya represente al juego; si no hay, `cover-<id>` nueva.
- **`sort_order`:** el mayor de los `insert` de `supabase/migrations/` más uno.
- **Migración:** `supabase/migrations/<AAAAMMDD>000000_add_<id>_game.sql` con la fecha de hoy (guiones del `id` como `_`). Si ese prefijo ya existe, usa el siguiente libre.

### 3. Lanzar los 3 agentes

Lanza **tres agentes `game-jam` en un solo mensaje**, para que corran en paralelo. Cada uno recibe un enfoque y un archivo:

| Archivo         | Enfoque                                                                  |
| --------------- | ------------------------------------------------------------------------ |
| `a-clasico.md`  | Fiel al clásico: sus reglas, con ambientación y textos del tema          |
| `b-mecanica.md` | El tema cambia una mecánica central del juego                            |
| `c-puntaje.md`  | El tema cambia el riesgo y la recompensa: combos, multiplicadores, bonos |

Concreta cada enfoque en una o dos frases para este juego y este tema, de modo que las propuestas no se solapen. Da una dirección, no la solución: las reglas las diseña el agente.

El encargo debe valerse por sí solo, porque el agente no ve esta conversación. Incluye: tema, nombre del juego, `id` y clásico, el texto de su entrada en el to-do, el enfoque concreto, una línea sobre los otros dos enfoques para que los evite, la ruta de salida y los datos comunes. Si Thais dio condiciones propias, cítalas tal cual.

Espera a que terminen los tres. No escribas tú las specs mientras tanto.

### 4. Comprobar

No te fíes solo de los resúmenes. Para cada archivo:

- Existe, tiene `**Status:** Borrador` y contiene todas las secciones: Por qué existe, Alcance, Modelo de datos, Plan de implementación, Criterios de aceptación, Decisiones, Riesgos y Qué no entra.
- Usa los datos comunes, y sus números coinciden entre la tabla de reglas, el SQL y los criterios.
- No atribuye a Thais decisiones que no tomó.
- Sus reglas son distintas de las otras dos, no solo los textos.

Comprueba también con `git status --short` que ningún agente tocó otros archivos. Los fallos pequeños corrígelos tú; si una spec falta o está incompleta, relanza solo ese agente (si dejó un archivo a medias, pídele que lo complete).

### 5. Presentar

1. Tema y juego elegido, con el motivo.
2. Una tabla: variante (con enlace al archivo), idea, puntuación, complejidad y riesgo principal.
3. Tu recomendación en una o dos frases, y los supuestos que conviene revisar.
4. El siguiente comando: `/game-jam elegir <game-id> <a|b|c>`.

Detente ahí. La ganadora la elige Thais.

---

## Modo elegir

`/game-jam elegir <game-id> <a|b|c>`

1. Localiza `specs/game-jam/<game-id>/<letra>-*.md`. Si falta un dato o no existe, muestra las jams disponibles y pregunta.
2. Calcula el número: el mayor de `specs/NN-*.md` más uno, con dos dígitos. Si ya hay una spec numerada de ese juego, o tiene motor en `PLAYABLE_GAMES`, no crees otra: pregunta.
3. Escribe `specs/NN-juego-<game-id>.md` con el contenido de la elegida y solo estos cambios:
   - Título `# SPEC NN — Juego: <Nombre> (<ID>)`, fecha de hoy y estado `Borrador`.
   - `sort_order` y nombre de la migración recalculados como en el paso 2 del modo jam, en todos los lugares donde aparezcan, por si se sumó otro juego desde la jam.
   - En Decisiones, una línea: «**Sí:** variante `<archivo>` de la game jam «<tema>», elegida por Thais.»
   - Si Thais pidió ajustes al elegir, aplícalos y anótalos también en Decisiones.
4. Conserva las tres specs originales sin cambios.
5. Relee el resultado: no deben quedar referencias a `SPEC GJ-` ni números antiguos.
6. Indica el siguiente paso: releer la spec, cambiar el estado a `Aprobado` a mano y ejecutar `/spec-impl NN-juego-<game-id>`.

---

## Límites

- Escribe solo dentro de `specs/`. No toques código, migraciones ni `referencias/`: el to-do lo mantiene `game-planner`.
- No cambies ninguna spec a `Aprobado` ni propongas implementarla sin ese paso.
- No hagas commits.
