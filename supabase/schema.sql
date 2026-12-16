-- Inside Out Pickle Club: database setup
-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- Safe to run once on a fresh project.

create extension if not exists pgcrypto;

-- PLAYERS: every member (linked to a login) and walk-in guests (no login)
create table public.players (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users on delete set null,
  name text not null check (char_length(name) between 1 and 24),
  rating0 numeric(3,2),            -- self-rated starting level
  photo_url text,
  dupr_id text,
  created_at timestamptz not null default now()
);

-- ADMINS: who can run sessions, enter scores and post updates
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- SESSIONS: one row per open play. The live queue and courts live in `state`.
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Open play',
  starts_at timestamptz not null,
  ends_at timestamptz,
  fee int not null default 150 check (fee >= 0),
  cap int not null default 32 check (cap > 0),
  status text not null default 'open' check (status in ('open','closed')),
  state jsonb not null default '{"nc":4,"mode":"balanced","T":11,"wb2":true,"checked":[],"q":[],"courts":[]}'::jsonb,
  version int not null default 0,
  created_at timestamptz not null default now()
);

-- GAMES: every scored game (drives standings, ratings and awards)
create table public.games (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.sessions on delete cascade,
  court int not null,
  team_a uuid[] not null,
  team_b uuid[] not null,
  score_a int not null check (score_a >= 0),
  score_b int not null check (score_b >= 0),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.games (session_id);

create table public.announcements (
  id bigint generated always as identity primary key,
  title text not null,
  body text,
  created_at timestamptz not null default now()
);

create table public.events (
  id bigint generated always as identity primary key,
  name text not null,
  info text,
  starts_on date not null,
  fee int not null default 0,
  created_at timestamptz not null default now()
);

-- Save a game and the new queue/court state together, only if nobody else changed it first
create or replace function public.record_game(
  sid uuid, expected int, court_no int, a uuid[], b uuid[], sa int, sb int, new_state jsonb
) returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if not public.is_admin() then raise exception 'Only admins can enter scores'; end if;
  update public.sessions set state = new_state, version = version + 1
   where id = sid and version = expected returning version into v;
  if v is null then raise exception 'conflict'; end if;
  insert into public.games (session_id, court, team_a, team_b, score_a, score_b)
  values (sid, court_no, a, b, sa, sb);
  return v;
end $$;

-- New login -> create their player profile automatically
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.players (user_id, name, photo_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email,'@',1), 'Player'), 24),
    new.raw_user_meta_data->>'avatar_url'
  ) on conflict (user_id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ROW LEVEL SECURITY: signed-in members can read; only admins can change club data
alter table public.players enable row level security;
alter table public.admins enable row level security;
alter table public.sessions enable row level security;
alter table public.games enable row level security;
alter table public.announcements enable row level security;
alter table public.events enable row level security;

create policy "members read players" on public.players for select to authenticated using (true);
create policy "edit own profile or admin" on public.players for update to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy "admins add guests" on public.players for insert to authenticated with check (public.is_admin());

create policy "see own admin row" on public.admins for select to authenticated using (user_id = auth.uid());

create policy "members read sessions" on public.sessions for select to authenticated using (true);
create policy "admins write sessions" on public.sessions for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "members read games" on public.games for select to authenticated using (true);
create policy "admins delete games" on public.games for delete to authenticated using (public.is_admin());

create policy "members read announcements" on public.announcements for select to authenticated using (true);
create policy "admins write announcements" on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "members read events" on public.events for select to authenticated using (true);
create policy "admins write events" on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- LIVE UPDATES: push changes to every open phone
alter publication supabase_realtime add table public.sessions, public.games, public.announcements, public.events, public.players;

-- PROFILE PHOTOS: public bucket, each member can only write their own file
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
create policy "upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "update own avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read own avatar" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- AFTER YOU LOG IN THE FIRST TIME, make yourself admin by running (with your email):
-- insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';

-- Admins can see and manage the admin list (members still see only their own row)
create policy "admins read admins" on public.admins for select to authenticated using (public.is_admin());
create policy "admins add admins" on public.admins for insert to authenticated with check (public.is_admin());
create policy "admins remove admins" on public.admins for delete to authenticated using (public.is_admin() and user_id <> auth.uid());

-- Member emails, visible to admins only
create or replace function public.member_emails()
returns table (user_id uuid, email text, last_sign_in_at timestamptz)
language sql stable security definer set search_path = public as $$
  select u.id, u.email::text, u.last_sign_in_at from auth.users u where public.is_admin()
$$;
revoke all on function public.member_emails() from public, anon;
grant execute on function public.member_emails() to authenticated;

-- Only the club owner can add or remove admins
create table if not exists public.owners (user_id uuid primary key references auth.users on delete cascade);
alter table public.owners enable row level security;
create policy "see own owner row" on public.owners for select to authenticated using (user_id = auth.uid());
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.owners where user_id = auth.uid())
$$;
drop policy if exists "admins add admins" on public.admins;
drop policy if exists "admins remove admins" on public.admins;
create policy "owner adds admins" on public.admins for insert to authenticated with check (public.is_owner());
create policy "owner removes admins" on public.admins for delete to authenticated using (public.is_owner() and user_id <> auth.uid());
-- Set the owner once (with the owner's email):
-- insert into public.owners (user_id) select id from auth.users where email = 'owner@example.com';

-- Award cards: session venue + group photo, member Instagram handle, club settings (court photo)
alter table public.sessions add column if not exists venue text;
alter table public.sessions add column if not exists group_photo text;
alter table public.players add column if not exists instagram text check (instagram is null or length(instagram) <= 40);
create table if not exists public.club_settings (key text primary key, value text);
alter table public.club_settings enable row level security;
create policy "members read club settings" on public.club_settings for select to authenticated using (true);
create policy "owner writes club settings" on public.club_settings for insert to authenticated with check (public.is_owner());
create policy "owner updates club settings" on public.club_settings for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner deletes club settings" on public.club_settings for delete to authenticated using (public.is_owner());
