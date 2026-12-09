-- PFinance sync: one table for all synced records (accounts, categories,
-- transactions, budgets, settings). Each user sees only their own rows.

create table if not exists public.items (
  user_id    uuid    not null default auth.uid() references auth.users(id) on delete cascade,
  kind       text    not null check (kind in ('account','category','txn','budget','setting')),
  id         text    not null,
  data       jsonb   not null,
  updated_at bigint  not null,             -- time of the change on the device (ms)
  deleted    boolean not null default false,
  server_at  timestamptz not null default now(),  -- when the server received it
  primary key (user_id, kind, id)
);
create index if not exists items_user_server_at on public.items (user_id, server_at);

-- Last change wins: an older change never overwrites a newer one.
create or replace function public.items_before_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.server_at := now();
  return new;
end $$;
drop trigger if exists items_before_write on public.items;
create trigger items_before_write before insert or update on public.items
  for each row execute function public.items_before_write();

-- Access: only signed-in users, only their own rows.
alter table public.items enable row level security;
revoke all on public.items from anon, authenticated;
grant select, insert, update, delete on public.items to authenticated;

drop policy if exists items_select on public.items;
drop policy if exists items_insert on public.items;
drop policy if exists items_update on public.items;
drop policy if exists items_delete on public.items;
create policy items_select on public.items for select to authenticated
  using (user_id = (select auth.uid()));
create policy items_insert on public.items for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy items_update on public.items for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy items_delete on public.items for delete to authenticated
  using (user_id = (select auth.uid()));

-- "Delete account" button in the app (App Store requirement):
-- removes the user and, through the cascade, all their data.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
