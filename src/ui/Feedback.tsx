import type { ReactNode } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';

export interface SpinnerProps {
  className?: string;
}

export function Spinner({ className = '' }: SpinnerProps) {
  return <Loader2 className={`animate-spin ${className}`} size={18} aria-hidden />;
}

export type AlertTone = 'danger' | 'ok' | 'info';

export interface AlertProps {
  tone?: AlertTone;
  children?: ReactNode;
}

const TONES: Record<AlertTone, string> = {
  danger: 'border-danger/50 border-l-2 border-l-danger bg-danger/5 text-danger',
  ok: 'border-ok/40 border-l-2 border-l-ok bg-ok/5 text-ok',
  info: 'border-line border-l-2 border-l-muted bg-surface-2 text-fg',
};

export function Alert({ tone = 'danger', children }: AlertProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`flex gap-2 border px-3.5 py-3 text-sm ${TONES[tone]}`}
    >
      {tone === 'danger' && <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export interface ProgressBarProps {
  value?: number;
  label?: ReactNode;
}

export function ProgressBar({ value = 0, label }: ProgressBarProps) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div>
      {label && (
        <div className="mb-2 flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div
        className="h-1.5 overflow-hidden bg-surface-2"
        role="progressbar"
        aria-label={typeof label === 'string' ? label : 'Progress'}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full bg-brand transition-[width]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export interface EmptyStateProps {
  title: ReactNode;
  children?: ReactNode;
}

export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <div className="border border-dashed border-line p-8 text-center">
      <p className="font-display text-xl font-semibold uppercase tracking-tight">{title}</p>
      {children && <p className="mt-2 text-sm text-muted">{children}</p>}
    </div>
  );
}
