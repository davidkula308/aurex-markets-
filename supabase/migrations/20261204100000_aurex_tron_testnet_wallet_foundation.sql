-- Aurex Markets: self-custody TRON testnet wallet foundation.
-- TESTNET ONLY. No production network, live withdrawals, or customer-fund acceptance.
create schema if not exists private;

create table public.crypto_wallets (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  network text not null default 'tron-nile' check (network = 'tron-nile'),
  asset text not null default 'USDT' check (asset = 'USDT'),
  address text not null unique,
  status text not null default 'testnet' check (status in ('testnet','disabled')),
  created_at timestamptz not null default now(),
  unique(owner_user_id, network, asset)
);
alter table public.crypto_wallets enable row level security;
create policy "Customers read own test wallets"
on public.crypto_wallets for select to authenticated
using (owner_user_id = (select auth.uid()));
grant select on public.crypto_wallets to authenticated;
revoke insert, update, delete on public.crypto_wallets from anon, authenticated;

create table private.crypto_wallet_key_material (
  wallet_id uuid primary key references public.crypto_wallets(id) on delete cascade,
  ciphertext text not null,
  iv text not null,
  key_version integer not null default 1,
  created_at timestamptz not null default now()
);
alter table private.crypto_wallet_key_material enable row level security;
revoke all on private.crypto_wallet_key_material from public, anon, authenticated;

create table public.crypto_deposit_events (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.crypto_wallets(id),
  owner_user_id uuid not null references auth.users(id),
  network text not null check (network = 'tron-nile'),
  asset text not null check (asset = 'USDT'),
  tx_hash text not null,
  event_index integer not null default 0,
  amount numeric(24,6) not null check (amount > 0),
  confirmations integer not null default 0 check (confirmations >= 0),
  status text not null default 'detected' check (status in ('detected','confirmed','credited','ignored')),
  ledger_transaction_id uuid references public.ledger_transactions(id),
  observed_at timestamptz not null default now(),
  credited_at timestamptz,
  unique(network, tx_hash, event_index)
);
alter table public.crypto_deposit_events enable row level security;
create policy "Customers read own crypto deposits"
on public.crypto_deposit_events for select to authenticated
using (owner_user_id = (select auth.uid()));
grant select on public.crypto_deposit_events to authenticated;
revoke insert, update, delete on public.crypto_deposit_events from anon, authenticated;

create table public.crypto_withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id),
  trading_account_id uuid not null references public.trading_accounts(id),
  network text not null default 'tron-nile' check (network = 'tron-nile'),
  asset text not null default 'USDT' check (asset = 'USDT'),
  destination_address text not null,
  amount numeric(24,6) not null check (amount > 0),
  fee numeric(24,6) not null default 0 check (fee >= 0),
  status text not null default 'awaiting_approval' check (status in ('awaiting_approval','approved_test','broadcast_test','confirmed_test','rejected','cancelled')),
  tx_hash text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.crypto_withdrawal_requests enable row level security;
create policy "Customers read own withdrawal requests"
on public.crypto_withdrawal_requests for select to authenticated
using (owner_user_id = (select auth.uid()));
grant select on public.crypto_withdrawal_requests to authenticated;
revoke insert, update, delete on public.crypto_withdrawal_requests from anon, authenticated;

insert into public.ledger_accounts(code,name,account_type,normal_side,currency,is_system)
values ('ASSET-CRYPTO-TRON-USDT-TEST','TRON Nile USDT test custody','asset','debit','USD',true)
on conflict (code) do nothing;

create or replace function private.post_testnet_crypto_deposit(
  p_wallet_id uuid,
  p_tx_hash text,
  p_event_index integer,
  p_amount numeric,
  p_confirmations integer
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_wallet public.crypto_wallets;
  v_account public.trading_accounts;
  v_customer_ledger uuid;
  v_system_ledger uuid;
  v_event_id uuid;
  v_ledger_tx uuid;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'Service role required' using errcode='42501';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000 then
    raise exception 'Invalid test deposit amount';
  end if;
  select * into v_wallet from public.crypto_wallets where id=p_wallet_id and network='tron-nile' and status='testnet';
  if not found then raise exception 'Test wallet not found'; end if;

  insert into public.crypto_deposit_events(wallet_id,owner_user_id,network,asset,tx_hash,event_index,amount,confirmations,status)
  values(v_wallet.id,v_wallet.owner_user_id,'tron-nile','USDT',p_tx_hash,p_event_index,p_amount,p_confirmations,'confirmed')
  on conflict(network,tx_hash,event_index) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    select id into v_event_id from public.crypto_deposit_events
    where network='tron-nile' and tx_hash=p_tx_hash and event_index=p_event_index;
    return v_event_id;
  end if;

  select * into v_account from public.trading_accounts
  where user_id=v_wallet.owner_user_id and status in ('active','pending')
  order by case when status='active' then 0 else 1 end, created_at asc limit 1;
  if not found then
    update public.crypto_deposit_events set status='ignored' where id=v_event_id;
    return v_event_id;
  end if;
  select id into v_customer_ledger from public.ledger_accounts where trading_account_id=v_account.id;
  select id into v_system_ledger from public.ledger_accounts where code='ASSET-CRYPTO-TRON-USDT-TEST';
  if v_customer_ledger is null or v_system_ledger is null then raise exception 'Ledger accounts are not provisioned'; end if;

  v_ledger_tx := public.post_ledger_transaction(
    'TRON-TEST-DEPOSIT-'||replace(p_tx_hash,'0x','')||'-'||p_event_index::text,
    'tron-test-deposit:'||p_tx_hash||':'||p_event_index::text,
    'Confirmed testnet USDT deposit',
    jsonb_build_array(
      jsonb_build_object('ledger_account_id',v_system_ledger,'side','debit','amount',p_amount,'currency','USD'),
      jsonb_build_object('ledger_account_id',v_customer_ledger,'side','credit','amount',p_amount,'currency','USD')
    ),
    jsonb_build_object('network','tron-nile','asset','USDT','tx_hash',p_tx_hash,'testnet',true)
  );
  update public.crypto_deposit_events set status='credited',ledger_transaction_id=v_ledger_tx,credited_at=now()
  where id=v_event_id;
  return v_event_id;
end;
$$;
revoke all on function private.post_testnet_crypto_deposit(uuid,text,integer,numeric,integer) from public,anon,authenticated;
grant usage on schema private to service_role;
grant execute on function private.post_testnet_crypto_deposit(uuid,text,integer,numeric,integer) to service_role;
