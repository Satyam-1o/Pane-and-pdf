# PDFLab

A local-first PDF workbench that runs entirely in your browser. No uploads, no backend — your files stay on your device.

## Features

- Write text or convert Word ↔ PDF
- Merge, split, rotate, reorder, delete and organize pages
- Annotate text, highlight and draw
- Compress PDFs, and convert PDFs ↔ images
- Browse a local Library with version history, annotations and ZIP backup
- Install as a PWA and keep using it offline after the first visit
- Dark, editorial interface inspired by modern creative-tool lineups

Results can be downloaded; PDF results are also saved to the Library.

## Privacy

Documents are processed in the browser and stored in IndexedDB. Fonts and PDF.js are served locally, and the Content-Security-Policy blocks external requests. Don't change the privacy text in `src/config/app.ts` unless the app really starts sending data somewhere.

## Run locally

Node.js 18 or newer:

```bash
npm install
npm run dev
```

Build with `npm run build` and serve the static `dist/` folder with `npm run preview`.

## Checks

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:e2e
npm run verify:css
npm run verify:pwa
npm audit --omit=dev --audit-level=critical
```

Use `npm run format` to fix formatting. Before the first browser test run: `npx playwright install chromium`.

## Deploy

The app is a static site. Vercel and Cloudflare Pages configs add SPA routing and security headers.

### Custom domain

1. Deploy the project to Vercel.
2. In Vercel, open **Project → Settings → Domains** and add `pdflab.satyyam.me`.
3. At Namecheap, open **Domain List → satyyam.me → Advanced DNS** and add a CNAME record:
   - Host: `pdflab`
   - Value: the target Vercel shows, usually `cname.vercel-dns.com.`
   - TTL: Automatic
4. Wait for Vercel to verify the domain and issue the TLS certificate.

## Limitations

- Storage is per browser — clearing site data removes your files.
- Password-protected PDFs and scanned-PDF OCR are not supported.
- Word ↔ PDF conversion keeps structure, not exact layout; legacy `.doc` files are not supported.
- Text editing is not redaction: the original text remains in the PDF data.
- Very large files may run out of memory on low-end devices.

## License

MIT — see `LICENSE`.
