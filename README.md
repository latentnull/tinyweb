# tinyweb

A Vercel-ready collection of small web tools built with Express, Prisma, PostgreSQL, and Vercel Blob.

## Finding tools

Scroll on the homepage or use ↑ and ↓ to move through the categories. Home returns to the file finder and End jumps to the last category. Tap the ring to open a category, or focus the ring, move with ← and →, then press Enter or Space. Escape closes the dialog. Use the pause icon at the right edge of the header to stop motion. Motion starts on after each page load. Reduced motion slows the ring and skips scene transitions.

Drop a file anywhere on the finder or select **Drop a file**. Available tools appear beside the ring or below it on narrow screens. The file and suggestions stay in memory while you scroll or visit tools in this tab. A reload clears the selection. Select **Change file** to replace the file or press Escape to clear it. Suggestions use only the filename, browser-reported type and size. No contents are read to make suggestions. Choosing a tool opens the file there. Text imports support UTF-8 files up to 1 MB. General actions such as creating a ZIP, hashing or sharing are listed separately. Sharing still requires an explicit upload.

Use the header search or press `/` to find a tool. Use ↑ and ↓ to move through matches and Enter to open one. **All tools** includes a category filter and direct tool links along with Recent and Favorites. Favorites and the last 12 distinct tool IDs stay in this browser. Clear history on the Recent page to forget those visits.

## Tools

See the [catalog](ROADMAP.md#tool-catalog) for current descriptions and the original scope. Search also recognizes alternate names for shared tools. The examples below cover the original workflows.

- Shorten URLs, create QR codes, and view recent-link click stats.
- Share files from a private Blob store with unlisted, expiring links (25 MB without an account; 100 MB when signed in).
- Move clipboard text between devices with an expiring share code, without an account.
- Encode and decode Base64 locally in the browser.
- Format JSON, convert CSV and JSON, compress or resize images, and convert image formats and colors locally.
- Count words, characters, and sentences as you type. Reading time assumes 200 words per minute.
- Clean whitespace, sort or deduplicate lines, and change case. Both text tools run in the browser and support copying or downloading results.
- Generate secure passwords and passphrases; hash files with SHA-256 locally.
- Customize QR codes, convert common units, encode URLs, and convert timestamps.
- Merge, reorder, rotate, extract, or split PDF pages locally in the browser.
- Replace text or regex matches, compare lines, and organize hashtags.
- Preview CSS gradients and layered box shadows, then copy or download the CSS.
- Create ZIP archives and extract individual files. Archives are limited to 200 entries and 50 MB uncompressed. Encrypted ZIPs are unsupported.
- Trim mono or stereo audio up to 25 MB and 10 minutes, preview a selection, and export a 16-bit WAV.
- Build a resume using either of two templates, or print a quote or invoice. Discounts apply before tax. Save, load, or delete one invoice draft on this device. Reset leaves the saved draft intact.
- Preview social posts against preset or custom character limits. Counts are estimates because platforms handle links and attachments differently.
- Capture full-resolution PNG frames up to 32 megapixels from browser-supported video.
- Format HTML, XML, SQL, or CSS, inspect regex matches, generate version 4 UUIDs, and decode a JWT header and payload. Decoding does not verify signatures. Formatting checks syntax only and never executes a query.

The comparison, replacement, regex and formatting tools use a browser worker with a three-second timeout and a 100,000-character limit per input. Browser media support varies by codec. Clipboard access and UUID generation require a secure context such as HTTPS or localhost.

## Local processing and permissions

- Image, PDF, data, text and media utilities work in the browser. The HTTP client contacts the URL you enter when you choose **Send request**. Request generators only produce text.
- The build copies the PDF encryption engine and English OCR assets into `public/`. These assets load from Tinyweb when requested. On-device dictation requires a supported browser with an installed language pack.
- Camera and recorder tools request permission when started. Leaving a new tool stops its devices and releases its preview. Save results before navigating away.
- PDF redaction creates flattened page images. Check all pages before sharing, especially if a search term is split across text runs. Office conversion prints extracted text and may change the layout.

## Testing

Run `npm run build` and `npm test` after installing dependencies. The build generates `public/dashboard.css` with bundled fonts, `public/app.js`, `public/tool.worker.js` and `public/pdf.worker.mjs`.

For browser checks, install Chromium once with `npx playwright install chromium --only-shell` and run `npm run test:browser` after building. The suite checks the catalog and new utilities at 1366, 390 and 320 pixels, uses generated local media, and stubs the account lookup. It does not require a live database or Blob store.

## Accounts and shares

Accounts use email and passwords (minimum 12 characters); passwords are hashed with Node.js scrypt and sessions use HTTP-only cookies stored in PostgreSQL. Signed-in users can manage their shares and upload files up to 100 MB. Visitors can upload files up to 25 MB and share clipboard text using an 8-character code without signing in. Clipboard codes and share links expire after 1, 7, or 30 days.

Anyone with an unlisted share URL or clipboard code can access its content until it expires, so share them only with intended recipients. Email verification and password recovery are not included yet.

Before opening registration and anonymous sharing to the public, configure Vercel Firewall rate limits for `/api/auth/login`, `/api/auth/register`, `/api/shares/paste`, `/api/clipboard/*`, `/api/uploads`, and `/api/shares/complete-upload`.

## Local development

1. Use Node.js 20 or newer and install dependencies with `npm install`.
2. Copy `.env.example` to `.env`; configure `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`.
3. Create/update the PostgreSQL schema with `npx prisma db push`. Run this again after schema changes, including the optional share owner and clipboard-code fields.
4. Start with `npm run dev`. The start scripts generate Prisma Client and bundle the browser app.

Vercel Blob upload completion callbacks require a publicly reachable endpoint. For local uploads, use `vercel dev` or a secure public tunnel to your local server.

## Deploy to Vercel

Vercel detects the exported Express app in `src/app.js`. Static files in `public/` are served by Vercel's CDN; the build bundles the browser-side Blob client to `public/app.js` and generates the PDF.js worker at `public/pdf.worker.mjs`.

1. Import this repository into Vercel and connect a PostgreSQL database.
2. Create a **private** Vercel Blob store for the project and add its `BLOB_READ_WRITE_TOKEN` to the deployment environments.
3. Set `DATABASE_URL`. Optionally set `BASE_URL` to the canonical public URL; otherwise, Vercel's project URL is used.
4. Apply the current Prisma schema to each hosted database with `npx prisma db push`, including after schema changes. This creates the account/share tables and updates existing share columns.
5. Deploy with Node.js 20 or newer. The build runs `prisma generate` and bundles the browser app.

Do not commit `.env`; keep the database and Blob credentials in Vercel's environment settings.
