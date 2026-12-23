-- SPEC 07: agrega TETRIS al catálogo. Solo inserta una fila en `games`; no cambia el esquema.
-- El id 'tetris' es la clave de scores.game_id y de la URL /games/tetris. El cover `cover-tetro` ya existe en globals.css.
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'tetris',
  'TETRIS',
  'Encaja las piezas antes de que el techo te aplaste.',
  'Piezas geométricas descienden desde la oscuridad, incluida una tuerca con hueco. Muévelas, rótalas y encájalas para limpiar líneas. Cada 10 líneas subes de nivel y la caída se acelera. Tienes una sola vida: si el tablero se llena, la partida termina.',
  'PUZZLE',
  'cover-tetro',
  'magenta',
  2
);
