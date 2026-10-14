# WashNow

WashNow is a responsive Expo/React Native platform for customers, car-wash operators, and platform administrators. It runs on web, Android, and iOS from one TypeScript codebase.

## What is included

- Customer station discovery, vehicle garage, single-screen smart booking, one-click rebooking, QR passes, cancellation, rescheduling, and booking tracking
- Editable customer profiles with contact details, language, notification preferences, and optional business invoicing
- Privacy-safe operator queue that exposes vehicle model, plate, and color but never customer identity
- Physically separated customer, worker, owner, and super-admin portals
- Publishable station availability by date/time and manual walk-in wash creation
- Administrator network dashboards
- Complete Supabase authentication with sign-up, animated OTP verification, passwordless OTP login, forgotten-password, secure password reset, and database-backed roles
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
5. In Supabase Authentication > Email Templates, include `{{ .Token }}` in both the **Confirm signup** and **Magic Link** templates so the app can display six-digit OTP verification.
6. Add the deployed app URL to Supabase Authentication > URL Configuration > Redirect URLs.
7. Start the app with `npm run web`.

After applying `202609210007_role_segregation.sql`, enable `public.custom_access_token_hook` in Supabase Authentication > Hooks. New access tokens then include the `app_role` claim used by the router and database authorization helpers. Sign out and back in after changing a role so the token is refreshed.

Only the Supabase anonymous key belongs in the client. Keep service-role keys, payment credentials, webhook secrets, and messaging credentials in server-side functions or a secrets manager.

New accounts begin as customers. Owners can create invitations for workers and co-owners from the team screen; connect the invitation records to your transactional-email or Supabase Edge Function before launch. The database prevents users from elevating their own role. Workers receive their queue only through `get_worker_queue()`, which excludes customer identity and revenue, and cannot access team administration or centre settings.

## Web hosting and security headers

`npm run build:web` produces a static `dist/`. The export itself emits no HTTP
security headers, so they are supplied by the host:

| Host | Configuration | Status |
|---|---|---|
| Netlify, Cloudflare Pages | `public/_headers` | copied into `dist/` automatically |
| Vercel | `vercel.json` | read at build time |
| nginx, Apache, Firebase | see below | must be added by hand |

nginx equivalent:

```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://images.unsplash.com; font-src 'self' data:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" always;
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
```

The policy allows `https://*.supabase.co` and `wss://*.supabase.co` so every
project ref is covered without templating the deploy URL into the file.
`style-src` needs `'unsafe-inline'` because react-native-web applies styles as
inline attributes. Verify the policy against a real deploy after changing the
web renderer, and drop `camera=(self)` from `Permissions-Policy` if the plate
scanner screens in `screens/` never ship.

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
