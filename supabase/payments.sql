-- QR Ph payments to join open play (PayMongo)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions on delete cascade,
  player_id uuid not null references public.players on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  amount int not null check (amount > 0),
  intent_id text not null unique,
  status text not null default 'pending' check (status in ('pending','paid','expired','failed')),
  qr text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists payments_session on public.payments (session_id, status);
alter table public.payments enable row level security;
create policy "see own or admin payments" on public.payments for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
alter publication supabase_realtime add table public.payments;

-- Mark a payment as paid and check the player in. Only the server (service role) can run this.
create or replace function public.mark_paid(intent text) returns text
language plpgsql security definer set search_path = public as $$
declare p public.payments; s public.sessions; pid text;
begin
  select * into p from public.payments where intent_id = intent for update;
  if not found then return 'unknown'; end if;
  if p.status = 'paid' then return 'already'; end if;
  update public.payments set status = 'paid', paid_at = now(), qr = null where id = p.id;
  select * into s from public.sessions where id = p.session_id for update;
  pid := p.player_id::text;
  if not (coalesce(s.state->'checked', '[]'::jsonb) ? pid) then
    update public.sessions set
      state = jsonb_set(jsonb_set(s.state, '{checked}', coalesce(s.state->'checked','[]'::jsonb) || to_jsonb(pid)),
                        '{q}', coalesce(s.state->'q','[]'::jsonb) || jsonb_build_object('id', pid, 'tag', '')),
      version = version + 1
    where id = s.id;
  end if;
  return 'paid';
end $$;
revoke execute on function public.mark_paid(text) from public, anon, authenticated;
