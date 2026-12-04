# Aurex Markets

Responsive broker operations dashboard starter built with React, TypeScript and Vite.

## Run locally
```bash
npm install
npm run dev
```

## Current state
- Responsive broker operations dashboard shell
- Navigation for accounts, deposits, withdrawals, MT5 bridge, clients and settings
- Clearly labelled sample metrics and sample transaction records
- No live payment processing, custody, client authentication, ledger posting or MT5 server connection is enabled

## Production work still required
Before handling real customer funds or live trading, implement and independently review:
- Server-side authentication, role-based access control and KYC/AML workflows
- A transactional, append-only double-entry ledger with idempotency and reconciliation
- Licensed payment/custody providers and verified webhook processing
- Withdrawal approval policies, sanctions/fraud checks and secure signing
- MT5 Manager/API bridge hosted server-side with credentials kept out of the browser
- Audit logs, monitoring, backups, incident response and regulatory/legal review

Never treat the dashboard's sample balances or transactions as real funds.
