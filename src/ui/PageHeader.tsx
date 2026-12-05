import type { ReactNode } from 'react';

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}

export default function PageHeader({
  title,
  description,
  actions,
  eyebrow = 'PDFLab / Workspace',
}: PageHeaderProps) {
  return (
    <header className="mb-8 border-b border-line pb-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-4xl">
          <p className="eyebrow mb-3">{eyebrow}</p>
          <h1 className="display-tight break-words text-4xl md:text-5xl">{title}</h1>
          {description && (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted md:text-base">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}
