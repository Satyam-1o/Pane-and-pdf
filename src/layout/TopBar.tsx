import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Github, Lock } from 'lucide-react';
import { APP_NAME, REPO_URL } from '../config/app';
import { getUsage, type StorageUsage } from '../services/storage/storageService';
import { formatBytes } from '../lib/format';
import ToolsMenu from './ToolsMenu';

function StorageBadge() {
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    void getUsage().then(setUsage);
  }, [pathname]);
  return (
    <Link
      to="/library"
      className="hidden h-full items-center gap-2 border-l border-line px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-fg sm:flex md:px-5"
    >
      <span className="h-1.5 w-1.5 bg-brand" aria-hidden />
      Library{usage ? ` / ${formatBytes(usage.usage)}` : ''}
    </Link>
  );
}

function NavItem({ to, label }: { to: string; label: string }) {
  const { pathname } = useLocation();
  const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
  return (
    <Link
      to={to}
      className={`nav-link flex h-full items-center border-l border-line px-3 md:px-5 ${active ? 'text-fg' : ''}`}
    >
      {label}
    </Link>
  );
}

export default function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1500px] items-stretch px-4 md:px-8">
        <Link to="/" className="flex items-center gap-3 pr-4 md:pr-6">
          <span className="flex h-8 w-8 items-center justify-center bg-brand font-display text-lg font-bold text-brand-fg">
            P
          </span>
          <span className="font-display text-xl font-bold uppercase tracking-[-0.04em]">
            {APP_NAME}
          </span>
        </Link>
        <nav aria-label="Main" className="hidden items-stretch md:flex">
          <NavItem to="/" label="Home" />
          <ToolsMenu />
          <NavItem to="/library" label="Library" />
        </nav>
        <span className="flex-1" />
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="PDFLab on GitHub — open source"
          title="PDFLab on GitHub — open source"
          className="flex h-full items-center gap-2 border-l border-line px-3 text-muted transition-colors hover:text-fg md:px-5"
        >
          <Github size={15} aria-hidden />
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] xl:inline">
            Open source
          </span>
        </a>
        <span className="hidden items-center gap-2 border-l border-line px-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted xl:flex md:px-5">
          <Lock size={12} className="text-brand" /> Local only
        </span>
        <StorageBadge />
        <div className="flex items-center border-l border-line pl-3 md:hidden">
          <ToolsMenu compact />
        </div>
      </div>
    </header>
  );
}
