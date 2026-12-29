-- SPEC 09: agrega SNAKE al catálogo. Solo inserta una fila en `games`; no cambia el esquema.
-- El id 'snake' es la clave de scores.game_id y de la URL /games/snake. El cover `cover-snake` ya existe en globals.css.
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'snake',
  'SNAKE',
  'Come, crece y no te muerdas la cola.',
  'Guía a la serpiente con las flechas o WASD para devorar frutas y verduras. Cada bocado la alarga y cada cinco subes de nivel: se mueve más rápido y cada pieza vale más. Tienes una sola vida: si chocas con un muro o contigo mismo, la partida termina.',
  'ARCADE',
  'cover-snake',
  'green',
  4
);
