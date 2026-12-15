# tinyweb

A Vercel-ready collection of small web tools built with Express, Prisma, PostgreSQL, and Vercel Blob.

## Tools

- Shorten URLs, create QR codes, and view recent-link click stats.
- Share files from a private Blob store with unlisted, expiring links (25 MB without an account; 100 MB when signed in).
- Move clipboard text between devices with an expiring share code, without an account.
- Encode and decode Base64 locally in the browser.
- Generate secure passwords and passphrases; hash files with SHA-256 locally.
- Customize QR codes, convert common units, encode URLs, and convert timestamps.
- Merge, reorder, rotate, extract, or split PDF pages locally in the browser.

## Accounts and shares

Accounts use email and passwords (minimum 12 characters); passwords are hashed with Node.js scrypt and sessions use HTTP-only cookies stored in PostgreSQL. Signed-in users can manage their shares and upload files up to 100 MB. Visitors can upload files up to 25 MB and share clipboard text using an 8-character code without signing in. Clipboard codes and share links expire after 1, 7, or 30 days.

Anyone with an unlisted share URL or clipboard code can access its content until it expires, so share them only with intended recipients. Email verification and password recovery are not included yet.

Before opening registration and anonymous sharing to the public, configure Vercel Firewall rate limits for `/api/auth/login`, `/api/auth/register`, `/api/shares/paste`, `/api/clipboard/*`, `/api/uploads`, and `/api/shares/complete-upload`.

## Local development

1. Use Node.js 20 or newer and install dependencies with `npm install`.
2. Copy `.env.example` to `.env`; configure `DATABASE_URL`, `DATABASE_URL_POOLED`, and `BLOB_READ_WRITE_TOKEN`.
3. Use the direct PostgreSQL URL as `DATABASE_URL` for Prisma CLI schema commands. The app uses `DATABASE_URL_POOLED` when available and falls back to `DATABASE_URL`.
4. Create/update the PostgreSQL schema with `npx prisma db push`. Run this again after schema changes, including the optional share owner and clipboard-code fields.
5. Start with `npm run dev`. The start scripts generate Prisma Client and bundle the browser app.

Vercel Blob upload completion callbacks require a publicly reachable endpoint. For local uploads, use `vercel dev` or a secure public tunnel to your local server.

## Deploy to Vercel

Vercel detects the exported Express app in `src/app.js`. Static files in `public/` are served by Vercel's CDN; the build bundles the browser-side Blob client to `public/app.js`.

1. Import this repository into Vercel and connect the existing Prisma Postgres resource to the project from **Storage**. Select the Development, Preview, and Production environments you need.
2. Create a **private** Vercel Blob store for the project and add its `BLOB_READ_WRITE_TOKEN` to the deployment environments.
3. Confirm the integration provides `DATABASE_URL` (direct) and `DATABASE_URL_POOLED` (pooled) in each selected environment. Optionally set `BASE_URL` to the canonical public URL; otherwise, Vercel's project URL is used.
4. Apply the current Prisma schema to each hosted database with `npx prisma db push`, using the direct URL, including after schema changes. This creates the account/share tables and updates existing share columns.
5. Deploy with Node.js 20 or newer. The build runs `prisma generate` and bundles the browser app.

Do not commit `.env`; keep the database and Blob credentials in Vercel's environment settings.
