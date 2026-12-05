import { Outlet } from 'react-router-dom';
import { APP_NAME, TAGLINE } from '../config/app';
import PrivacyNotice from './PrivacyNotice';
import TopBar from './TopBar';

export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="min-w-0 flex-1 px-4 py-8 md:px-8 md:py-10">
        <Outlet />
      </main>
      <footer className="mt-12 border-t border-line">
        <div className="mx-auto grid max-w-[1500px] gap-8 px-4 py-8 md:grid-cols-[1fr_2fr] md:px-8">
          <div>
            <p className="eyebrow">PDFLab / Local-first workbench</p>
            <p className="mt-3 max-w-xs font-display text-2xl font-semibold uppercase leading-tight tracking-tight">
              {TAGLINE}
            </p>
          </div>
          <div className="space-y-4">
            <PrivacyNotice className="max-w-2xl text-sm" />
            <p className="max-w-2xl text-sm leading-relaxed text-muted">
              No accounts, no cloud sync and no upload queue. Your files stay in this browser and
              the app keeps working after it has been installed.
            </p>
          </div>
        </div>
        <div className="overflow-hidden border-t border-line px-4 pt-6 md:px-8">
          <p className="font-display text-[clamp(4rem,15vw,14rem)] font-bold uppercase leading-[0.72] tracking-[-0.075em] text-fg/95">
            {APP_NAME}
          </p>
        </div>
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-4 font-mono text-[9px] uppercase tracking-[0.16em] text-muted md:px-8">
          <span>© {new Date().getFullYear()} PDFLab</span>
          <span>Browser-native PDF tools / No upload</span>
        </div>
      </footer>
    </div>
  );
}
