# Products & stock

For the local replica set use separate terminals for `npm.cmd run dev:database`, `npm.cmd run local -w backend` and `npm.cmd run dev:management`. Run `npm.cmd run seed:local -w backend` once after database startup to refresh role records. Local commands use port 27117 and the development secrets in backend/.env. Normal dev:api uses the configured MongoDB URI.

1. Open Products & stock. Add a category, a product with optional HTTPS image URL, then a variant. SKU identifies a pack configuration. Quantities in production, counts, transfers and reservations are always individual units.
2. Set HQ limits per variant and tier in integer kobo per pack. Add a branch price, minimum pack count and optional start time. Changing limits retires prices for the old revision. Use GET /api/v1/prices/quote with branchId, variantId, tier and packs to look up the cheapest eligible current tier break. This is an employee lookup. Customer eligibility belongs to checkout.
3. Record a batch against an active warehouse. An inventory director or admin inspects it. Approved, rejected and quarantined totals must match production. Inspection receives approved units into inventory.
4. Review the Inventory tab. Alerts are per lot, using the variant threshold or a 30-day expiry window. Reservations hold units for 1–120 minutes, capped at the first allocated expiry. The server checks expiry every 30 seconds, up to 100 records per sweep. Allocation independently excludes expired stock.
5. Warehouse staff can request counts and transfers. A different authorized manager, director or administrator must approve. For damage or quarantine enter the remaining available quantity. The difference moves to the selected condition. Stale counts are rejected when available stock differs.
6. Dispatch from the origin. Receive at the destination. The destination directory exposes active warehouse names, codes and identifiers for routing. Look up adjustments and custody changes in Movements.

The first version uses image links, in-dashboard alerts and a single inspection per batch. It does not provide image hosting, automated outbound alerts, quarantine reinspection, returns processing or checkout. Timestamps are entered in browser local time and displayed in Lagos time. Use separate employee accounts for approval workflows.

