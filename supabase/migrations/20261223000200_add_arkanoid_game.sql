-- SPEC 08: agrega ARKANOID al catálogo. Solo inserta una fila en `games`; no cambia el esquema.
-- El id 'arkanoid' es la clave de scores.game_id y de la URL /games/arkanoid. El cover `cover-bricks` ya existe en globals.css.
insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'arkanoid',
  'ARKANOID',
  'Rompe todos los bloques sin dejar caer la bola.',
  'Mueve la paleta con el mouse o las flechas para rebotar la bola y derribar los bloques de cinco niveles con patrones distintos. El punto de la paleta donde golpea la bola cambia su ángulo, y cada nivel la acelera un 10 %. Tienes 3 vidas: si la bola cae, pierdes una.',
  'ARCADE',
  'cover-bricks',
  'cyan',
  3
);
