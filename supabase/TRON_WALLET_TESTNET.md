# Aurex Markets — TRON Nile test wallet setup

## Safety boundary

This implementation is testnet-only. The deployed wallet API creates TRON Nile addresses, encrypts generated test private keys before storing them in the private database schema, and accepts withdrawal requests for review only. It does not sign or broadcast withdrawals. Do not fund these addresses with real assets.

TRON Nile endpoint: https://nile.trongrid.io  
Nile explorer: https://nile.tronscan.org  
Official faucet guide: https://developers.tron.network/docs/getting-testnet-tokens-on-tron

## Required Supabase Edge Function secrets

Configure these in the Supabase project's Edge Function secrets. Never commit them or paste them into chat.

- `AUREX_WALLET_ENCRYPTION_KEY`: base64-encoded 32-byte random key used for AES-256-GCM encryption of test private keys.
- `AUREX_WALLET_MONITOR_SECRET`: long random secret required by the deposit-monitor endpoint's `x-monitor-secret` header.
- `TRON_NILE_USDT_CONTRACT`: the exact TRC-20 contract address for the test USDT token actually distributed on Nile. Verify this from the official Nile explorer/token contract before setting it; do not use the mainnet USDT address.

Generate independent secrets in PowerShell (run locally; keep the output private):

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
```

Use the first output for `AUREX_WALLET_ENCRYPTION_KEY`, the second for `AUREX_WALLET_MONITOR_SECRET`.

## Deployed functions

- `aurex-tron-wallet` — JWT-protected actions: `get_wallet`, `create_wallet`, `request_withdrawal`.
- `aurex-tron-deposit-monitor` — protected monitor endpoint; requires `x-monitor-secret`. It scans confirmed TRC-20 transfers on Nile and credits a matching customer's first active trading account (or pending account if none is active) through the double-entry ledger.

The monitor is deployed but is **not scheduled**. It must be invoked by a trusted scheduler after its secret and verified Nile token contract are configured. Do not expose the monitor secret in the browser.

## Database

- `public.crypto_wallets`: public address metadata; customers can read only their own row.
- `private.crypto_wallet_key_material`: AES-GCM-encrypted test private keys; no customer access.
- `public.crypto_deposit_events`: confirmed deposit events and ledger references; customers can read only their own events.
- `public.crypto_withdrawal_requests`: customer withdrawal requests; customers can read only their own requests.
- `public.store_crypto_wallet_key`: service-role-only RPC for writing encrypted key material.
- System test asset ledger account: `ASSET-CRYPTO-TRON-USDT-TEST`.

The deposit ledger posts USDT test-token amounts 1:1 into the existing USD trading-account ledger solely for simulation. Production conversion, valuation, settlement, withdrawal signing, admin approval controls, and reconciliation remain unimplemented.

## Before any production work

1. Confirm applicable Kenyan VASP licensing and legal permissions.
2. Complete independent wallet/key-management and application security reviews.
3. Replace testnet-only constraints with a separately reviewed mainnet deployment plan; never simply change a URL.
4. Add withdrawal balance reservation, dual approval, velocity limits, address allowlisting, sanctions/AML controls, transaction simulation, signer isolation, and reconciliation.
5. Add a trusted scheduled monitor and alerting.
6. Verify exact mainnet token contract and network, confirmation/solidification policy, RPC provider, rate limits, and operational failover.
