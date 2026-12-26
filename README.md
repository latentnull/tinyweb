# tinyweb

Tinyweb brings **553 tools across 16 categories** into one searchable workspace. Drop a file to find compatible tools, or press `/` to search by task. Most tools run in your browser. Link shortening, accounts and sharing use the Tinyweb server.

[Explore the catalog](#tool-catalog) · [Run locally](#run-locally) · [Test](#testing) · [Deploy](#deploy-to-vercel) · [Roadmap](ROADMAP.md)

## Find a tool

- **Start with a file.** Drop it on the homepage or select the folder marked **Drop your files**. Tinyweb suggests tools using only the filename, browser-reported type and size. It reads no file contents to build the list. Choose a tool to open the file there. Uploading a share requires a separate confirmation.
- **Start with a task.** Press `/`, type a name or keyword, move through results with ↑ and ↓, then press Enter. In **All tools**, expand a category to see its tools or open Recent and Favorites. With a category focused, → opens its list and ← closes it.
- **Browse the ring.** Scroll or use ↑ and ↓ to move between categories. Home returns to the file finder and End jumps to the last category. Focus the ring and use ← or → to select a segment, then Enter or Space to open it. Escape closes the dialog.
- **Control motion.** Animation starts on each page load. The header pause control stops it. Reduced motion slows the ring and skips scene transitions.

The selected file and its suggestions stay in memory while you scroll or visit tools in the same tab. **Change file** replaces the selection. Escape in the finder or a page reload clears it. Favorites and the last 12 distinct tool visits stay in this browser. Use **Clear history** on Recent to remove those visits.

## Tool catalog

| Category | Tools | What you can do |
| --- | ---: | --- |
| Developer | 103 | Format code, inspect JWTs, test regular expressions and convert cURL requests |
| Images | 99 | Crop with drag handles, batch-convert photos, remove metadata and read English text with OCR |
| Utilities | 81 | Convert units, calculate dates, run timers and scan QR codes |
| PDF | 56 | Fill forms, redact regions, add signatures, protect files and export pages as images |
| Text | 52 | Clean lines, compare drafts, edit Markdown and encrypt messages |
| Data | 38 | Clean CSV files, chart rows, validate JSON and generate sample records |
| Media | 37 | Edit audio, make GIFs, trim videos and record a screen or microphone |
| Design | 22 | Check contrast, preview fonts, inspect SVGs and generate CSS |
| Business | 21 | Prepare invoices, receipts and purchase orders or estimate margins |
| Social | 17 | Format captions, check post lengths and size graphics for social platforms |
| Files | 10 | Create ZIPs, compare files, find duplicates and rename batches |
| Security | 9 | Generate passwords and passphrases, check SHA-256 digests and inspect EXIF data |
| Career | 3 | Build a résumé, prepare a cover letter and compare job keywords |
| Documents | 2 | Merge PDFs or split and rotate pages |
| Sharing | 2 | Share a file by private link or clipboard text by temporary code |
| Links | 1 | Shorten a URL, set an expiry and check recent click counts |

The [roadmap catalog](ROADMAP.md#tool-catalog) tracks 559 requested entries across 13 categories. The website counts distinct routes and includes Tinyweb’s original services. Some requests share a route. For example, searching for **Split PDF** or **Rotate PDF** opens the same workspace. The roadmap separates current capabilities from longer-term goals.

## Working with tools

On wider screens, the workspace places inputs beside results where possible. Smaller screens stack them. In **Merge PDFs**, Previous and Next move through one preview at a time across the loaded documents. Choose **Show all pages** for the full grid. Switching views keeps your page selections, rotations and order.

Use the header theme menu to select Light, Dark or System. The browser remembers your preference across visits.

## Processing and limits

| Workflow | What to expect |
| --- | --- |
| Local tools | Processing runs in the browser. Save your output before leaving a workspace. The finder retains the source file, but individual previews and results can be released. |
| Network requests | **Send request** in HTTP Client contacts the URL you enter. Request generators only produce code. |
| Camera, microphone and screen | Recording starts after you grant permission. Available formats depend on your browser. Use HTTPS or localhost for features that require a secure context. |
| Recognition | English OCR loads its worker and model from Tinyweb on demand. Dictation requires browser support and an installed on-device language pack. |
| PDF and Office | Redaction rebuilds pages as flattened images. Check every page before sharing because searches can miss split text or scans. Signatures are visual marks. Word and PowerPoint conversion prints extracted text and may change layouts. |
| Text and archives | The finder imports UTF-8 text up to 1 MB. ZIP creation and extraction support up to 200 entries and 50 MB uncompressed. Encrypted ZIPs are unsupported. |
| Audio and video | Audio Trimmer accepts mono or stereo clips up to 25 MB and 10 minutes. Audio Converter exports 16-, 24- or 32-bit PCM WAV. Video re-encoding runs in real time. |

JWT decoding displays claims without verifying the signature. Social post counts are estimates. The invoice builder can save one draft on this device. Resetting the form leaves that draft intact.

## Run locally

Use Node.js 20 or newer and npm. The full application uses Express, Prisma, PostgreSQL and a private Vercel Blob store.

1. Install the locked dependencies with `npm ci`.
2. Copy [`.env.example`](.env.example) to `.env` and configure the variables below. Keep credentials out of Git.
3. Run `npx prisma db push` against your development database. Repeat after schema changes.
4. Start the development server with `npm run dev` and open [localhost:3000](http://localhost:3000). Use `npm start` to run without the development watcher.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection for accounts, sessions, short links and shares |
| `BLOB_READ_WRITE_TOKEN` | Server credential for private file storage |
| `BASE_URL` | Public origin for generated URLs. Use `http://localhost:3000` locally or your canonical deployment URL. |
| `PORT` | Optional local server port. Defaults to `3000`. |

Both start scripts build the browser assets before starting Express. After editing browser source, rerun `npm run build` and refresh the page. [`/health`](http://localhost:3000/health) returns `{"status":"ok"}` when the server is responding. Upload completion callbacks require a publicly reachable endpoint, such as a secure tunnel to your local server.

## Testing

```sh
npm run build
npm test
npx playwright install chromium --only-shell
npm run test:browser
```

Install Chromium once per environment. The browser suite starts a local server, stubs account lookup and uses generated test files. It checks navigation and layout at 1366, 390 and 320 pixels, plus workflows such as PDF password changes, cropping, QR decoding, audio export and OCR. These checks do not require a live database or Blob store.

The build generates Prisma Client, bundles fonts, styles and scripts, and prepares the browser workers. [`buildAssets.cjs`](buildAssets.cjs) copies the PDF engine and OCR assets into `public/`. Edit the source files instead of generated bundles.

## Accounts and sharing

Visitors can share files up to 25 MB and send clipboard text using an eight-character code. Signed-in users can manage their shares and upload files up to 100 MB. File links and clipboard codes expire after 1, 7 or 30 days. Anyone with the link or code can access the content until it expires.

Passwords must be at least 12 characters long. Tinyweb hashes them using Node.js scrypt and stores sessions in PostgreSQL with HTTP-only cookies. Email verification and password recovery are not available yet.

## Deploy to Vercel

1. Import the repository and connect PostgreSQL and a **private** Vercel Blob store.
2. Set `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` for each deployment environment. Set `BASE_URL` for a custom origin or leave it unset to use the Vercel project URL.
3. Apply the [Prisma schema](prisma/schema.prisma) to each target database with `npx prisma db push`. Review any schema changes before applying them.
4. Use Node.js 20 or newer and `npm run build`. The Express entry point is [`src/app.js`](src/app.js), and static assets live in `public/`.
5. Before enabling public registration and anonymous sharing, configure firewall rate limits for `/api/auth/login`, `/api/auth/register`, `/api/shares/paste`, `/api/clipboard/*`, `/api/uploads` and `/api/shares/complete-upload`.
