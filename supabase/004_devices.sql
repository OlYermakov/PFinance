-- PFinance: open the data on a computer with a one-time code from the phone
-- («Більше → Дашборд», like Money Manager's «ПК Менеджер»).
-- The phone creates a short code (10 minutes, used once). The computer's
-- browser signs in anonymously (no e-mail, no password) and joins with the
-- code: it becomes a "device" member of the same data, with the rights of the
-- person who made the code. Removing the device deletes its anonymous user;
-- on its next exchange the computer finds no shared data and empties itself.
-- Needs: Authentication → Sign In / Providers → «Allow anonymous sign-ins» on.
-- Run after 003_permissions.sql. Safe to run again.

alter table public.members add column if not exists device boolean not null default false;
alter table public.members add column if not exists added_by uuid references auth.users(id) on delete cascade;
alter table public.invites add column if not exists device boolean not null default false;
alter table public.invites add column if not exists added_by uuid references auth.users(id) on delete cascade;

-- Deletes the anonymous users of the devices that [who] connected (their
-- member rows go with them through the cascade).
create or replace function public.drop_devices_of(who uuid) returns void
language sql security definer set search_path = '' as $$
  delete from auth.users u
    where u.is_anonymous
      and u.id in (select m.member from public.members m where m.device and m.added_by = who)
$$;
revoke all on function public.drop_devices_of(uuid) from public, anon, authenticated;

-- A code that connects a computer to the caller's data (10 minutes, once).
-- 6 characters without look-alikes (0/O, 1/I/L), from a random UUID's bytes.
create or replace function public.create_device_code() returns text
language plpgsql security definer set search_path = '' as $$
declare
  abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  b bytea;
  c text;
begin
  if (select coalesce(u.is_anonymous, false) from auth.users u where u.id = auth.uid()) then
    raise exception 'not_allowed';
  end if;
  delete from public.invites i where (i.device and i.added_by = auth.uid()) or i.expires_at < now();
  loop
    b := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    c := '';
    for k in 0..5 loop
      c := c || substr(abc, 1 + get_byte(b, k) % length(abc), 1);
    end loop;
    begin
      insert into public.invites (code, owner, role, accounts, device, added_by, expires_at)
        values (c, public.my_ledger(),
                case when public.my_role() = 'owner' then 'edit' else public.my_role() end,
                public.my_accounts(), true, auth.uid(), now() + interval '10 minutes');
      return c;
    exception when unique_violation then
      -- taken by another code: draw again
    end;
  end loop;
end $$;
revoke all on function public.create_device_code() from public, anon;
grant execute on function public.create_device_code() to authenticated;

-- Stops a code that was not used yet.
create or replace function public.cancel_device_code() returns void
language sql security definer set search_path = '' as $$
  delete from public.invites i where i.device and i.added_by = auth.uid()
$$;
revoke all on function public.cancel_device_code() from public, anon;
grant execute on function public.cancel_device_code() to authenticated;

-- Disconnects a computer: its owner of the data, or whoever connected it.
create or replace function public.remove_device(who uuid) returns void
language sql security definer set search_path = '' as $$
  delete from auth.users u
    where u.id = who and u.is_anonymous
      and exists (select 1 from public.members m
                  where m.member = who and m.device and (m.owner = auth.uid() or m.added_by = auth.uid()))
$$;
revoke all on function public.remove_device(uuid) from public, anon;
grant execute on function public.remove_device(uuid) to authenticated;

-- An anonymous user is only ever a connected computer. Until a code joins it
-- to someone's data it may not store anything (no free storage for strangers),
-- and it never invites people. Checked in auth.users, not in the token claim,
-- so it is current at once (Supabase docs: «Restrict anonymous user access»).
create or replace function public.not_lone_anon() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from auth.users u where u.id = auth.uid() and u.is_anonymous)
      or exists (select 1 from public.members m where m.member = auth.uid() and m.device)
$$;
revoke all on function public.not_lone_anon() from public, anon;
grant execute on function public.not_lone_anon() to authenticated;

drop policy if exists items_no_lone_anon_insert on public.items;
drop policy if exists items_no_lone_anon_update on public.items;
create policy items_no_lone_anon_insert on public.items as restrictive for insert to authenticated
  with check ((select public.not_lone_anon()));
create policy items_no_lone_anon_update on public.items as restrictive for update to authenticated
  using ((select public.not_lone_anon())) with check ((select public.not_lone_anon()));

-- Person invites no longer delete the caller's device code, and the reverse.
create or replace function public.create_invite(role text default 'edit', accounts text[] default null) returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if exists (select 1 from public.members where member = auth.uid())
     or (select coalesce(u.is_anonymous, false) from auth.users u where u.id = auth.uid()) then
    raise exception 'not_owner';
  end if;
  if role is null or role not in ('view', 'edit') then
    raise exception 'bad_role';
  end if;
  delete from public.invites i where (i.owner = auth.uid() and not i.device) or i.expires_at < now();
  c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.invites (code, owner, role, accounts) values (c, auth.uid(), role, accounts);
  return c;
end $$;
revoke all on function public.create_invite(text, text[]) from public, anon;
grant execute on function public.create_invite(text, text[]) to authenticated;

-- Joining: a device code works only for an anonymous (computer) user, a
-- person's code only for a real account. Own computers do not count as
-- "members" that block joining someone else's data; they are disconnected.
create or replace function public.join_ledger(invite text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  i public.invites;
  anon boolean := coalesce((select u.is_anonymous from auth.users u where u.id = auth.uid()), false);
begin
  select * into i from public.invites v
    where v.code = upper(trim(invite)) and v.expires_at > now();
  if i.owner is null or i.device <> anon then
    raise exception 'invite_invalid';
  end if;
  if i.owner = auth.uid() then
    raise exception 'invite_own';
  end if;
  if exists (select 1 from public.members where owner = auth.uid() and not device) then
    raise exception 'has_members';
  end if;
  perform public.drop_devices_of(auth.uid());
  insert into public.members (member, owner, role, accounts, device, added_by)
    values (auth.uid(), i.owner, i.role, i.accounts, i.device, i.added_by)
    on conflict (member) do update set owner = excluded.owner, role = excluded.role, accounts = excluded.accounts,
      device = excluded.device, added_by = excluded.added_by, joined_at = now();
  delete from public.invites where code = i.code;
  return i.owner;
end $$;
revoke all on function public.join_ledger(text) from public, anon;
grant execute on function public.join_ledger(text) to authenticated;

-- A member who leaves takes their computers out too.
create or replace function public.leave_ledger() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.drop_devices_of(auth.uid());
  delete from public.members where member = auth.uid();
end $$;
revoke all on function public.leave_ledger() from public, anon;
grant execute on function public.leave_ledger() to authenticated;

create or replace function public.remove_member(who uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.members where member = who and owner = auth.uid()) then
    perform public.drop_devices_of(who);
  end if;
  delete from public.members where member = who and owner = auth.uid();
end $$;
revoke all on function public.remove_member(uuid) from public, anon;
grant execute on function public.remove_member(uuid) to authenticated;

-- A member's computers keep the member's rights.
create or replace function public.set_member_access(who uuid, role text, accounts text[] default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if role is null or role not in ('view', 'edit') then
    raise exception 'bad_role';
  end if;
  update public.members m set role = set_member_access.role, accounts = set_member_access.accounts
    where m.owner = auth.uid() and (m.member = who or (m.device and m.added_by = who));
end $$;
revoke all on function public.set_member_access(uuid, text, text[]) from public, anon;
grant execute on function public.set_member_access(uuid, text, text[]) to authenticated;

-- ledger_info also tells which members are computers, who connected them and when.
create or replace function public.ledger_info() returns jsonb
language sql stable security definer set search_path = '' as $$
  with l as (select public.my_ledger() as id)
  select jsonb_build_object(
    'ledger', l.id,
    'role', public.my_role(),
    'accounts', to_jsonb(public.my_accounts()),
    'device', coalesce((select m.device from public.members m where m.member = auth.uid()), false),
    'owner', jsonb_build_object('id', l.id, 'email', (select u.email from auth.users u where u.id = l.id)),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.member, 'email', u.email, 'role', m.role, 'accounts', to_jsonb(m.accounts),
                                          'device', m.device, 'added_by', m.added_by, 'joined', m.joined_at) order by m.joined_at)
      from public.members m join auth.users u on u.id = m.member
      where m.owner = l.id), '[]'::jsonb))
  from l
$$;
revoke all on function public.ledger_info() from public, anon;
grant execute on function public.ledger_info() to authenticated;
