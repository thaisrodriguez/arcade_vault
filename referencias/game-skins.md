# Skins de los juegos de Arcade Vault

Qué juegos jugables ya tienen skins. Lo mantiene el agente `skin-designer`, que trabaja con un solo juego a la vez: el que Thais le indique.

Última actualización: 30/12/2026

| Juego      | `id`       | neon | retro | classic | Actualizado |
| ---------- | ---------- | ---- | ----- | ------- | ----------- |
| ASTEROIDES | `rocas`    | ✅   | ✅    | ✅      | 30/12/2026  |
| TETRIS     | `tetris`   | ✅   | ✅    | ⚠️      | 30/12/2026  |
| ARKANOID   | `arkanoid` | ✅   | ✅    | ✅      | 30/12/2026  |
| SNAKE      | `snake`    | ✅   | ✅    | ✅      | 30/12/2026  |

- ✅ implementada, con las verificaciones del agente superadas
- ⚠️ incompleta: el motivo va en «Notas»
- — sin hacer

## Notas

- ARKANOID: `classic` usa los sprites originales sin retocar, y el color base de tres bloques no llega a 4,5:1 sobre negro: rojo 3,6, violeta 3,2 y gris 1,7 (sus biseles claros sí: 7,9, 5,7 y 7,4). Thais decidió dejarlos como en el original (30/12/2026): no aclararlos.
- TETRIS: `classic` es idéntica al aspecto anterior a las skins. Sus piezas cumplen (mínimo 5,9:1), pero la fantasma (1,2 a 1,5:1) y el borde del tablero (1,4:1, viene de `globals.css`) no llegan a 3:1. Falta que Thais decida si se quedan así.
- SNAKE: `classic` es el aspecto anterior a las skins (serpiente maciza en degradado y frutas a color), por decisión de Thais (30/12/2026).
