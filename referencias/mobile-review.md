# Revisión móvil de Arcade Vault

Qué pantallas se ven y se usan bien en móvil, tablet y escritorio. Lo mantiene el agente `mobile-porter`, que trabaja con un solo objetivo a la vez: el que Thais le indique.

Se mide con `node scripts/mobile-check.mjs <id | /ruta>`, siempre con emulación. La columna «Teléfono real» solo la confirma Thais.

Última actualización: 30/12/2026

## Juegos (`/games/<id>/jugar`)

| Juego      | `id`       | Emulación | Teléfono real | Revisado   |
| ---------- | ---------- | --------- | ------------- | ---------- |
| ASTEROIDES | `rocas`    | ✅        | ✅            | 30/12/2026 |
| TETRIS     | `tetris`   | ✅        | ✅            | 30/12/2026 |
| ARKANOID   | `arkanoid` | ✅        | ✅            | 30/12/2026 |
| SNAKE      | `snake`    | ✅        | ✅            | 30/12/2026 |

## Páginas

| Pantalla | Ruta                  | Emulación | Teléfono real | Revisado   |
| -------- | --------------------- | --------- | ------------- | ---------- |
| Nav      | en todas              | ✅        | ⬜            | 30/12/2026 |
| Inicio   | `/`                   | ✅        | ⬜            | 30/12/2026 |
| Juegos   | `/games`              | ⚠️        | ⬜            | 30/12/2026 |
| Ficha    | `/games/<id>`         | ✅        | ⬜            | 30/12/2026 |
| Salón    | `/salon`              | ✅        | ⬜            | 30/12/2026 |
| Acerca   | `/about`              | ✅        | ⬜            | 30/12/2026 |
| Acceso   | `/auth`               | ⚠️        | ⬜            | 30/12/2026 |

- ✅ sin fallos
- ⚠️ sin fallos, pero con avisos por resolver: el motivo va en «Pendiente»
- ❌ con fallos: el motivo va en «Pendiente»
- ⬜ sin comprobar

El resultado de cada página no cuenta los fallos del nav, que tiene su propia fila.

## Pendiente

- **Juegos:** el buscador y los filtros de categoría miden menos de 40 px. La categoría de las tarjetas tiene letra de menos de 9 px.
- **Acceso:** en tablet y en horizontal, las pestañas `INICIAR SESIÓN` y `CREAR CUENTA` miden menos de 40 px.
