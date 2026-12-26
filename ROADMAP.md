# Tinyweb tools roadmap

This file is the durable checklist for expanding Tinyweb in small, reviewable batches. Update it as tools are implemented so work can resume from the **Next up** section after a chat or context change.

Research inputs:
- The project owner's supplied tool research prompt (reviewed 2026-12-08).
- The reference tool catalog was reviewed for category breadth. Reference-site category counts are not Tinyweb goals.

## UX direction

Keep Tinyweb's four-circle logo and Short Stack wordmark. Use a charcoal dashboard with warm text, mustard highlights, pastel category icons, bold headings, and a light theme option.

- Keep a quiet animated ring around the central file picker. Show one category per scroll step and offer search directly in the header.
- Keep recent and favorite tool IDs local to this browser.
- Show available file actions and their processing destinations before any upload.
- Use the same catalog for the All tools dropdown, interactive ring, category dialogs and tool pages.
- Keep account access in the top-bar **My space** dropdown; keep the Share workspace focused on file and clipboard sharing.
- Retain responsive spacing, keyboard access, reduced-motion support, and honest per-action privacy labels.

## Product boundaries

- Keep Tinyweb's own name, visual identity, wording, and interface.
- Preserve Tinyweb's existing account system, short links, and explicitly requested file/clipboard sharing. Those features use the server and/or Vercel Blob by design.
- New converters and utilities should process inputs locally in the browser by default. Label server-backed actions accurately; do not claim that the entire site is zero-upload.
- Do not promise offline use until the service worker, asset caching, and offline behavior have been implemented and tested.
- Deliver a few related tools per batch. A batch is complete only after its tools work, focused tests pass, and the UI has been checked at mobile and desktop sizes.

## Progress key

- `[x]` Implemented and verified.
- `[ ]` Not started or still needs implementation/verification.
- `[>]` In progress (use this marker while actively working).

## Existing Tinyweb capabilities

- [x] Shorten URLs, choose an expiry, and view recent-link stats. This feature is server-backed.
- [x] Select a file by dropping it or using the file picker; upload starts only after confirmation and uses private Vercel Blob storage.
- [x] Share and retrieve clipboard text using expiring codes.
- [x] Encode and decode Base64 locally in the browser.
- [x] Copy, download, and reset Base64 output using the shared local-tool actions.
- [x] Validate, pretty-print, minify, copy, and download JSON locally.
- [x] Generate customizable QR codes locally with SVG/PNG downloads and Wi-Fi/vCard presets.
- [x] Open sign-in/sign-up and signed-in account controls from the top-bar **My space** dropdown.
- [x] Browse the current tools by category or search names, descriptions, keywords, and processing labels.

## Next up

**Batches 0–14 are complete.** The searchable catalog now contains 36 tools. Select a follow-up from **Later product improvements** when ready.

Verification for Batches 9–14 included the production build, focused Node tests, and Chromium checks at 1366, 390 and 320 pixels. Run `npm run test:browser` after building to repeat the browser checks. The README documents processing limits and browser requirements.

## Planned implementation batches

### Batch 0 — Local-tool foundation

- [x] Define a lightweight tool catalog (id, name, category, keywords, local/server processing label, and route).
- [x] Establish a reusable local-tool card pattern with input, output, status, copy/download, reset, and clear errors.
- [x] Add shared local-file helpers for drop/select, format/size display, downloads, and object-URL cleanup.
- [x] Add category navigation and tool search that work with the catalog.
- [x] Establish focused tests and a mobile/desktop check for each tool batch.

### Batch 1 — Developer and data essentials

- [x] **JSON Formatter** — validate, pretty-print, minify, select indentation, and show useful syntax errors.
- [x] **CSV ↔ JSON Converter** — parse/emit both formats with header, delimiter, escaping, and preview support.

### Batch 2 — Image basics

- [x] **Image Compressor** — local JPG/PNG/WebP compression, quality/target-size controls, before/after preview, and batch download.
- [x] **Image Converter** — convert JPG/PNG/WebP locally, with output quality and transparent-background handling.

### Batch 3 — Image and color tools

- [x] **Image Resizer** — width/height, aspect-ratio lock, percentage sizing, and fit options.
- [x] **Color Converter** — HEX/RGB/HSL conversion, live swatch, copy controls, and contrast check.

### Batch 4 — PDF essentials

- [x] **Merge PDF** — combine local PDFs, reorder files/pages, preview pages, rotate, and select page ranges.
- [x] **Split / Rotate PDF** — extract page ranges or split documents, rotate pages, and download results.

### Batch 5 — Security and verification

- [x] **Password Generator** — Web Crypto randomness, configurable character sets/length, and passphrase mode.
- [x] **File Hash Checker** — calculate SHA-256 locally and compare with a supplied digest; handle large files safely.

### Batch 6 — Everyday utilities

- [x] **QR Generator improvements** — crisp SVG/PNG downloads, size/error-correction/color options, and optional Wi-Fi/vCard presets.
- [x] **Unit Converter** — instant two-way conversion for length, mass, temperature, area, volume, speed, data, and time.

### Batch 7 — Developer time and URL helpers

- [x] **URL Encode / Decode** — component and full-URL modes, plus query-parameter inspection.
- [x] **Timestamp / Epoch Converter** — seconds/milliseconds, UTC/local time, ISO output, and relative time.

### Batch 8 — Everyday text tools

- [x] **Text Counter** — words, characters, sentences, and reading-time estimate at 200 words per minute.
- [x] **Text Cleaner** — trim/normalize whitespace, sort or deduplicate lines, and change case.

### Batch 9 — Text comparison and tagging

- [x] **Find and Replace** — plain-text and regex modes with clear invalid-pattern errors.
- [x] **Diff Checker** — compare two text inputs and show additions/removals.
- [x] **Hashtag Organizer** — normalize, deduplicate, sort, count, and copy tags.

### Batch 10 — Design helpers

- [x] **CSS Gradient Generator** — editable stops, angle/type controls, live preview, and copyable CSS.
- [x] **Box Shadow Generator** — multiple editable layers, live preview, and copyable CSS.

### Batch 11 — Files and audio

- [x] **ZIP Create / Extract** — create archives from selected files and inspect/extract ZIP contents locally.
- [x] **Audio Trimmer** — waveform preview, start/end controls, playback, and local WAV export.

### Batch 12 — Career and business

- [x] **Resume / CV Builder** — form-driven templates, live preview, and print-friendly output.
- [x] **Quote / Invoice Generator** — line items, tax/discount totals, print output, and opt-in local saving.

### Batch 13 — Social and video

- [x] **Social Post Checker** — platform character limits, truncation preview, hashtag and mention counts.
- [x] **Video Frame Capture** — seek a local video and export full-resolution frames.

### Batch 14 — Additional developer tools

- [x] **HTML / XML Formatter** — format and validate markup locally.
- [x] **SQL / CSS Formatter** — format common snippets locally with clear invalid-input feedback.
- [x] **Regex Tester** — test patterns against sample text and show matches/groups safely.
- [x] **UUID Generator** — generate UUIDs with the browser crypto API.
- [x] **JWT Decoder** — decode and inspect token sections locally; clearly state that decoding does not verify signatures.

## Later product improvements

These are separate from the core tool catalog. Prioritize after the initial tools are working; don't let them block the core batches.

- [x] **Homepage file finder** — suggest compatible tools from the MIME type, extension and size. Read file contents only after the user chooses a tool.
- [ ] **File validation** — check signatures where useful inside the selected tool, after the user opens a file.
- [ ] **Tool chaining** — pass one tool's local output to another and save settings-only presets.
- [ ] **Workspace and favorites** — open multiple tools; store recents, pins, and preferences locally with a clear-history control.
- [ ] **Shareable settings** — encode non-sensitive settings in a URL; never place file contents or secrets in the URL.
- [ ] **Privacy indicators** — distinguish local processing from server-backed upload/share actions; avoid implying that a network monitor proves zero data transfer.
- [ ] **Batch and folder workflows** — add batch support where useful and where browser APIs allow it.
- [ ] **Offline support** — bundle runtime dependencies, add a service worker/manifest, and verify tools work offline after first load.
- [ ] **Additional local tools** — OCR, Markdown editor/preview, image crop/background removal, EXIF removal, PDF compression/watermark/signing, speech-to-text, video trimming, and GIF creation.
- [ ] **Localization** — design for additional languages (Hindi, Kannada, Spanish, and others) after the English tool flows are stable.

## Done criteria for each tool

- [ ] Inputs are validated and processed in the intended place (locally for new converter tools).
- [ ] Main output can be previewed, copied, or downloaded as appropriate; reset and error states work.
- [ ] Temporary buffers/object URLs are released when no longer needed.
- [ ] Keyboard access, labels, focus states, and reduced-motion behavior are checked.
- [ ] Focused tests cover normal use and important invalid/edge cases.
- [ ] Mobile and desktop layouts are checked; documentation/catalog details are updated.

## Resume instructions

1. Read **Next up** and the first unchecked batch above.
2. Confirm current repository state before editing; preserve unrelated worktree changes.
3. Implement a small batch, validate it using the done criteria, then check off only completed items.
4. Update **Next up** and add a short note here if a decision, blocker, or change in priority affects future work.
