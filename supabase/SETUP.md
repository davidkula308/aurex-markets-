# Aurex Markets Supabase setup

Project reference: `bumveqjwrzqsnaaxoygp`

Project URL:
`https://bumveqjwrzqsnaaxoygp.supabase.co`

## 1. Configure the frontend

1. In the Supabase dashboard, open **Project Settings → API** (or **API Keys**).
2. Copy the **publishable key** (preferred) or legacy **anon** key.
3. In the deployment environment, add:
   - `VITE_SUPABASE_URL=https://bumveqjwrzqsnaaxoygp.supabase.co`
   - `VITE_SUPABASE_ANON_KEY=<your publishable/anon key>`
4. For local development, copy `.env.example` to `.env.local` and fill in the key.

The publishable/anon key is intended for browser use. Never put the service-role or secret key in frontend code, GitHub, or a VITE_ variable.

## 2. Apply the database migration

Review and apply the SQL migration in `supabase/migrations/` using the Supabase SQL Editor or Supabase CLI. Do not enable live deposits or withdrawals until the migration has been applied and tested.

## 3. Important current status

- The project URL is configured in the example environment file.
- The frontend Supabase client is scaffolded.
- The database migration is committed but has not been applied to this Supabase project by this repository workflow.
- No payment gateway, crypto custody, withdrawal execution, or MT5 server is connected yet.
- Do not store private keys, service-role keys, exchange secrets, or wallet signing secrets in the browser.

Before handling real customer funds, add server-side Edge Functions, admin authorization, audit logging, reconciliation, withdrawal approvals, provider webhooks, and independent security review.
