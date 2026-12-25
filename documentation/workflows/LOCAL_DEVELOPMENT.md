# Local development

Use Node.js 24 LTS and npm. On Windows, use `npm.cmd` / `npx.cmd` if PowerShell's execution policy blocks the `.ps1` launchers. Do not change system execution policy merely to run npm.

1. Run `npm.cmd install` from the repository root.
2. If no local environment file exists, copy `backend/.env.example` to `backend/.env`.
3. Configure `MONGODB_URI` for MongoDB Atlas or a local replica set. For a development-only database without installing MongoDB or Docker, run `npm.cmd run dev:database` in its own terminal. It uses the installed Windows MongoDB 8.3 executable or downloads MongoDB on first use, listens on localhost:27117, and persists data in ignored `.local/mongodb`. The example URI already matches it. Alternatively, with a local MongoDB installation, run `mongod --port 27117 --replSet rs0 --bind_ip 127.0.0.1 --dbpath <your-data-directory>` and initialize it once using `mongosh --port 27117 --eval "rs.initiate()"`. Standalone deployments are rejected.
4. Generate two independent secrets with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`; set the JWT variables. Do not use example placeholders.
5. Set `SEED_ADMIN_EMAIL` and a strong `SEED_ADMIN_PASSWORD` (12–72 UTF-8 bytes). Run `npm.cmd run seed`. This is an idempotent development seed; it does not replace existing passwords or create sample sales data.
6. Run `npm.cmd run dev:api`, `npm.cmd run dev:management`, and `npm.cmd run dev:customer` in separate terminals.
7. Visit management at `http://localhost:3000`, customer at `http://localhost:3001`, Swagger at `http://localhost:4000/api/v1/docs`.
8. Sign in to management with the seeded account. Save the company profile, create branches and warehouses, then create employee accounts with explicit branch assignments.

Websites proxy `/api/v1` to `API_PROXY_TARGET` (default `http://localhost:4000`). Keep frontend public configuration free of backend secrets. Production must use HTTPS, secure cookies, trusted origins and same-site proxy routing; deployment is not included in this phase.

For phones, copy the mobile `.env.example` and set `EXPO_PUBLIC_API_URL` to the computer's LAN address, not localhost. Start `npm.cmd run dev:customer-mobile` or `npm.cmd run dev:delivery-mobile`. Use a matching Expo Go release or a development build. Native SecureStore persists only refresh tokens; access tokens remain in memory. Web previews of the mobile apps intentionally use memory-only sessions.

Mapbox native maps, background location and production remote push notifications need development builds and device permissions. They are not enabled in Phase 1. Camera/location permissions are not requested until the corresponding workflows exist.

Backend integration tests use the installed MongoDB binary when detected or download one on first run and start an isolated replica set. They never connect to your configured development/production database. Network restrictions can prevent that first binary download.
