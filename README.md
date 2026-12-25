# BevFlow

Enterprise beverage sales, marketing and distribution management, developed in phases. Phase 2 adds [products, pricing, production and stock](documentation/workflows/STOCK.md). Customer checkout is planned for Phase 3.

The backend runs directly on Node.js with JavaScript ES modules. Use npm.cmd run dev:api for watch mode or npm.cmd start -w backend for normal startup. The build command builds the websites. The four frontend API modules and shared API client use JavaScript. Screens and shared types remain in TypeScript.

## Workspace

| Workspace | Purpose | Local port |
| --- | --- | --- |
| `backend` | Express, MongoDB, authentication and organizational APIs | 4000 |
| `frontend/management-web` | Employee operations dashboard | 3000 |
| `frontend/customer-web` | Customer registration and account access | 3001 |
| `frontend/customer-mobile` | Expo customer app foundation | Expo Metro |
| `frontend/delivery-mobile` | Expo driver app foundation | Expo Metro |
| `packages` | Shared types, validation, constants and API client | — |

## Start locally

Use Node.js 24 LTS, npm and Git. This project uses npm workspaces and a single root `package-lock.json`. Do not use pnpm or dependency conflict bypass flags.

```powershell
npm.cmd ci
# In a separate terminal for local development
npm.cmd run dev:database
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
# Set database, independent JWT secrets and your development admin credentials.
npm.cmd run seed:local -w backend
npm.cmd run local -w backend
# In separate terminals:
npm.cmd run dev:management
npm.cmd run dev:customer
```

See [local setup](documentation/workflows/LOCAL_DEVELOPMENT.md) for MongoDB replica-set setup without Docker, environment configuration, mobile devices and seed behavior. MongoDB is required for API startup. No cloud resource is automatically created.

Sign in to management with your configured seeded account, save your organization profile, create branches and warehouses, and provision employees with explicit roles and assigned branches. Customers self-register through the customer website or app. Business registration grants neither wholesale nor credit privileges.

## Development commands

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run test:policy
npm.cmd run test:e2e
npm.cmd run build
npm.cmd run format
npm.cmd run dev:customer-mobile
npm.cmd run dev:delivery-mobile
```

Tests use a temporary MongoDB replica set, never the database in `.env`. The launcher uses the installed MongoDB 8.3 executable on Windows or MONGOMS_SYSTEM_BINARY when provided. Otherwise it downloads a binary. Website builds use local Geist fonts. Native device builds need platform tooling or Expo EAS and are not part of the web build command.

## Security boundaries

- Passwords are bcrypt-hashed. Access JWTs expire after 15 minutes; refresh JWTs rotate and are stored as digests server-side. Reuse revokes the token family.
- Browser tokens stay in HttpOnly cookies. Native refresh tokens use Expo SecureStore. No secret belongs in `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*` configuration.
- APIs enforce current role grants, branch scope and input validation. Organizational writes and audit records share transactions.
- Fixed roles and permissions are seeded idempotently. Only super admins provision employees. Production seeding is disabled.
- Audit records cannot be edited or deleted through the API. Branches and warehouses deactivate instead of being deleted.
- HTTPS, secure cookies, trusted origins and same-site proxy routing are required for production. Distributed rate limiting and operational hardening belong to Phase 8.

## Integrations and deployment

Paystack, Brevo, Cloudinary, Redis/BullMQ, Socket.io, Mapbox and push notifications are not active in Phase 1. Their configuration is documented in environment examples; setting a key alone does not enable an unimplemented workflow. Native maps, background location and production remote push require development builds. No service has been deployed or paid resource created.

## Documentation

- [Progress and validation report](documentation/PROGRESS.md)
- [Architecture](documentation/architecture/OVERVIEW.md)
- [Database design](documentation/database/DESIGN.md)
- [Business rules](documentation/requirements/BUSINESS_RULES.md)
- [API guide](documentation/api/README.md)
- [Original project brief](documentation/requirements/PROJECT_BRIEF.txt)

Swagger: `http://localhost:4000/api/v1/docs`. The versioned OpenAPI document is available at `/api/v1/openapi.json`.

Official references used: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), [Express](https://expressjs.com/en/5x/starter/installing/), [Mongoose transactions](https://mongoosejs.com/docs/transactions.html), [Shadcn/UI](https://ui.shadcn.com/docs/installation/next), [NativeWind](https://www.nativewind.dev/docs/getting-started/installation).
