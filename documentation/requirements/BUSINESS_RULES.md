# Business rules

## Enforced in Phase 1

- Public registration can only create individual or business customers.
- Business registration grants neither verified wholesale access nor credit approval.
- All fourteen roles have explicit grants. Unimplemented module permissions are not invented.
- Only super admins create branches, provision employees and update organization policy.
- Executives and inventory directors can read across branches within their grants; other employees operate only in assigned branches.
- Branch managers can update assigned branches and manage their warehouses, but cannot create branches or grant employee privileges.
- Warehouse branch ownership is immutable. Branch and warehouse codes are unique within their defined scope.
- Auditable organizational writes commit with their audit record in one transaction.
- Development seeding never changes an existing password or elevates an existing customer.
- No public delete operation exists for users, organizational records or audit logs.

## Required in subsequent phases

One branch and one purchase method per order. Server-calculated integer-kobo totals and immutable price snapshots. FEFO stock allocation, nonnegative inventory and movement ledgers. Verified business status and separate credit approval. Available credit subtracts debt and pending commitments atomically. Separate order, payment and fulfilment state machines. Verified idempotent payments before processing. Inspected returned stock remains quarantined. Deposits and money collected remain separate from sales and receivables. Maker/checker approvals for sensitive changes. Consent-aware marketing and operational-only location tracking.

## Phase 2

HQ admins maintain product definitions and price bands. Branch managers set scoped prices. Finance or another authorized approver reviews exceptions. A requester cannot approve their own transfer, exception or physical adjustment. Only approved inspection units enter available stock. FEFO uses expiry and then lot ID. Transfers move units into transit at dispatch and to the destination at receipt. Expired incoming units are never made available. All balance changes are transactional and ledger-backed.
