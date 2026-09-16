# WashNow

WashNow is a responsive Expo/React Native platform for customers, car-wash operators, and platform administrators. It runs on web, Android, and iOS from one TypeScript codebase.

## What is included

- Customer station discovery, vehicle garage, four-step booking confirmation, QR passes, cancellation, rescheduling, and booking tracking
- Operator booking queue and guarded status transitions
- Administrator network dashboards
- Supabase email/password authentication with database-backed roles
- PostgreSQL schema, row-level security, audit history, collision-safe bay allocation, and optimistic concurrency
- Explicit local demo mode for design reviews without a backend
- Responsive layouts, reduced-motion support, loading/error/empty states, linting, tests, and CI

## Run the demo

```bash
npm install
npm run web
```

Demo mode is enabled by default and stores its sample state locally. Native development uses `npm run android` or `npm run ios` with the relevant toolchain.

## Connect the production backend

1. Create a Supabase project and install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).
2. Apply every SQL file in `supabase/migrations/` in filename order, then optionally load `supabase/seed.sql`.
3. Copy `.env.example` to `.env` and provide the project URL and public anonymous key.
4. Set `EXPO_PUBLIC_ENABLE_DEMO_MODE=false`.
5. Start the app with `npm run web`.

Only the Supabase anonymous key belongs in the client. Keep service-role keys, payment credentials, webhook secrets, and messaging credentials in server-side functions or a secrets manager.

New accounts begin as customers. Assign operator/admin membership through a trusted server-side administration flow, not from the client. The database intentionally prevents users from elevating their own role.

## Quality and release commands

```bash
npm run check
npm run build:web
npx expo-doctor
```

`npm run check` runs TypeScript, domain tests, and ESLint. GitHub Actions repeats these checks and creates a production web export on every pull request and push to `main`.

Before a public launch, configure production payment and messaging providers, deploy server-side webhooks/functions, add monitoring credentials, complete privacy/terms content, test RLS with all three roles, and run device/browser accessibility and payment recovery tests.

## Design archive

The original Stitch reference is preserved in `screens/`: 28 HTML canvases, 28 PNG captures, a shared design specification, and journey maps in `SCREEN_MAP.md` and `screens/INDEX.md`.
