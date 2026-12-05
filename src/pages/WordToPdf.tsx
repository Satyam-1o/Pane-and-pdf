import { useState } from 'react';
import { Alert, Button, Card, Dropzone, PageHeader, ProgressBar, Spinner } from '../ui';
import ResultPanel, { type ResultItem } from '../components/ResultPanel';
import { useTask } from '../hooks/useTask';
import { saveResultPdf } from '../services/documents';
import { parseDocx } from '../services/docx/parseDocx';
import { createPdfFromLines, type PdfLayout } from '../services/writePdf';
import { formatBytes } from '../lib/format';

const LAYOUT: PdfLayout = { size: 'A4', orientation: 'portrait', margin: 54, fontSize: 12 };

export default function WordToPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ResultItem | null>(null);
  const { busy, progress, error, run } = useTask();

  const convert = () =>
    run(async (setProgress) => {
      if (!file) return;
      if (!/\.docx$/i.test(file.name)) throw new Error('Choose a .docx file.');
      setProgress(0.2);
      const lines = await parseDocx(file);
      if (!lines.some((line) => line.text.trim())) {
        throw new Error('No readable text was found in this Word document.');
      }
      setProgress(0.6);
      const pdf = await createPdfFromLines(lines, LAYOUT);
      setProgress(0.85);
      const base = file.name
        .replace(/\.docx$/i, '')
        .replace(/[\\/:*?"<>|]/g, '_')
        .trim();
      const name = `${base || 'document'}.pdf`;
      const meta = await saveResultPdf(pdf, name, 'word-to-pdf');
      setProgress(1);
      setResult({ name, blob: pdf, id: meta.id });
    });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow="PDFLab / Convert"
        title="Word to PDF"
        description="Turn a .docx file into a PDF in your browser. The file is never uploaded."
      />
      <Dropzone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        multiple={false}
        disabled={busy}
        title="Drop a Word file here"
        hint="Headings, paragraphs and lists are kept; exact Word layout is not."
        onFiles={(files) => {
          setResult(null);
          setFile(files[0] ?? null);
        }}
      />
      {file && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-medium">{file.name}</p>
              <p className="text-sm text-muted">{formatBytes(file.size)}</p>
            </div>
            <Button variant="primary" disabled={busy} onClick={() => void convert()}>
              {busy && <Spinner />} Convert to PDF
            </Button>
          </div>
          {busy && <ProgressBar value={progress} label="Converting" />}
        </Card>
      )}
      {error && <Alert>{error}</Alert>}
      {result && <ResultPanel title="PDF created and saved to your Library" items={[result]} />}
    </div>
  );
}
