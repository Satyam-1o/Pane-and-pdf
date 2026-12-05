import type { ReactNode } from 'react';
import type { ToolAccent, ToolPreviewKind } from '../config/tools';

const ACCENT_BG: Record<ToolAccent, string> = {
  blue: 'bg-accent-1',
  orange: 'bg-accent-2',
  violet: 'bg-accent-3',
  yellow: 'bg-accent-4',
  pink: 'bg-accent-5',
  cyan: 'bg-accent-7',
  lime: 'bg-accent-6',
};

const ACCENT_TEXT: Record<ToolAccent, string> = {
  blue: 'text-accent-1',
  orange: 'text-accent-2',
  violet: 'text-accent-3',
  yellow: 'text-accent-4',
  pink: 'text-accent-5',
  cyan: 'text-accent-7',
  lime: 'text-accent-6',
};

function MiniPage({
  accent,
  className = '',
  children,
}: {
  accent: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`relative border border-line bg-[#f1efe7] p-2 ${className}`}>
      <div className={`mb-2 h-1 w-7 ${accent}`} />
      <div className="space-y-1">
        <div className="h-1 w-full bg-black/25" />
        <div className="h-1 w-4/5 bg-black/20" />
        <div className="h-1 w-11/12 bg-black/15" />
      </div>
      {children}
    </div>
  );
}

/** Decorative document mockups for the home lineup. */
export default function ToolPreview({
  kind,
  accent,
}: {
  kind: ToolPreviewKind;
  accent: ToolAccent;
}) {
  const bg = ACCENT_BG[accent];
  const text = ACCENT_TEXT[accent];
  return (
    <div aria-hidden className="relative h-36 overflow-hidden border border-line bg-[#090909] p-3">
      {kind === 'write' && (
        <div className="grid h-full grid-cols-[1fr_0.8fr] gap-3">
          <div className="flex flex-col gap-2 border border-line bg-surface p-2">
            <div className={`h-2 w-12 ${bg}`} />
            <div className="h-1 w-full bg-fg/20" />
            <div className="h-1 w-4/5 bg-fg/15" />
            <div className="mt-auto flex gap-1">
              <span className={`h-4 w-10 ${bg}`} />
              <span className="h-4 w-10 border border-line" />
            </div>
          </div>
          <MiniPage accent={bg} className="rotate-2" />
        </div>
      )}

      {kind === 'word' && (
        <div className="flex h-full items-center justify-center gap-3">
          <div className="flex h-24 w-16 flex-col justify-between border border-line bg-[#2b579a] p-2">
            <span className="font-display text-2xl font-bold text-white">W</span>
            <span className="h-1 w-8 bg-white/60" />
          </div>
          <div className={`font-mono text-lg ${text}`}>→</div>
          <MiniPage accent={bg} className="h-24 w-16 rotate-2" />
        </div>
      )}

      {kind === 'pdf-word' && (
        <div className="flex h-full items-center justify-center gap-3">
          <div className="relative h-24 w-16">
            <MiniPage accent={bg} className="absolute left-0 top-1 h-full w-full -rotate-3" />
            <MiniPage accent={bg} className="absolute left-2 top-0 h-full w-full rotate-2" />
          </div>
          <div className={`font-mono text-lg ${text}`}>→</div>
          <div className="flex h-24 w-16 flex-col justify-between border border-line bg-surface p-2">
            <span className="font-display text-xl font-bold text-accent-3">W</span>
            <div className="space-y-1">
              <div className="h-1 w-full bg-fg/20" />
              <div className="h-1 w-4/5 bg-fg/15" />
            </div>
          </div>
        </div>
      )}

      {kind === 'annotate' && (
        <div className="flex h-full items-center justify-center">
          <MiniPage accent={bg} className="h-full w-24">
            <span className="absolute left-3 top-10 h-3 w-14 bg-accent-5/70" />
            <span className="absolute left-5 top-16 h-6 w-10 border-2 border-accent-1" />
            <span className="absolute right-3 top-20 h-1 w-8 rotate-[-30deg] bg-accent-5" />
          </MiniPage>
          <div className="ml-4 hidden space-y-2 sm:block">
            <div className="h-5 w-12 border border-line bg-surface" />
            <div className="h-5 w-12 border border-line bg-surface" />
            <div className={`h-5 w-12 ${bg}`} />
          </div>
        </div>
      )}

      {kind === 'merge' && (
        <div className="flex h-full items-center justify-center gap-2">
          {[0, 1, 2].map((item) => (
            <div key={item} className="relative h-24 w-14" style={{ top: item * 4 }}>
              <MiniPage accent={bg} className="h-full w-full" />
              <span
                className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center font-mono text-[8px] text-brand-fg ${bg}`}
              >
                {item + 1}
              </span>
            </div>
          ))}
        </div>
      )}

      {kind === 'split' && (
        <div className="flex h-full items-center justify-center gap-3">
          <MiniPage accent={bg} className="h-24 w-16" />
          <div className={`font-mono text-base ${text}`}>↗</div>
          <div className="grid grid-cols-2 gap-1.5">
            {[0, 1, 2, 3].map((item) => (
              <MiniPage key={item} accent={bg} className="h-11 w-10 p-1" />
            ))}
          </div>
        </div>
      )}

      {kind === 'organize' && (
        <div className="grid h-full grid-cols-3 grid-rows-2 gap-1.5">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <MiniPage key={item} accent={bg} className="p-1">
              {item === 1 && (
                <span className="absolute inset-0 border-2 border-brand bg-brand/10" />
              )}
            </MiniPage>
          ))}
        </div>
      )}

      {kind === 'compress' && (
        <div className="flex h-full items-center justify-center gap-4">
          <MiniPage accent={bg} className="h-28 w-20" />
          <div className="flex flex-col items-center gap-1">
            <span className={`font-mono text-lg ${text}`}>→</span>
            <span className="font-mono text-[8px] text-muted">-68%</span>
          </div>
          <MiniPage accent={bg} className="h-16 w-12" />
        </div>
      )}

      {kind === 'images' && (
        <div className="grid h-full grid-cols-3 gap-1.5">
          <div className="col-span-2 flex items-end bg-accent-1 p-2">
            <span className="h-1 w-8 bg-black/60" />
          </div>
          <div className="flex items-end bg-accent-2 p-2">
            <span className="h-1 w-6 bg-black/60" />
          </div>
          <div className="col-span-2 flex items-center justify-center border border-line bg-surface">
            <span className="font-display text-lg font-bold">PDF</span>
          </div>
          <div className="flex items-end bg-accent-4 p-2">
            <span className="h-1 w-6 bg-black/60" />
          </div>
        </div>
      )}

      {kind === 'pdf-images' && (
        <div className="flex h-full items-center justify-center gap-3">
          <MiniPage accent={bg} className="h-24 w-16" />
          <div className={`font-mono text-base ${text}`}>→</div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="flex h-11 w-12 items-end bg-accent-3 p-1">
              <span className="h-1 w-5 bg-black/50" />
            </div>
            <div className="flex h-11 w-12 items-end bg-accent-5 p-1">
              <span className="h-1 w-5 bg-black/50" />
            </div>
            <div className="flex h-11 w-12 items-end bg-accent-1 p-1">
              <span className="h-1 w-5 bg-black/50" />
            </div>
            <div className="flex h-11 w-12 items-end bg-accent-4 p-1">
              <span className="h-1 w-5 bg-black/50" />
            </div>
          </div>
        </div>
      )}

      {kind === 'library' && (
        <div className="grid h-full grid-cols-3 gap-1.5">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="border border-line bg-surface p-1.5">
              <div
                className={`mb-1 h-5 w-full ${item === 0 ? bg : item === 4 ? 'bg-accent-1' : 'bg-surface-2'}`}
              />
              <div className="h-1 w-full bg-fg/20" />
              <div className="mt-1 h-1 w-2/3 bg-fg/10" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
