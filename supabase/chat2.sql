-- Chat update: @mentions, mute, delete/clear chats, push notifications

-- Mentions
alter table public.messages add column if not exists mentions uuid[] not null default '{}';
alter table public.messages add column if not exists mention_all boolean not null default false;

-- Only admins can @everyone, and only in group chats
create or replace function public.check_mentions() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.mention_all and (not public.is_admin()
      or (select kind from public.conversations where id = new.conversation_id) = 'dm') then
    new.mention_all := false;
  end if;
  return new;
end $$;
drop trigger if exists check_mentions on public.messages;
create trigger check_mentions before insert on public.messages for each row execute function public.check_mentions();

-- Mute (per person, per chat)
create table if not exists public.chat_mutes (
  conversation_id uuid references public.conversations on delete cascade,
  user_id uuid references auth.users on delete cascade default auth.uid(),
  primary key (conversation_id, user_id)
);
alter table public.chat_mutes enable row level security;
create policy "my mutes" on public.chat_mutes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_access(conversation_id));

-- Delete a DM chat for yourself: hides everything before this moment
create table if not exists public.chat_clears (
  conversation_id uuid references public.conversations on delete cascade,
  user_id uuid references auth.users on delete cascade default auth.uid(),
  cleared_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
alter table public.chat_clears enable row level security;
create policy "my clears" on public.chat_clears for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_access(conversation_id));

-- Owner only: clear General or Admins for everyone
create or replace function public.clear_group_chat(cid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Only the club owner can clear this chat'; end if;
  if (select kind from public.conversations where id = cid) not in ('general', 'admins') then
    raise exception 'Only group chats can be cleared for everyone';
  end if;
  delete from public.messages where conversation_id = cid;
end $$;
grant execute on function public.clear_group_chat(uuid) to authenticated;
create policy "owner deletes chat media" on storage.objects for delete to authenticated
  using (bucket_id = 'chat' and public.is_owner());

-- Chat list now also returns mute status and respects "delete chat"
drop function if exists public.chat_overview();
create function public.chat_overview()
returns table (id uuid, kind text, other uuid, last_kind text, last_body text, last_sender uuid, last_deleted boolean,
  last_at timestamptz, unread int, photo_url text, muted boolean, cleared_at timestamptz, mentioned boolean)
language sql stable security definer set search_path = public as $$
  with mine as (
    select c.*, (select cl.cleared_at from public.chat_clears cl where cl.conversation_id = c.id and cl.user_id = auth.uid()) as clr,
      coalesce((select r.last_read_at from public.conversation_reads r where r.conversation_id = c.id and r.user_id = auth.uid()), '-infinity') as rd
    from public.conversations c where public.can_access(c.id)
  ), unread as (
    select x.conversation_id, count(*)::int as n, bool_or(x.mention_all or auth.uid() = any(x.mentions)) as men
    from public.messages x join mine c on c.id = x.conversation_id
    where x.sender <> auth.uid() and not x.deleted_for_all
      and x.created_at > c.rd and x.created_at > coalesce(c.clr, '-infinity')
      and not exists (select 1 from public.message_hides h where h.message_id = x.id and h.user_id = auth.uid())
    group by x.conversation_id
  )
  select c.id, c.kind,
    (select m.user_id from public.conversation_members m where m.conversation_id = c.id and m.user_id <> auth.uid() limit 1),
    l.kind, l.body, l.sender, l.deleted_for_all, l.created_at,
    coalesce(u.n, 0), c.photo_url,
    exists (select 1 from public.chat_mutes mu where mu.conversation_id = c.id and mu.user_id = auth.uid()),
    c.clr, coalesce(u.men, false)
  from mine c
  left join unread u on u.conversation_id = c.id
  left join lateral (
    select * from public.messages x where x.conversation_id = c.id
      and x.created_at > coalesce(c.clr, '-infinity')
      and not exists (select 1 from public.message_hides h where h.message_id = x.id and h.user_id = auth.uid())
    order by x.created_at desc limit 1) l on true
  where not (c.kind = 'dm' and c.clr is not null and l.id is null)
  order by (c.kind = 'general') desc, (c.kind = 'admins') desc, l.created_at desc nulls last
$$;
grant execute on function public.chat_overview() to authenticated;

-- Push notifications
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "my push subscriptions" on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Server-only settings (no policies = no access from the app; only the server can read it)
create table if not exists public.app_private (key text primary key, value text not null);
alter table public.app_private enable row level security;
insert into public.app_private (key, value)
values ('push_hook_secret', encode(extensions.gen_random_bytes(24), 'hex')) on conflict (key) do nothing;

create extension if not exists pg_net with schema extensions;

-- When a message is sent, ask the push function to notify people
create or replace function public.notify_push() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://gtaoavpbcdbqqnksopfw.supabase.co/functions/v1/chat-push',
    headers := jsonb_build_object('content-type', 'application/json',
      'x-hook-secret', (select value from public.app_private where key = 'push_hook_secret')),
    body := jsonb_build_object('message_id', new.id));
  return new;
end $$;
drop trigger if exists notify_push on public.messages;
create trigger notify_push after insert on public.messages for each row execute function public.notify_push();
