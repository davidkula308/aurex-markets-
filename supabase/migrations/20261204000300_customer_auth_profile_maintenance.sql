-- Aurex Markets: customer profile maintenance and policy query optimization.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists customer_profiles_set_updated_at on public.customer_profiles;
create trigger customer_profiles_set_updated_at
before update on public.customer_profiles
for each row execute function private.set_updated_at();

drop trigger if exists trading_accounts_set_updated_at on public.trading_accounts;
create trigger trading_accounts_set_updated_at
before update on public.trading_accounts
for each row execute function private.set_updated_at();

drop policy if exists "Customers read own profile" on public.customer_profiles;
create policy "Customers read own profile"
on public.customer_profiles for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Customers update own profile" on public.customer_profiles;
create policy "Customers update own profile"
on public.customer_profiles for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users read own roles" on public.user_roles;
create policy "Users read own roles"
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Customers read own trading accounts" on public.trading_accounts;
create policy "Customers read own trading accounts"
on public.trading_accounts for select to authenticated
using (user_id = (select auth.uid()));

revoke all on function private.set_updated_at() from public, anon, authenticated;
