# Account and ledger foundation

This repository contains the first database migration for Aurex Markets.

## Supabase setup
1. Create a dedicated Supabase project for Aurex Markets (do not reuse another app's project).
2. Install the Supabase CLI and link this repository to that project.
3. Review and apply `supabase/migrations/20261204000100_accounts_and_ledger.sql`.
4. Configure Auth providers, redirect URLs, email verification and production secrets in Supabase.
5. Never put the Supabase service-role key in the browser or commit it to GitHub.

## What the migration provides
- Customer profile and default customer role on Auth signup.
- Trading-account creation through an authenticated RPC.
- A separate ledger account for every trading account.
- Double-entry transaction and entry tables.
- Server-only ledger posting with balanced-entry validation and idempotency.
- Read-only balance calculation from ledger entries.
- Row-level security and no customer direct ledger writes.

## Important limitations
- This is a schema foundation, not a deployed backend. It has not been applied to a Supabase project or tested against live credentials.
- The service-role posting RPC is intended to be called only by trusted server-side functions after authentication, authorization, business validation and audit logging.
- Seed system ledger accounts (cash/crypto custody asset, client funds liability, clearing and suspense accounts) through a reviewed privileged migration before posting any real deposit or withdrawal.
- Deposit and withdrawal workflows, payment webhooks, KYC gates, reconciliation, admin approval policies, and MT5 Manager/API integration are separate implementation stages.
- No sample dashboard balance should be treated as customer funds.
