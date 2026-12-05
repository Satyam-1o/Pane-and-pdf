import { useState } from 'react';
import { Alert, Button, Card, PageHeader, ProgressBar, Spinner } from '../ui';
import DocPicker from '../components/DocPicker';
import ResultPanel, { type ResultItem } from '../components/ResultPanel';
import { useLibrary } from '../hooks/useLibrary';
import { useStoredDocument } from '../hooks/usePdfDocument';
import { useTask } from '../hooks/useTask';
import { downloadBlob } from '../lib/download';
import { extractPdfText } from '../services/pdf/extractText';
import { createDocx } from '../services/docx/writeDocx';

export default function PdfToWord() {
  const [id, setId] = useState('');
  const [result, setResult] = useState<ResultItem | null>(null);
  const { docs, refresh } = useLibrary();
  const { blob, meta, loading, error: sourceError } = useStoredDocument(id);
  const { busy, progress, error, run } = useTask();

  const convert = () =>
    run(async (setProgress) => {
      if (!blob) return;
      const { lines } = await extractPdfText(blob, setProgress);
      if (!lines.some((line) => line.text.trim())) {
        throw new Error('No selectable text was found. Scanned PDFs need OCR first.');
      }
      const docx = await createDocx(lines);
      const base = (meta?.name ?? 'document')
        .replace(/\.pdf$/i, '')
        .replace(/[\\/:*?"<>|]/g, '_')
        .trim();
      const name = `${base || 'document'}.docx`;
      downloadBlob(docx, name);
      setResult({ name, blob: docx });
    });

  const select = (next: string) => {
    setId(next);
    setResult(null);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow="PDFLab / Convert"
        title="PDF to Word"
        description="Extract text into an editable .docx file. Everything happens on this device."
      />
      <Card className="space-y-4">
        <DocPicker
          docs={docs}
          value={id}
          onChange={select}
          onImported={refresh}
          label="Choose a PDF to convert"
        />
        <p className="text-xs text-muted">
          Works best with text-based PDFs. Reading order, headings and bullets are estimated from
          the PDF layout; columns, tables and scanned pages are not reconstructed.
        </p>
        <Button
          variant="primary"
          disabled={!id || !blob || busy || loading}
          onClick={() => void convert()}
        >
          {busy && <Spinner />} Convert to Word
        </Button>
        {(busy || loading) && <ProgressBar value={busy ? progress : 0} label="Converting" />}
        {(error || (id && sourceError)) && <Alert>{error || sourceError?.message}</Alert>}
      </Card>
      {result && <ResultPanel title="Word document ready" items={[result]} />}
    </div>
  );
}
