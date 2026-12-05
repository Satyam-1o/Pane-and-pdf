import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Lock, Zap } from 'lucide-react';
import { Alert, Dropzone } from '../ui';
import DocThumb from '../components/DocThumb';
import ToolCard from '../components/ToolCard';
import { TOOLS } from '../config/tools';
import { useLibrary } from '../hooks/useLibrary';
import { useTask } from '../hooks/useTask';
import { importPdfFiles } from '../services/documents';

export default function Home() {
  const nav = useNavigate();
  const { docs } = useLibrary();
  const { busy, error, run } = useTask();
  const [problems, setProblems] = useState<string[]>([]);

  const start = (files: File[]) =>
    run(async () => {
      const pdfs = files.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
      const imgs = files.filter((f) => f.type.startsWith('image/'));
      if (imgs.length && !pdfs.length) {
        nav('/images-to-pdf', { state: { files: imgs } });
        return;
      }
      const { saved, errors } = await importPdfFiles(pdfs);
      setProblems(errors);
      if (saved.length) nav(saved.length === 1 ? `/view/${saved[0]!.id}` : '/library');
    });

  return (
    <div className="mx-auto max-w-[1500px] border-x border-line">
      <section className="grid lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col justify-between border-b border-line p-6 md:p-10 lg:border-b-0 lg:border-r lg:p-12">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow">001 / Private PDF workbench</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand">
                No upload queue
              </p>
            </div>
            <h1 className="display-tight mt-12 text-[clamp(4.2rem,10vw,9rem)] md:mt-16">
              PDF work.
              <br />
              <span className="text-brand">No upload.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-relaxed text-muted md:text-lg">
              Merge, split, annotate, edit and convert documents in a workbench that runs entirely
              on your device. Your files never travel through a server.
            </p>
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
            <span className="flex items-center gap-1.5">
              <Lock size={12} className="text-brand" /> Local only
            </span>
            <span className="flex items-center gap-1.5">
              <Zap size={12} className="text-brand" /> Offline ready
            </span>
            <span>PDF.js + browser storage</span>
          </div>
        </div>

        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <span className="eyebrow">002 / Open a file</span>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
              PDF / JPG / PNG
            </span>
          </div>
          <div className="flex flex-1 flex-col justify-center p-4 md:p-6">
            <Dropzone
              accept="application/pdf,.pdf,image/*"
              title="Drop a PDF to start"
              hint="Or drop images to turn them into a PDF."
              onFiles={start}
              disabled={busy}
              className="bg-surface/40"
            />
            <div className="mt-3 space-y-2">
              {error && <Alert>{error}</Alert>}
              {problems.map((p) => (
                <Alert key={p}>{p}</Alert>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 border-t border-line">
            <div className="border-r border-line px-4 py-4">
              <p className="font-display text-2xl font-semibold">{TOOLS.length}</p>
              <p className="eyebrow mt-1">Tools</p>
            </div>
            <div className="border-r border-line px-4 py-4">
              <p className="font-display text-2xl font-semibold">{docs.length}</p>
              <p className="eyebrow mt-1">Saved files</p>
            </div>
            <div className="px-4 py-4">
              <p className="font-display text-2xl font-semibold text-brand">0</p>
              <p className="eyebrow mt-1">Uploads</p>
            </div>
          </div>
        </div>
      </section>

      <section id="tools" className="border-t border-line">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line px-5 py-6 md:px-8">
          <div>
            <p className="eyebrow">003 / The lineup</p>
            <h2 className="display-tight mt-3 text-4xl md:text-6xl">Pick a tool</h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted">
            Eleven focused tools, one local workspace. Start with a file or jump straight into a
            tool.
          </p>
        </div>
        <ul className="grid gap-px bg-line md:grid-cols-2 xl:grid-cols-4">
          {TOOLS.map((tool, index) => (
            <li key={tool.to} className="bg-surface">
              <ToolCard tool={tool} index={index} />
            </li>
          ))}
          {/* Fill the final grid row so the 1px divider background does not show as a block. */}
          <li aria-hidden className="hidden bg-surface md:block" />
        </ul>
      </section>

      {docs.length > 0 && (
        <section className="border-t border-line">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line px-5 py-6 md:px-8">
            <div>
              <p className="eyebrow">004 / On this device</p>
              <h2 className="display-tight mt-3 text-3xl md:text-5xl">Recent files</h2>
            </div>
            <Link
              to="/library"
              className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-fg"
            >
              Open library <ArrowUpRight size={13} className="text-brand" />
            </Link>
          </div>
          <ul className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
            {docs.slice(0, 4).map((d) => (
              <li key={d.id} className="bg-surface p-4">
                <Link to={`/view/${d.id}`} className="block space-y-3">
                  <DocThumb id={d.id} />
                  <div>
                    <p className="truncate text-sm font-semibold" title={d.name}>
                      {d.name}
                    </p>
                    <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.13em] text-muted">
                      {d.pageCount ?? '?'} pages / {new Date(d.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
