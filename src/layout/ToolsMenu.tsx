import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { TOOLS } from '../config/tools';

export interface ToolsMenuProps {
  compact?: boolean;
}

export default function ToolsMenu({ compact = false }: ToolsMenuProps) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative flex items-stretch">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className={`nav-link flex h-full items-center gap-1.5 border-l border-line px-3 hover:text-fg md:px-5 ${open ? 'text-fg' : ''}`}
      >
        {compact ? 'Menu' : 'Tools'}
        <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <nav
          aria-label="Tools"
          className="absolute right-0 top-full z-40 mt-0 w-[min(22rem,calc(100vw-2rem))] border border-line bg-bg shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="eyebrow">PDFLab / Tools</span>
            <span className="font-mono text-[10px] text-muted">{TOOLS.length} tools</span>
          </div>
          <div className="grid max-h-[70vh] grid-cols-1 overflow-y-auto sm:grid-cols-2">
            {TOOLS.map(({ to, title, icon: Icon }, index) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center gap-3 border-b border-line px-4 py-3 text-sm transition-colors hover:bg-surface-2 sm:even:border-l"
              >
                <span className="font-mono text-[9px] text-muted">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <Icon size={15} className="shrink-0 text-brand" />
                <span className="min-w-0 truncate">{title}</span>
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
