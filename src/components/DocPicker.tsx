import { useId, useRef, useState, type ReactNode } from 'react';
import { Upload } from 'lucide-react';
import { Button, Alert } from '../ui';
import { importPdfFiles } from '../services/documents';
import type { DocMeta } from '../services/storage/storageService';
import { formatBytes } from '../lib/format';

export interface DocPickerProps {
  docs: DocMeta[];
  value: string | undefined;
  onChange: (id: string) => void;
  onImported?: () => void | Promise<void>;
  label?: ReactNode;
}

/** Select a PDF from the local library, or add a new one from disk. */
export default function DocPicker({
  docs,
  value,
  onChange,
  onImported,
  label = 'Document',
}: DocPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const selectId = useId();
  const [err, setErr] = useState<string | null>(null);
  const add = async (files: File[]) => {
    const { saved, errors } = await importPdfFiles(files);
    setErr(errors.join(' ') || null);
    if (saved.length) {
      await onImported?.();
      onChange(saved[0]!.id);
    }
  };
  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium">{label}</span>
      <div className="flex gap-2">
        <select
          id={selectId}
          aria-label={typeof label === 'string' ? label : 'Document'}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-ui border border-line bg-surface px-3 py-2 text-sm"
        >
          <option value="">Select a PDF…</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} · {d.pageCount ?? '?'} pages · {formatBytes(d.size)}
            </option>
          ))}
        </select>
        <Button onClick={() => input.current?.click()}>
          <Upload size={16} /> Add PDF
        </Button>
        <input
          ref={input}
          type="file"
          hidden
          aria-label="Add a PDF from disk"
          accept="application/pdf,.pdf"
          onChange={(e) => {
            void add(Array.from(e.target.files ?? []));
            e.target.value = '';
          }}
        />
      </div>
      {err && <Alert>{err}</Alert>}
    </div>
  );
}
