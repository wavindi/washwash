# WashNow

WashNow is an Expo/React Native booking platform with three connected experiences:

- Client: discover stations, book a wash, manage vehicles, and follow bookings.
- Business owner: monitor bays and revenue, manage requests, schedules, and staff.
- Administrator: oversee users, partners, stations, and platform performance.

The same codebase adapts to desktop web, mobile browsers, Android, and iOS.

## Run locally

```bash
npm install
npm run web
```

For native development, run `npm run android` or `npm run ios` with the relevant emulator/toolchain. Build the production web app with `npm run build:web`; output is written to `dist/`.

The current app is a fully navigable MVP using local persistent demo data. Client bookings flow into the business portal, business status changes are reflected for the client, and bookings, vehicles, and the selected portal survive browser refreshes. Motion is responsive and respects the device's reduced-motion accessibility setting.

## Design archive

This workspace contains a local archive of the **WashNow Car Booking Platform** Stitch project.

- `screens/` contains one folder per design canvas.
- Every implemented canvas has its original `code.html` and a `screen.png` capture.
- `screens/washnow_precision_automotive/DESIGN.md` contains the shared design system.
- `SCREEN_MAP.md` explains the product journeys and how the screens connect.
- `screens/INDEX.md` is the complete screen inventory.

Archive status: **28 screen implementations, 28 PNG captures, and 1 shared design-system specification.**
