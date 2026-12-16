-- Inside Out Pickle Club: chat (General, Admins, direct messages)

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('general','admins','dm')),
  dm_key text unique,                    -- "<smaller uid>:<larger uid>" for DMs
  created_at timestamptz not null default now()
);
create table public.conversation_members (
  conversation_id uuid references public.conversations on delete cascade,
  user_id uuid references auth.users on delete cascade,
  primary key (conversation_id, user_id)
);
create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations on delete cascade,
  sender uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('text','sticker','gif','image','video')),
  body text check (char_length(body) <= 2000),
  media_path text,                       -- file in the private "chat" bucket
  gif_url text,
  deleted_for_all boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.messages (conversation_id, created_at desc);
create table public.message_hides (           -- "delete for me"
  message_id bigint references public.messages on delete cascade,
  user_id uuid references auth.users on delete cascade default auth.uid(),
  primary key (message_id, user_id)
);
create table public.conversation_reads (
  conversation_id uuid references public.conversations on delete cascade,
  user_id uuid references auth.users on delete cascade default auth.uid(),
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

insert into public.conversations (kind) values ('general'), ('admins');

-- Who can see a conversation
create or replace function public.can_access(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversations c where c.id = cid and (
      (c.kind = 'general' and auth.uid() is not null)
      or (c.kind = 'admins' and public.is_admin())
      or (c.kind = 'dm' and exists (select 1 from public.conversation_members m where m.conversation_id = c.id and m.user_id = auth.uid()))
    ))
$$;

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_hides enable row level security;
alter table public.conversation_reads enable row level security;

create policy "see my conversations" on public.conversations for select to authenticated using (public.can_access(id));
create policy "see members of my conversations" on public.conversation_members for select to authenticated using (public.can_access(conversation_id));
create policy "read messages" on public.messages for select to authenticated using (public.can_access(conversation_id));
create policy "send messages" on public.messages for insert to authenticated
  with check (sender = auth.uid() and public.can_access(conversation_id) and deleted_for_all = false);
create policy "my hides" on public.message_hides for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "my reads" on public.conversation_reads for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_access(conversation_id));

-- Start (or reopen) a direct message with another member
create or replace function public.start_dm(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); k text; cid uuid;
begin
  if me is null or other is null or other = me then raise exception 'Pick another member'; end if;
  if not exists (select 1 from auth.users where id = other) then raise exception 'Member not found'; end if;
  k := least(me::text, other::text) || ':' || greatest(me::text, other::text);
  select id into cid from public.conversations where dm_key = k;
  if cid is null then
    insert into public.conversations (kind, dm_key) values ('dm', k) returning id into cid;
    insert into public.conversation_members values (cid, me), (cid, other);
  end if;
  return cid;
end $$;

-- Delete for everyone: your own message within 48 hours, or any General/Admins message if you're an admin
create or replace function public.delete_for_all(mid bigint) returns void
language plpgsql security definer set search_path = public as $$
declare m public.messages; c public.conversations;
begin
  select * into m from public.messages where id = mid;
  if m.id is null or not public.can_access(m.conversation_id) then raise exception 'Message not found'; end if;
  select * into c from public.conversations where id = m.conversation_id;
  if not ((m.sender = auth.uid() and m.created_at > now() - interval '48 hours')
          or (public.is_admin() and c.kind in ('general','admins'))) then
    raise exception 'You can only delete your own messages within 48 hours';
  end if;
  update public.messages set deleted_for_all = true, body = null, gif_url = null, media_path = null where id = mid;
end $$;

-- Chat list: each conversation with its last message and unread count
create or replace function public.chat_overview()
returns table (id uuid, kind text, other uuid, last_kind text, last_body text, last_sender uuid, last_deleted boolean, last_at timestamptz, unread int)
language sql stable security definer set search_path = public as $$
  select c.id, c.kind,
    (select m.user_id from public.conversation_members m where m.conversation_id = c.id and m.user_id <> auth.uid() limit 1),
    l.kind, l.body, l.sender, l.deleted_for_all, l.created_at,
    (select count(*)::int from public.messages x
      where x.conversation_id = c.id and x.sender <> auth.uid() and not x.deleted_for_all
        and x.created_at > coalesce((select r.last_read_at from public.conversation_reads r where r.conversation_id = c.id and r.user_id = auth.uid()), '-infinity')
        and not exists (select 1 from public.message_hides h where h.message_id = x.id and h.user_id = auth.uid()))
  from public.conversations c
  left join lateral (
    select * from public.messages x where x.conversation_id = c.id
      and not exists (select 1 from public.message_hides h where h.message_id = x.id and h.user_id = auth.uid())
    order by x.created_at desc limit 1) l on true
  where public.can_access(c.id)
  order by (c.kind = 'general') desc, (c.kind = 'admins') desc, l.created_at desc nulls last
$$;

-- Live updates
alter publication supabase_realtime add table public.messages;

-- Photos and videos: private bucket, only people in the conversation can see the file
insert into storage.buckets (id, name, public, file_size_limit)
values ('chat', 'chat', false, 52428800) on conflict (id) do nothing;
create policy "chat media read" on storage.objects for select to authenticated
  using (bucket_id = 'chat' and public.can_access(((storage.foldername(name))[1])::uuid));
create policy "chat media upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat' and public.can_access(((storage.foldername(name))[1])::uuid));
create policy "chat media delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'chat' and owner = auth.uid());
