# Aurex Markets Supabase and hosting setup

Project reference: `bumveqjwrzqsnaaxoygp`  
Project URL: `https://bumveqjwrzqsnaaxoygp.supabase.co`

## Frontend environment
Set these variables in your hosting provider's environment settings and rebuild/redeploy:

- `VITE_SUPABASE_URL=https://bumveqjwrzqsnaaxoygp.supabase.co`
- `VITE_SUPABASE_ANON_KEY=<Supabase publishable key>`

For local development, copy `.env.example` to `.env.local` and add the same values. The publishable key is designed for browser use. Never use the service-role key or a secret key in frontend code, GitHub, or a `VITE_` variable.

## Supabase Auth configuration
In Supabase Dashboard → Authentication → URL Configuration:
1. Set the Site URL to the actual deployed Aurex client portal domain.
2. Add the deployed domain as an allowed redirect URL.
3. Add `http://localhost:5173/**` for local development.
4. Keep email confirmation enabled for customer registrations.
5. Configure a working SMTP provider before production; default test email delivery is not a production mail service.

The client supports email/password registration, sign-in, sign-out, email confirmation redirect, forgot-password email and password recovery completion.

## Database
The following migrations have already been applied to project `bumveqjwrzqsnaaxoygp` and the six application tables were verified with RLS enabled:
- `20261204000100_accounts_and_ledger.sql`
- `20261204000200_revoke_public_rls_auto_enable.sql`
- `20261204000300_customer_auth_profile_maintenance.sql`
- `20261204000400_restrict_customer_account_product.sql`

Do not re-run these migrations manually against the same database. Review the migration history before any further schema change.

## Current safety boundaries
- Customer account opening creates a pending standard USD account with customer-selected leverage from 1:50 up to 1:2000. The broker must approve the account and the offered leverage.
- Customer balances are read from the ledger balance RPC.
- Customer browser sessions cannot write directly to ledger tables.
- No system custody/cash ledger accounts are seeded.
- Deposits and withdrawals are deliberately unavailable.
- No MT5 Manager/API credentials or bridge are configured.
- No admin account or admin role has been provisioned.

Before handling real funds, implement and independently review server-side payment webhooks, custody controls, system ledger accounts, idempotent deposit/withdrawal workflows, approval and dual-control rules, reconciliation, KYC/AML and sanctions screening, audit logging, monitoring, backups and regulatory requirements.
