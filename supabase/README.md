# Aurex Markets database foundation

Supabase project: `bumveqjwrzqsnaaxoygp`  
Project URL: `https://bumveqjwrzqsnaaxoygp.supabase.co`

## Applied migrations
1. `20261204000100_accounts_and_ledger.sql` — customer profiles, user roles, trading accounts, ledger accounts, ledger transactions, ledger entries, signup trigger, account-opening RPC, ledger-posting RPC, balance RPC and RLS.
2. `20261204000200_revoke_public_rls_auto_enable.sql` — revoke public/anonymous execution of the platform's internal RLS automation function.
3. `20261204000300_customer_auth_profile_maintenance.sql` — profile/account updated-at triggers and optimized customer-owned RLS predicates.
4. `20261204000400_restrict_customer_account_product.sql` — restricts customer-created accounts to the currently approved standard USD, 1:100 product.

All six application tables were verified in the live project with RLS enabled. Migration history was checked after applying the changes.

## Application access model
- Supabase Auth handles email/password credentials, sessions, email confirmation and password recovery.
- Signup trigger creates a customer profile and assigns only the `customer` role.
- Customers can read their own profile, role and trading accounts.
- Customers can update only permitted profile fields.
- Trading-account creation is an authenticated RPC that binds ownership to `auth.uid()` and enforces standard USD at 1:100 leverage.
- Ledger tables have RLS enabled and no direct customer write grants.
- Balance RPC derives the balance from ledger entries.
- Ledger posting RPC is restricted to the service role and validates balanced, same-currency entries and idempotency.

## Important limitations
- Auth UI and client queries are implemented, but a full end-to-end browser signup/login test using a real email inbox has not been performed.
- The two authenticated SECURITY DEFINER RPCs are intentionally callable by signed-in users. Their bodies use `auth.uid()` for ownership; keep these functions under review and do not add arbitrary elevated operations.
- System ledger accounts have not been seeded. No customer money can be credited through the current UI.
- No payment gateway, custody, withdrawal workflow, KYC provider, admin operations console, or MT5 server is connected.
- Do not treat a pending account or a zero balance as proof of a funded or activated brokerage account.

Never put a service-role key, secret API key, wallet private key or signing secret in frontend code, GitHub, or any `VITE_` variable.
