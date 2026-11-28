import { useCallback, useEffect, useState } from 'react';
import { Trash2, ShieldCheck } from 'lucide-react';
import { Button, Card } from '../ui';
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
          onClick={async () => {
            if (!window.confirm('Delete every document and its history from this browser?')) return;
            await clearAllDocuments();
            await clearTemp();
            await load();
            onCleared?.();
          }}
        >
          <Trash2 size={14} /> Clear all documents
        </Button>
      </div>
    </Card>
  );
}
