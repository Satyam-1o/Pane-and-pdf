import { useState, type ButtonHTMLAttributes } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Alert, Button, Card, EmptyState, PageHeader, ProgressBar, Spinner } from '../ui';
import DocPicker from '../components/DocPicker';
import ResultPanel, { type ResultItem } from '../components/ResultPanel';
import { useLibrary } from '../hooks/useLibrary';
import { useTask } from '../hooks/useTask';
import { pdfOps } from '../services/pdf/engine';
import { getDocumentBlob } from '../services/storage/storageService';
import { saveResultPdf } from '../services/documents';
import { parseRanges } from '../lib/pageRanges';
import { baseName } from '../lib/format';

interface TabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  on: boolean;
}

const Tab = ({ on, children, ...p }: TabProps) => (
  <button
    type="button"
    className={`border px-4 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] transition-colors ${on ? 'border-brand bg-brand text-brand-fg' : 'border-line bg-transparent text-muted hover:border-muted hover:text-fg'}`}
    {...p}
  >
    {children}
  </button>
);

export default function MergeSplit() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') === 'split' ? 'split' : 'merge');
  const { docs, refresh } = useLibrary();
  const [order, setOrder] = useState<string[]>([]); // selected ids in merge order
  const [splitId, setSplitId] = useState('');
  const [mode, setMode] = useState<'each' | 'ranges'>('each');
  const [ranges, setRanges] = useState('1-2, 3');
  const [results, setResults] = useState<ResultItem[]>([]);
  const { busy, progress, error, run } = useTask();
  const byId = (id: string) => docs.find((d) => d.id === id);
  const toggle = (id: string) =>
    setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const move = (i: number, d: number) =>
    setOrder((o) => {
      const n = [...o];
      [n[i], n[i + d]] = [n[i + d]!, n[i]!];
      return n;
    });

  const merge = () =>
    run(async (p) => {
      setResults([]);
      const blobs = await Promise.all(order.map(getDocumentBlob));
      const blob = await pdfOps.merge(
        blobs.filter((b): b is Blob => b !== null),
        { onProgress: p },
      );
      const name = 'merged.pdf';
      const meta = await saveResultPdf(blob, name, 'merge');
      setResults([{ name, blob, id: meta.id }]);
      await refresh();
    });

  const split = () =>
    run(async (p) => {
      setResults([]);
      const doc = byId(splitId);
      if (!doc) throw new Error('Select a PDF first.');
      const total = doc.pageCount ?? 0;
      const groups =
        mode === 'each' ? Array.from({ length: total }, (_, i) => [i]) : parseRanges(ranges, total);
      const source = await getDocumentBlob(splitId);
      if (!source) throw new Error('Document not found in this browser.');
      const blobs = await pdfOps.split(source, groups, { onProgress: p });
      const out: ResultItem[] = [];
      for (const [i, blob] of blobs.entries()) {
        const group = groups[i]!;
        const label =
          group.length === 1
            ? `page-${group[0]! + 1}`
            : `pages-${group[0]! + 1}-${group.at(-1)! + 1}`;
        const name = `${baseName(doc.name)}-${label}.pdf`;
        const meta = await saveResultPdf(blob, name, 'split');
        out.push({ name, blob, id: meta.id });
      }
      setResults(out);
      await refresh();
    });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow="PDFLab / Organize"
        title="Merge & Split"
        description="Results are saved to your Library and offered for download."
      />
      <div className="flex gap-2">
        <Tab
          on={tab === 'merge'}
          onClick={() => {
            setTab('merge');
            setResults([]);
          }}
        >
          Merge
        </Tab>
        <Tab
          on={tab === 'split'}
          onClick={() => {
            setTab('split');
            setResults([]);
          }}
        >
          Split
        </Tab>
      </div>
      <Card className="space-y-4">
        {tab === 'merge' ? (
          <>
            {!docs.length && (
              <EmptyState title="Your Library is empty">
                Add PDFs on the Library page first.
              </EmptyState>
            )}
            <ul className="space-y-1">
              {docs.map((d) => (
                <li key={d.id}>
                  <label htmlFor={`doc-${d.id}`} className="flex items-center gap-2 text-sm">
                    <input
                      id={`doc-${d.id}`}
                      aria-label={`Select ${d.name}`}
                      type="checkbox"
                      checked={order.includes(d.id)}
                      onChange={() => toggle(d.id)}
                    />{' '}
                    {d.name} <span className="text-muted">({d.pageCount} pages)</span>
                  </label>
                </li>
              ))}
            </ul>
            {order.length > 0 && (
              <div>
                <p className="mb-1 text-sm font-medium">Merge order</p>
                <ol className="space-y-1">
                  {order.map((id, i) => (
                    <li key={id} className="flex items-center gap-1 text-sm">
                      <span className="flex-1 truncate">
                        {i + 1}. {byId(id)?.name}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={i === 0}
                        aria-label="Move up"
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp size={14} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={i === order.length - 1}
                        aria-label="Move down"
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown size={14} />
                      </Button>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <Button variant="primary" disabled={order.length < 2 || busy} onClick={merge}>
              {busy && <Spinner />} Merge {order.length || ''} PDFs
            </Button>
          </>
        ) : (
          <>
            <DocPicker docs={docs} value={splitId} onChange={setSplitId} onImported={refresh} />
            <div className="flex flex-wrap items-end gap-4">
              <label htmlFor="split-mode" className="text-sm">
                Split
                <select
                  id="split-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as 'each' | 'ranges')}
                  className="mt-1 block rounded-ui border border-line bg-surface px-3 py-2"
                >
                  <option value="each">Every page separately</option>
                  <option value="ranges">By page ranges</option>
                </select>
              </label>
              {mode === 'ranges' && (
                <label htmlFor="split-ranges" className="text-sm">
                  Ranges (each becomes a file)
                  <input
                    id="split-ranges"
                    aria-label="Page ranges"
                    value={ranges}
                    onChange={(e) => setRanges(e.target.value)}
                    placeholder="1-3, 5, 7-9"
                    className="mt-1 block rounded-ui border border-line bg-surface px-3 py-2"
                  />
                </label>
              )}
              <Button variant="primary" disabled={!splitId || busy} onClick={split}>
                {busy && <Spinner />} Split
              </Button>
            </div>
          </>
        )}
        {busy && <ProgressBar value={progress} label="Working" />}
        {error && <Alert>{error}</Alert>}
      </Card>
      {results.length > 0 && (
        <ResultPanel
          title={`${results.length} file${results.length > 1 ? 's' : ''} created`}
          items={results}
        />
      )}
    </div>
  );
}
