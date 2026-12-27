# Ceylon Drive

A Next.js App Router rental site for Sri Lankan event hires and tours. Guests reserve a fixed-price package without an account or online payment. The admin reviews the request and contacts the guest directly.

## Local setup

Use Node.js 24 or newer and npm. For a fresh clone, run the following commands from the project root.

```sh
npm ci
cp .env.example .env.local
(umask 077 && node scripts/password.mjs > .env.admin.local)
npm run dev
```

Open [the website](http://localhost:3000) or [the admin panel](http://localhost:3000/admin). The initial local password is in the ignored file `.env.admin.local`. Keep both files private. The first login attempt initializes the admin credential in MongoDB from `ADMIN_HASH`. After initialization the database controls sign-in. Changing the environment variable alone does not reset the password.

Go to **Admin → Security → Change password**. Enter the current password, choose a unique password of 15–128 characters and confirm it. Save it in a password manager. This invalidates all sessions. The original local password file is not updated.

For recovery only, an operator with database access can run `node --env-file=.env.local scripts/password.mjs --reset` in a private terminal. Verify the target database first. This replaces the current password immediately, signs out all sessions and prints a random password once. Do not log the output.

With the example URI, the dev command starts a loopback MongoDB replica set on port 27027 if needed. The first run downloads MongoDB. Local data lives in `.cache/rental-db`. Clearing this directory loses local changes. Use `npm run db` to run it separately. A custom URI should include the database name and point to an existing replica set or Atlas cluster.

## Manage rentals

1. In Site settings, update the business name, service area, phone, email, home copy, banner and About page. Use a wide banner with the subject on the right.
2. Create a vehicle for each physical car. Add at least one package under Packages. A package specifies Hire or Tour, whole hours, price in LKR and included services. Hide a vehicle to pause new bookings.
3. Check Reservations for pending requests. Use Approve or open View to edit, reject, cancel or delete. The list refreshes every 30 seconds. Call or email the guest to communicate the decision. There is no automatic messaging.
4. Manage Gallery and FAQ independently. Uploaded images are public. Use JPG, PNG or WebP up to 5 MB and 24 megapixels.

All times use Sri Lanka time. A pending or confirmed reservation blocks that vehicle across every package from pick-up until the scheduled end. Back-to-back trips are allowed. Pending holds have no early timeout. Rejecting, cancelling or deleting frees the interval. The original price stays with the reservation unless the selected package or start changes. A guest can request a start within the next 730 days.

## Code and checks

- `app/(site)` serves public pages. `app/admin` loads the console after a session check. `app/api` handles requests and images.
- `lib/model.ts` defines shared Zod contracts. `lib/store.ts` checks availability and snapshots package details. Schedule writes touch one shared document inside a MongoDB transaction to serialize conflicting requests. This favors simplicity for a small fleet.
- `lib/security.ts` manages password checks, server sessions, request limits and body sizes. `proxy.ts` generates a fresh script nonce per page.
- `app/globals.css` holds theme colors. The Dosis font is served locally. The public site uses Next Image and WebP.

Run `npm run lint`, `npm test` and `npm run build`. After building, `npx playwright test tests/password.spec.ts` verifies password changes against a temporary database on an isolated app server using port 3197. Integration tests start a separate temporary database. For browser checks, start the demo on port 3000, install Chromium with `npx playwright install chromium --only-shell`, then run `npx playwright test tests/rental.spec.ts`. Browser tests create and remove records in the running demo. Use a disposable local database.

## Before going live

- Set `SITE_URL` to the exact public HTTPS origin at build time and runtime. Rebuild after changing it. Configure `MONGODB_URI` with restricted database access, TLS and backups. Use a separate production database.
- Generate a separate password and store its `ADMIN_HASH` in your deployment secrets. Store the password in a password manager. The admin uses one shared account with eight-hour sessions. Consider an identity gateway with MFA for the admin path.
- Keep `TRUST_PROXY=false` unless a trusted reverse proxy overwrites `X-Real-IP` and blocks direct access. Limits are shared by default. With that proxy setting they apply per address. Configure edge limits and monitor unwanted holds before opening public reservations.
- Replace the automatically seeded demo vehicles, generated artwork, contact details, prices and terms. Set a retention policy for guest data. Check mobile layouts with real content and verify a booking on staging.
- Run `npm run build` and `npm start` on a Node host. Verify the canonical links, `/robots.txt` and `/sitemap.xml`, then submit the live sitemap in Search Console.
