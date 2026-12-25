# Dependency choices

The websites were created with `create-next-app@16.5.3` (Next 16.5.3, React 19.3.1, Tailwind 4). The mobile apps were created with the official default `create-expo-app` template (Expo SDK 58, React Native 0.88.2, React 19.3.0). Each app retains its framework-compatible React version; npm workspaces install nested copies where needed.

The backend uses Express 5, Mongoose 8, JavaScript ES modules, Zod, bcrypt and jsonwebtoken. Integration dependencies are installed for later phases but are not activated until their features are implemented. No `--force` or `--legacy-peer-deps` workaround is used.

Shadcn/UI was initialized using its documented manual installation path. Button and Input source files were fetched with `shadcn view button input` from the official registry, with the `cn` import adapted to a local utility. `components.json`, CSS tokens and supporting dependencies are configured in each website. The component source remains editable in the repository.

NativeWind uses the stable v4 / Tailwind 3 integration for mobile; it is isolated from website Tailwind 4. Native dependency versions must be selected through `expo install`. SDK compatibility is checked during validation. Mapbox is deferred until the delivery phase because it requires a native development build.

Package versions and resolved transitive dependencies are preserved in the root npm lockfile. Use `npm ci` for reproducible installations once the lockfile is generated. Avoid running multiple npm install processes against the root workspace at the same time.
