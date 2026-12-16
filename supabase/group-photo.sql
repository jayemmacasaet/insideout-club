-- Group chat photos (General / Admins), changeable by admins
alter table public.conversations add column if not exists photo_url text;

create or replace function public.set_group_photo(cid uuid, url text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only admins can change the group photo'; end if;
  update public.conversations set photo_url = url where id = cid and kind in ('general', 'admins');
  if not found then raise exception 'That chat has no group photo'; end if;
end $$;
grant execute on function public.set_group_photo(uuid, text) to authenticated;

drop function if exists public.chat_overview();
create function public.chat_overview()
returns table (id uuid, kind text, other uuid, last_kind text, last_body text, last_sender uuid, last_deleted boolean, last_at timestamptz, unread int, photo_url text)
language sql stable security definer set search_path = public as $$
  select c.id, c.kind,
    (select m.user_id from public.conversation_members m where m.conversation_id = c.id and m.user_id <> auth.uid() limit 1),
    l.kind, l.body, l.sender, l.deleted_for_all, l.created_at,
    (select count(*)::int from public.messages x
      where x.conversation_id = c.id and x.sender <> auth.uid() and not x.deleted_for_all
        and x.created_at > coalesce((select r.last_read_at from public.conversation_reads r where r.conversation_id = c.id and r.user_id = auth.uid()), '-infinity')
        and not exists (select 1 from public.message_hides h where h.message_id = x.id and h.user_id = auth.uid())),
    c.photo_url
  from public.conversations c
  left join lateral (
    select * from public.messages x where x.conversation_id = c.id
      and not exists (select 1 from public.message_hides h where h.message_id = x.id and h.user_id = auth.uid())
    order by x.created_at desc limit 1) l on true
  where public.can_access(c.id)
  order by (c.kind = 'general') desc, (c.kind = 'admins') desc, l.created_at desc nulls last
$$;
grant execute on function public.chat_overview() to authenticated;
