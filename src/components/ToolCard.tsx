import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ToolAccent, ToolEntry } from '../config/tools';
import ToolPreview from './ToolPreview';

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

function ColorTitle({ title, accent }: { title: string; accent: ToolAccent }) {
  const words = title.split(' ');
  if (words.length === 1) return <span className={ACCENT_TEXT[accent]}>{title}</span>;
  const last = words.pop();
  return (
    <>
      {words.join(' ')} <span className={ACCENT_TEXT[accent]}>{last}</span>
    </>
  );
}

export default function ToolCard({ tool, index }: { tool: ToolEntry; index: number }) {
  const { to, title, desc, category, accent, preview, tags } = tool;
  return (
    <Link
      to={to}
      className="group flex h-full min-h-[390px] flex-col bg-surface transition-colors hover:bg-surface-2"
    >
      <div className="flex h-9 items-center justify-between border-b border-line px-3">
        <span
          className={`px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-brand-fg ${ACCENT_BG[accent]}`}
        >
          {String(index + 1).padStart(2, '0')}
        </span>
        <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
          {category}
        </span>
      </div>
      <div className="p-3">
        <ToolPreview kind={preview} accent={accent} />
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4">
        <h3 className="font-display text-2xl font-semibold leading-tight tracking-[-0.035em]">
          <ColorTitle title={title} accent={accent} />
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="border border-line px-2 py-1 font-mono text-[8px] uppercase tracking-[0.13em] text-muted"
            >
              {tag}
            </span>
          ))}
        </div>
        <span className="mt-auto flex items-center gap-1.5 pt-6 font-mono text-[9px] uppercase tracking-[0.16em] text-muted transition-colors group-hover:text-fg">
          Open tool <ArrowUpRight size={12} className={ACCENT_TEXT[accent]} />
        </span>
      </div>
    </Link>
  );
}
