-- Cambia el título visible del juego de ROCAS a ASTEROIDES.
-- Solo cambia el dato `title`: el `id` ('rocas') sigue siendo la clave interna, la de scores.game_id
-- y la de la URL /games/rocas, así que no se toca ningún puntaje ni referencia.
update public.games
set title = 'ASTEROIDES'
where id = 'rocas';
