export const APP_NAME = 'PDFLab';
export const REPO_URL = 'https://github.com/Satyam-1o/pdflab';
export const TAGLINE = 'PDF tools that never leave your browser';
// Only show this while it is true: no network calls carry document data (enforced by CSP in vercel.json / public/_headers).
export const PRIVACY_STATEMENT =
  'Your documents are processed locally in your browser. PDFLab does not upload your PDF files to its servers.';
export const LIMITS = { warnFileMB: 150, maxHistoryPerDoc: 5 } as const;
