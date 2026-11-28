import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { PDFDocument, StandardFonts, rgb, type PDFPage } from 'pdf-lib';
import JSZip from 'jszip';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Undo2,
  Redo2,
  Link2,
  ImagePlus,
  Table2,
  FilePlus2,
  Download,
  Upload,
  Save,
  Minus,
  PanelRight,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react';
import { loadPdf } from '../services/pdf/pdfjs';
import { Alert, Button, PromptDialog } from '../ui';
import { downloadBlob } from '../lib/download';
import { sanitizeHtml } from '../lib/sanitizeHtml';
import {
  currentRange,
  saveSelection,
  restoreSelection,
  toggleInline,
  setInlineStyle,
  formatBlock,
  toggleList,
  insertHtml,
  insertText,
  getActiveFormats,
  emptyFormats,
  type EditorFormats,
} from '../lib/editorCommands';
import { parseColor } from '../lib/editorColor';

const KEY = 'pane-document-studio-v1';
const starter =
  '<h1>Untitled document</h1><p>Start writing here. Select text to format it with the toolbar above.</p>';
type PageSize = 'A4' | 'A3' | 'Letter' | 'Legal';
type Orientation = 'portrait' | 'landscape';
type Panel = 'pages' | 'insert' | 'styles';

const pageSizes: Record<PageSize, [number, number]> = {
  A4: [595.28, 841.89],
  A3: [841.89, 1190.55],
  Letter: [612, 792],
  Legal: [612, 1008],
};
const colors = [
  '#172b4d',
  '#176b5b',
  '#b24a31',
  '#6c4ab6',
  '#d59b24',
  '#111827',
  '#667085',
  '#ffffff',
];

interface StyleInfo {
  source: string;
  note: string;
}

interface SavedDocument {
  name?: string;
  html?: string;
  size?: string;
  orientation?: string;
  margin?: number;
  pageColor?: string;
}

interface TextRun {
  text: string;
  bold: boolean;
  italic: boolean;
  color: [number, number, number];
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
function escapeHtml(s: unknown): string {
  return String(s).replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);
}

function readData(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(typeof r.result === 'string' ? r.result : '');
    r.onerror = () => reject(new Error('Could not read image.'));
    r.readAsDataURL(file);
  });
}

function safeName(s: string): string {
  return s.replace(/[\\/:*?"<>|]/g, '_').trim() || 'document';
}

interface ToolProps {
  icon: LucideIcon;
  title: string;
  onClick: () => void;
  active?: boolean;
}

function Tool({ icon: Icon, title, onClick, active = false }: ToolProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={`tool-button${active ? ' active' : ''}`}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon size={16} />
    </button>
  );
}

export default function Studio() {
  const editor = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectionRef = useRef<Range | null>(null);
  const historyRef = useRef<{ stack: string[]; index: number }>({ stack: [], index: 0 });
  const [name, setName] = useState('Untitled document');
  const [saved, setSaved] = useState('Saved');
  const [size, setSize] = useState<PageSize>('A4');
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [margin, setMargin] = useState(54);
  const [pageColor, setPageColor] = useState('#ffffff');
  const [panel, setPanel] = useState<Panel>('pages');
  const [styles, setStyles] = useState<StyleInfo | null>(null);
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(100);
  const [fontSize, setFontSize] = useState('12');
  const [font, setFont] = useState('Arial');
  const [formats, setFormats] = useState<EditorFormats>(emptyFormats);
  const [linkOpen, setLinkOpen] = useState(false);
  const latest = useRef({ name, size, orientation, margin, pageColor });
  latest.current = { name, size, orientation, margin, pageColor };

  const setDocumentHtml = useCallback((html: string) => {
    if (!editor.current) return;
    editor.current.innerHTML = sanitizeHtml(html);
    historyRef.current = { stack: [editor.current.innerHTML], index: 0 };
    selectionRef.current = null;
    setFormats(emptyFormats);
  }, []);

  const record = () => {
    const root = editor.current;
    if (!root) return;
    const { stack, index } = historyRef.current;
    const html = root.innerHTML;
    if (stack[index] === html) return;
    stack.splice(index + 1);
    stack.push(html);
    if (stack.length > 60) stack.shift();
    historyRef.current = { stack, index: stack.length - 1 };
  };

  const persist = () => {
    const root = editor.current;
    if (!root) return;
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          ...latest.current,
          html: sanitizeHtml(root.innerHTML),
          updatedAt: Date.now(),
        }),
      );
      setSaved('Saved');
    } catch {
      setSaved('Not saved');
    }
  };

  const scheduleSave = () => {
    setSaved('Saving…');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      record();
      persist();
    }, 700);
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const d: SavedDocument | null = raw ? (JSON.parse(raw) as SavedDocument) : null;
      if (d) {
        setName(d.name || 'Untitled document');
        if (d.size && d.size in pageSizes) setSize(d.size as PageSize);
        setOrientation(d.orientation === 'landscape' ? 'landscape' : 'portrait');
        setMargin(d.margin ?? 54);
        setPageColor(d.pageColor || '#ffffff');
      }
      setDocumentHtml(d?.html || starter);
    } catch {
      setDocumentHtml(starter);
    }
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [setDocumentHtml]);

  useEffect(() => {
    const onChange = () => {
      const root = editor.current;
      if (!root) return;
      const range = currentRange(root);
      if (!range) return;
      selectionRef.current = range.cloneRange();
      setFormats((previous) => {
        const next = getActiveFormats(root);
        return JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
      });
    };
    document.addEventListener('selectionchange', onChange);
    return () => document.removeEventListener('selectionchange', onChange);
  }, []);

  /** Apply a command with the caret restored after toolbar focus changes. */
  const run = (action: (root: HTMLElement) => void) => {
    const root = editor.current;
    if (!root) return;
    restoreSelection(selectionRef.current);
    action(root);
    selectionRef.current = saveSelection(root);
    setFormats(getActiveFormats(root));
    record();
    scheduleSave();
  };

  const travel = (delta: number) => {
    const state = historyRef.current;
    const next = state.index + delta;
    if (next < 0 || next >= state.stack.length || !editor.current) return;
    state.index = next;
    editor.current.innerHTML = state.stack[next]!;
    setFormats(emptyFormats);
    scheduleSave();
  };

  const updateName = (value: string) => {
    setName(value);
    scheduleSave();
  };

  const importFile = async (file: File) => {
    try {
      setError('');
      let html = '';
      if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
        const pdf = await loadPdf(file);
        try {
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const tc = await page.getTextContent();
            const lines = tc.items.map((x) => ('str' in x ? x.str : '')).filter(Boolean);
            html += `<h2>Page ${i}</h2><p>${lines.map(escapeHtml).join(' ')}</p>${i < pdf.numPages ? '<hr class="page-break">' : ''}`;
          }
        } finally {
          await pdf.destroy();
        }
        setStyles({
          source: 'PDF text extraction',
          note: 'PDF text was extracted into editable paragraphs. Original font styling, layout, scanned text, and placement may not be recoverable.',
        });
      } else if (/\.docx$/i.test(file.name)) {
        const zip = await JSZip.loadAsync(file);
        const xml = await zip.file('word/document.xml')?.async('text');
        if (!xml) throw new Error('This DOCX file has no readable document body.');
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        const paras = Array.from(doc.getElementsByTagName('w:p'));
        html = paras
          .map((p) => {
            const text = Array.from(p.getElementsByTagName('w:t'))
              .map((n) => n.textContent)
              .join('');
            const style = p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val') ?? '';
            const tag = /heading1/i.test(style) ? 'h1' : /heading2/i.test(style) ? 'h2' : 'p';
            return `<${tag}>${escapeHtml(text)}</${tag}>`;
          })
          .join('');
        setStyles({
          source: 'DOCX style scan',
          note: 'Paragraph text and common heading levels were recovered. Advanced run formatting, floating objects, and exact page layout may vary.',
        });
      } else if (file.type.startsWith('image/')) {
        const data = await readData(file);
        html = `<p><img src="${data}" alt="${escapeHtml(file.name)}" style="max-width:100%"></p>`;
        setStyles({
          source: 'Image import',
          note: 'Image is embedded as editable media. Text in the image is not OCR processed.',
        });
      } else {
        throw new Error('Choose a PDF, DOCX, PNG, JPG, or WebP file.');
      }
      setDocumentHtml(html || '<p></p>');
      setName(file.name.replace(/\.(pdf|docx|png|jpe?g|webp)$/i, ''));
      scheduleSave();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not import this document.');
    }
  };

  const exportPdf = async () => {
    try {
      setError('');
      const root = editor.current;
      if (!root) return;
      const doc = await PDFDocument.create();
      const fontReg = await doc.embedFont(StandardFonts.Helvetica);
      const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
      const fontItalic = await doc.embedFont(StandardFonts.HelveticaOblique);
      const fontBoldItalic = await doc.embedFont(StandardFonts.HelveticaBoldOblique);
      const [sw, sh] = pageSizes[size] ?? pageSizes.A4;
      const W = orientation === 'landscape' ? sh : sw;
      const H = orientation === 'landscape' ? sw : sh;
      const blocks = Array.from(
        root.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,hr.page-break,div.page-break,table'),
      );
      let page: PDFPage = doc.addPage([W, H]);
      let y = H - margin;
      let x = margin;
      let pageNumber = 1;
      const fontFor = (bold: boolean, italic: boolean) =>
        bold ? (italic ? fontBoldItalic : fontBold) : italic ? fontItalic : fontReg;
      const drawHeader = () => {
        page.drawText(name, {
          x: margin,
          y: H - 28,
          size: 8,
          font: fontReg,
          color: rgb(0.45, 0.48, 0.5),
        });
        page.drawText(String(pageNumber), {
          x: W - margin - 12,
          y: 18,
          size: 9,
          font: fontReg,
          color: rgb(0.4, 0.4, 0.4),
        });
      };
      const fresh = () => {
        page = doc.addPage([W, H]);
        pageNumber++;
        y = H - margin;
        x = margin;
        drawHeader();
      };
      drawHeader();

      const addRuns = (node: Node, flags: Omit<TextRun, 'text'>, out: TextRun[]): void => {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent ?? '';
          if (text.trim()) out.push({ ...flags, text });
          return;
        }
        if (!(node instanceof Element)) return;
        const next = { ...flags };
        if (node.tagName === 'STRONG' || node.tagName === 'B') next.bold = true;
        if (node.tagName === 'EM' || node.tagName === 'I') next.italic = true;
        const inline = (node as HTMLElement).style.color;
        if (inline) next.color = parseColor(inline);
        node.childNodes.forEach((child) => addRuns(child, next, out));
      };

      for (const el of blocks) {
        if (el.classList.contains('page-break')) {
          fresh();
          continue;
        }
        const heading = /^H[1-4]$/.test(el.tagName);
        const fs = heading ? (el.tagName === 'H1' ? 22 : el.tagName === 'H2' ? 17 : 14) : 11;
        const lineHeight = fs * 1.5;
        const runs: TextRun[] = [];
        addRuns(
          el,
          {
            bold: heading,
            italic: false,
            color: parseColor(getComputedStyle(el).color),
          },
          runs,
        );
        if (!runs.length) continue;
        const longest = runs.reduce((sum, run) => sum + run.text.length, 0);
        if (y - Math.max(1, Math.ceil(longest / 65)) * lineHeight < margin) fresh();

        const prefix =
          el.tagName === 'LI'
            ? el.parentElement?.tagName === 'OL'
              ? `${Array.from(el.parentElement.children).indexOf(el) + 1}. `
              : '• '
            : '';
        if (prefix) {
          page.drawText(prefix, {
            x: margin,
            y: y - fs,
            size: fs,
            font: fontReg,
            color: rgb(0.2, 0.2, 0.2),
          });
          x = margin + fontReg.widthOfTextAtSize(prefix, fs);
        } else {
          x = margin;
        }
        const textStart = x;
        for (const run of runs) {
          const font = fontFor(run.bold, run.italic);
          for (const word of run.text.split(/\s+/).filter(Boolean)) {
            const label = x > textStart + 0.01 ? ` ${word}` : word;
            const width = font.widthOfTextAtSize(label, fs);
            if (x + width > W - margin && x > textStart + 0.01) {
              x = margin;
              y -= lineHeight;
              if (y < margin) fresh();
            }
            page.drawText(label, {
              x,
              y: y - fs,
              size: fs,
              font,
              color: rgb(...run.color),
            });
            x += width;
          }
        }
        y -= lineHeight + 8;

        for (const img of Array.from(el.querySelectorAll('img'))) {
          const src = img.getAttribute('src') ?? '';
          if (!/^data:image\/(png|jpeg|jpg);base64,/i.test(src)) continue;
          const bytes = Uint8Array.from(atob(src.slice(src.indexOf(',') + 1)), (c) =>
            c.charCodeAt(0),
          );
          const image = src.includes('image/png')
            ? await doc.embedPng(bytes)
            : await doc.embedJpg(bytes);
          const scale = Math.min((W - margin * 2) / image.width, 260 / image.height, 1);
          const width = image.width * scale;
          const height = image.height * scale;
          if (y - height < margin) fresh();
          page.drawImage(image, { x: margin, y: y - height, width, height });
          y -= height + 12;
        }
      }
      const bytes = await doc.save();
      downloadBlob(
        new Blob([bytes as BlobPart], { type: 'application/pdf' }),
        `${safeName(name)}.pdf`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'PDF export failed.');
    }
  };

  const addImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = await readData(file);
      run((root) =>
        insertHtml(
          root,
          `<img src="${data}" alt="${escapeHtml(file.name)}" style="max-width:100%;height:auto">`,
        ),
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not insert this image.');
    }
  };

  const dimensions = pageSizes[size] ?? pageSizes.A4;
  const width = (orientation === 'landscape' ? dimensions[1] : dimensions[0]) * 0.96 * (zoom / 100);
  const height =
    (orientation === 'landscape' ? dimensions[0] : dimensions[1]) * 0.96 * (zoom / 100);
  const blockValue = formats.heading ?? (formats.quote ? 'BLOCKQUOTE' : 'P');

  return (
    <div className="studio-shell -mx-4 -my-8 min-h-[calc(100vh-64px)] bg-[#eef1f4] md:-mx-10">
      <header className="studio-top">
        <div className="flex min-w-0 items-center gap-3">
          <button
            title="Back to home"
            aria-label="Back to home"
            onClick={() => history.back()}
            className="text-muted"
          >
            ‹
          </button>
          <div className="min-w-0">
            <input
              aria-label="Document name"
              className="studio-name"
              value={name}
              onChange={(e) => updateName(e.target.value)}
            />
            <div className="text-[11px] text-muted">{saved} · Saved on this device</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            title="Save now"
            onClick={() => {
              record();
              persist();
            }}
          >
            <Save size={15} /> Save
          </Button>
          <Button title="Export a PDF" variant="primary" onClick={() => void exportPdf()}>
            <Download size={15} /> Export PDF
          </Button>
        </div>
      </header>
      <div className="studio-tools">
        <div className="tool-row">
          <select
            title="Text style"
            aria-label="Text style"
            value={blockValue}
            onChange={(e) => run((root) => formatBlock(root, e.target.value))}
          >
            <option value="P">Paragraph</option>
            <option value="H1">Heading 1</option>
            <option value="H2">Heading 2</option>
            <option value="H3">Heading 3</option>
            <option value="H4">Heading 4</option>
            <option value="BLOCKQUOTE">Quote</option>
          </select>
          <select
            title="Font family"
            aria-label="Font family"
            value={font}
            onChange={(e) => {
              setFont(e.target.value);
              run((root) => setInlineStyle(root, 'font-family', `"${e.target.value}", sans-serif`));
            }}
          >
            <option>Arial</option>
            <option>Georgia</option>
            <option>Times New Roman</option>
            <option>Verdana</option>
            <option>IBM Plex Sans</option>
          </select>
          <input
            id="studio-font-size"
            aria-label="Font size"
            type="number"
            min="6"
            max="96"
            value={fontSize}
            onChange={(e) => {
              const value = e.target.value;
              setFontSize(value);
              run((root) => setInlineStyle(root, 'font-size', value ? `${value}pt` : ''));
            }}
            className="w-[58px]"
          />
          <span className="text-xs text-muted">pt</span>
          <Tool
            icon={Bold}
            title="Bold"
            active={formats.bold}
            onClick={() => run((root) => toggleInline(root, 'strong'))}
          />
          <Tool
            icon={Italic}
            title="Italic"
            active={formats.italic}
            onClick={() => run((root) => toggleInline(root, 'em'))}
          />
          <Tool
            icon={Underline}
            title="Underline"
            active={formats.underline}
            onClick={() => run((root) => toggleInline(root, 'u'))}
          />
          <Tool
            icon={Strikethrough}
            title="Strikethrough"
            active={formats.strike}
            onClick={() => run((root) => toggleInline(root, 's'))}
          />
          <Tool icon={Undo2} title="Undo" onClick={() => travel(-1)} />
          <Tool icon={Redo2} title="Redo" onClick={() => travel(1)} />
        </div>
        <div className="tool-row">
          <Tool
            icon={AlignLeft}
            title="Align left"
            onClick={() => run((root) => setInlineStyle(root, 'text-align', 'left'))}
          />
          <Tool
            icon={AlignCenter}
            title="Align center"
            onClick={() => run((root) => setInlineStyle(root, 'text-align', 'center'))}
          />
          <Tool
            icon={AlignRight}
            title="Align right"
            onClick={() => run((root) => setInlineStyle(root, 'text-align', 'right'))}
          />
          <Tool
            icon={List}
            title="Bulleted list"
            active={formats.list === 'ul'}
            onClick={() => run((root) => toggleList(root, 'ul'))}
          />
          <Tool
            icon={ListOrdered}
            title="Numbered list"
            active={formats.list === 'ol'}
            onClick={() => run((root) => toggleList(root, 'ol'))}
          />
          <Tool
            icon={Quote}
            title="Block quote"
            active={formats.quote}
            onClick={() => run((root) => formatBlock(root, 'BLOCKQUOTE'))}
          />
          <Tool
            icon={Link2}
            title="Insert hyperlink"
            active={formats.link}
            onClick={() => setLinkOpen(true)}
          />
          <Tool
            icon={Table2}
            title="Insert table"
            onClick={() =>
              run((root) =>
                insertHtml(
                  root,
                  '<table><tbody><tr><td>Cell</td><td>Cell</td></tr><tr><td>Cell</td><td>Cell</td></tr></tbody></table><p></p>',
                ),
              )
            }
          />
          <label htmlFor="studio-insert-image" className="tool-button" title="Insert image">
            <ImagePlus size={16} />
            <input
              id="studio-insert-image"
              ref={imageRef}
              type="file"
              accept="image/*"
              aria-label="Insert image"
              onChange={(e) => void addImage(e)}
              hidden
            />
          </label>
          <Tool
            icon={Minus}
            title="Insert horizontal rule"
            onClick={() => run((root) => insertHtml(root, '<hr class="page-break">'))}
          />
          <label className="tool-color" title="Text color" htmlFor="studio-text-color">
            <span>A</span>
            <input
              id="studio-text-color"
              aria-label="Text color"
              type="color"
              onChange={(e) => run((root) => setInlineStyle(root, 'color', e.target.value))}
            />
          </label>
          <label className="tool-color" title="Highlight color" htmlFor="studio-highlight-color">
            <span className="bg-yellow-200">▰</span>
            <input
              id="studio-highlight-color"
              aria-label="Highlight color"
              type="color"
              onChange={(e) =>
                run((root) => setInlineStyle(root, 'background-color', e.target.value))
              }
            />
          </label>
          <Tool
            icon={FilePlus2}
            title="Insert page break"
            onClick={() =>
              run((root) =>
                insertHtml(
                  root,
                  '<div class="page-break" style="break-before:page;padding-top:20px"></div><h1>New page</h1><p></p>',
                ),
              )
            }
          />
        </div>
      </div>
      <div className="studio-body">
        <aside className="studio-left">
          <div className="sidebar-tabs">
            <button className={panel === 'pages' ? 'active' : ''} onClick={() => setPanel('pages')}>
              Pages
            </button>
            <button
              className={panel === 'insert' ? 'active' : ''}
              onClick={() => setPanel('insert')}
            >
              Insert
            </button>
          </div>
          {panel === 'pages' ? (
            <>
              <div className="page-thumb">
                <span>1</span>
                <div className="thumb-lines" />
                <small>Page 1</small>
              </div>
              <div className="mt-5 border-t border-line pt-4">
                <Button
                  className="w-full"
                  onClick={() =>
                    run((root) =>
                      insertHtml(
                        root,
                        '<div class="page-break" style="break-before:page;padding-top:20px"></div><h1>New page</h1><p></p>',
                      ),
                    )
                  }
                >
                  <FilePlus2 size={15} /> Add page
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-2 p-3">
              <Button className="w-full" onClick={() => fileRef.current?.click()}>
                <Upload size={15} /> Import PDF / DOCX
              </Button>
              <Button
                className="w-full"
                onClick={() =>
                  run((root) => insertHtml(root, '<blockquote>Callout text</blockquote>'))
                }
              >
                <Quote size={15} /> Callout
              </Button>
              <Button
                className="w-full"
                onClick={() => run((root) => insertHtml(root, '<p><strong>Caption</strong></p>'))}
              >
                Caption
              </Button>
              <Button className="w-full" onClick={() => run((root) => toggleList(root, 'ol'))}>
                Numbered list
              </Button>
            </div>
          )}
        </aside>
        <main className="studio-work">
          <div className="workspace-head">
            <span>Document</span>
            <div className="flex items-center gap-2">
              <button
                title="Zoom out"
                aria-label="Zoom out"
                onClick={() => setZoom(Math.max(60, zoom - 10))}
              >
                −
              </button>
              <span>{zoom}%</span>
              <button
                title="Zoom in"
                aria-label="Zoom in"
                onClick={() => setZoom(Math.min(130, zoom + 10))}
              >
                +
              </button>
            </div>
          </div>
          {error && <Alert>{error}</Alert>}
          <div className="page-scroller">
            <article
              className="document-page"
              style={{
                width,
                height,
                background: pageColor,
                padding: (margin * 0.96 * zoom) / 100,
              }}
            >
              <div
                ref={editor}
                className="document-editor"
                role="textbox"
                aria-multiline="true"
                aria-label="Document editor"
                tabIndex={0}
                contentEditable
                suppressContentEditableWarning
                spellCheck
                onInput={scheduleSave}
                onBlur={scheduleSave}
                onPaste={(e) => {
                  e.preventDefault();
                  run((root) => insertText(root, e.clipboardData.getData('text/plain')));
                }}
              />
            </article>
          </div>
        </main>
        <aside className="studio-right">
          <div className="flex items-center gap-2 border-b border-line p-4 font-semibold">
            <PanelRight size={16} /> Page settings
          </div>
          <div className="space-y-4 p-4">
            <label htmlFor="studio-size" className="setting-label">
              Paper size
              <select
                id="studio-size"
                value={size}
                onChange={(e) => {
                  setSize(e.target.value as PageSize);
                  scheduleSave();
                }}
              >
                {Object.keys(pageSizes).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label htmlFor="studio-orientation" className="setting-label">
              Orientation
              <select
                id="studio-orientation"
                value={orientation}
                onChange={(e) => {
                  setOrientation(e.target.value as Orientation);
                  scheduleSave();
                }}
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
            <label htmlFor="studio-margin" className="setting-label">
              Margins <span>{Math.round((margin / 72) * 25.4)} mm</span>
              <input
                id="studio-margin"
                aria-label="Margins"
                type="range"
                min="24"
                max="96"
                value={margin}
                onChange={(e) => {
                  setMargin(Number(e.target.value));
                  scheduleSave();
                }}
              />
            </label>
            <label htmlFor="studio-bg" className="setting-label">
              Page background
              <input
                id="studio-bg"
                aria-label="Page background color"
                type="color"
                value={pageColor}
                onChange={(e) => {
                  setPageColor(e.target.value);
                  scheduleSave();
                }}
              />
            </label>
            <div>
              <div className="mb-2 text-xs font-semibold text-muted">Text color palette</div>
              <div className="flex gap-1.5">
                {colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    aria-label={`Text color ${c}`}
                    onClick={() => run((root) => setInlineStyle(root, 'color', c))}
                    className="h-6 w-6 rounded-full border border-line"
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
            <div className="border-t border-line pt-4">
              <button
                type="button"
                className="flex w-full items-center justify-between text-sm font-semibold"
                aria-expanded={panel === 'styles'}
                onClick={() => setPanel(panel === 'styles' ? 'pages' : 'styles')}
              >
                Style inspector <ChevronDown size={14} />
              </button>
              {panel === 'styles' && (
                <div className="mt-3 text-xs leading-relaxed text-muted">
                  {styles ? (
                    <>
                      <b className="text-fg">{styles.source}</b>
                      <p className="mt-2">{styles.note}</p>
                      <p className="mt-2">
                        Current document: {size}, {orientation}; body typography can be changed from
                        the toolbar.
                      </p>
                      <Button
                        className="mt-3 w-full"
                        onClick={() => {
                          setFont('Arial');
                          setFontSize('12');
                          setPageColor('#fffdf8');
                          scheduleSave();
                        }}
                      >
                        Apply clean theme
                      </Button>
                    </>
                  ) : (
                    <p className="mt-2">
                      Import a PDF or DOCX to inspect recovered structure and formatting limits.
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="border-t border-line pt-4">
              <button
                type="button"
                className="flex w-full items-center justify-between text-sm font-semibold"
                onClick={() => {
                  setPanel('styles');
                  setStyles({
                    source: 'Document outline',
                    note:
                      Array.from(editor.current?.querySelectorAll('h1,h2,h3,h4') ?? [])
                        .map((x) => (x as HTMLElement).innerText)
                        .join(' · ') || 'No headings yet. Add headings from the toolbar.',
                  });
                }}
              >
                Document outline <ChevronDown size={14} />
              </button>
            </div>
          </div>
        </aside>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.docx,image/*"
        className="hidden"
        aria-label="Import a PDF, DOCX, or image"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void importFile(file);
        }}
      />
      <PromptDialog
        open={linkOpen}
        title="Insert hyperlink"
        message="The link will be added to the selected text, or inserted at the caret."
        label="Web address"
        initialValue="https://"
        confirmLabel="Insert link"
        onCancel={() => setLinkOpen(false)}
        onConfirm={(url) => {
          setLinkOpen(false);
          const safe = /^(https?:|mailto:|tel:)/i.test(url) ? url : `https://${url}`;
          run((root) =>
            toggleInline(root, 'a', {
              href: safe,
              target: '_blank',
              rel: 'noopener noreferrer',
            }),
          );
        }}
      />
    </div>
  );
}
