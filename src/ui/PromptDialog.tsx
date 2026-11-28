import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import Button from './Button';

export interface PromptDialogProps {
  open: boolean;
  title: string;
  message?: string;
  label: string;
  initialValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

/** Accessible single-field dialog used instead of window.prompt. */
export default function PromptDialog({
  open,
  title,
  message,
  label,
  initialValue = '',
  confirmLabel = 'Insert',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: PromptDialogProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    if (!open) return undefined;
    setValue(initialValue);
    const previous = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key !== 'Tab') return;
      const first = inputRef.current;
      const last = confirmRef.current;
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [open, initialValue, onCancel]);

  if (!open) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onConfirm(value.trim());
  };
  const backdrop = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onCancel();
  };

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={backdrop}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={message ? `${id}-message` : undefined}
        onSubmit={submit}
        className="w-full max-w-md rounded-ui border border-line bg-surface p-5 shadow-xl"
      >
        <h2 id={`${id}-title`} className="font-display text-lg font-bold">
          {title}
        </h2>
        {message && (
          <p id={`${id}-message`} className="mt-2 text-sm text-muted">
            {message}
          </p>
        )}
        <label htmlFor="prompt-dialog-value" className="mt-4 block text-sm font-medium">
          {label}
          <input
            id="prompt-dialog-value"
            ref={inputRef}
            aria-label={label}
            type="text"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="mt-1 w-full rounded-ui border border-line bg-surface px-3 py-2 text-sm"
          />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <Button ref={cancelRef} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button ref={confirmRef} type="submit" variant="primary" disabled={!value.trim()}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </div>
  );
}
