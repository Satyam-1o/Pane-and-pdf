# Pāne&PDF

Private PDF tools that run entirely in your browser.

Merge, split, annotate, reorganize, compress and convert PDFs without uploading anything. Files are processed on your device and stored in your browser, and no backend exists.

> **Live site:** _add your Vercel / Cloudflare Pages URL here_

## Features

| Tool               | What it does                                                                                                                                                                                                                                         |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Text to PDF**    | Write plain text with `#` titles, `##` headings and `-` bullets, choose page size, margins and font size, see a live PDF preview as you type, and export it. Drafts autosave in this browser.                                                        |
| **Word to PDF**    | Convert a `.docx` file into a PDF, keeping paragraphs, heading levels and lists. The result is saved to your Library.                                                                                                                                |
| **PDF to Word**    | Extract text from a PDF into an editable `.docx` file, with estimated headings and bullets. The Word file downloads to your device.                                                                                                                  |
| **Library**        | Stores PDFs in your browser (IndexedDB). They are still there after a refresh. Shows storage use and lets you delete files or clear everything.                                                                                                      |
| **Viewer**         | Scrollable preview with zoom. Pages render only when they come into view.                                                                                                                                                                            |
| **Images to PDF**  | Combine JPG, PNG, WebP and other images into one PDF. Reorder them, and choose A4 or match-the-image page size.                                                                                                                                      |
| **PDF to Images**  | Render every page to PNG or JPG at 96, 150 or 300 dpi. Multi-page results download as a ZIP.                                                                                                                                                         |
| **Merge & Split**  | Merge in a chosen order. Split into single pages or by ranges such as `1-3, 5, 7-9`.                                                                                                                                                                 |
| **Organize pages** | Drag to reorder, rotate, delete and duplicate pages. Save as a copy or over the original.                                                                                                                                                            |
| **Annotate**       | **Edit existing text:** click any line of text in the PDF to change, delete or restyle it (size, font family, color, bold, italic, alignment). Also add text, highlights, boxes and drawings. Undo/redo, and everything stays editable after saving. |
| **Compress**       | Optimize the structure (lossless), or reduce quality by turning pages into compressed images.                                                                                                                                                        |

Every result can be downloaded, and is also saved to the Library. Saving over an original keeps its last 5 versions in history.

## Privacy

> Your documents are processed locally in your browser. Pāne&PDF does not upload your PDF files to its servers.

This is enforced, not only promised:

- There is no application backend, database or file-upload endpoint.
- `vercel.json` and `public/_headers` set a Content-Security-Policy with `connect-src 'self' blob: data:`. The browser blocks any request to another site.
- No analytics. Fonts are bundled with the app and PDF.js is served from the same origin.
- PDF binaries are never put in `localStorage`. They are stored in IndexedDB only.

If you add analytics or any external service, update the CSP and the privacy statement in `src/config/app.ts`. The statement is only true while the app really sends no document data anywhere.

## Tech stack

React 18 · Vite · TypeScript throughout · Tailwind CSS · React Router · Lucide React · PDF.js (rendering) · pdf-lib (editing, in a Web Worker) · Canvas API (images) · IndexedDB (storage) · OPFS helpers (optional temp files) · JSZip (multi-file downloads)

## Getting started

You need **Node.js 18 or newer** (Node 20 is used in CI).

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build      # static site in dist/
npm run preview    # serve the production build locally
```

Checks used locally and in CI:

```bash
npm run typecheck  # TypeScript, including the Web Worker's separate tsconfig
npm run lint       # ESLint (React hooks + accessibility rules)
npm test           # Vitest unit tests
npm run test:e2e   # Playwright browser smoke tests (first run: npx playwright install chromium)
npm run format     # Prettier; use npm run format:check to verify without writing
npm run verify:css # after build: fail if Tailwind utilities are missing from dist CSS
```

Component and hook tests use jsdom via a per-file `// @vitest-environment jsdom` directive; service tests stay in Node. Playwright covers browser flows (import, persistence, images → PDF) and runs axe accessibility scans; it starts its own dev server on port 5174. CI also audits production dependencies for critical advisories, and Dependabot checks npm and GitHub Actions weekly.

The **Browser storage** panel can export the whole library — current PDFs, version history and editable annotations — as a ZIP, and import it again. Imports skip documents whose ids are already present.

Commit `package-lock.json` after your first install so every deploy uses the same versions.

## Project structure

```
src/
  config/       App name, privacy text, limits (app.ts) · Home tiles and Tools menu (tools.ts)
  styles/       theme.css: all colors, radius and fonts as design tokens
  ui/           Typed buttons, cards, dropzone, alerts, confirm dialog (.tsx). No app logic
  layout/       Typed top bar, Tools menu, page frame, privacy footer (.tsx)
  components/   Typed shared pieces: PdfPage, DocPicker, DocThumb, ResultPanel (.tsx)
  pages/        One file per screen: Home, Library, Viewer, ImagesToPdf, PdfToImages,
                MergeSplit, Organize, Annotate, Compress, Write, WordToPdf, PdfToWord (.tsx)
  hooks/        Typed useLibrary, usePdfDocument, useTask (.ts)
  types/        Shared annotation and image model types
  services/
    storage/    IndexedDB, Blob URL tracking, OPFS helpers, quota checks, ZIP backup (.ts)
    annotationPrefs.ts Versioned read/write of saved editable annotations
    documents.ts PDF import/validation into the library
    writePdf.ts Shared PDF generator used by the writer, preview and Word converter
    docx/       Minimal DOCX reader and writer using JSZip and OOXML (.ts)
    pdf/        PDF.js loading/rendering, text extraction, image helpers, typed worker client (engine.ts),
                worker RPC protocol and pure annotation geometry (.ts)
  workers/      pdf.worker.ts: merge, split, organize, annotate, optimize
  lib/          Formatting, page-range parsing, downloads, text-to-PDF parsing/wrapping (.ts)
e2e/            Playwright browser smoke tests and axe scans
```

Layers depend only downward: pages → components and ui → hooks → services → workers. Restyling `ui/` or `theme.css` cannot affect processing or storage. The app is fully typed: `src/services/pdf/protocol.ts` defines the worker RPC contract used by both sides, and `src/services/pdf/annotationGeometry.ts` holds coordinate math that is unit tested independently of pdf-lib. Hooks, shared components, layout and every page screen are TypeScript (`.ts`/`.tsx`).

## Customizing

| I want to change…                    | Edit                                                                                         |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| Colors, radius, fonts, dark mode     | `src/styles/theme.css`                                                                       |
| Buttons, cards, dropzone, alerts     | `src/ui/*`                                                                                   |
| Top bar, Tools menu, footer          | `src/layout/*`                                                                               |
| Home tiles and Tools menu entries    | `src/config/tools.ts` (add the route in `src/App.tsx`)                                       |
| Home screen                          | `src/pages/Home.tsx`                                                                         |
| App name, privacy text, limits       | `src/config/app.ts` (also the `<title>` in `index.html`)                                     |
| One tool's screen                    | `src/pages/<Tool>.tsx`                                                                       |
| Text → PDF parsing and line wrapping | `src/lib/textPdf.ts`                                                                         |
| PDF layout and text rendering        | `src/services/writePdf.ts`                                                                   |
| Word conversion                      | `src/services/docx/*`, `src/services/pdf/extractText.ts`                                     |
| Saving, loading, deleting documents  | `src/services/storage/*`                                                                     |
| PDF editing logic                    | `src/workers/pdf.worker.ts`, `src/services/pdf/engine.ts` and `src/services/pdf/protocol.ts` |

## Deploy

The app is a static site. It needs no server.

**Vercel:** import the repository, keep the Vite preset, deploy. `vercel.json` adds page routing and the security headers.

**Cloudflare Pages:** build command `npm run build`, output directory `dist`. `public/_headers` adds the security headers, and page routing works by default.

After deploying, open the browser's Network tab, use a few tools, and confirm only requests to your own site appear.

## Limitations

- **Storage is per browser.** Clearing site data, or the browser evicting it when disk space is low, removes your files. The Library has a "Keep my files" button that asks the browser for persistent storage.
- **Large files.** Files over 150 MB are rejected on import, and very large PDFs may run out of memory on low-end devices. The app shows an error rather than crashing.
- **Password-protected PDFs** are not supported. Remove the password first.
- **Compress, "Reduce quality" mode** turns pages into images, so text can no longer be selected or searched.
- **Editing existing text** works by placing a patch over the original line and drawing the new text on top, using standard PDF fonts (Helvetica, Times, Courier). The look can differ slightly from the original font, only Latin characters are supported, and the original text stays in the file's data underneath, so it is not a way to redact sensitive information. Scanned pages, rotated pages and rotated text can't be detected.
- **Changing page order** with Organize discards the editable annotations (the marks already saved in the PDF stay).
- **Text to PDF** is intentionally simple: plain text, `#`/`##` headings and `-` bullets using Helvetica. It does not support rich formatting, tables, images or hyperlinks, and characters outside the standard Latin font set are simplified. Use Annotate or the other tools for existing PDFs.
- **Word ↔ PDF conversion is structural, not visual.** `.docx` import keeps paragraphs, heading levels and list items, but not exact page layout, columns, floating objects, headers/footers or images. PDF → Word estimates reading order, headings and bullets from text positions; tables and columns are flattened, and scanned PDFs need OCR. Legacy `.doc` files are not supported.
- **Private browsing** may block or limit IndexedDB. The app shows a clear message when storage is unavailable.
- OPFS is included as an optional helper for temporary files. It is not used during processing yet.

## Troubleshooting

| Problem                                     | Fix                                                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| "Browser storage is unavailable"            | Leave private mode, or allow site data for the site.                                                           |
| "Browser storage is full"                   | Delete documents in the Library, or use "Clear all documents".                                                 |
| "This file is corrupted or not a valid PDF" | The file can't be read. Try re-exporting it from the original program.                                         |
| Blank page after deploy                     | Make sure the build output is `dist` and the SPA rewrite is active (included for Vercel and Cloudflare Pages). |
| Worker crashed message                      | The file is likely too large for this device. Try a smaller file, or split it first.                           |

## Browser support

Current versions of Chrome, Edge, Firefox and Safari. The app needs IndexedDB, Web Workers and Canvas.

## License

Add a license of your choice (for example MIT) as `LICENSE` before making the repository public.
