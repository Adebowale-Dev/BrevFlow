# Phase 2 review

The management dashboard includes eleven Products & stock tabs. See [workflow and limitations](workflows/STOCK.md). The JavaScript service, models, validation and routes live in backend/src/modules/stock. No new packages were required. The local launcher bypasses the invalid configured SRV hostname for development only.

Validation passed for 23 backend tests including the stock lifecycle, 14 policy checks, two browser flows including catalogue creation, dashboard type checking and production build. Backend lint passed. Management lint retains the existing TanStack Table compiler warning. Browser coverage does not extend to every stock action. Vitest now uses threads after Windows worker IPC failures. Phase 3 ordering has not started.

# Phase 1 progress

Phase 1 is ready for review. Phase 2 has not started.

## Backend language change

The backend and tests now use JavaScript ES modules. Node runs the API and seed directly. Backend lint, 22 integration tests and 14 role checks passed. Vitest runs files sequentially following a worker IPC failure on Windows. Frontend API modules and the shared HTTP client use JavaScript. Screens and shared types retain TypeScript.

## Implemented source

- npm workspace structure, Git, environment examples, TypeScript, lint and formatting configurations.
- Official Next.js scaffolds for management and customer websites; official Expo SDK 58 scaffolds for customer and delivery apps.
- Express API under `/api/v1`, environment validation, replica-set connectivity checks, Pino logging and redaction, Helmet, origin checks, JSON validation, rate limiting and centralized errors.
- bcrypt password hashing, short-lived JWT access, rotating refresh sessions, refresh replay revocation, logout and current-user endpoint.
- All fourteen roles with granular grants and server-enforced branch scope. Public registration cannot grant employee roles or business privileges.
- Organization profile, branch and warehouse create/read/update/deactivate, scoped employee listing and admin provisioning, role/permission catalogue and read-only audit log.
- Transactional audit writes, unique indexes and configurable development seeding without hardcoded production credentials.
- Management dashboard, forms, responsive navigation, light/dark theme, scoped metrics, table search/filter/pagination, loading/error/empty states.
- Customer web registration/login/account screen; mobile sign-in and SecureStore session foundation.
- OpenAPI/Swagger with Bearer authentication, local setup, architecture, business rules and database documentation.
- Backend integration tests and browser end-to-end tests passed.

## Validation on 23 December 2026

- All 14 role policy tests passed. Run with npm run test:policy.
- All 21 API integration tests and the separate seed test passed using isolated MongoDB 8.3.7 replica sets. The second seed preserved the original password hash.
- Workspace and shared TypeScript checks passed. Lint passed with one React Compiler warning about TanStack Table memoization.
- Both Next.js production builds passed. The JavaScript API needs no compilation. Both Edge tests passed against an isolated API. They covered management sign-in, branch and warehouse creation, audit history, mobile navigation, customer registration and logout.
- Both Android exports passed. Expo offline dependency checks passed using official npm archives for SecureStore 58.0.4, Notifications 58.1.12 and Application 58.1.2. Device and iOS behavior remain unverified.
- The clean lockfile supports npm workspaces. Development MongoDB started on 27117 and the seed completed. The local environment file is ignored by Git.

## External setup

Normal API startup needs a configured MongoDB replica set and generated JWT secrets. No persistent database or admin credentials are supplied by this repository. Tests use isolated ephemeral replica sets. External payment, messaging, storage, queues and maps are inactive until their planned phases. No deployment or paid resource has been created.

