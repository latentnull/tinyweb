# tinyweb

A small URL shortener built with Express, Prisma, and PostgreSQL.

## Features

- Create short links with optional custom aliases and expiry dates.
- Generate and download a QR code for a short link.
- Keep the latest ten links in browser storage, view click statistics, and remove entries from the recent list.
- Redirect short links and return a health check at `/health`.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to a PostgreSQL database.
3. Create/update the database schema with `npx prisma db push`.
4. Start the app with `npm run dev` (or `npm start`).

## Deploy to Vercel

Vercel detects the exported Express app in `src/app.js`; `src/localServer.js` is the local Node server entry point. Static files in `public/` are served by Vercel's CDN.

1. Import this repository into Vercel.
2. Add `DATABASE_URL` as an environment variable for the deployment, pointing to a hosted PostgreSQL database.
3. Optionally set `BASE_URL` to the canonical public URL (for example, `https://your-domain.example`). If it is unset, the app uses Vercel's deployment URL, then falls back to `http://localhost:3000` for local use.
4. Before first use, apply the Prisma schema to the hosted database with `npx prisma db push` using that database's connection string.
5. Deploy. The Vercel build runs `prisma generate`.
