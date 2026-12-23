-- Pay-at-venue players who are already on the joined list must not be counted twice against the slots.
create or replace function public.pay_claims_guard()
 returns trigger language plpgsql security definer set search_path to 'public'
as $function$
declare s public.sessions; held int; vheld int;
begin
  select * into s from public.sessions where id = new.session_id for update;
  if not found or s.status <> 'open' then raise exception 'This open play is closed.'; end if;
  if s.fee <= 0 then raise exception 'This open play is free. Ask an admin to check you in.'; end if;
  if coalesce(s.state->'checked', '[]'::jsonb) ? new.player_id::text then raise exception 'You are already checked in.'; end if;
  select count(*) into held from public.pay_claims where session_id = s.id and status = 'pending'
    and not (coalesce(s.state->'checked', '[]'::jsonb) ? player_id::text);
  if jsonb_array_length(coalesce(s.state->'checked', '[]'::jsonb)) + held >= s.cap then raise exception 'This open play is full.'; end if;
  if new.method = 'venue' then
    if not s.pay_venue then raise exception 'This open play needs payment first.'; end if;
    if s.venue_cap is not null then
      select count(*) into vheld from public.pay_claims where session_id = s.id and status = 'pending' and method = 'venue';
      if vheld >= s.venue_cap then raise exception 'Pay-at-venue spots are full. Pay now to join.'; end if;
    end if;
    new.proof_path := null;
    new.ref := 'VENUE-' || upper(left(replace(new.id::text, '-', ''), 10));
  else
    new.ref := upper(regexp_replace(new.ref, '\s', '', 'g'));
  end if;
  new.amount := s.fee; new.status := 'pending'; new.reason := null; new.decided_by := null; new.decided_at := null; new.created_at := now();
  return new;
end $function$;
