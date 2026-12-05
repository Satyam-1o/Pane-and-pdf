import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, LayoutGrid, Pencil, Trash2 } from 'lucide-react';
import { Alert, Button, ConfirmDialog, Dropzone, EmptyState, PageHeader, ProgressBar } from '../ui';
import DocThumb from '../components/DocThumb';
import StoragePanel from '../components/StoragePanel';
import { useLibrary } from '../hooks/useLibrary';
import { useTask } from '../hooks/useTask';
import { importPdfFiles } from '../services/documents';
import { deleteDocument, getDocumentBlob, type DocMeta } from '../services/storage/storageService';
import { downloadBlob } from '../lib/download';
import { formatBytes, formatDate } from '../lib/format';

export default function Library() {
  const { docs, loading, error, refresh } = useLibrary();
  const { busy, progress, run } = useTask();
  const [problems, setProblems] = useState<string[]>([]);
  const [tick, setTick] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<DocMeta | null>(null);
  const [deleting, setDeleting] = useState(false);
  const reload = async () => {
    await refresh();
    setTick((t) => t + 1);
  };

  const upload = (files: File[]) =>
    run(async (p) => {
      const { errors } = await importPdfFiles(files, p);
      setProblems(errors);
      await reload();
    });

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        eyebrow="PDFLab / Library"
        title="Library"
        description="PDFs you add stay in this browser and are still here after a refresh."
      />
      {error && <Alert>{error.message}</Alert>}
      {problems.map((p) => (
        <Alert key={p}>{p}</Alert>
      ))}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Dropzone
          accept="application/pdf,.pdf"
          title="Drop PDFs to add them"
          hint="Opened and saved locally — nothing is sent anywhere."
          onFiles={upload}
          disabled={busy}
          className="flex min-h-[220px] flex-col items-center justify-center"
        />
        <StoragePanel refreshKey={tick} onCleared={reload} />
      </div>
      {busy && <ProgressBar value={progress} label="Adding" />}
      <div className="mt-8 flex items-end justify-between border-b border-line pb-3">
        <div>
          <p className="eyebrow mb-2">On this device</p>
          <h2 className="font-display text-2xl font-semibold uppercase tracking-tight">
            Saved documents
          </h2>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
          {docs.length} file{docs.length === 1 ? '' : 's'}
        </span>
      </div>
      {!loading && !docs.length && (
        <div className="mt-5">
          <EmptyState title="No documents yet">
            Add a PDF above, or build one from images.
          </EmptyState>
        </div>
      )}
      <ul className="mt-5 grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-3">
        {docs.map((d) => (
          <li key={d.id} className="bg-surface p-4">
            <Link to={`/view/${d.id}`} className="block">
              <DocThumb id={d.id} />
            </Link>
            <div className="mt-4">
              <p className="truncate font-display text-xl font-semibold" title={d.name}>
                {d.name}
              </p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.13em] text-muted">
                {d.pageCount ?? '?'} pages / {formatBytes(d.size)} / {formatDate(d.updatedAt)}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Link to={`/view/${d.id}`}>
                <Button size="sm">
                  <Eye size={14} /> View
                </Button>
              </Link>
              <Link to={`/organize/${d.id}`}>
                <Button size="sm">
                  <LayoutGrid size={14} /> Organize
                </Button>
              </Link>
              <Link to={`/annotate/${d.id}`}>
                <Button size="sm">
                  <Pencil size={14} /> Annotate
                </Button>
              </Link>
              <Button
                size="sm"
                onClick={async () => {
                  const blob = await getDocumentBlob(d.id);
                  if (blob) downloadBlob(blob, d.name);
                }}
              >
                <Download size={14} /> Download
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Delete ${d.name}`}
                onClick={() => setPendingDelete(d)}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete document?"
        message={
          pendingDelete
            ? `"${pendingDelete.name}" and its saved history will be removed from this browser.`
            : ''
        }
        confirmLabel="Delete"
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          const target = pendingDelete;
          if (!target) return;
          setDeleting(true);
          await run(async () => {
            await deleteDocument(target.id);
            setPendingDelete(null);
            await reload();
          });
          setDeleting(false);
        }}
      />
    </div>
  );
}
