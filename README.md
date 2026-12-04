# Aurex Markets

Responsive Aurex Markets client portal built with React, TypeScript, Vite and Supabase.

## Implemented
- Supabase email/password registration, sign-in, sign-out and password reset.
- Customer profile creation on signup through a database trigger.
- Authenticated customer overview and profile editing.
- Customer trading-account creation through a protected database RPC, with selectable leverage from 1:50 to 1:2000.
- Account list and balances calculated from the double-entry ledger.
- Per-customer row-level access controls and server-side account ownership checks.
- Responsive desktop and mobile client portal.
- Funding page clearly disabled until payment and custody services are implemented.

## Run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` and in the hosting provider's environment settings. The second value is the Supabase publishable key. Never expose a service-role or secret key in the browser.

## Current backend status
The account and ledger migrations have been applied to the dedicated Supabase project. Six public tables have RLS enabled. Customer signup creates a customer profile and customer role. Account balances are calculated from posted ledger entries, not from editable browser values.

## Not yet live
- No deposit gateway or crypto custody integration.
- No withdrawal execution or customer funding requests.
- No system ledger cash/custody accounts seeded for real-money posting.
- No KYC vendor, AML/sanctions screening, or compliance approval workflow.
- No MT5 Manager/API bridge or live trading server.
- No broker admin console or privileged admin user provisioned.

The portal does not accept or move real customer funds. Do not advertise trading or funding as live until provider, custody, compliance, operational, regulatory and security reviews are complete.
