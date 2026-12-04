create or replace function public.store_crypto_wallet_key(
  p_wallet_id uuid,
  p_ciphertext text,
  p_iv text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'Service role required' using errcode='42501';
  end if;
  if length(coalesce(p_ciphertext,'')) < 20 or length(coalesce(p_iv,'')) < 8 then
    raise exception 'Encrypted key material is invalid';
  end if;
  if not exists(select 1 from public.crypto_wallets where id=p_wallet_id and network='tron-nile') then
    raise exception 'Test wallet not found';
  end if;
  insert into private.crypto_wallet_key_material(wallet_id,ciphertext,iv,key_version)
  values(p_wallet_id,p_ciphertext,p_iv,1)
  on conflict(wallet_id) do nothing;
end;
$$;
revoke all on function public.store_crypto_wallet_key(uuid,text,text) from public,anon,authenticated;
grant execute on function public.store_crypto_wallet_key(uuid,text,text) to service_role;
