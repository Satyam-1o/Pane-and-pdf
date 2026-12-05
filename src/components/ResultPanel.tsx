import type { ReactNode } from 'react';
import { CheckCircle2, Download, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui';
import { downloadBlob, downloadZip } from '../lib/download';
import { formatBytes } from '../lib/format';

export interface ResultItem {
  name: string;
  blob: Blob;
  id?: string;
}

export interface ResultPanelProps {
  title?: string;
  items?: ResultItem[];
  children?: ReactNode;
}

/** Shown after an operation: summary, download, and link to the saved library copy. */
export default function ResultPanel({ title = 'Done', items = [], children }: ResultPanelProps) {
  return (
    <section className="border border-line border-l-2 border-l-ok bg-surface">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <CheckCircle2 size={15} className="text-ok" />
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ok">
          {title}
        </p>
      </div>
      {children && <div className="border-b border-line px-4 py-3 text-sm">{children}</div>}
      <ul className="divide-y divide-line">
        {items.map((it) => (
          <li key={it.name} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
            <span className="min-w-0 flex-1 truncate">
              {it.name} <span className="text-muted">/ {formatBytes(it.blob.size)}</span>
            </span>
            {it.id && (
              <Link to={`/view/${it.id}`}>
                <Button size="sm" aria-label={`View ${it.name}`}>
                  <Eye size={14} /> View
                </Button>
              </Link>
            )}
            <Button
              size="sm"
              variant="primary"
              aria-label={`Download ${it.name}`}
              onClick={() => downloadBlob(it.blob, it.name)}
            >
              <Download size={14} /> Download
            </Button>
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <div className="border-t border-line px-4 py-3">
          <Button
            size="sm"
            aria-label="Download all files as a ZIP"
            onClick={() => void downloadZip(items, 'pdflab-files.zip')}
          >
            <Download size={14} /> Download all (ZIP)
          </Button>
        </div>
      )}
    </section>
  );
}
