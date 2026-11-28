import { useCallback, useEffect, useState } from 'react';
import { Trash2, ShieldCheck } from 'lucide-react';
import { Alert, Button, Card, ConfirmDialog } from '../ui';
import {
  clearAllDocuments,
  getUsage,
  requestPersistence,
  type StorageUsage,
} from '../services/storage/storageService';
import { clearTemp } from '../services/storage/opfs';
import { formatBytes } from '../lib/format';

export interface StoragePanelProps {
  refreshKey?: unknown;
  onCleared?: () => void;
}

export default function StoragePanel({ refreshKey, onCleared }: StoragePanelProps) {
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => getUsage().then(setUsage), []);
  useEffect(() => {
    void load();
  }, [load, refreshKey]);
  if (!usage) return null;
  const pct = usage.quota ? (usage.usage / usage.quota) * 100 : 0;
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-medium">Browser storage</h2>
        <span className="text-sm text-muted">
          {formatBytes(usage.usage)}
          {usage.quota ? ` of ${formatBytes(usage.quota)}` : ''}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full bg-brand" style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="text-sm text-muted">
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
        <Button
          size="sm"
          variant="danger"
          disabled={!usage.docCount}
          aria-label="Clear all documents"
          onClick={() => setConfirmClear(true)}
        >
          <Trash2 size={14} /> Clear all documents
        </Button>
      </div>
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
