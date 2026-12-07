# tinyweb

A Vercel-ready collection of small web tools built with Express, Prisma, PostgreSQL, and Vercel Blob.

## Tools

- Shorten URLs, create QR codes, and view recent-link click stats.
- Share files from a private Blob store with unlisted, expiring links.
- Share text snippets with unlisted, expiring links.
- Encode and decode Base64 locally in the browser.

## Accounts and shares

Creating or managing file and paste shares requires an account. Accounts use email and passwords (minimum 12 characters); passwords are hashed with Node.js scrypt and sessions use HTTP-only cookies stored in PostgreSQL. Email verification and password recovery are not included yet.

Recipients do not need an account. Anyone with an unlisted share URL can access its content until it expires, so treat share links like passwords. Shares default to 7 days and can be set to 1, 7, or 30 days. File uploads are limited to 100 MB, and private Blob storage applies the same expiry to uploaded files.

Before opening registration to the public, configure Vercel Firewall rate limits for `/api/auth/login` and `/api/auth/register`.

## Local development

1. Use Node.js 20 or newer and install dependencies with `npm install`.
2. Copy `.env.example` to `.env`; configure `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`.
3. Create/update the PostgreSQL schema with `npx prisma db push`.
4. Start with `npm run dev`. The start scripts generate Prisma Client and bundle the browser app.

Vercel Blob upload completion callbacks require a publicly reachable endpoint. For local uploads, use `vercel dev` or a secure public tunnel to your local server.

## Deploy to Vercel

Vercel detects the exported Express app in `src/app.js`. Static files in `public/` are served by Vercel's CDN; the build bundles the browser-side Blob client to `public/app.js`.

1. Import this repository into Vercel and connect a PostgreSQL database.
2. Create a **private** Vercel Blob store for the project and add its `BLOB_READ_WRITE_TOKEN` to the deployment environments.
3. Set `DATABASE_URL`. Optionally set `BASE_URL` to the canonical public URL; otherwise, Vercel's project URL is used.
4. Apply the Prisma schema to the hosted database once with `npx prisma db push`.
5. Deploy with Node.js 20 or newer. The build runs `prisma generate` and bundles the browser app.

Do not commit `.env`; keep the database and Blob credentials in Vercel's environment settings.
