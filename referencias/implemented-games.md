# Juegos implementados en Arcade Vault

Fuente: tabla `games` de Supabase, cruzada con `app/_games/registry.ts`. Consultado el 29/12/2026.

| # | Juego | `id` | Categoría | Vidas | Spec |
|---|-------|------|-----------|-------|------|
| 1 | ASTEROIDES | `rocas` | SHOOTER | 3 | [05](../specs/05-juego-asteroides.md) |
| 2 | TETRIS | `tetris` | PUZZLE | 1 | [07](../specs/07-juego-tetris.md) |
| 3 | ARKANOID | `arkanoid` | ARCADE | 3 | [08](../specs/08-juego-arkanoid.md) |
| 4 | SNAKE | `snake` | ARCADE | 1 | [09](../specs/09-juego-snake.md) |

## 1. ASTEROIDES

*Pulveriza asteroides en gravedad cero.*

Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Recoge el power-up 3x para disparar en abanico durante 5 segundos.

- **Controles:** ← → rotar · ↑ propulsar · Espacio disparar
- **Portada / color:** `cover-rocas` / yellow
- **Código:** `app/_games/asteroids/`
- **Nota:** el `id` sigue siendo `rocas` (nombre original); solo cambió el título visible.

## 2. TETRIS

*Encaja las piezas antes de que el techo te aplaste.*

Piezas geométricas descienden desde la oscuridad, incluida una tuerca con hueco. Muévelas, rótalas y encájalas para limpiar líneas. Cada 10 líneas subes de nivel y la caída se acelera. Tienes una sola vida: si el tablero se llena, la partida termina.

- **Controles:** ← → mover · ↑ rotar · ↓ bajar · Espacio caída
- **Portada / color:** `cover-tetro` / magenta
- **Código:** `app/_games/tetris/`

## 3. ARKANOID

*Rompe todos los bloques sin dejar caer la bola.*

Mueve la paleta con el mouse o las flechas para rebotar la bola y derribar los bloques de cinco niveles con patrones distintos. El punto de la paleta donde golpea la bola cambia su ángulo, y cada nivel la acelera un 10 %. Tienes 3 vidas: si la bola cae, pierdes una.

- **Controles:** Mouse o ← → mover la paleta
- **Portada / color:** `cover-bricks` / cyan
- **Código:** `app/_games/arkanoid/`

## 4. SNAKE

*Come, crece y no te muerdas la cola.*

Guía a la serpiente con las flechas o WASD para devorar frutas y verduras. Cada bocado la alarga y cada cinco subes de nivel: se mueve más rápido y cada pieza vale más. Tienes una sola vida: si chocas con un muro o contigo mismo, la partida termina.

- **Controles:** Flechas o WASD (pulsa una dirección para empezar)
- **Portada / color:** `cover-snake` / green
- **Código:** `app/_games/snake/`
