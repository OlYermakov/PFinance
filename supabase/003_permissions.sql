-- PFinance shared accounting: access rights of members.
-- Each member has
--   role:     'edit' (changes the data) or 'view' (only reads it);
--   accounts: null for all accounts, or the ids of the accounts they get.
-- A member with chosen accounts gets only those accounts and their records
-- (a transfer is shown when one of its two accounts is theirs), the
-- categories and the shared preferences; not the other accounts, budgets,
-- goals, recurring records or templates. They change only records whose
-- accounts are all theirs. Categories and settings are changed only by the
-- owner and by members with full access («edit», all accounts).
-- The owner chooses the rights in the invite and can change them later.
-- The server enforces all of it; the app only shows what it gets.
-- Run after 002_shared.sql. Safe to run again.

alter table public.members add column if not exists role text not null default 'edit';
alter table public.members add column if not exists accounts text[];
alter table public.members drop constraint if exists members_role_check;
alter table public.members add constraint members_role_check check (role in ('view', 'edit'));

alter table public.invites add column if not exists role text not null default 'edit';
alter table public.invites add column if not exists accounts text[];
alter table public.invites drop constraint if exists invites_role_check;
alter table public.invites add constraint invites_role_check check (role in ('view', 'edit'));

-- The caller's rights: 'owner' (their own data), 'edit' or 'view'.
create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.role from public.members m where m.member = auth.uid()), 'owner')
$$;
revoke all on function public.my_role() from public, anon;
grant execute on function public.my_role() to authenticated;

-- The accounts the caller gets: null for all.
create or replace function public.my_accounts() returns text[]
language sql stable security definer set search_path = '' as $$
  select m.accounts from public.members m where m.member = auth.uid()
$$;
revoke all on function public.my_accounts() from public, anon;
grant execute on function public.my_accounts() to authenticated;

-- Whether a row can be read with [role] and [accs].
create or replace function public.item_readable(kind text, id text, data jsonb, role text, accs text[]) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when role = 'owner' or accs is null then true
    when kind = 'account' then id = any(accs)
    when kind = 'txn' then coalesce(data ->> 'accountId', '') = any(accs) or coalesce(data ->> 'toAccountId', '') = any(accs)
    when kind = 'category' then true
    when kind = 'setting' then id = 'prefs'
    else false
  end
$$;

-- Whether a row can be written (added, changed, deleted) with [role] and [accs].
create or replace function public.item_writable(kind text, id text, data jsonb, role text, accs text[]) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when role = 'owner' then true
    when role <> 'edit' then false
    when accs is null then true
    when kind = 'txn' then coalesce(data ->> 'accountId', '') = any(accs)
      and (coalesce(data ->> 'toAccountId', '') = '' or (data ->> 'toAccountId') = any(accs))
    else false
  end
$$;

-- items: the rows of the user's ledger that their rights allow (replaces the policies of 002).
drop policy if exists items_select on public.items;
drop policy if exists items_insert on public.items;
drop policy if exists items_update on public.items;
drop policy if exists items_delete on public.items;
create policy items_select on public.items for select to authenticated
  using (user_id = (select public.my_ledger())
    and public.item_readable(kind, id, data, (select public.my_role()), (select public.my_accounts())));
create policy items_insert on public.items for insert to authenticated
  with check (user_id = (select public.my_ledger())
    and public.item_writable(kind, id, data, (select public.my_role()), (select public.my_accounts())));
create policy items_update on public.items for update to authenticated
  using (user_id = (select public.my_ledger())
    and public.item_writable(kind, id, data, (select public.my_role()), (select public.my_accounts())))
  with check (user_id = (select public.my_ledger())
    and public.item_writable(kind, id, data, (select public.my_role()), (select public.my_accounts())));
create policy items_delete on public.items for delete to authenticated
  using (user_id = (select public.my_ledger())
    and public.item_writable(kind, id, data, (select public.my_role()), (select public.my_accounts())));

-- Who shares the ledger, with everyone's rights, and the caller's own:
-- {ledger, role, accounts, owner: {id, email}, members: [{id, email, role, accounts}]}.
create or replace function public.ledger_info() returns jsonb
language sql stable security definer set search_path = '' as $$
  with l as (select public.my_ledger() as id)
  select jsonb_build_object(
    'ledger', l.id,
    'role', public.my_role(),
    'accounts', to_jsonb(public.my_accounts()),
    'owner', jsonb_build_object('id', l.id, 'email', (select u.email from auth.users u where u.id = l.id)),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.member, 'email', u.email, 'role', m.role, 'accounts', to_jsonb(m.accounts)) order by m.joined_at)
      from public.members m join auth.users u on u.id = m.member
      where m.owner = l.id), '[]'::jsonb))
  from l
$$;
revoke all on function public.ledger_info() from public, anon;
grant execute on function public.ledger_info() to authenticated;

-- A new invite code of the caller's own ledger with the rights it gives
-- (valid one day, used once). Without arguments: full access, as before.
drop function if exists public.create_invite();
create or replace function public.create_invite(role text default 'edit', accounts text[] default null) returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if exists (select 1 from public.members where member = auth.uid()) then
    raise exception 'not_owner';
  end if;
  if role is null or role not in ('view', 'edit') then
    raise exception 'bad_role';
  end if;
  delete from public.invites i where i.owner = auth.uid() or i.expires_at < now();
  c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.invites (code, owner, role, accounts) values (c, auth.uid(), role, accounts);
  return c;
end $$;
revoke all on function public.create_invite(text, text[]) from public, anon;
grant execute on function public.create_invite(text, text[]) to authenticated;

-- Joins the ledger of an invite code with the rights it gives. Returns the ledger (owner) id.
create or replace function public.join_ledger(invite text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare i public.invites;
begin
  select * into i from public.invites v
    where v.code = upper(trim(invite)) and v.expires_at > now();
  if i.owner is null then
    raise exception 'invite_invalid';
  end if;
  if i.owner = auth.uid() then
    raise exception 'invite_own';
  end if;
  if exists (select 1 from public.members where owner = auth.uid()) then
    raise exception 'has_members';
  end if;
  insert into public.members (member, owner, role, accounts) values (auth.uid(), i.owner, i.role, i.accounts)
    on conflict (member) do update set owner = excluded.owner, role = excluded.role, accounts = excluded.accounts, joined_at = now();
  delete from public.invites where code = i.code;
  return i.owner;
end $$;
revoke all on function public.join_ledger(text) from public, anon;
grant execute on function public.join_ledger(text) to authenticated;

-- The owner changes a member's rights.
create or replace function public.set_member_access(who uuid, role text, accounts text[] default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if role is null or role not in ('view', 'edit') then
    raise exception 'bad_role';
  end if;
  update public.members m set role = set_member_access.role, accounts = set_member_access.accounts
    where m.member = who and m.owner = auth.uid();
end $$;
revoke all on function public.set_member_access(uuid, text, text[]) from public, anon;
grant execute on function public.set_member_access(uuid, text, text[]) to authenticated;
