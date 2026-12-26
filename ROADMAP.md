# Tinyweb tools roadmap

This file is the durable checklist for expanding Tinyweb in small, reviewable batches. Update it as tools are implemented so work can resume from the **Next up** section after a chat or context change.

Research inputs:
- The project owner's supplied tool research prompt (reviewed 2026-12-08).
- The reference tool catalog was reviewed for category breadth. Reference-site category counts are not Tinyweb goals.

## UX direction

Keep Tinyweb's four-circle logo and Short Stack wordmark. Use the homepage charcoal backdrop with blue accents, bold headings and a light theme option on tool pages.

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

**Batches 0–14 are complete.** The 36 original routes remain available. The expanded [tool catalog](#tool-catalog) maps 559 entries to working forms, with shared routes for overlapping operations. OCR and on-device speech recognition are also available from the later improvements list.

- [>] Verify the expanded tools against the full scope of each row. Prioritize multi-region PDF annotations, Office layout fidelity, additional video codecs and cross-browser recording support.
- [ ] Check permission-dependent camera, screen, microphone and installed speech packs across browsers and devices. Files stay on the device unless the user explicitly initiates a network action.

Verification for Batches 9–14 included the production build, focused Node tests, and Chromium checks at 1366, 390 and 320 pixels. Run `npm run test:browser` after building to repeat the browser checks. The README documents processing limits and browser requirements.

Browse the [tool catalog](#tool-catalog) for descriptions grouped by category.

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

## Tool catalog

These 559 entries span 13 categories. **Current description** describes the available tool. **Roadmap scope** retains the original goals, including advanced options that are still pending. Search for any tool name in the header, including alternate names that share a route. Route coverage does not indicate full feature verification. See [Next up](#next-up) and the [implementation batches](#planned-implementation-batches) for progress.

| Category | Tools |
| --- | ---: |
| [Images](#images) | 98 |
| [PDF](#pdf) | 59 |
| [Data](#data) | 38 |
| [Developer](#developer) | 107 |
| [Text](#text) | 51 |
| [Design](#design) | 23 |
| [Career](#career) | 3 |
| [Files](#files) | 13 |
| [Utilities](#utilities) | 81 |
| [Business](#business) | 22 |
| [Social](#social) | 18 |
| [Security](#security) | 9 |
| [Media](#media) | 37 |
| **Total** | **559** |

### Images

Edit, convert, inspect and optimize images, screenshots and graphics.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Image Compressor | Reduce JPG, PNG or WebP file sizes and compare quality before downloading. | Compress JPG, PNG, and WebP locally with format control, Target KB, Before/After compare, and unlimited batch ZIP. |
| Image Resizer | Change dimensions by pixel count or percentage while controlling aspect ratio. | Resize images locally by pixels, percentage, longest side, or social presets with aspect lock and batch ZIP. |
| Image Converter | Export a batch of images in a different format with adjustable quality. | Convert between PNG, JPEG and WebP directly in your browser. |
| Image Rotator | Rotate through right angles and optionally mirror the result. | Rotate images by 90°, 180° or 270° and flip horizontally or vertically. |
| Image Cropper | Drag to crop, type precise coordinates or choose a ratio, rotation or circle mask. | Interactive browser image cropper with drag handles, aspect & social presets, circle crop, rotation, and lossless export. |
| Photo Editor | Adjust brightness, contrast, saturation and image rotation. | Photo Editor running locally in your browser with zero uploads. |
| Screenshot Studio | Place a screenshot inside a Screenshot frame on a custom background. | Screenshot Studio running locally in your browser with zero uploads. |
| PDF to Images | Turn selected PDF pages into image files or an archive. | Render pages to PNG or JPEG at any DPI |
| Remove Metadata | Export a fresh PNG from the visible pixels without the original metadata. | Strip EXIF and GPS data without re-encoding |
| Image Metadata | Inspect camera, capture and location tags stored in the selected image. | Image Metadata — Inspect EXIF, camera, GPS and dimensions |
| Image Optimizer | Encode a smaller WebP at a chosen quality level. | Image Optimizer — One-click WebP optimization for the web |
| Batch Resize | Apply the same width to multiple images and download a ZIP. | Batch Resize — Resize dozens of images at once |
| Batch Convert | Apply the same output format and quality to multiple images and download a ZIP. | Batch Converter — Convert many images to one format |
| Batch Compress | Set one quality level for a folder of images and download an archive. | Batch Compressor — Compress a whole folder of images |
| Image Redact | Cover a specified region with a solid rectangle. | Blur & Redact — Hide faces, names and numbers before sharing |
| Image Pixelate | Mosaic the selected rectangular region. | Pixelate — Pixelate selected areas of an image |
| Image Split | Split a picture into equal grid tiles and collect them in a ZIP. | Image Splitter — Cut an image into a grid of tiles |
| Image Combine | Lay out images in a grid of equal cells. | Image Combiner — Join images side by side or stacked |
| Contact Sheet | Build a thumbnail sheet with a custom column count. | Contact Sheet — Lay out many images in a captioned grid |
| Color Extractor | Sample frequent colors and copy their hex codes. | Color Extractor — Pull the dominant colors out of an image |
| Image Palette | Create a swatch strip from the most common tones in a picture. | Palette from Image — Turn a photo into a CSS-ready palette |
| Image Dimensions | View your image and inspect its native dimensions and aspect ratio. | Image Dimensions — Width, height, aspect ratio and megapixels |
| Image Compare | Overlay two images at a chosen blend level. | Image Compare — Compare two images with a slider or difference view |
| Image Watermark | Overlay a signature or mark at your preferred opacity. | Image Watermark — Stamp text across one or many images |
| Image Filters | Apply a color or focus effect and preview the result. | Image Filters — Apply film looks like Noir, Warm and Matte |
| Image Effects | Preview a preset transformation and save the resulting photo. | Image Effects — 21 effects: duotone, halftone, sketch, emboss, edges, posterize and more |
| Grayscale Image | Apply grayscale with adjustable strength. | Grayscale Image — Convert a photo to black and white |
| Sepia Filter | Apply sepia with adjustable strength. | Sepia Filter — Warm vintage brown tones |
| Invert Image | Apply invert with adjustable strength. | Invert Colors — Negative of an image |
| Duotone Generator | Map shadows and highlights onto two chosen colors. | Duotone Effect — Map shadows and highlights to two colors |
| Posterize Image | Tune the levels and export processed pixels. | Posterize Image — Reduce to a few color levels |
| Threshold Image | Tune the luminance cutoff and export processed pixels. | Black & White Threshold — Pure black and white, adjustable cutoff |
| Emboss Image | Filter neighboring pixels to produce a emboss image effect. | Emboss Effect — Raised relief look |
| Edge Detection | Filter neighboring pixels to produce a edge detection effect. | Edge Detection — Sobel edges: outlines of an image |
| Photo To Sketch | Filter neighboring pixels to produce a photo to sketch effect. | Photo to Pencil Sketch — Turn a photo into a pencil drawing |
| Halftone Generator | Turn luminance into a grid of ink dots. | Halftone Generator — Comic-style dot screens |
| Pixel Art Maker | Reduce detail using large square pixels. | Pixelate Image — Blocky pixel-art look for the whole image |
| Colorize Image | Tint the image while retaining original luminance. | Colorize Image — Tint a whole image with one color |
| Vignette Effect | Fade the outer edges to black. | Vignette — Darken the edges to focus attention |
| Film Grain | Tune the noise strength and export processed pixels. | Film Grain — Add analog grain and noise |
| Blur Image | Apply blur with adjustable strength. | Blur Image — Blur a whole image (for backgrounds) |
| Sharpen Image | Filter neighboring pixels to produce a sharpen image effect. | Sharpen Image — Crisper detail |
| Gamma Correction | Tune the gamma and export processed pixels. | Gamma Correction — Brighten or darken midtones |
| Hue Shift | Apply hue-rotate with adjustable strength. | Hue Shift — Rotate every color around the color wheel |
| Solarize Image | Tune the solarization threshold and export processed pixels. | Solarize — Partially inverted, surreal tones |
| Image Color Blindness | Approximate how red, green or blue sensitivity affects a photo. | Color Blindness Check (Image) — Preview a screenshot or chart under four types of color blindness |
| Image Viewer | Preview a picture at its original aspect ratio and check the pixel count. | Image Viewer — Zoom, pan and flip through images with the keyboard |
| Image Transform | Rotate by a custom angle and mirror along either axis. | Rotate, Flip & Crop (Batch) — Rotate, flip, crop to a ratio and frame, one image or hundreds |
| Image Flip | Mirror the image across a horizontal or vertical axis. | Image Flipper — Mirror an image horizontally or vertically |
| Batch Rotate | Apply the same rotation to multiple images and download a ZIP. | Batch Rotate — Rotate or flip many images at once |
| Batch Crop | Apply the same crop to multiple images and download a ZIP. | Batch Crop to Ratio — Crop many images to 1:1, 4:5, 16:9 and more |
| Image Border | Add an even border outside the image. | Add Border & Frame — Borders, padding, shadows and a background around photos |
| Rounded Corners | Clip the picture to a transparent rounded mask. | Rounded Corners — Round the corners of any image (transparent PNG) |
| Circle Crop | Save a centered circular cutout with transparent corners. | Circle Crop — Crop to a circle, for avatars and profile photos |
| Screenshot Stitch Vertical | Stack screenshots in order from top to bottom. | Stitch Screenshots (Vertical) — Combine screenshots into one long image |
| Screenshot Stitch Horizontal | Join screenshots side by side. | Stitch Images (Side by Side) — Join images left to right |
| Browser Mockup | Place a screenshot inside a Browser frame on a custom background. | Browser Mockup — Put a screenshot in a browser window |
| macOS Window Frame | Place a screenshot inside a macOS frame on a custom background. | macOS Window Frame — Screenshot in a macOS window with traffic lights |
| Windows Window Frame | Place a screenshot inside a Windows frame on a custom background. | Windows Window Frame — Screenshot in a Windows-style title bar |
| Phone Mockup | Place a screenshot inside a Phone frame on a custom background. | Phone Mockup — Screenshot inside a modern phone frame |
| Laptop Mockup | Place a screenshot inside a Laptop frame on a custom background. | Laptop Mockup — Screenshot on a laptop screen |
| JPG To PNG | Export JPG pixels as a PNG image using your browser’s decoder. | JPG to PNG — Convert JPG images to PNG, one or many |
| PNG To JPG | Export PNG pixels as a JPG image using your browser’s decoder. | PNG to JPG — Convert PNG images to JPG, one or many |
| JPG To WebP | Export JPG pixels as a WEBP image using your browser’s decoder. | JPG to WebP — Convert JPG images to WebP, one or many |
| PNG To WebP | Export PNG pixels as a WEBP image using your browser’s decoder. | PNG to WebP — Convert PNG images to WebP, one or many |
| WebP To JPG | Export WEBP pixels as a JPG image using your browser’s decoder. | WebP to JPG — Convert WebP images to JPG, one or many |
| WebP To PNG | Export WEBP pixels as a PNG image using your browser’s decoder. | WebP to PNG — Convert WebP images to PNG, one or many |
| AVIF To JPG | Export AVIF pixels as a JPG image using your browser’s decoder. | AVIF to JPG — Convert AVIF images to JPG, one or many |
| AVIF To PNG | Export AVIF pixels as a PNG image using your browser’s decoder. | AVIF to PNG — Convert AVIF images to PNG, one or many |
| BMP To PNG | Export BMP pixels as a PNG image using your browser’s decoder. | BMP to PNG — Convert BMP images to PNG, one or many |
| GIF To PNG | Export GIF pixels as a PNG image using your browser’s decoder. | GIF to PNG — Convert GIF images to PNG, one or many |
| GIF Maker | Make a looping GIF from ordered still images. | GIF Maker — Animated GIFs from a sequence of images |
| Favicon Generator | Package an ICO and multiple PNG favicon sizes for a website. | Favicon Generator — favicon.ico, PNG favicons, Apple touch and PWA icons from a logo or letter |
| Letter / Emoji Favicon | Draw a letter or emoji on a custom square icon. | A favicon from a letter, initials or an emoji |
| Image to ICO | Turn a centered crop into a 128-pixel ICO file. | Image to ICO — Convert PNG, JPG or SVG to a multi-size .ico file |
| App Icon Generator | Prepare square app icons in common sizes from one source image. | App Icon Generator — Every iOS and Android launcher icon size from one image |
| Remove Background | Remove a solid background using color distance and tolerance. | AI Background Remover — Remove any photo background locally with ISNet AI and swap transparent or solid colors |
| Remove White Background | Make white and near-white pixels transparent. | Remove White Background — Turn white pixels transparent, including inside letters |
| Signature Extractor | Isolate ink from solid paper using a color tolerance. | Signature Extractor — Lift a handwritten signature off paper as a transparent PNG |
| Green Screen Remover | Key out a green backdrop and save a transparent PNG. | Green Screen Remover — Chroma-key green or blue backgrounds with spill suppression |
| Meme Generator | Position a punchline on a photo and download the result. | Meme Generator — Classic top and bottom text on any image |
| Add Caption | Typeset a short caption at a chosen height. | Add Caption to Image — A clean caption bar above or below an image |
| Add Text To Image | Add a line of custom lettering with adjustable size, position and opacity. | Add Text to Image — Place text with outline, font and position on a photo |
| Image To ASCII | Map image brightness to a text character ramp. | Image to ASCII Art — Text art from an image, plain, Unicode blocks or coloured HTML |
| Sprite Sheet Generator | Pack square sprite cells into a single PNG texture. | Sprite Sheet Generator — Pack icons or frames into one PNG with CSS and JSON |
| Placeholder Image Generator | Generate a custom labeled placeholder at the size you need. | Dummy images of any size as PNG, JPG, WebP or SVG |
| Image To Base64 | Embed a local image in a Base64 data URL. | Image to Base64 — Encode an image as a Base64 data URI for HTML or CSS |
| Batch Images | Resize a set of pictures and choose their shared export format. | Batch Image Processor — Resize, convert and compress many images to a ZIP |
| PDF Images | Export a range of document pages as pictures. | Extract PDF Images — Save the images embedded inside a PDF |
| SVG to PNG | Export SVG pixels as a PNG image using your browser’s decoder. | SVG to PNG — Rasterize SVG at any size |
| Color Blindness Simulator | Compare a picture under three simulated color deficiencies. | Color Blindness Simulator — See images and palettes as people with color vision deficiencies do |
| Background Generator | Generate a custom background pattern at the size you need. | Wallpapers: mesh, gradients, noise and patterns at any size |
| Mesh Gradient Generator | Generate a custom mesh gradient at the size you need. | Soft, blended multi-color gradients |
| Pattern Generator | Draw a repeating tile design as a custom-sized PNG. | Dots, grids, stripes, waves, checks and geometric patterns |
| Noise Texture Generator | Generate a custom grain texture at the size you need. | Grainy textures as PNG |
| CSS Pattern Generator | Copy a repeating CSS dot pattern in two colors. | Patterns you can copy as pure CSS backgrounds |
| GIF Frames | Decode a GIF into downloadable PNG frames. | GIF Frame Extractor — Split an animated GIF into individual frames |
| Webcam Photo | Take a still photo after granting camera access. | Take photos with your camera, with a countdown |

[Back to catalog](#tool-catalog)

### PDF

Merge, split and rotate PDF pages without uploading.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Merge PDF | Arrange and rotate pages from several PDFs before saving one document. | Combine PDF files locally with thumbnail previews, drag-and-drop reorder, 90° rotation, and page ranges. |
| Split PDF | Extract page ranges and rotate selected pages into a new PDF. | Extract a specific page range into a clean standalone PDF. |
| Rotate PDF | Extract page ranges and rotate selected pages into a new PDF. | Rotate pages by 90°, 180° or 270° and download immediately. |
| Images to PDF | Create one PDF page per image in selection order. | Combine multiple JPG, PNG or WebP images into a single PDF document. |
| Delete PDF Pages | Remove selected ranges and retain the other pages in order. | Remove selected page numbers or ranges and save a clean PDF. |
| Reverse PDF Pages | Save the last page first and reverse the remaining sequence. | Reverse the page order of a PDF document in one click. |
| PDF Studio | Combine range selection, page ordering and rotation in a new PDF. | PDF Studio running locally in your browser with zero uploads. |
| Compress PDF | Optimize images while preserving text, or rasterize pages at a chosen quality. Download several results as a ZIP. | Compress PDF files locally in your browser with smart image resampling, vector text preservation, quality presets, and batch ZIP. |
| PDF Editor | Fill PDF fields, add text or images and optionally flatten the completed form. | Add text, images and signatures, fill forms, organize pages and redact PDFs |
| Unlock PDF | Save a readable copy of a protected PDF using its current password. | Remove a PDF’s password or printing/copying restrictions |
| Redact PDF (secure) | Draw an opaque mask over a region and rebuild the entire PDF as flattened images. Review the result before sharing. | Black out text so it’s truly removed, search or draw, then flatten |
| PDF Viewer | Read pages at a chosen zoom and locate words in the text layer. | PDF Viewer — Fast, private PDF reading with zoom and search |
| PDF Extract | Copy selected pages into a separate document. | Extract Pages — Pick pages and save them as a new PDF |
| PDF Reorder | Set a new page order with a comma-separated list. | Reorder Pages — Drag pages into a new order |
| PDF Duplicate | Place a duplicate immediately after each selected page. | Duplicate Pages — Copy pages within a document |
| PDF Organizer | Preview page thumbnails and export a chosen sequence. | Page Organizer — Visual page grid for any document |
| PDF Annotate | Highlight, underline or add a comment at a chosen position. | PDF Annotator — Highlight, underline, draw and comment |
| PDF Sign | Draw a signature or typeset a name on selected pages. This adds a visual mark only. | Sign PDF — Draw or type a signature and place it |
| PDF To Text | Read selectable text page by page without OCR. | PDF to Text — Extract the text layer from every page |
| PDF Inspector | Inspect document properties or set a new title and author. | PDF Metadata — View and edit title, author and document info |
| PDF Remove Metadata | Remove the information dictionary and document XMP metadata. | Remove PDF Metadata — Strip author, software and XMP metadata |
| PDF Size Analyzer | Measure stored stream sizes for images, fonts and other objects. | PDF Size Analyzer — See what makes a PDF large: images, fonts, pages |
| PDF Watermark | Overlay diagonal translucent text across selected pages. | Add Watermark — Stamp text diagonally across pages |
| PDF Page Numbers | Stamp page numbers with an optional prefix and total. | Add Page Numbers — Number pages with your choice of format and position |
| PDF Screenshot | Capture a page or a rectangular area as a PNG at the chosen zoom. | PDF Screenshot — Capture a region of a page as a crisp PNG |
| PDF Delete Blank | Discard visually empty pages using a white pixel threshold. | Remove Pages by Range — Drop page ranges like 2-4, 9 |
| PDF Compare | Compare the same page in two documents using a difference image and changed-pixel percentage. | Compare PDFs — Side-by-side, overlay, blink and difference views with per-page change scores |
| PDF Header Footer | Set headers and footers with {file}, {date} and {page} placeholders. | PDF Header & Footer — Add file name, dates and page numbers to the top and bottom |
| PDF Add Date | Add the current date or your own date label. | Add Date to PDF — Stamp today’s (or any) date on every page |
| PDF Bates | Assign padded, sequential document numbers with a prefix. | Bates Numbering — Sequential legal numbering like ACME-000001 |
| PDF Flatten | Bake filled form fields into the page content. | Flatten PDF Form — Turn filled-in form fields into fixed page content |
| PDF Structure | Review page geometry, resources and annotation counts. | PDF Structure Inspector — Version, pages, fonts, attachments, color spaces and annotations |
| PDF Page Counter | Count pages and summarize page sizes. | PDF Page Counter — How many pages: plus paper sizes and orientation |
| PDF Page Dimensions | Inspect page boxes, dimensions in points and rotation angles. | PDF Page Size & Orientation — Exact size, paper name, rotation and boxes for every page |
| PDF Version | Inspect the PDF header version, tagging and linearization markers. | PDF Version Checker — PDF version, encryption, tagging and fast web view |
| PDF Fonts | List font names, subtypes and embedded font references. | PDF Font Inspector — Which fonts are used, embedded or substituted |
| PDF Attachments | List embedded attachments and save individual files. | PDF Attachment Extractor — List and save files embedded inside a PDF |
| PDF Color Space | Check image color spaces and page annotation counts. | PDF Color Space Inspector — Image color spaces (RGB, CMYK, gray) and annotation types |
| Text To PDF | Paginate plain text using the browser print dialog. | Text to PDF — Turn plain text into a clean, paginated PDF |
| Markdown to PDF | Preview Markdown headings and lists before printing to PDF. | Markdown to PDF — Print Markdown as a styled PDF (any language) |
| Word to PDF | Extract DOCX paragraphs for a printable text PDF. | Convert Word documents (DOCX) to PDF with selectable text |
| PowerPoint to PDF | Print the text of each PPTX slide on a separate page. | Convert PowerPoint slides (PPTX) to a PDF, one slide per page |
| HTML to PDF | Preview safe HTML blocks and print them to a PDF. | HTML to PDF — Print sanitized HTML as a PDF via your browser |
| PDF Word Counter | Count words, characters and reading time for each page. | PDF Word Counter — Words, characters, reading time and per-page counts |
| PDF To HTML | Save escaped text as one HTML section per page. | PDF to HTML — Convert the text layer into simple semantic HTML |
| PDF Presentation | Step through rendered slides with arrow keys and optional fullscreen. | PDF Presentation Mode — Full-screen slides with keyboard navigation |
| PDF To WebP | Render individual pages as compact WebP images. | PDF to WebP — Render pages as WebP images (where the browser supports it) |
| PDF To JPG | Download selected pages as JPEG photographs. | PDF to JPG — Render pages as JPEG images |
| PDF To PNG | Save sharp, lossless page images in PNG format. | PDF to PNG — Render pages as lossless PNG images |
| PDF Extract Odd Even | Keep only odd or even page numbers for duplex workflows. | Extract Odd or Even Pages — Split out odd or even pages (e.g. for duplex scans) |
| PDF Protect | Set an opening password with AES-256 encryption. | Protect PDF — Encrypt a PDF with a password (AES-256) |
| PDF Change Password | Use the current password to set a new opening password. | Change PDF Password — Replace the password or permissions of a protected PDF |
| PDF Restrict | Set owner permissions to discourage printing, copying and editing in compatible readers. | Restrict PDF Permissions — Block copying, editing or printing without an open password |
| PDF N Up | Fit several source pages on each A4 sheet. | N-up PDF (Pages per Sheet) — Put 2, 4, 6, 9 or 16 pages on each sheet to save paper |
| PDF Booklet | Order two-up landscape sheets for duplex printing and folding. | PDF Booklet Maker — Impose pages for printing and folding into a booklet |
| PDF Crop | Trim equal margins from each crop box in PDF points. This hides content without removing it. | Crop PDF — Trim page margins, with automatic white-space detection |
| PDF Resize | Scale page content proportionally to a standard paper size. | Resize PDF Pages — Scale pages to A4, Letter, A3, A5 or Legal |
| PDF Margins | Expand the canvas around every page by a fixed number of points. | Add Margins to PDF — Add white space around pages for binding or notes |
| PDF Interleave | Alternate pages from two scans with optional reversal of the back stack. | Merge Front & Back Scans — Interleave two PDFs: front 1, back 1, front 2… |

[Back to catalog](#tool-catalog)

### Data

Convert and inspect structured CSV and JSON datasets.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| CSV to JSON | Treat the first CSV row as names and export an array of records. | Parse CSV tables into clean formatted JSON arrays. |
| JSON to CSV | Turn JSON records into a CSV table with a header. | Flatten JSON object arrays into spreadsheet-ready CSV. |
| CSV Preview | Preview the first hundred records and check column counts. | Inspect delimited CSV data in a readable table view. |
| CSV Cleaner | Trim cells and discard entirely blank rows. | Trim cell whitespace, normalize spacing and drop empty CSV rows. |
| CSV Duplicate Remover | Remove duplicate records while retaining the first occurrence. | Remove duplicate CSV rows while keeping the header intact. |
| CSV Studio | Filter CSV rows and preview the resulting table before export. | CSV Studio running locally in your browser with zero uploads. |
| JSON Studio | Switch between indented, compact and flattened JSON. | JSON Studio running locally in your browser with zero uploads. |
| Mock Data Generator | Build sample records from your field list with sequential IDs and example email addresses. | Synthetic users, orders and more, JSON, CSV, SQL or TypeScript |
| CSV Analyzer | Count distinct values and empty cells by column. | CSV Analyzer — Column types, statistics, distributions and outliers |
| CSV Chart | Draw a bar chart from labels and positive values in the first two columns. | CSV Charts — Bar, line, histogram, scatter and pie charts |
| CSV Missing | Fill blank cells with a chosen replacement. | Missing Value Analyzer — Find empty cells per column at a glance |
| CSV Split Column | Split one column on a separator and pad shorter rows. | Column Splitter — Split one column into several by a delimiter |
| CSV Merge Columns | Append a column joining two cells in each record. | Column Merger — Join columns into one with a separator |
| CSV Sort Filter | Keep matching records and sort a chosen column naturally. | Sort & Filter Data — Sort by any column and filter rows instantly |
| JSON Validator | Validate syntax and report the top-level JSON type. | JSON Validator — Find syntax errors with exact line and column |
| JSON Viewer | Inspect nested JSON with readable indentation. | JSON Viewer — Collapsible tree view for large documents |
| JSON Schema | Infer required properties and array item types from a sample. | JSON Schema Generator — Infer a JSON Schema from sample data |
| JSON Diff | Compare JSON at each path and show changed values. | JSON Diff — Compare two JSON documents, key order ignored |
| CSV · Text | Lay out CSV values as aligned plain text. | TSV to CSV — Tab-separated to comma-separated, with correct quoting |
| CSV To TSV | Write CSV records with tab separators. | CSV to TSV — Comma-separated to tab-separated |
| CSV Delimiter Converter | Switch between comma, semicolon, tab and pipe delimiters. | CSV Delimiter Converter — Switch between comma, semicolon, tab and pipe |
| CSV Validator | Check quoting and consistent row widths. | CSV Validator — Find ragged rows, duplicate headers and parse errors |
| CSV Formatter | Normalize CSV quoting, separators and line endings. | CSV Formatter — Normalize quoting, trim cells and fix line endings |
| Statistics Calculator | Measure the mean, median, population and sample deviations and an interpolated percentile. | Statistics Calculator — Mean, median, mode, standard deviation, percentiles and outliers |
| Standard Deviation Calculator | Compare the sample and population deviations of the same numbers. | Sample and population standard deviation and variance |
| Percentile Calculator | Locate an interpolated percentile in a numerical series. | Quartiles, IQR and P10–P99 |
| YAML · JSON | Translate data between YAML and JSON. | YAML ⇄ JSON — Convert between YAML and JSON both ways |
| JSON Minifier | Strip insignificant whitespace while preserving values. | JSON Minifier — Remove whitespace and see the size saved |
| JSON Sort Keys | Order object keys alphabetically at every level. | JSON Sort Keys — Alphabetize keys at every level |
| JSON Flatten | Map nested values to JSON Pointer paths. | JSON Flatten — Nested objects to dot-path keys |
| JSON Unflatten | Rebuild nested objects from slash-separated JSON Pointer keys. | JSON Unflatten — Dot-path keys back to nested JSON |
| JSON Escape | Quote arbitrary text as a JSON string. | JSON Escape — Turn text into a JSON string literal |
| JSON Unescape | Read the original text from an escaped JSON string. | JSON Unescape — Turn a JSON string literal back into text |
| JSON Path | Select JSON values with dot paths, numeric indexes and wildcards. | JSONPath Tester — Query JSON with $.store.book[*].title and filters |
| JSON to Typescript | Infer a TypeScript type from a JSON example. | JSON to TypeScript — Generate interfaces from a JSON sample |
| CSV To SQL | Generate quoted SQL INSERT statements from a CSV header and records. | CSV to SQL INSERT — INSERT statements (and CREATE TABLE) from CSV |
| JSON to SQL | Convert an array of objects to a SQL insert statement. | JSON to SQL INSERT — INSERT statements from an array of JSON objects |
| Mock CSV Generator | Generate sample CSV rows for testing imports. | Synthetic CSV datasets from a schema |

[Back to catalog](#tool-catalog)

### Developer

Formatters, encoders and time converters for daily coding.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| JSON Formatter | Check JSON syntax, indent nested values or minify the result. | Live JSON formatter and validator with Code/Tree views, JSONPath copy, line/column errors, and 1-click Auto-repair. |
| URL Encoder / Decoder | Read query parameters or escape and restore URL components. | Encode or decode query parameters and percent-escaped URLs. |
| Timestamp Converter | Switch between Unix time, ISO dates and local time. | Convert Unix epoch seconds or milliseconds to readable dates. |
| Base64 Encoder / Decoder | Convert UTF-8 text to Base64 or restore the original message. | Encode or decode UTF-8 text as standard or URL-safe Base64. |
| UUID Generator | Generate a batch of independent version 4 identifiers. | Generate random UUID v4 and time-ordered UUID v7 identifiers in bulk. |
| JWT Decoder | Read a JWT header and claims locally without validating its signature. | Inspect JWT header, payload claims and expiration time locally. |
| Regex Tester | Test a pattern against sample text and inspect matches and captured groups. | Test regular expressions with flags, capture groups and replacement. |
| Diff Checker | Compare two versions line by line to find additions and deletions. | Compare two blocks of text or code line by line. |
| HTML Entity Encoder | Protect special characters in HTML or restore the original text. | Escape or unescape HTML special characters safely. |
| URL Parser | Separate URL components and preserve repeated query parameters. | Break any URL into protocol, host, path, hash and query parameters. |
| Slug Generator | Turn a title into a lowercase, hyphenated path segment. | Convert titles into clean, SEO-friendly URL slugs. |
| Nano ID Generator | Create URL-safe identifiers from a 64-character alphabet. | Generate compact, URL-friendly random Nano IDs using Web Crypto. |
| Timestamp Converter (Developer) | Switch between Unix time, ISO dates and local time. | Unix time, ISO 8601 and time zones |
| Color Picker | Select a swatch and copy its RGB, HSV, HSL and OKLCH values. | Pick and convert HEX, RGB, HSL, HSV and OKLCH |
| URL Cleaner | Remove campaign tags and common advertising click identifiers. | Strip utm_, fbclid, gclid and other tracking from links |
| Regex Patterns | Find starter expressions for common text formats. | Ready-made patterns for emails, URLs, dates and more |
| Base64 Decode | Read Base64 as UTF-8 or save the original bytes. | Base64 Decoder — Decode Base64 back to text or a file |
| URL Decoder | Restore percent-encoded characters in URLs or form fields. | URL Decoder — Decode percent-encoded URLs and parameters |
| HTML Decode | Read named and numeric HTML entities as plain text. | HTML Decoder — Turn &amp; and &#x27; back into characters |
| SQL Formatter | Apply consistent spacing and indentation to SQL or CSS. | SQL Formatter — Format and highlight SQL for many dialects |
| SQL Minifier | Collapse SQL whitespace outside quoted strings and identifiers. | SQL Minifier — Collapse SQL onto a single line |
| YAML | Validate YAML and normalize its layout. | YAML Formatter — Validate and format YAML, convert to JSON |
| XML Formatter | Validate and reindent HTML or XML for easier review. | XML Formatter — Pretty-print, minify and validate XML |
| XML Validator | Check XML syntax and locate parser errors. | XML Validator — Check that XML is well-formed |
| Cron Expression Helper | Translate a cron schedule and list five upcoming runs in UTC. | Explain cron schedules and preview next runs |
| HTTP Status Codes | Look up HTTP response codes by number or reason phrase. | Every status code with meaning and usage |
| MIME Type Lookup | Find media types by extension or extensions by media type. | Find the MIME type for an extension, or the reverse |
| User-Agent Inspector | Identify the browser, system, engine and device in a user agent. | Parse browser, engine, OS and device from a UA string |
| Browser Info | Review viewport dimensions, languages and supported browser APIs. | Screen, features and capabilities of this browser |
| Keyboard Inspector | Focus the test field and press a key to see its code and modifiers. | See key, code and modifiers for any keypress, plus app shortcuts |
| Hex Encoder | Convert UTF-8 text and base-16 byte sequences in either direction. | Hex Encoder — Text to hexadecimal UTF-8 bytes |
| Hex Decoder | Read hexadecimal byte pairs as UTF-8 text. | Hex Decoder — Hexadecimal bytes back to text |
| Binary Converter | Convert UTF-8 text and base-2 byte sequences in either direction. | Text ⇄ Binary — Text to 8-bit binary and back |
| ASCII Converter | Convert UTF-8 text and base-10 byte sequences in either direction. | Text ⇄ ASCII Codes — Characters to decimal byte values and back |
| Octal Converter | Convert UTF-8 text and base-8 byte sequences in either direction. | Text ⇄ Octal — Characters to octal byte values |
| Unicode Converter | Write UTF-16 escape sequences or read them back into characters. | Unicode Escape Converter — Text ⇄ \u escapes, code points and back |
| Code Point Converter | Translate characters to U+ notation and back, including emoji. | Text ⇄ Unicode Code Points — U+0041 notation for every character |
| Base32 Encoder | Encode text with the RFC 4648 alphabet or read Base32. | Base32 Encode / Decode — RFC 4648 Base32 (used by TOTP secrets) |
| Rot13 | Shift Latin letters by thirteen places while keeping case. | ROT13 — The classic letter-rotation cipher |
| Morse Code | Translate letters and digits using slashes between Morse words. | Morse Code Translator — Text ⇄ Morse code |
| Unicode Inspector | Inspect Unicode values and UTF-8 bytes character by character. | Unicode Character Inspector — Code point, UTF-8/16 bytes and type of every character |
| UTM Cleaner | Clear campaign parameters while keeping other query values and fragments. | Remove UTM campaign parameters from a link |
| Query String Builder | Build a query string from one key=value pair per line. | Build properly encoded ?key=value strings |
| Query String Parser | Read decoded key and value pairs in their original order. | See every parameter in a URL, decoded |
| UTM Link Builder | Add source, medium, campaign, term and content to a destination. | Campaign URLs with utm_source, medium and campaign |
| HTTP Client | Send a request to your specified URL without cookies. Browser CORS rules apply. | Send GET, POST, PUT, PATCH and DELETE requests from your browser |
| cURL Converter | Translate cURL requests into fetch, Axios, HTTPie, Python, Go or PHP code. | Turn a cURL command into fetch, Axios, Python, Go or PHP |
| cURL Generator | Prepare a cURL request with custom headers and a body without sending it. | Build a cURL command from a request form |
| fetch() Code Generator | Prepare a fetch() request with custom headers and a body without sending it. | JavaScript fetch code for any request |
| Axios Code Generator | Prepare a Axios request with custom headers and a body without sending it. | Axios request code for any request |
| HTTPie Command Generator | Prepare a HTTPie request with custom headers and a body without sending it. | HTTPie commands for any request |
| HTTP Headers Reference | Find common request and response headers by purpose. | What every common request and response header does |
| Git Command Reference | Look up everyday Git operations, including safe ways to undo a change. | Everyday git commands, with undo recipes |
| ASCII Table | Search the 128 ASCII values by character, decimal, hex, octal or bits. | All 128 ASCII characters with decimal, hex, octal and binary |
| Gitignore Generator | Combine ignore rules for selected languages, systems and editors. | Combine templates for Node, Python, Go, Rust, Next.js, IDEs and OSes |
| Conventional Commit Builder | Build a commit subject with optional scope and breaking change note. | Well-formed commit messages with type, scope and breaking changes |
| Git Branch Name Generator | Join a ticket and description into a safe branch path. | Clean branch names from a ticket and description |
| SemVer Calculator | Bump a version and compare it against a release or npm range. | Parse, compare and bump versions; check npm ranges |
| SemVer Parser | Separate a release into numeric components and optional tags. | Major, minor, patch, pre-release and build parts |
| GitHub URL Parser | Extract repository details and construct clone, archive and raw URLs. | Owner, repo, branch and path, plus raw, clone and ZIP links |
| SQL INSERT Generator | Create a SQL INSERT statement from delimited rows. | Batch INSERTs for PostgreSQL, MySQL, SQLite and SQL Server |
| SQL IN Clause Generator | Quote a list of values for a SQL IN condition. | Turn a list of values into IN (…) |
| Mock JSON Generator | Populate custom fields and export a JSON array of sample records. | Synthetic JSON records from a schema |
| HTML Formatter | Validate and reindent HTML or XML for easier review. | HTML Formatter — Beautify HTML with consistent indentation |
| HTML Minifier | Remove HTML comments and gaps between tags outside whitespace-sensitive blocks. | HTML Minifier — Remove whitespace and comments from HTML |
| CSS Formatter | Apply consistent spacing and indentation to SQL or CSS. | Beautify CSS rules and media queries |
| CSS Minifier | Strip CSS comments and tighten spacing around rule delimiters. | Smaller CSS with strings and comments handled safely |
| HTML / CSS / JS Playground | Preview HTML / CSS / JS in an isolated frame with a fresh document for each run. | Write code and see it run in a locked-down sandbox |
| CSS Playground | Preview CSS in an isolated frame with a fresh document for each run. | Try CSS against live HTML |
| JavaScript Playground | Preview JavaScript in an isolated frame with a fresh document for each run. | Run JavaScript with a console, no network access |
| Regex Escape | Make a string safe to use as a literal regex pattern. | Escape special characters so text matches literally |
| Regex Splitter | Separate text using a pattern as the delimiter. | Split text on a regular expression |
| Regex Match Extractor | Collect full matches or one capture group per line. | Pull every match or capture group into a list |
| JWT Generator / Signer | Sign JSON claims with an HMAC secret or a private JSON Web Key. | Sign JWTs with HS256, RS256, PS256, ES256 or EdDSA |
| Subnet / CIDR Calculator | Find the mask, network, broadcast and usable IPv4 range. | Network, broadcast, host range and mask for any IPv4 CIDR |
| Subnet Splitter | List equal IPv4 subnets at a longer prefix length. | Divide a network into equal smaller subnets |
| IP Range to CIDR | Cover an inclusive IPv4 range with aligned CIDR blocks. | The smallest set of CIDR blocks covering a range |
| IPv6 Calculator | Expand or shorten IPv6 and inspect its prefix and address range. | Compress, expand and analyse IPv6 addresses and prefixes |
| IP Address Converter | Read an IPv4 address as a number, bits, hex or mapped IPv6. | IPv4 as integer, hex, binary and IPv4-mapped IPv6 |
| chmod Calculator | Translate octal permissions and a mask to symbolic access flags. | Unix permissions: checkboxes, octal, symbolic and umask |
| Code To Image | Render a code excerpt on a colored canvas. | Code to Image — Beautiful highlighted code screenshots for slides and posts |
| Camel Case | Rewrite pasted names or phrases in camel case. | camelCase — Convert text to camelCase |
| Pascal Case | Rewrite pasted names or phrases in pascal case. | PascalCase — Convert text to PascalCase |
| Snake Case | Rewrite pasted names or phrases in snake case. | snake_case — Convert text to snake_case |
| Kebab Case | Rewrite pasted names or phrases in kebab case. | kebab-case — Convert text to kebab-case |
| Whitespace Visualizer | Reveal tabs, spaces and line endings in a block of code. | Whitespace Visualizer — Reveal tabs, NBSPs and invisible characters |
| Constant Case | Rewrite pasted names or phrases in constant case. | CONSTANT_CASE — Convert text to CONSTANT_CASE |
| Dot Case | Rewrite pasted names or phrases in dot case. | dot.case — Convert text to dot.case |
| Path Case | Rewrite pasted names or phrases in path case. | path/case — Convert text to path/case |
| Lowercase | Rewrite pasted names or phrases in lower case. | lowercase — Convert text to lowercase |
| Uppercase | Rewrite pasted names or phrases in upper case. | UPPERCASE — Convert text to UPPERCASE |
| Title Case | Rewrite pasted names or phrases in title case. | Title Case — Convert text to Title Case |
| Sentence Case | Rewrite pasted names or phrases in sentence case. | Sentence case — Convert text to Sentence case |
| CSS clamp() Generator | Interpolate a CSS size between viewport widths. | Fluid font sizes and spacing between two viewport widths |
| Hex Viewer | View a byte range with offsets, hexadecimal and printable ASCII. | Raw bytes of any file in hex and ASCII, with search and an inspector |
| px ⇄ rem / em Converter | Calculate rem and em sizes for a pixel value. | Pixels to rem and em (and back) for any root size |
| Viewport Unit Calculator | Express a length as a percentage of the viewport dimensions. | vw, vh, vmin and vmax to pixels |
| 8px Grid Calculator | Snap a measurement to the nearest grid line. | Snap sizes to an 8-point (or any) grid |
| Golden Ratio Calculator | Divide a length into golden sections. | Split a size by φ and build a golden type scale |
| Number Base Converter | Rewrite large signed integers between bases 2 through 36. | Binary, octal, decimal, hex and any base 2–36, any size |
| Random String Generator | Sample your own alphabet with browser randomness. | Random strings from any character set |
| Secret Key Generator | Export a fresh 256-bit secret in three encodings. | 256-bit keys as hex, Base64 or Base64URL |
| 2FA Code Generator (TOTP) | Read a Base32 secret or authenticator URI and refresh its timed code locally. | Live authenticator codes from a secret or otpauth:// link, plus setup QR codes |
| Key Pair Generator | Create a signing key pair and inspect the public and private JWK values. | Ed25519, RSA and ECDSA keys as OpenSSH, PEM and JWK |
| SSH Key Generator | Create an OpenSSH public key and a PKCS#8 private key for import. | id_ed25519 / id_rsa key pairs ready for ~/.ssh and GitHub |
| RSA Key Generator | Generate RSA signing keys and save separate PEM files. | 2048–4096-bit RSA keys in PEM (SPKI / PKCS#8) |
| OG Image Maker | Design a 1200 × 630 image for link previews. | Open Graph Image (1200×630) — Link-preview images for websites and blogs |

[Back to catalog](#tool-catalog)

### Text

Write, clean, count and transform plain text.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Word Counter | Count words, characters and sentences and estimate reading time. | Count characters, words, lines and reading time in real time. |
| Sort Lines | Sort lines by text or numeric value in either direction. | Sort text lines alphabetically, numerically or in reverse. |
| Remove Duplicate Lines | Keep the first copy of every line in the original order. | Deduplicate repeated lines while preserving original order. |
| Case Converter | Change capitalization or convert a phrase to a code identifier. | Convert text to UPPER, lower, Title, camelCase, snake_case and more. |
| Text Cleaner | Normalize whitespace, remove duplicates and adjust capitalization. | Trim spaces, collapse blank lines, strip HTML tags and remove URLs. |
| Markdown Preview | Preview headings, links and lists in a sandboxed document. | Convert Markdown syntax into clean sanitized HTML ready to copy or export. |
| Character Counter | Compare Unicode character count, UTF-8 bytes and length without spaces. | Measure characters, non-space length, UTF-8 bytes, sentences and paragraphs. |
| Reading Time Estimator | Estimate reading duration at your own pace. | Estimate silent reading and speaking duration at custom speeds. |
| Lorem Ipsum Generator | Create sample paragraphs for page layouts. | Generate clean placeholder paragraphs or sentences for layouts. |
| Markdown Editor | Edit Markdown and export rendered HTML. | Markdown Editor running locally in your browser with zero uploads. |
| Text Analyzer | Review word frequency, vocabulary size and average word length. | Text Analyzer — Words, sentences, paragraphs, reading time |
| Remove Duplicate Lines (Text) | Remove repeated lines ignoring capitalization and surrounding spaces. | Remove Duplicate Lines — Keep the first of every repeated line |
| Reverse Lines | Read the lines from bottom to top. | Reverse Lines — Flip the order of lines |
| Remove Empty Lines | Discard empty and whitespace-only rows. | Remove Empty Lines — Delete blank lines |
| Extract Urls | Collect HTTP and HTTPS addresses from text. | Extract URLs — Pull every link out of text |
| Extract Emails | List the email addresses found in your text. | Extract Emails — Find every email address |
| Extract Hashtags | Collect hashtags with Unicode letters and numbers. | Extract Hashtags — Collect #hashtags from posts |
| Extract Mentions | List social handles while ignoring email addresses. | Extract Mentions — Collect @mentions from posts |
| Text Diff | Compare two versions line by line to find additions and deletions. | Text Diff — Compare two versions of any text |
| Find Replace | Replace literal phrases or regex matches and review the replacement count. | Find & Replace — Replace text with plain or regex search |
| Line Numbers | Prefix every row with its line number. | Line Numbers — Add or remove line numbers |
| Markdown to HTML | Convert Markdown syntax to sanitized HTML markup. | Markdown to HTML — Convert Markdown to clean, sanitized HTML |
| HTML to Markdown | Turn HTML fragments into portable Markdown. | HTML to Markdown — Convert HTML (sanitized first) into Markdown |
| Markdown Toc | Build a nested index from Markdown headings. | Markdown TOC Generator — Table of contents with GitHub-style anchors |
| Markdown Link Extractor | Extract link targets and image references in Markdown. | Markdown Link Extractor — Every link, image and reference in a Markdown file |
| Markdown Formatter | Normalize Markdown lists, headings and wrapping. | Markdown Formatter — Consistent headings, bullets and spacing |
| Duplicate Word Finder | Find words that appear more than once and count their uses. | Duplicate Word Finder — Overused words and accidental doubles like “the the” |
| Repeated Phrase Finder | Rank repeated groups of consecutive words. | Repeated Phrase Finder — Phrases you used more than once |
| Shuffle Lines | Randomize the order of the pasted list. | Shuffle Lines — Randomize the order of lines |
| Trim Whitespace | Trim spaces and tabs on both ends of each line. | Trim Whitespace — Remove spaces at the start and end of every line |
| Remove Extra Spaces | Collapse runs of spaces and tabs without deleting newlines. | Remove Extra Spaces — Collapse runs of spaces into one |
| Strip HTML Tags | Extract text nodes and discard embedded scripts and styles. | Strip HTML Tags — Plain text from HTML markup |
| Smart Quotes | Convert straight quotes and apostrophes to typographic punctuation. | Smart Quotes to Straight — Replace curly quotes and apostrophes with straight ones |
| Extract Numbers | Find signed integers and decimal values. | Extract Numbers — Pull every number out of text |
| Extract Phone Numbers | Find potential phone numbers with spaces, parentheses or dashes. | Extract Phone Numbers — Find phone numbers in text |
| Sentence Counter | Count sentence segments using the browser’s language rules. | Sentence Counter — Sentences, average length and readability |
| Paragraph Counter | Count paragraphs separated by blank lines. | Paragraph Counter — How many paragraphs, words per paragraph |
| Line Counter | Count all lines and those containing text. | Line Counter — Lines, blank lines and the longest line |
| Markdown · Text | Read the plain text of a Markdown document. | Markdown Diff — Compare two Markdown documents line by line |
| Fancy Text Generator | Style a caption with copyable Unicode lettering. | Fancy Text Generator — 30 Unicode styles: bold, script, bubbles, upside-down, that paste anywhere |
| Bold Text Generator | Convert pasted lettering to bold Unicode text. | 𝐁𝐨𝐥𝐝 Unicode text for posts and bios |
| Italic Text Generator | Convert pasted lettering to italic Unicode text. | 𝘐𝘵𝘢𝘭𝘪𝘤 Unicode text that pastes anywhere |
| Cursive Text Generator | Convert pasted lettering to script Unicode text. | 𝒮𝒸𝓇𝒾𝓅𝓉 and cursive Unicode letters |
| Strikethrough Text | Convert pasted lettering to strike Unicode text. | S̶t̶r̶i̶k̶e̶ through text with combining marks |
| Upside Down Text | Convert pasted lettering to flip Unicode text. | Flip text upside down (ʇxǝʇ uʍop ǝpısdn) |
| Small Caps Text | Convert pasted lettering to small Unicode text. | sᴍᴀʟʟ ᴄᴀᴘs Unicode text |
| Bubble Text | Convert pasted lettering to bubble Unicode text. | Ⓒⓘⓡⓒⓛⓔⓓ and squared letters |
| Fancy To Plain Text | Convert pasted lettering to plain Unicode text. | Fancy Text to Plain Text — Turn Unicode-styled text back into normal letters |
| Text Redactor | Mask common email and phone patterns plus your own terms. Review before sharing. | Text Redactor — Black out emails, phone numbers, cards and names |
| Encrypt Text | Seal a message with AES-GCM and copy the Base64 result. | Encrypt Text — Turn a message into password-protected Base64 |
| Decrypt Text | Read a Tinyweb encrypted message with its original password. | Decrypt Text — Read a message encrypted with Encrypt Text |

[Back to catalog](#tool-catalog)

### Design

Colors, CSS gradients and box shadows with live preview.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Color Converter | Translate HEX, RGB and HSL colors and check contrast. | Translate colors across HEX, RGB and HSL with live swatch. |
| Gradient Generator | Preview a linear or radial gradient and copy its CSS stops. | Build linear CSS gradients with customizable angle and stops. |
| Shadow Generator | Build a layered CSS shadow by adjusting offset, blur and spread. | Tune box-shadow offset, blur, spread and opacity visually. |
| Contrast Checker | Test two swatches against WCAG thresholds for normal and large text. | Check WCAG 2.1 AA and AAA contrast ratios for foreground and background colors. |
| SVG Viewer | Render a local vector image and check its dimensions. | SVG Viewer running locally in your browser with zero uploads. |
| Palette Generator | Build a harmony or tonal scale and copy its hex swatches. | Harmonies, shades, tints and full scales |
| CSS Shadow | Build a layered CSS shadow by adjusting offset, blur and spread. | Layered CSS box-shadows with live preview |
| Border Radius | Set the four corners independently and copy the radius declaration. | Per-corner border-radius CSS |
| Type Scale | Create a modular type scale in rem from a base size and ratio. | Modular typographic scale as CSS |
| Font Pairing | Compare headline and body faces at reading sizes. | Try heading and body font combinations |
| Font | Load a local font and render a custom specimen at any size. | Font Preview — Preview local font files and type specimens |
| SVG Optimizer | Remove SVG metadata and comments and export compact markup. | SVG Optimizer — Minify SVG and strip editor metadata |
| SVG Inspector | Review vector dimensions, element counts and potentially active content. | SVG Inspector — viewBox, dimensions, elements and safety report |
| Spacing Calculator | Create spacing tokens in rem with their pixel equivalents. | px ⇄ rem and spacing scales as CSS tokens |
| Text Shadow Generator | Layer crisp and blurred shadows behind text. | Layered, 3D and neo-brutal text shadows |
| Glassmorphism Generator | Preview translucent panels with adjustable backdrop blur. | Frosted-glass cards with backdrop blur |
| Neumorphism Generator | Combine paired highlights and shadows on a colored surface. | Soft UI surfaces: flat, concave, convex, pressed |
| Neo-Brutalism Generator | Pair bold outlines with an offset, solid shadow. | Thick borders, hard shadows and tactile states |
| CSS Button Generator | Style a rounded button and copy its hover rule. | Solid, outline, soft and neo-brutal buttons with hover states |
| CSS Blob Generator | Draw an asymmetric CSS shape with an adjustable curve. | Organic blob shapes with pure border-radius |
| CSS Noise Generator | Generate an inline SVG grain texture with adjustable frequency. | Grain texture as a tiny inline SVG |
| Responsive Font Calculator | Derive a fluid clamp rule from two viewport and type sizes. | Font size that scales with the viewport, as clamp() |
| DPI & Print Size | Calculate print dimensions in inches and centimeters at a chosen resolution. | Pixels, inches and DPI for printing |

[Back to catalog](#tool-catalog)

### Career

Printable résumé layouts and job description checks.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Résumé Layout | Arrange work history, skills and contact details for printing. | Format structured sections into a printable résumé sheet. |
| Cover Letter Layout | Prepare a dated letter with a recipient, message and signature. | Assemble a clean, print-ready cover letter layout. |
| Job Keyword Matcher | Check which recurring job terms your résumé includes or misses. | Compare your résumé text against a job description. |

[Back to catalog](#tool-catalog)

### Files

Inspect, archive and unpack files right in the tab.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| File Inspector | Check byte count, reported type, modification time and the first 32 bytes. | Inspect MIME type, byte size, timestamps and header signature. |
| Create ZIP | Create a ZIP from selected files or inspect and extract archive entries. | Bundle multiple local files into a single ZIP archive. |
| Extract ZIP | Create a ZIP from selected files or inspect and extract archive entries. | Browse archive entries and save individual files locally. |
| ZIP Extractor | Create a ZIP from selected files or inspect and extract archive entries. | ZIP Extractor running locally in your browser with zero uploads. |
| File Type Detector | Compare the reported file type with its binary signature. | Identify a file by its contents, not its name |
| File Size Analyzer | Rank selected files by size and calculate their combined storage. | See what takes up space in a folder |
| Batch Rename | Build numbered filenames and save the renamed copies in one archive. | Rename many files with patterns, then download as ZIP |
| Duplicate File Finder | Group identical files by SHA-256 digest without modifying them. | Find identical files by content hash |
| File Compare | Compare two files byte by byte and report the first difference. | Check whether two files are byte-for-byte identical |
| Folder Overview | Summarize a directory by extension, file count and bytes. | Count files by type across a dropped folder |
| ZIP archive | Create a ZIP from selected files or inspect and extract archive entries. | Archive Browser — Look inside ZIP files without extracting |
| Encrypt File | Create a password-protected AES-GCM copy of a local file. | Lock any file with a password (AES-256-GCM) |
| Decrypt File | Recover an encrypted Tinyweb file with its password. | Open a .enc file encrypted with Encrypt File |

[Back to catalog](#tool-catalog)

### Utilities

Everyday unit converters, ratios and QR code generators.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Unit Converter | Convert measurements between compatible units across eight categories. | Convert length, weight, temperature and data size units. |
| Aspect Ratio Calculator | Simplify image dimensions and scale to a new width. | Calculate simplified ratios and scale dimensions proportionally. |
| QR Code Generator | Customize a QR code for a link, contact or Wi-Fi network and export it. | Generate crisp SVG and PNG QR codes for links or text. |
| Compound Interest | Project a balance with periodic compounding. | Calculate year-by-year investment growth with recurring contributions. |
| QR Generator | Customize a QR code for a link, contact or Wi-Fi network and export it. | QR Code Generator running locally in your browser with zero uploads. |
| Length Converter | Convert length values between supported units at full precision. | Convert length units instantly |
| Weight Converter | Convert mass values between supported units at full precision. | Convert weight units instantly |
| Temperature Converter | Convert temperature values between supported units at full precision. | Convert temperature units instantly |
| Speed Converter | Convert speed values between supported units at full precision. | Convert speed units instantly |
| Area Converter | Convert area values between supported units at full precision. | Convert area units instantly |
| Volume Converter | Convert volume values between supported units at full precision. | Convert volume units instantly |
| Bytes Converter | Convert data values between supported units at full precision. | Convert bytes units instantly |
| Percentage Calculator | Find a percentage of an amount and its adjusted totals. | Percent of, what percent, change and difference |
| Percentage Change | Measure the absolute and percentage change between two values. | Increase or decrease between two values |
| Ratio Calculator | Reduce an integer ratio and express it as a decimal. | Simplify ratios and solve a : b = c : x |
| CAGR Calculator | Calculate annualized growth over a holding period. | Compound annual growth rate between two values |
| Loan Calculator | Estimate monthly principal and interest payments at a fixed rate. | Monthly payment, total interest and amortization |
| EMI Calculator | Find the monthly installment for a loan term in months. | Equated monthly installment for any loan |
| Tip Calculator | Choose a gratuity percentage and see the final charge. | Tip and split the bill |
| Time Calculator | Combine hours, minutes and seconds into total duration. | Add and subtract hours, minutes and seconds |
| Date Difference | Measure calendar days and complete weeks between dates. | Days, weeks and business days between dates |
| Time Zone Converter | View a local date and time in another IANA time zone. | Compare a moment across time zones |
| Resolution Calculator | Calculate screen density, diagonal resolution and megapixels. | Megapixels, aspect ratio and pixel density |
| Scientific Calculator | Evaluate arithmetic, powers and trigonometric functions in radians. | Trigonometry, logs, powers, factorials and history |
| Simple Interest | Estimate interest without compounding. | Interest on a principal without compounding |
| SIP Calculator | Estimate returns on regular monthly investments paid in advance. | Future value of a monthly investment plan |
| Inflation Calculator | Compare future prices with current purchasing power. | Future cost and purchasing power over time |
| Savings Goal Calculator | Find the monthly deposit needed to reach a target. | How long until you reach a savings target |
| Rule of 72 | Estimate doubling time from an annual growth rate. | Years for an investment to double |
| Unit Price Comparison | Compare two offers using the same unit of measure. | Which pack is better value per gram, ml or piece |
| VAT / GST / Sales Tax | Add tax to a net price or extract tax from a gross price. | Add or remove tax from a price |
| Average Calculator | Find the mean and sum of a series. | Mean, sum and count of a list of numbers |
| Weighted Average | Enter one value and weight per line, separated by commas. | Average where each value has a weight |
| Prime Number Checker | Check whole numbers up to one trillion for primality. | Is it prime? Prime factorization and the next prime |
| GCD & LCM Calculator | Find the greatest common divisor and least common multiple. | Greatest common divisor and least common multiple |
| Factorial Calculator | Compute exact factorials up to 5,000. | Exact n! for large numbers |
| Exponent & Root Calculator | Raise a value to a power and calculate its corresponding root. | Powers and nth roots |
| Logarithm Calculator | Evaluate a logarithm in any positive base except one. | log in any base, ln and log₂ |
| Modulo Calculator | Calculate a nonnegative remainder. | Modulo vs. remainder, and the integer quotient |
| Quadratic Equation Solver | Solve ax² + bx + c = 0 with real or complex roots. | Real and complex roots of ax² + bx + c |
| Fraction Calculator | Combine fractions and reduce the result. | Add, subtract, multiply and divide fractions |
| Split Bill Calculator | Divide a bill including gratuity and tax. | Split a bill and tip between people |
| Proportion Calculator | Find x in the proportion a:b = c:x. | Solve a : b = c : x and simplify ratios |
| Mortgage Calculator | Include monthly property tax and insurance in a home loan estimate. | Monthly payment, total interest and amortization |
| World Clock | Track local times across a list of IANA zones. | Current time across cities and time zones |
| Wi-Fi QR Code | Encode network details as a printable guest QR code. | Let guests join your Wi-Fi by scanning |
| Contact QR Code (vCard) | Share a name, phone number and email as a vCard QR image. | A scannable business card |
| QR Scanner | Scan a QR code with a camera or read one from a saved picture. | QR Code Scanner — Read QR codes from images, screenshots or your camera |
| Barcode Generator | Create a printable CODE128 barcode and download a PNG. | Code 128, EAN-13, UPC-A, EAN-8 and Code 39 |
| EAN-13 Barcode | Create a printable EAN13 barcode and download a PNG. | Retail product barcodes with automatic check digit |
| UPC-A Barcode | Create a printable UPC barcode and download a PNG. | US/Canada retail barcodes |
| Week Number | Find the ISO week year, Monday, Sunday and ordinal day. | ISO week number, day of year and week date ranges |
| ISO 8601 Formatter | Express a local timestamp in ISO, UTC and Unix seconds. | A date in ISO 8601, RFC 2822, Unix and more |
| Relative Time | Describe the time from now to a local date in natural language. | “3 days ago” or “in 2 hours” for any date |
| Countdown | Count down to a date and track elapsed time afterward. | Live countdown to (or time since) any date |
| Duration Calculator | Add hours, minutes, seconds and clock durations. | Add durations like 1h 30m + 2:20:00, convert to ISO 8601 |
| Working Days Calculator | Count weekdays in an inclusive range, excluding specified holidays. | Business days between dates, skipping weekends and holidays |
| Add / Subtract Days | Move forward or backward by a signed number of calendar days. | The date N days before or after another |
| Random Number Generator | Draw an integer from an inclusive range. | Secure random numbers in any range, unique or sorted |
| Random Color Generator | Generate random swatches and copy their hex, RGB and HSL values. | Random colors with HEX, RGB and HSL |
| Random Name Generator | Generate fictional names by mixing first and last names. | Made-up names and usernames for testing |
| Random Picker | Draw entries without replacement from a list. | Pick winners or shuffle a list fairly |
| Dice Roller & Coin Flip | Toss coins or roll dice of any size. | Roll any dice (d4–d100) or flip a coin |
| Roman Numeral Converter | Translate decimal numbers and canonical Roman numerals from 1 to 3999. | Numbers to Roman numerals and back (1–3999) |
| Number to Words | Spell an integer in English. | Write any number out in English words |
| Amount in Words (Cheque Writer) | Write a monetary amount in words and hundredths. | Money amounts written out for cheques and invoices |
| Stopwatch | Measure elapsed time with pause, resume and lap markers. | Precise stopwatch with lap times |
| Countdown Timer | Set a minutes and seconds alarm with pause and resume. | Minutes-and-seconds timer with an alarm |
| Pomodoro Timer | Alternate timed focus periods with short and long breaks. | Focus and break rounds (25/5/15) with sound |
| BMI Calculator | Calculate the ratio of weight to squared height in metric units. | Body mass index and the healthy weight range for your height |
| Calorie Calculator (TDEE) | Estimate resting and daily energy using the Mifflin–St Jeor equation and an activity multiplier. | Daily calories to maintain, lose or gain weight |
| Age Calculator | Calculate age in calendar years, months and days and find the next birthday. | Exact age in years, months and days, and the next birthday |
| Fuel Cost Calculator | Estimate fuel volume and trip cost. | Trip fuel cost from distance, economy and price |
| Electricity Cost Calculator | Estimate device energy use and cost over a billing period. | Running cost of a device per day, month and year |
| Running Pace Calculator | Convert a run into pace and average speed. | Pace, speed and race-time predictions |
| Tone Generator | Preview a waveform at a chosen frequency and export WAV. | Sine, square, saw and triangle tones at any frequency |
| White / Pink / Brown Noise | Create a short clip of white, pink or brown noise. | Noise for focus, sleep or acoustic testing |
| Metronome | Generate timed clicks with a downbeat accent. | Accurate clicks with accents, 30–260 BPM |
| Hourly ↔ Annual Salary | Convert hourly pay to annual earnings and annual pay to hourly. | Convert between hourly, weekly, monthly and yearly pay |
| ROI Calculator | Compare net investment profit to initial cost. | Return on investment, with annualized return |
| Freelance Rate Calculator | Estimate billable rates from income, overhead and tax assumptions. | Hourly and day rate from your income goal, costs and tax |

[Back to catalog](#tool-catalog)

### Business

Pricing calculators and printable business quotes.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Discount Calculator | Find savings and the discounted price. | Compute final price and savings from percentage discounts. |
| Margin Calculator | Set a selling price from a desired gross margin. | Calculate profit margin, markup percentage and net profit. |
| Quote Generator | Prepare an itemized quote or invoice with discounts and taxes. | Draft itemized business quotes ready to print or save as PDF. |
| Invoice Generator | Prepare an itemized quote or invoice with discounts and taxes. | Invoice Generator running locally in your browser with zero uploads. |
| Receipt Generator | Record an itemized payment with a printable receipt. | Receipt Generator running locally in your browser with zero uploads. |
| Simple Bill Generator | Add up customer charges on a simple printable bill. | A quick bill for a customer |
| Expense Report | Summarize expense lines and the reimbursement due. | Itemized expenses for reimbursement |
| Packing Slip | List shipped items and quantities without prices. | Shipment contents without prices |
| Profit Margin Calculator | Compare profit and margin against total revenue. | Margin, markup and profit from cost and price |
| Markup Calculator | Find a price from cost and percentage markup. | Selling price from cost and markup |
| Break-even Calculator | Calculate how many units cover fixed expenses. | Units and revenue needed to cover costs |
| Revenue Calculator | Project revenue and gross profit by sales volume. | Revenue now and projected with monthly growth |
| Commission Calculator | Calculate commissions and earnings including base pay. | Sales commission and total earnings |
| ROAS Calculator | Compare attributed sales to ad spending. | Return on ad spend |
| Conversion Rate Calculator | Measure conversions per hundred visitors. | Conversions as a share of visitors |
| CTR Calculator | Measure clicks per hundred impressions. | Click-through rate from impressions and clicks |
| CPM Calculator | Calculate the cost of a thousand impressions. | Cost per thousand impressions |
| CPC Calculator | Find average ad cost per click. | Cost per click |
| Timesheet to Invoice | Bill hours at separate rates for each task. | Turn hours × rate into an invoice |
| Purchase Order Generator | Prepare a numbered supplier order with quantities and unit prices. | Purchase orders to send to suppliers |
| Proforma Invoice | Estimate the value of goods on a preliminary invoice. | A preliminary invoice for quotes and customs |
| Credit Note | Document a credit against an invoice with a refund total. | Credit notes for refunds and invoice corrections |

[Back to catalog](#tool-catalog)

### Social

Character limits, hashtags and share links for posts.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Social Text Counter | Check a draft against a character limit and count tags and mentions. | Check character counts against major social platform limits. |
| Hashtag Organizer | Turn a list of tags into a sorted set without duplicates. | Clean, deduplicate and format hashtag lists for posts. |
| Share Link Generator | Build share URLs for X, email, LinkedIn and Reddit. | Build pre-filled share URLs for X, LinkedIn, Reddit and email. |
| Social Image Maker | Center-crop a picture for a 1080 × 1080 layout with optional lettering. | Social Image Maker running locally in your browser with zero uploads. |
| Caption Formatter | Prepare captions with clean line endings and optional emoji separators. | Caption Formatter running locally in your browser with zero uploads. |
| Social Image Resizer | Center-crop a picture for a 1200 × 630 layout with optional lettering. | Social Image Resizer — Fit a photo to any platform size with safe areas |
| Instagram Post Image | Prepare a square 1080-pixel post with an optional caption. | Instagram Post (1080×1080) — Square posts |
| Instagram Story Image | Center-crop a picture for a 1080 × 1920 layout with optional lettering. | Instagram Story (1080×1920) — Stories and Reels covers with safe areas |
| X Post Image | Center-crop a picture for a 1600 × 900 layout with optional lettering. | X / Twitter Post Image (1600×900) — In-feed images that don’t get cropped |
| X Header Image | Center-crop a picture for a 1500 × 500 layout with optional lettering. | X / Twitter Header (1500×500) — Profile header with avatar overlap guide |
| Linkedin Post Image | Center-crop a picture for a 1200 × 627 layout with optional lettering. | LinkedIn Post (1200×627) — Feed images and article covers |
| Linkedin Banner Image | Center-crop a picture for a 1584 × 396 layout with optional lettering. | LinkedIn Banner (1584×396) — Profile background banner |
| Youtube Thumbnail Image | Center-crop a picture for a 1280 × 720 layout with optional lettering. | YouTube Thumbnail (1280×720) — Bold thumbnails with big readable text |
| Youtube Banner Image | Center-crop a picture for a 2560 × 1440 layout with optional lettering. | YouTube Banner (2560×1440) — Channel art with the TV/desktop/mobile safe area |
| Profile Picture Maker | Create a round avatar from the middle of your image. | Profile Picture Maker — Square or round avatars from any photo |
| Line Break Formatter | Preserve paragraph gaps on social platforms with invisible spacers. | Keep blank lines in Instagram and LinkedIn posts |
| Hashtag Formatter | Make unique CamelCase hashtags from comma-separated phrases. | Turn words into clean, unique #CamelCase hashtags |
| Thread Splitter | Split a post into numbered parts with room for the counter. | Thread Splitter — Split long text into numbered posts for X, Threads, Bluesky or Mastodon |

[Back to catalog](#tool-catalog)

### Security

Local passwords, passphrases and cryptographic checksums.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Password Generator | Create a random password using your choice of length and character groups. | Create strong random passwords using Web Crypto randomness. |
| Passphrase Generator | Combine independently sampled English words using your separator. | Generate memorable multi-word passphrases locally. |
| File SHA-256 | Calculate a local SHA-256 digest and compare it with an expected checksum. | Compute SHA-256 checksums locally to verify file integrity. |
| Random Hex Generator | Draw random bytes and display two hex digits per byte. | Generate cryptographically secure random hex strings and keys. |
| Random Base64 Key | Generate a Base64 secret of a specified byte length. | Create high-entropy Base64 or base64url API secrets locally. |
| PIN Generator | Generate a fixed-length numeric code including possible leading zeros. | Generate random numeric PIN codes of custom length locally. |
| EXIF Viewer | Read available EXIF tags, including exposure and GPS information. | EXIF Viewer — See exactly what your photos reveal |
| EXIF Remover | Discard camera tags by rendering the photo as a new PNG. | EXIF Remover — Remove location and camera data from photos |
| Token Inspector | Review JWT claims and expiration without verifying the signature. | Check a JWT’s claims and expiry before using it |

[Back to catalog](#tool-catalog)

### Media

Inspect media metadata, grab frames and trim audio.

| Tool | Current description | Roadmap scope |
| --- | --- | --- |
| Media Inspector | Preview a media file and inspect its dimensions, duration and size. | Read duration, dimensions, tracks and container metadata. |
| Video Screenshot | Select a timestamp and save a full-resolution PNG from a video. | Capture full-resolution still frames at any timestamp. |
| Audio Trimmer | Audition a region of an audio track and save that selection as WAV. | Trim an audio clip by start and end time and save as WAV. |
| Audio Inspector | Read decoded channel count, duration and sample rate. | Audio Inspector running locally in your browser with zero uploads. |
| Video Frame Extractor | Select a timestamp and save a full-resolution PNG from a video. | Video Frame Extractor running locally in your browser with zero uploads. |
| Trim Video | Record a new video between two timestamps in real time. | Cut a clip out of a video and save it (re-encoded in real time) |
| Audio Waveform | Draw a waveform from the first audio channel and save a PNG. | Waveform Viewer — Render a waveform image for any audio file |
| Video Inspector | Check video dimensions and play the source recording. | Video Metadata — Duration, resolution and frame preview |
| Video Thumbnails | Build a contact sheet from equally spaced video frames. | Video Thumbnails — A grid of evenly spaced thumbnails from a video |
| Video to GIF | Encode up to 15 seconds of video as an animated GIF. | Video to GIF — Turn a short clip into an animated GIF |
| Audio Spectrogram | Plot a frequency heatmap and locate the strongest visible bin. | Audio Spectrogram — See frequencies over time; find the dominant pitch |
| Extract Audio | Decode the soundtrack of a supported video into WAV. | Extract Audio from Video — Save a video’s soundtrack as WAV (trim and fade optional) |
| Audio Volume | Scale the signal level and preview the resulting WAV. | Change Audio Volume — Make audio louder or quieter, with fades |
| Audio Fade | Fade the beginning and end over separate durations. | Audio Fade In / Out — Add smooth fades to a clip |
| Video Crop | Reframe a video around its center for a chosen aspect ratio. | Crop Video — Crop to 1:1, 9:16, 4:5 or 16:9 |
| Video Compress | Re-encode video at a limited width and target bitrate. | Compress Video — Smaller video by lowering resolution and bitrate |
| Video Resize | Record a copy at your requested frame dimensions. | Resize Video — Scale a video down to any size |
| Mute Video | Save a new video without the audio track. | Remove Audio from Video — A silent copy of your video |
| GIF Maker Media | Combine stills in order with a fixed frame delay. | Images to GIF — Turn a set of images into an animated GIF |
| Screen Recorder | Choose a display surface and record it with optional system audio. | Record your screen, a window or a tab, with mic and system audio |
| Webcam Recorder | Record from the camera with an optional microphone track. | Record video from your camera and microphone |
| Voice Recorder | Record microphone audio and play it back before saving. | Record audio from your microphone, save as WebM/M4A or WAV |
| Audio Speed | Change playback speed and pitch together. | Change Audio Speed — Speed up or slow down audio (pitch follows, like a tape) |
| Audio Tempo | Stretch or shorten audio while maintaining pitch. | Change Tempo (Keep Pitch) — Faster or slower audio without the chipmunk effect |
| Audio Pitch | Shift pitch without changing clip length. | Pitch Shifter — Shift pitch up or down in semitones, keeping the length |
| Reverse Audio | Reverse the sample order in each channel. | Reverse Audio — Play a recording backwards |
| Normalize Audio | Scale the highest peak to a target level in dBFS. | Normalize Audio — Raise the level so the loudest peak hits a target |
| Remove Silence | Remove quiet blocks below a chosen amplitude threshold. | Remove Silence — Cut long pauses and trim silent starts and ends |
| Stereo to Mono | Mix channels to mono, duplicate mono or swap left and right. | Stereo ↔ Mono — Mix to mono, duplicate to stereo, swap or extract channels |
| Audio Converter | Resample supported audio or video tracks to 16, 24 or 32-bit PCM WAV. | Audio to WAV Converter — Convert MP3, M4A, Ogg, FLAC or video audio to WAV (16/24/32-bit, any sample rate) |
| Audio Joiner | Join clips in selection order with a gap or crossfade. | Audio Joiner — Merge several audio files into one, with gaps or crossfades |
| Frequency Sweep | Sweep smoothly between two test frequencies. | A tone gliding from low to high, test speakers and hearing |
| Binaural Beats | Generate separate left and right tones in a stereo WAV. | Slightly different tones in each ear (headphones) |
| DTMF Tone Generator | Turn keypad input into a sequence of dual-frequency tones. | Telephone keypad tones for any number |
| Video Rotate | Turn every frame by a quarter, half or three-quarter rotation. | Rotate / Flip Video — Turn a sideways video upright or mirror it |
| Video Speed | Record at a new speed with browser pitch correction. | Change Video Speed — Speed up or slow down a video (audio pitch is kept) |
| Video Converter | Re-encode in real time using a container supported by this browser. | Video Converter (WebM / MP4) — Re-encode a video to WebM or MP4, whatever this browser can encode |

[Back to catalog](#tool-catalog)
