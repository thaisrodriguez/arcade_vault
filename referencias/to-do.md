# Próximos juegos de Arcade Vault

Lo mantiene el agente `game-planner`. Puedes mover entradas entre secciones a mano: el agente respeta los cambios.

Última actualización: 29/12/2026

## Siguiente

- [ ] **INVASORES** (`invasores`) · SHOOTER · green · esfuerzo medio · sugerido 29/12/2026 · revisado 29/12/2026
  - Por qué encaja: puntaje, vidas y oleadas (nivel) caben en el HUD actual; el puntaje premia puntería y rapidez; ya existe `.cover-invaders`.
  - Riesgo: es el segundo SHOOTER; debe sentirse distinto de ASTEROIDES (formación que baja, un disparo a la vez, escudos que se desgastan).
  - Siguiente paso: `/add-game Invasores`

## Pendientes

- [ ] **GLOTÓN** (`gloton`) · ARCADE · yellow · esfuerzo alto · sugerido 29/12/2026 · revisado 29/12/2026
  - Por qué encaja: persecución en laberinto, una mecánica que falta; usa puntaje, vidas y nivel; ya existe `.cover-glot`.
  - Riesgo: la IA de los cuatro fantasmas y el laberinto son lo más costoso; un laberinto vertical no encaja en el canvas 4:3.
  - Siguiente paso: `/add-game Glotón`
- [ ] **DUELO PIXEL** (`duelo-pixel`) · VERSUS · cyan · esfuerzo bajo · sugerido 29/12/2026 · revisado 29/12/2026
  - Por qué encaja: estrena la categoría VERSUS, hoy vacía; ya existe `.cover-duelo`.
  - Riesgo: el marcador clásico de Pong no sirve para un ranking; necesita un modo supervivencia contra la CPU con puntaje acumulado. Se parece en el rebote a ARKANOID.
  - Siguiente paso: `/add-game Duelo Pixel`

## Aprobados

_Nada por ahora._

## Aplazados

_Nada por ahora._

## Implementados

- [x] **ASTEROIDES** (`rocas`) · SHOOTER
- [x] **TETRIS** (`tetris`) · PUZZLE
- [x] **ARKANOID** (`arkanoid`) · ARCADE
- [x] **SNAKE** (`snake`) · ARCADE

## Rechazados

_Nada por ahora._
