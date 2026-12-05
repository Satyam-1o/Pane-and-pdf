import { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2, ShieldCheck, Download, Upload } from 'lucide-react';
import { Alert, Button, Card, ConfirmDialog } from '../ui';
import {
  clearAllDocuments,
  getUsage,
  requestPersistence,
  type StorageUsage,
} from '../services/storage/storageService';
import { exportBackup, importBackup } from '../services/storage/backup';
import { clearTemp } from '../services/storage/opfs';
import { downloadBlob } from '../lib/download';
import { formatBytes } from '../lib/format';

export interface StoragePanelProps {
  refreshKey?: unknown;
  onCleared?: () => void;
}

export default function StoragePanel({ refreshKey, onCleared }: StoragePanelProps) {
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const load = useCallback(() => getUsage().then(setUsage), []);

  const backup = async () => {
    setError(null);
    setNotice(null);
    try {
      const blob = await exportBackup();
      downloadBlob(blob, `pdflab-backup-${new Date().toISOString().slice(0, 10)}.zip`);
      setNotice('Backup downloaded.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };

  const restore = async (file: File) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const result = await importBackup(file);
      await load();
      onCleared?.();
      const skipped = result.skipped ? `, skipped ${result.skipped} already present` : '';
      const failed = result.errors.length
        ? `; ${result.errors.length} failed: ${result.errors[0]}`
        : '';
      setNotice(`Imported ${result.imported} document(s)${skipped}${failed}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    void load();
  }, [load, refreshKey]);
  if (!usage) return null;
  const pct = usage.quota ? (usage.usage / usage.quota) * 100 : 0;
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="eyebrow mb-2">On this device</p>
          <h2 className="font-display text-2xl font-semibold uppercase tracking-tight">
            Browser storage
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          {formatBytes(usage.usage)}
          {usage.quota ? ` / ${formatBytes(usage.quota)}` : ''}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden bg-surface-2">
        <div className="h-full bg-brand" style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="text-sm leading-relaxed text-muted">
        Files stay on this device. Browsers may clear site data when disk space is low
        {usage.persisted ? ' — this site is marked persistent.' : '.'}
      </p>
      <div className="flex flex-wrap gap-2">
        {!usage.persisted && (
          <Button
            size="sm"
            aria-label="Keep my files"
            onClick={async () => {
              await requestPersistence();
              await load();
            }}
          >
            <ShieldCheck size={14} /> Keep my files
          </Button>
        )}
        <Button size="sm" disabled={busy || !usage.docCount} onClick={() => void backup()}>
          <Download size={14} /> Export backup
        </Button>
        <Button size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
          <Upload size={14} /> Import backup
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".zip,application/zip"
          hidden
          aria-label="Import backup ZIP"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void restore(file);
          }}
        />
        <Button
          size="sm"
          variant="danger"
          disabled={busy || !usage.docCount}
          aria-label="Clear all documents"
          onClick={() => setConfirmClear(true)}
        >
          <Trash2 size={14} /> Clear all documents
        </Button>
      </div>
      {notice && <Alert tone="ok">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      <ConfirmDialog
        open={confirmClear}
        title="Clear all documents?"
        message="Every document and its saved history will be deleted from this browser. This cannot be undone."
        confirmLabel="Clear all"
        busy={clearing}
        onCancel={() => setConfirmClear(false)}
        onConfirm={async () => {
          setClearing(true);
          setError(null);
          try {
            await clearAllDocuments();
            await clearTemp();
            await load();
            setConfirmClear(false);
            onCleared?.();
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause));
          } finally {
            setClearing(false);
          }
        }}
      />
    </Card>
  );
}
