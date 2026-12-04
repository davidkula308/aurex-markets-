-- Aurex Markets: allow customer leverage selection within the configured product ceiling.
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
  v_account_type text := coalesce(nullif(trim(p_account_type), ''), 'standard');
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if v_account_type <> 'standard' then
    raise exception 'Only standard trading accounts are currently available';
  end if;
  if coalesce(p_currency, '') <> 'USD' then
    raise exception 'Only USD trading accounts are currently available';
  end if;
  if p_leverage is null or p_leverage < 1 or p_leverage > 2000 then
    raise exception 'Leverage must be between 1:1 and 1:2000';
  end if;

  insert into public.trading_accounts(user_id, account_type, currency, leverage, status)
  values (v_user_id, 'standard', 'USD', p_leverage, 'pending')
  returning * into v_account;

  insert into public.ledger_accounts(code, name, account_type, normal_side, currency, owner_user_id, trading_account_id)
  values (
    'TRADING-' || v_account.account_number::text,
    'Trading account ' || v_account.account_number::text,
    'liability', 'credit', 'USD', v_user_id, v_account.id
  );

  return v_account;
end;
$$;

revoke all on function public.open_trading_account(text,char,integer) from public, anon;
grant execute on function public.open_trading_account(text,char,integer) to authenticated;
