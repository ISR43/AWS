create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Amiga Verde',
  points integer not null default 0 check (points >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.challenges (
  id text primary key,
  title text not null,
  description text not null,
  category text not null,
  icon text not null default '🌱',
  points integer not null check (points > 0),
  duration text not null,
  impact text not null,
  difficulty text not null default 'Fácil',
  active boolean not null default true
);

create table if not exists public.user_challenges (
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_id text not null references public.challenges (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

create index if not exists profiles_points_idx on public.profiles (points desc);
create index if not exists user_challenges_user_id_idx on public.user_challenges (user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1), 'Amiga Verde')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.challenges enable row level security;
alter table public.user_challenges enable row level security;

grant select on public.profiles to anon, authenticated;
grant select on public.challenges to anon, authenticated;
grant select on public.user_challenges to authenticated;

drop policy if exists "Profiles are visible to everyone" on public.profiles;
create policy "Profiles are visible to everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Active challenges are visible to everyone" on public.challenges;
create policy "Active challenges are visible to everyone"
  on public.challenges for select
  using (active = true);

drop policy if exists "Users can read their own completions" on public.user_challenges;
create policy "Users can read their own completions"
  on public.user_challenges for select
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.complete_challenge(p_challenge_id text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_points integer;
  v_inserted integer;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión para completar un reto.' using errcode = '28000';
  end if;

  select challenges.points into v_points
  from public.challenges
  where challenges.id = p_challenge_id and challenges.active = true;

  if v_points is null then
    raise exception 'Este reto ya no está disponible.' using errcode = 'P0002';
  end if;

  insert into public.user_challenges (user_id, challenge_id)
  values (v_user_id, p_challenge_id)
  on conflict (user_id, challenge_id) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 1 then
    update public.profiles
    set points = profiles.points + v_points
    where profiles.id = v_user_id;
  end if;

  return v_points;
end;
$$;

revoke all on function public.complete_challenge(text) from public;
grant execute on function public.complete_challenge(text) to authenticated;

insert into public.challenges (id, title, description, category, icon, points, duration, impact, difficulty)
values
  ('sin-plastico', 'Un día sin plástico', 'Cambia los desechables por alternativas que puedas reutilizar.', 'Hábitos', '🛍️', 80, '1 día', 'Hasta 5 plásticos menos', 'Fácil'),
  ('bici-al-trabajo', 'Muévete diferente', 'Haz un trayecto en bici o caminando en vez de usar el coche.', 'Movilidad', '🚲', 120, '30 min', '~2 kg de CO₂ evitados', 'Fácil'),
  ('ducha-corta', 'Ducha en 5 minutos', 'Ahorra agua y energía con una ducha consciente y cortita.', 'En casa', '🚿', 60, '5 min', 'Hasta 40 L de agua', 'Fácil'),
  ('comida-vegetal', 'Un plato más verde', 'Prepara una comida deliciosa con ingredientes de origen vegetal.', 'Alimentación', '🥑', 100, '1 comida', 'Huella más ligera', 'Medio'),
  ('mercado-local', 'Compra de temporada', 'Elige frutas y verduras de temporada en tu mercado local.', 'Alimentación', '🍊', 90, '1 compra', 'Apoya a productores locales', 'Fácil'),
  ('planta-nativa', 'Haz espacio para la naturaleza', 'Planta una especie nativa y dale un hogar a los polinizadores.', 'Naturaleza', '🌱', 150, '1 hora', 'Un refugio para polinizadores', 'Medio')
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  category = excluded.category,
  icon = excluded.icon,
  points = excluded.points,
  duration = excluded.duration,
  impact = excluded.impact,
  difficulty = excluded.difficulty,
  active = true;
