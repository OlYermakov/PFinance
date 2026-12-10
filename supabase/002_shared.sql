-- PFinance shared accounting: several people keep one common set of data.
-- A ledger is the data of one user (its owner, items.user_id). The owner
-- makes an invite code; whoever enters it becomes a member and from then on
-- reads and writes the owner's rows instead of their own. A member's own
-- rows stay on the server untouched and come back if they leave.
-- Run after 001_items.sql. Safe to run again.

create table if not exists public.members (
  member    uuid primary key references auth.users(id) on delete cascade,
  owner     uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  check (member <> owner)
);
create index if not exists members_owner on public.members (owner);

create table if not exists public.invites (
  code       text primary key,
  owner      uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '1 day'
);

-- Reached only through the functions below.
alter table public.members enable row level security;
alter table public.invites enable row level security;
revoke all on public.members from public, anon, authenticated;
revoke all on public.invites from public, anon, authenticated;

-- The ledger the signed-in user works in: the owner they joined, or their own.
create or replace function public.my_ledger() returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.owner from public.members m where m.member = auth.uid()), auth.uid())
$$;
revoke all on function public.my_ledger() from public, anon;
grant execute on function public.my_ledger() to authenticated;

-- items: the rows of the user's ledger (replaces the policies of 001).
alter table public.items alter column user_id set default public.my_ledger();
drop policy if exists items_select on public.items;
drop policy if exists items_insert on public.items;
drop policy if exists items_update on public.items;
drop policy if exists items_delete on public.items;
create policy items_select on public.items for select to authenticated
  using (user_id = (select public.my_ledger()));
create policy items_insert on public.items for insert to authenticated
  with check (user_id = (select public.my_ledger()));
create policy items_update on public.items for update to authenticated
  using (user_id = (select public.my_ledger())) with check (user_id = (select public.my_ledger()));
create policy items_delete on public.items for delete to authenticated
  using (user_id = (select public.my_ledger()));

-- Who shares the ledger: {ledger, owner: {id, email}, members: [{id, email}]}.
create or replace function public.ledger_info() returns jsonb
language sql stable security definer set search_path = '' as $$
  with l as (select public.my_ledger() as id)
  select jsonb_build_object(
    'ledger', l.id,
    'owner', jsonb_build_object('id', l.id, 'email', (select u.email from auth.users u where u.id = l.id)),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.member, 'email', u.email) order by m.joined_at)
      from public.members m join auth.users u on u.id = m.member
      where m.owner = l.id), '[]'::jsonb))
  from l
$$;
revoke all on function public.ledger_info() from public, anon;
grant execute on function public.ledger_info() to authenticated;

-- A new invite code of the caller's own ledger (valid one day, used once).
create or replace function public.create_invite() returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if exists (select 1 from public.members where member = auth.uid()) then
    raise exception 'not_owner';
  end if;
  delete from public.invites where owner = auth.uid() or expires_at < now();
  c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.invites (code, owner) values (c, auth.uid());
  return c;
end $$;
revoke all on function public.create_invite() from public, anon;
grant execute on function public.create_invite() to authenticated;

-- Joins the ledger of an invite code. Returns the ledger (owner) id.
create or replace function public.join_ledger(invite text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  select i.owner into o from public.invites i
    where i.code = upper(trim(invite)) and i.expires_at > now();
  if o is null then
    raise exception 'invite_invalid';
  end if;
  if o = auth.uid() then
    raise exception 'invite_own';
  end if;
  if exists (select 1 from public.members where owner = auth.uid()) then
    raise exception 'has_members';
  end if;
  insert into public.members (member, owner) values (auth.uid(), o)
    on conflict (member) do update set owner = excluded.owner, joined_at = now();
  delete from public.invites where code = upper(trim(invite));
  return o;
end $$;
revoke all on function public.join_ledger(text) from public, anon;
grant execute on function public.join_ledger(text) to authenticated;

-- A member goes back to their own data.
create or replace function public.leave_ledger() returns void
language sql security definer set search_path = '' as $$
  delete from public.members where member = auth.uid()
$$;
revoke all on function public.leave_ledger() from public, anon;
grant execute on function public.leave_ledger() to authenticated;

-- The owner removes a member (who goes back to their own data).
create or replace function public.remove_member(who uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.members where member = who and owner = auth.uid()
$$;
revoke all on function public.remove_member(uuid) from public, anon;
grant execute on function public.remove_member(uuid) to authenticated;
