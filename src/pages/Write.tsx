import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, PageHeader, Spinner } from '../ui';
import PdfPage from '../components/PdfPage';
import ResultPanel from '../components/ResultPanel';
import { useLibrary } from '../hooks/useLibrary';
import { usePdfDocument } from '../hooks/usePdfDocument';
import { useTask } from '../hooks/useTask';
import { saveResultPdf } from '../services/documents';
import {
  createWritePdf,
  pageDimensions,
  PAGE_SIZES,
  type Orientation,
  type PageSize,
  type WriteLayout,
} from '../services/writePdf';

interface Draft extends WriteLayout {
  name: string;
}

interface Result {
  name: string;
  blob: Blob;
  id: string;
}

const KEY = 'pane-text-to-pdf-v1';
const DEFAULT: Draft = {
  name: 'Untitled document',
  text: '',
  size: 'A4',
  orientation: 'portrait',
  margin: 54,
  fontSize: 12,
};

export default function Write() {
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<Draft>) } : DEFAULT;
    } catch {
      return DEFAULT;
    }
  });
  const [status, setStatus] = useState<'saved' | 'saving'>('saved');
  const [result, setResult] = useState<Result | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewBuilding, setPreviewBuilding] = useState(true);
  const [previewError, setPreviewError] = useState('');
  const [previewWidth, setPreviewWidth] = useState(480);
  const previewBox = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const { busy, error, run } = useTask();
  const { refresh } = useLibrary();

  // The document name only affects the export filename, not the PDF itself.
  const layout = useMemo<WriteLayout>(
    () => ({
      text: draft.text,
      size: draft.size,
      orientation: draft.orientation,
      margin: draft.margin,
      fontSize: draft.fontSize,
    }),
    [draft.text, draft.size, draft.orientation, draft.margin, draft.fontSize],
  );

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return undefined;
    }
    setStatus('saving');
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(draft));
      } catch {
        // Private mode may block storage; the draft still works this session.
      }
      setStatus('saved');
    }, 500);
    return () => clearTimeout(timer);
  }, [draft]);

  // Build the same PDF the Export button will save, debounced while typing.
  useEffect(() => {
    let cancelled = false;
    setPreviewBuilding(true);
    setPreviewError('');
    const timer = setTimeout(() => {
      void createWritePdf(layout)
        .then((blob) => {
          if (cancelled) return;
          setPreviewBlob(blob);
          setPreviewBuilding(false);
        })
        .catch((cause: unknown) => {
          if (cancelled) return;
          setPreviewError(cause instanceof Error ? cause.message : String(cause));
          setPreviewBuilding(false);
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [layout]);

  const { pdf, loading: pdfLoading, error: pdfError } = usePdfDocument(previewBlob);
  const previewUpdating = previewBuilding || pdfLoading;
  const previewMessage = previewError || pdfError?.message || '';

  useEffect(() => {
    const el = previewBox.current;
    if (!el) return undefined;
    const measure = () => {
      const width = el.clientWidth - 24; // match the container's p-3 padding
      if (width > 0) setPreviewWidth(width);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [pageWidth] = pageDimensions(layout);
  const scale = Math.max(0.2, Math.min(1, previewWidth / pageWidth));
  const pages = pdf ? Array.from({ length: pdf.numPages }, (_, i) => i + 1) : [];

  function update<K extends keyof Draft>(key: K, value: Draft[K]): void {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setResult(null);
  }

  const exportPdf = () =>
    run(async () => {
      const blob = await createWritePdf(layout);
      const fileName = `${(draft.name.trim() || 'document').replace(/[\\/:*?"<>|]/g, '_')}.pdf`;
      const meta = await saveResultPdf(blob, fileName, 'text-to-pdf');
      await refresh();
      setResult({ name: fileName, blob, id: meta.id });
    });

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title="Text to PDF"
        description="Write plain text with simple headings and bullets, see the PDF as you type, then export it. Everything happens in this browser."
      />
      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
        <Card className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label htmlFor="write-name" className="space-y-1 text-sm">
              Document name
              <input
                id="write-name"
                aria-label="Document name"
                value={draft.name}
                onChange={(e) => update('name', e.target.value)}
                className="w-full rounded-ui border border-line bg-surface px-3 py-2"
              />
            </label>
            <label htmlFor="write-size" className="space-y-1 text-sm">
              Paper size
              <select
                id="write-size"
                aria-label="Paper size"
                value={draft.size}
                onChange={(e) => update('size', e.target.value as PageSize)}
                className="w-full rounded-ui border border-line bg-surface px-3 py-2"
              >
                {Object.keys(PAGE_SIZES).map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </label>
            <label htmlFor="write-orientation" className="space-y-1 text-sm">
              Orientation
              <select
                id="write-orientation"
                aria-label="Orientation"
                value={draft.orientation}
                onChange={(e) => update('orientation', e.target.value as Orientation)}
                className="w-full rounded-ui border border-line bg-surface px-3 py-2"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
            <label htmlFor="write-font" className="space-y-1 text-sm">
              Font size <span className="text-muted">{draft.fontSize} pt</span>
              <input
                id="write-font"
                aria-label="Font size"
                type="range"
                min="9"
                max="24"
                value={draft.fontSize}
                onChange={(e) => update('fontSize', Number(e.target.value))}
                className="block w-full"
              />
            </label>
            <label htmlFor="write-margin" className="space-y-1 text-sm sm:col-span-2">
              Margin <span className="text-muted">{Math.round((draft.margin / 72) * 25.4)} mm</span>
              <input
                id="write-margin"
                aria-label="Margin"
                type="range"
                min="24"
                max="96"
                value={draft.margin}
                onChange={(e) => update('margin', Number(e.target.value))}
                className="block w-full"
              />
            </label>
          </div>
          <label htmlFor="write-text" className="block space-y-1 text-sm">
            Your text
            <textarea
              id="write-text"
              aria-label="Document text"
              rows={16}
              value={draft.text}
              onChange={(e) => update('text', e.target.value)}
              placeholder={
                '# Title\n\n## Heading\n\nWrite a paragraph here.\n- A bullet\n- Another bullet'
              }
              className="w-full rounded-ui border border-line bg-surface px-3 py-2 font-mono text-sm"
            />
          </label>
          <p className="text-xs text-muted">
            Use <code># </code> for a title, <code>## </code> for a heading and <code>- </code> for
            bullets. Other lines are plain paragraphs. Text wraps automatically across pages.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              disabled={busy || !draft.text.trim()}
              onClick={() => void exportPdf()}
            >
              {busy && <Spinner />} Export PDF
            </Button>
            <span className="text-xs text-muted">
              {status === 'saving' ? 'Saving…' : 'Draft saved on this device'}
            </span>
          </div>
          {error && <Alert>{error}</Alert>}
        </Card>

        <Card className="min-w-0 space-y-3 lg:sticky lg:top-4 lg:self-start">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Live PDF preview</h2>
            <span aria-live="polite" className="text-xs text-muted">
              {previewUpdating
                ? 'Updating…'
                : pdf
                  ? `${pdf.numPages} page${pdf.numPages === 1 ? '' : 's'}`
                  : 'No preview'}
            </span>
          </div>
          <div
            ref={previewBox}
            role="region"
            aria-label="PDF preview"
            // Scrollable regions must be keyboard-focusable (axe rule scrollable-region-focusable).
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            className="max-h-[70vh] overflow-auto rounded-ui border border-line bg-surface-2 p-3"
          >
            {previewMessage && <Alert>{previewMessage}</Alert>}
            {!pdf && !previewMessage && (
              <div className="flex h-64 items-center justify-center text-sm text-muted">
                {previewUpdating ? 'Preparing preview…' : 'Your preview will appear here.'}
              </div>
            )}
            {pdf && (
              <div className="mx-auto flex w-fit flex-col items-center gap-4">
                {pages.map((pageNumber) => (
                  <PdfPage key={pageNumber} pdf={pdf} pageNumber={pageNumber} scale={scale} eager />
                ))}
              </div>
            )}
          </div>
          <p className="text-xs text-muted">
            This is the actual generated PDF, rendered as you type — not a rough mock-up.
          </p>
        </Card>
      </div>
      {result && <ResultPanel title="PDF created and saved to your Library" items={[result]} />}
    </div>
  );
}
