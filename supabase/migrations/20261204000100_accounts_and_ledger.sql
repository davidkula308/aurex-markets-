-- Aurex Markets: account and double-entry ledger foundation
-- Apply to a NEW Supabase project after reviewing the production deployment checklist.
-- No live payment provider or MT5 server is configured by this migration.

create extension if not exists pgcrypto;
create schema if not exists private;

create type public.account_status as enum ('pending', 'active', 'suspended', 'closed');
create type public.ledger_account_type as enum ('asset', 'liability', 'equity', 'income', 'expense');
create type public.ledger_side as enum ('debit', 'credit');
create type public.ledger_transaction_status as enum ('posted', 'reversed');

create table public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  legal_name text,
  phone_e164 text,
  country_code char(2),
  kyc_status text not null default 'not_started'
    check (kyc_status in ('not_started','pending','verified','rejected','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('customer','support','finance','compliance','admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.trading_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  account_number bigint generated always as identity unique,
  platform text not null default 'AUREX'
    check (platform in ('AUREX','MT5')),
  account_type text not null default 'standard',
  currency char(3) not null default 'USD',
  leverage integer not null default 100
    check (leverage between 1 and 2000),
  status public.account_status not null default 'pending',
  external_login text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index trading_accounts_user_idx on public.trading_accounts(user_id, created_at desc);

-- Ledger accounts are internal posting destinations. Customers cannot write to these tables.
create table public.ledger_accounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  account_type public.ledger_account_type not null,
  normal_side public.ledger_side not null,
  currency char(3) not null,
  owner_user_id uuid references auth.users(id),
  trading_account_id uuid references public.trading_accounts(id),
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  check (not (owner_user_id is not null and trading_account_id is not null))
);
create unique index one_customer_wallet_per_currency
  on public.ledger_accounts(owner_user_id, currency)
  where owner_user_id is not null and trading_account_id is null;
create unique index one_trading_account_ledger
  on public.ledger_accounts(trading_account_id)
  where trading_account_id is not null;

create table public.ledger_transactions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  idempotency_key text not null unique,
  description text not null,
  status public.ledger_transaction_status not null default 'posted',
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table public.ledger_entries (
  id bigint generated always as identity primary key,
  transaction_id uuid not null references public.ledger_transactions(id),
  ledger_account_id uuid not null references public.ledger_accounts(id),
  side public.ledger_side not null,
  amount numeric(24,8) not null check (amount > 0),
  currency char(3) not null,
  created_at timestamptz not null default now()
);
create index ledger_entries_account_idx on public.ledger_entries(ledger_account_id, created_at desc);
create index ledger_entries_transaction_idx on public.ledger_entries(transaction_id);

-- Create the customer profile on signup. A user receives no privileged role by default.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.customer_profiles(user_id, legal_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  insert into public.user_roles(user_id, role) values (new.id, 'customer');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_aurex on auth.users;
create trigger on_auth_user_created_aurex
after insert on auth.users
for each row execute function private.handle_new_user();

-- Create a trading account and its ledger wallet atomically for the authenticated customer.
create or replace function public.open_trading_account(
  p_account_type text default 'standard',
  p_currency char(3) default 'USD',
  p_leverage integer default 100
)
returns public.trading_accounts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_account public.trading_accounts;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_currency !~ '^[A-Z]{3}$' then
    raise exception 'Currency must be a three-letter uppercase code';
  end if;
  if p_leverage < 1 or p_leverage > 2000 then
    raise exception 'Leverage is outside permitted range';
  end if;

  insert into public.trading_accounts(user_id, account_type, currency, leverage, status)
  values (v_user_id, coalesce(nullif(trim(p_account_type), ''), 'standard'), p_currency, p_leverage, 'pending')
  returning * into v_account;

  insert into public.ledger_accounts(code, name, account_type, normal_side, currency, owner_user_id, trading_account_id)
  values (
    'TRADING-' || v_account.account_number::text,
    'Trading account ' || v_account.account_number::text,
    'liability', 'credit', p_currency, v_user_id, v_account.id
  );

  return v_account;
end;
$$;

-- This is the only posting entry point. It is callable only by the Supabase service role.
-- p_entries must contain at least two objects: {ledger_account_id, side, amount, currency}.
create or replace function public.post_ledger_transaction(
  p_reference text,
  p_idempotency_key text,
  p_description text,
  p_entries jsonb,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx_id uuid;
  v_item jsonb;
  v_account public.ledger_accounts;
  v_side public.ledger_side;
  v_amount numeric(24,8);
  v_currency char(3);
  v_count integer := 0;
  v_debits numeric(24,8) := 0;
  v_credits numeric(24,8) := 0;
  v_currency_count integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  if nullif(trim(p_reference), '') is null or nullif(trim(p_idempotency_key), '') is null then
    raise exception 'Reference and idempotency key are required';
  end if;
  if jsonb_typeof(p_entries) <> 'array' or jsonb_array_length(p_entries) < 2 then
    raise exception 'At least two ledger entries are required';
  end if;

  select count(distinct upper(x ->> 'currency')) into v_currency_count
  from jsonb_array_elements(p_entries) x;
  if v_currency_count <> 1 then
    raise exception 'A ledger transaction must use one currency';
  end if;

  for v_item in select value from jsonb_array_elements(p_entries)
  loop
    v_count := v_count + 1;
    v_side := (v_item ->> 'side')::public.ledger_side;
    v_amount := (v_item ->> 'amount')::numeric;
    v_currency := upper(v_item ->> 'currency')::char(3);

    if v_amount is null or v_amount <= 0 then
      raise exception 'Ledger entry amount must be positive';
    end if;
    if v_currency !~ '^[A-Z]{3}$' then
      raise exception 'Invalid entry currency';
    end if;

    select * into v_account
    from public.ledger_accounts
    where id = (v_item ->> 'ledger_account_id')::uuid
    for update;

    if not found then raise exception 'Ledger account not found'; end if;
    if v_account.currency <> v_currency then
      raise exception 'Ledger account currency mismatch';
    end if;

    if v_side = 'debit' then v_debits := v_debits + v_amount;
    else v_credits := v_credits + v_amount;
    end if;
  end loop;

  if round(v_debits, 8) <> round(v_credits, 8) then
    raise exception 'Ledger transaction is not balanced';
  end if;

  insert into public.ledger_transactions(reference, idempotency_key, description, metadata, created_by)
  values (p_reference, p_idempotency_key, p_description, coalesce(p_metadata, '{}'::jsonb), auth.uid())
  on conflict (idempotency_key) do nothing
  returning id into v_tx_id;

  if v_tx_id is null then
    select id into v_tx_id from public.ledger_transactions where idempotency_key = p_idempotency_key;
    return v_tx_id;
  end if;

  for v_item in select value from jsonb_array_elements(p_entries)
  loop
    insert into public.ledger_entries(transaction_id, ledger_account_id, side, amount, currency)
    values (
      v_tx_id,
      (v_item ->> 'ledger_account_id')::uuid,
      (v_item ->> 'side')::public.ledger_side,
      (v_item ->> 'amount')::numeric(24,8),
      upper(v_item ->> 'currency')::char(3)
    );
  end loop;

  return v_tx_id;
end;
$$;

-- Read-only balance function: balances are calculated from immutable ledger entries.
create or replace function public.get_my_trading_account_balances()
returns table (
  trading_account_id uuid,
  account_number bigint,
  currency char(3),
  balance numeric(24,8),
  status public.account_status
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    ta.id,
    ta.account_number,
    ta.currency,
    coalesce(sum(
      case
        when la.normal_side = 'credit' and le.side = 'credit' then le.amount
        when la.normal_side = 'credit' and le.side = 'debit' then -le.amount
        when la.normal_side = 'debit' and le.side = 'debit' then le.amount
        when la.normal_side = 'debit' and le.side = 'credit' then -le.amount
        else 0
      end
    ), 0)::numeric(24,8) as balance,
    ta.status
  from public.trading_accounts ta
  join public.ledger_accounts la on la.trading_account_id = ta.id
  left join public.ledger_entries le on le.ledger_account_id = la.id
  where ta.user_id = auth.uid()
  group by ta.id, ta.account_number, ta.currency, ta.status
  order by ta.created_at desc;
$$;

alter table public.customer_profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.trading_accounts enable row level security;
alter table public.ledger_accounts enable row level security;
alter table public.ledger_transactions enable row level security;
alter table public.ledger_entries enable row level security;

create policy "Customers read own profile"
on public.customer_profiles for select to authenticated
using (user_id = auth.uid());
create policy "Customers update own profile"
on public.customer_profiles for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "Users read own roles"
on public.user_roles for select to authenticated
using (user_id = auth.uid());

create policy "Customers read own trading accounts"
on public.trading_accounts for select to authenticated
using (user_id = auth.uid());

-- No direct client writes to roles, trading accounts, ledger accounts, transactions or entries.
revoke all on public.ledger_accounts, public.ledger_transactions, public.ledger_entries from anon, authenticated;
revoke insert, update, delete on public.trading_accounts from anon, authenticated;
revoke insert, update, delete on public.user_roles from anon, authenticated;
grant select on public.customer_profiles, public.user_roles, public.trading_accounts to authenticated;
grant update (legal_name, phone_e164, country_code) on public.customer_profiles to authenticated;

revoke all on function public.post_ledger_transaction(text,text,text,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.post_ledger_transaction(text,text,text,jsonb,jsonb) to service_role;
revoke all on function public.open_trading_account(text,char,integer) from public, anon;
revoke all on function public.get_my_trading_account_balances() from public, anon;
grant execute on function public.open_trading_account(text,char,integer) to authenticated;
grant execute on function public.get_my_trading_account_balances() to authenticated;

-- System ledger accounts must be provisioned by a trusted migration/operator process.
