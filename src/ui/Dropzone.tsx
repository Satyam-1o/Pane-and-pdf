import { useRef, useState, type ReactNode } from 'react';
import { Upload } from 'lucide-react';
import Button from './Button';

export interface DropzoneProps {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export default function Dropzone({
  onFiles,
  accept,
  multiple = true,
  title = 'Drop files here',
  hint,
  disabled,
  className = '',
}: DropzoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const pick = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  return (
    <div
      role="presentation"
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled) pick(e.dataTransfer.files);
      }}
      className={`border border-dashed p-8 text-center transition-colors ${over ? 'border-brand bg-brand/[0.04]' : 'border-line bg-bg'} ${disabled ? 'opacity-50' : ''} ${className}`}
    >
      <span className="mx-auto mb-4 flex h-10 w-10 items-center justify-center border border-line bg-surface-2 text-brand">
        <Upload size={18} />
      </span>
      <p className="font-display text-2xl font-semibold uppercase tracking-tight">{title}</p>
      {hint && <p className="mt-2 text-sm text-muted">{hint}</p>}
      <Button
        variant="primary"
        className="mt-5"
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        Choose {multiple ? 'files' : 'a file'}
      </Button>
      <input
        ref={input}
        type="file"
        hidden
        aria-label={typeof title === 'string' ? title : 'Choose files'}
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
