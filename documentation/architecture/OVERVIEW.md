# Phase 1 architecture

BevFlow uses npm workspaces, two Next.js App Router websites, two Expo Router applications, and an Express modular monolith. MongoDB must run as a replica set (Atlas is supported) so organizational writes and audit records commit together. Local development does not require Docker.

Identity owns users, fixed role grants, password hashing, access JWTs and rotating refresh sessions. Organization owns the singleton company profile, branches, warehouses and employee provisioning. Controllers parse validated inputs and call services; services enforce branch scope and own transactions. Query helpers centralize scope filters. Authorization is enforced server-side on every protected operation.

Browser sessions use HttpOnly, SameSite=Strict cookies; production requires HTTPS and same-site web/API domains. Requests require JSON and trusted origins. Mobile clients explicitly request bearer tokens and store refresh tokens with Expo SecureStore. Access tokens expire after 15 minutes; refresh tokens expire after seven days. Logout revokes the refresh family; access tokens remain valid until expiry unless the user is deactivated. The current user role and branch assignments are read from the database on every request and mapped to grants in code, never trusted from client claims.

Redis/BullMQ, Socket.io, Paystack, Brevo and Cloudinary dependencies are reserved for later phases. No network clients or background jobs are enabled for them in Phase 1. No simulated payment, notification, inventory or sales endpoints exist.

Future modules: catalogue and pricing → production and inventory ledger → ordering and reservation → payments, credit and packaging → logistics → marketing. Financial workflows require idempotency keys, transactions and independent approvals. Persist money as integer kobo and stock in consistent base units.
