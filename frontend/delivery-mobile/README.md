# BevFlow Delivery mobile

Expo Router / TypeScript foundation. Authentication uses the live BevFlow API, memory-only access tokens and SecureStore refresh tokens on native devices. Customer registration is available in the customer app; driver accounts are provisioned by administrators.

From the repository root, run `npm.cmd run dev:delivery-mobile`. Copy this folder's `.env.example` and set the public API URL to your development computer's LAN IP. No private secrets belong in mobile configuration.

Run `npm.cmd run typecheck -w delivery-mobile`, `npm.cmd run lint -w delivery-mobile` and `npm.cmd run export:check -w delivery-mobile`. Use the matching SDK 58 Expo Go version. NativeWind is configured with its stable v4 integration and Tailwind 3; the websites use Tailwind 4 independently.

Native Mapbox, background location and production push notifications will require development builds in later phases. They are not activated here. See [local development](../../documentation/workflows/LOCAL_DEVELOPMENT.md).
