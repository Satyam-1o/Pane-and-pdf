import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { renderPage, type RenderedPage } from '../services/pdf/render';

export interface PdfPageProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  scale?: number;
  rotation?: number;
  eager?: boolean;
  onRendered?: (result: RenderedPage) => void;
  className?: string;
  children?: ReactNode;
}

/** Lazy-rendered page: only draws while near the viewport and frees its canvas when far away. */
export default function PdfPage({
  pdf,
  pageNumber,
  scale = 1,
  rotation = 0,
  eager = false,
  onRendered,
  className = '',
  children,
}: PdfPageProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const onRenderedRef = useRef(onRendered);
  const [visible, setVisible] = useState(eager);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    onRenderedRef.current = onRendered;
  }, [onRendered]);

  useEffect(() => {
    let dead = false;
    pdf.getPage(pageNumber).then((p) => {
      if (dead) return;
      const v = p.getViewport({ scale, rotation: (p.rotate + rotation) % 360 });
      setSize({ w: v.width, h: v.height });
    });
    return () => {
      dead = true;
    };
  }, [pdf, pageNumber, scale, rotation]);

  useEffect(() => {
    if (eager || !box.current) return undefined;
    const io = new IntersectionObserver(
      (entries) => setVisible(entries[0]?.isIntersecting ?? false),
      {
        rootMargin: '500px',
      },
    );
    io.observe(box.current);
    return () => io.disconnect();
  }, [eager]);

  useEffect(() => {
    const c = canvas.current;
    if (!visible || !size) {
      if (c) {
        c.width = 1;
        c.height = 1;
      }
      return undefined;
    }
    const ac = new AbortController();
    renderPage(pdf, pageNumber, { scale, rotation, canvas: c ?? undefined, signal: ac.signal })
      .then((r) => {
        if (r) onRenderedRef.current?.(r);
      })
      .catch(() => {
        // render was cancelled or failed; the next visibility change retries
      });
    return () => ac.abort();
  }, [visible, size, pdf, pageNumber, scale, rotation]);

  return (
    <div
      ref={box}
      className={`relative bg-white shadow-[0_24px_80px_rgba(0,0,0,0.55)] ${className}`}
      style={size ? { width: size.w, height: size.h } : { width: 200 * scale, height: 280 * scale }}
    >
      <canvas ref={canvas} className="block" aria-label={`Page ${pageNumber}`} />
      {children}
    </div>
  );
}
