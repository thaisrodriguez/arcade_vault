-- SPEC 06: catálogo de juegos, nombres de usuario únicos y puntajes.

-- ---------------------------------------------------------------------------
-- games: catálogo. Solo contiene juegos jugables (hoy, rocas).
-- ---------------------------------------------------------------------------
create table public.games (
  id         text primary key,
  title      text not null,
  short      text not null,
  long       text not null,
  category   text not null check (category in ('ARCADE', 'PUZZLE', 'SHOOTER', 'VERSUS')),
  cover      text not null,
  color      text not null check (color in ('cyan', 'magenta', 'green', 'yellow')),
  sort_order int  not null unique
);

alter table public.games enable row level security;

create policy "games_select_public" on public.games
  for select to anon, authenticated using (true);

insert into public.games (id, title, short, long, category, cover, color, sort_order) values (
  'rocas',
  'ROCAS',
  'Pulveriza asteroides en gravedad cero.',
  'Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños. Recoge el power-up 3x para disparar en abanico durante 5 segundos.',
  'SHOOTER',
  'cover-rocas',
  'yellow',
  1
);

-- ---------------------------------------------------------------------------
-- profiles: nombre de usuario único. username siempre en mayúsculas, así que
-- el unique es insensible a mayúsculas.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique
             check (char_length(username) between 1 and 10 and username = upper(username)),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_public" on public.profiles
  for select to anon, authenticated using (true);

-- Disponibilidad de un nombre de usuario (la usa el formulario de registro y el guardado del invitado).
create function public.username_available(name text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles where username = upper(btrim(name))
  );
$$;

revoke execute on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Crea el perfil al registrarse. Mismo criterio que `toUser` de la SPEC 04:
-- user_metadata.name o, si falta, la parte del correo antes de la @; en mayúsculas y a 10 caracteres.
-- Las sesiones anónimas (invitados) no tienen perfil.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.is_anonymous, false) then
    return new;
  end if;

  insert into public.profiles (id, username)
  values (
    new.id,
    left(
      upper(btrim(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)))),
      10
    )
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Relleno de las cuentas creadas antes de esta migración (SPEC 04).
-- Sin `on conflict`: si dos nombres chocan, la migración falla y se corrige a mano.
insert into public.profiles (id, username)
select
  id,
  left(
    upper(btrim(coalesce(nullif(btrim(raw_user_meta_data ->> 'name'), ''), split_part(email, '@', 1)))),
    10
  )
from auth.users
where not coalesce(is_anonymous, false);

-- ---------------------------------------------------------------------------
-- scores: una fila por partida guardada.
-- ---------------------------------------------------------------------------
create table public.scores (
  id          uuid primary key default gen_random_uuid(),
  game_id     text not null references public.games (id),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  player_name text not null
              check (char_length(player_name) between 1 and 10 and player_name = upper(player_name)),
  score       integer not null check (score >= 0),
  created_at  timestamptz not null default now()
);

create index scores_game_score_idx on public.scores (game_id, score desc);
create index scores_user_game_idx  on public.scores (user_id, game_id);
create index scores_created_idx    on public.scores (created_at desc);

alter table public.scores enable row level security;

create policy "scores_select_public" on public.scores
  for select to anon, authenticated using (true);

-- Insert solo del propio usuario (las sesiones anónimas también tienen el rol authenticated):
--  * cuenta registrada: player_name debe ser su username;
--  * sesión anónima: player_name no puede ser el username de nadie.
create policy "scores_insert_own" on public.scores
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and case
      when coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false)
        then not exists (
          select 1 from public.profiles p where p.username = scores.player_name
        )
      else scores.player_name = (
        select p.username from public.profiles p where p.id = (select auth.uid())
      )
    end
  );

-- ---------------------------------------------------------------------------
-- Vistas (security_invoker: respetan la RLS de quien consulta).
-- ---------------------------------------------------------------------------

-- Una fila por juego, incluidos los que no tienen partidas.
create view public.game_stats with (security_invoker = true) as
select
  g.id as game_id,
  count(s.id) as plays,
  coalesce(max(s.score), 0) as best
from public.games g
left join public.scores s on s.game_id = g.id
group by g.id;

-- Mejor puntaje de cada jugador por juego, con su posición (los empates comparten rank).
create view public.game_leaderboard with (security_invoker = true) as
with best as (
  select distinct on (game_id, user_id)
    game_id, user_id, player_name, score, created_at
  from public.scores
  order by game_id, user_id, score desc, created_at asc
)
select
  game_id, user_id, player_name, score, created_at,
  rank() over (partition by game_id order by score desc) as rank
from best;

-- Todas las partidas, con la antigüedad calculada en SQL (el servidor no usa Date).
create view public.scores_feed with (security_invoker = true) as
select
  id, game_id, player_name, score, created_at,
  extract(epoch from (now() - created_at))::bigint as age_seconds
from public.scores;
