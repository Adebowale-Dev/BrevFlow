# Database design

Implemented collections:

| Model | Purpose and indexes |
| --- | --- |
| User | Identity and employee/customer role; unique normalized email; password hash excluded by default; branch references; active flag |
| Role / Permission | Seeded policy catalogue; unique names; grants defined in version-controlled policy |
| RefreshSession | SHA-256 digest of established-library JWT refresh token, family, expiry, used/revoked markers; unique digest, user/family indexes, expiry TTL |
| Organization | Singleton company profile; unique key; NGN / Africa/Lagos |
| Branch | Unique code, address, operating hours, delivery zones, delivery/pickup flags, active status |
| Warehouse | Branch reference; unique branch/code compound index; active status |
| AuditLog | Actor, action, resource and safe change fields; indexed creation timestamp; no update/delete API |

All models have timestamps. Financial records will be retained; branches and warehouses deactivate instead of being deleted. Employee profile and role assignment are currently represented by User rather than duplicated Employee records. Business verification and credit approval are independent booleans initially false; their workflows belong to later phases.

Planned collections follow the supplied brief: catalogue, variants, pricing, batches, inspection, inventory and movement/reservation ledgers; carts, orders and events; payment/evidence/refund; credit/repayment ledgers; packaging/deposits; vehicles/delivery/pickup; marketing/loyalty; support/returns/reviews/notifications/settings. They are not created as empty placeholder APIs.

Run production index migrations explicitly before traffic. Development and tests use Mongoose index initialization. All transactional deployment environments must support replica sets.

## Phase 2 additions

Category and Product link to ProductVariant by reference. SKU and optional barcode are unique. PriceBand has a unique variant/tier pair. PriceRule keeps scheduled, pending and historical prices by branch, variant, tier and band revision. ProductionBatch stores its inspection result and references a receiving warehouse. Inventory is unique per warehouse and batch, indexed for branch/variant/expiry allocation. StockMovement stores bucket deltas and references the originating record. StockReservation holds allocation lines until release or expiry. StockCount and StockTransfer store requests and reviewer identities. These collections supersede the corresponding planned entries above.
