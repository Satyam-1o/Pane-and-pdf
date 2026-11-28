// Runs all pdf-lib work off the main thread. No network access is used here.
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import type { EditAnnotation, FontFamily, TextAnnotation } from '../types/annotation';
import { displayedSize, mapPoint, mapRect, type Rect } from '../services/pdf/annotationGeometry';
import type {
  TaskHandlers,
  TaskName,
  TaskPayloads,
  TaskResults,
  WorkerContext,
  WorkerResponse,
} from '../services/pdf/protocol';

const ctx = globalThis as unknown as WorkerContext;

const FONTS: Record<FontFamily, readonly StandardFonts[]> = {
  sans: [
    StandardFonts.Helvetica,
    StandardFonts.HelveticaBold,
    StandardFonts.HelveticaOblique,
    StandardFonts.HelveticaBoldOblique,
  ],
  serif: [
    StandardFonts.TimesRoman,
    StandardFonts.TimesRomanBold,
    StandardFonts.TimesRomanItalic,
    StandardFonts.TimesRomanBoldItalic,
  ],
  mono: [
    StandardFonts.Courier,
    StandardFonts.CourierBold,
    StandardFonts.CourierOblique,
    StandardFonts.CourierBoldOblique,
  ],
};

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const progress = (id: number, value: number): void =>
  ctx.postMessage({ id, type: 'progress', value });

async function load(buffer: ArrayBuffer) {
  try {
    return await PDFDocument.load(buffer, { updateMetadata: false });
  } catch (e) {
    throw new Error(
      /encrypt/i.test(message(e))
        ? 'This PDF is password protected.'
        : 'This file is corrupted or not a valid PDF.',
    );
  }
}

const hex = (value = '#000000') => {
  const n = parseInt(value.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

type TextItem = TextAnnotation | EditAnnotation;

const tasks: TaskHandlers = {
  async merge({ buffers }, p) {
    const out = await PDFDocument.create();
    for (const [i, buffer] of buffers.entries()) {
      const src = await load(buffer);
      (await out.copyPages(src, src.getPageIndices())).forEach((page) => out.addPage(page));
      p((i + 1) / buffers.length);
    }
    return out.save();
  },

  async split({ buffer, groups }, p) {
    const src = await load(buffer);
    const results: Uint8Array[] = [];
    for (const [i, group] of groups.entries()) {
      const doc = await PDFDocument.create();
      (await doc.copyPages(src, group)).forEach((page) => doc.addPage(page));
      results.push(await doc.save());
      p((i + 1) / groups.length);
    }
    return results;
  },

  async organize({ buffer, pages }, p) {
    const src = await load(buffer);
    const out = await PDFDocument.create();
    const firsts = [...new Set(pages.map((page) => page.index))];
    const batch = await out.copyPages(src, firsts);
    const byIndex = new Map(firsts.map((value, i) => [value, batch[i]]));
    const used = new Set<number>();
    for (const [i, spec] of pages.entries()) {
      let page: PDFPage | undefined;
      if (!used.has(spec.index)) {
        page = byIndex.get(spec.index);
        used.add(spec.index);
      } else {
        [page] = await out.copyPages(src, [spec.index]); // duplicates need an independent copy
      }
      if (!page) throw new Error(`Page ${spec.index + 1} could not be copied.`);
      if (spec.rotate) {
        page.setRotation(degrees((page.getRotation().angle + spec.rotate + 360) % 360));
      }
      out.addPage(page);
      p((i + 1) / pages.length);
    }
    return out.save();
  },

  async imagesToPdf({ images, mode }, p) {
    const out = await PDFDocument.create();
    for (const [i, image] of images.entries()) {
      const embedded =
        image.type === 'png' ? await out.embedPng(image.buffer) : await out.embedJpg(image.buffer);
      let pageWidth: number;
      let pageHeight: number;
      let x = 0;
      let y = 0;
      let width: number;
      let height: number;
      if (mode === 'exact') {
        pageWidth = image.pageWidth ?? embedded.width;
        pageHeight = image.pageHeight ?? embedded.height;
        width = pageWidth;
        height = pageHeight;
      } else if (mode === 'fit') {
        const factor = Math.min(1, 1190 / Math.max(embedded.width, embedded.height));
        pageWidth = width = embedded.width * factor;
        pageHeight = height = embedded.height * factor;
      } else {
        // A4, image contained with a margin, orientation follows the image
        const landscape = embedded.width > embedded.height;
        pageWidth = landscape ? 841.89 : 595.28;
        pageHeight = landscape ? 595.28 : 841.89;
        const margin = 24;
        const factor = Math.min(
          (pageWidth - 2 * margin) / embedded.width,
          (pageHeight - 2 * margin) / embedded.height,
        );
        width = embedded.width * factor;
        height = embedded.height * factor;
        x = (pageWidth - width) / 2;
        y = (pageHeight - height) / 2;
      }
      out.addPage([pageWidth, pageHeight]).drawImage(embedded, { x, y, width, height });
      p((i + 1) / images.length);
    }
    return out.save();
  },

  // items use coordinates normalised 0..1 from the TOP-LEFT of the page as displayed (after rotation).
  // types: text | edit (cover original text + draw replacement) | rect | highlight | ink
  async annotate({ buffer, items }, p) {
    const doc = await load(buffer);
    const pages = doc.getPages();
    const fontCache = new Map<string, PDFFont>();

    const getFont = async (item: TextItem): Promise<PDFFont> => {
      const family: FontFamily = FONTS[item.family] ? item.family : 'sans';
      const key = `${family}|${!!item.bold}|${!!item.italic}`;
      const cached = fontCache.get(key);
      if (cached) return cached;
      const names: readonly StandardFonts[] = FONTS[family] ?? FONTS.sans;
      const variant = item.bold ? (item.italic ? 3 : 1) : item.italic ? 2 : 0;
      const font = await doc.embedFont(names[variant] ?? StandardFonts.Helvetica);
      fontCache.set(key, font);
      return font;
    };

    for (const [index, item] of items.entries()) {
      const page = pages[item.page];
      if (!page) continue;
      const { width: pageWidth, height: pageHeight } = page.getSize();
      const rotation = ((page.getRotation().angle % 360) + 360) % 360;
      const display = displayedSize(pageWidth, pageHeight, rotation);
      const rect = (box: { x: number; y: number; w: number; h: number }): Rect =>
        mapRect(box, pageWidth, pageHeight, rotation);
      const draw = async (
        text: string,
        textItem: TextItem,
        u: number,
        v: number,
      ): Promise<void> => {
        const point = mapPoint(u, v, pageWidth, pageHeight, rotation);
        const font = await getFont(textItem);
        page.drawText(text, {
          x: point.x,
          y: point.y,
          size: textItem.size,
          font,
          color: hex(textItem.color),
          rotate: degrees(rotation),
        });
        const textWidth = font.widthOfTextAtSize(text, textItem.size);
        for (const [enabled, offset] of [
          [textItem.underline, textItem.size * 0.12],
          [textItem.strike, -textItem.size * 0.3],
        ] as const) {
          if (!enabled) continue;
          const lineV = v + offset / display.height;
          page.drawLine({
            start: mapPoint(u, lineV, pageWidth, pageHeight, rotation),
            end: mapPoint(u + textWidth / display.width, lineV, pageWidth, pageHeight, rotation),
            thickness: 0.6,
            color: hex(textItem.color),
          });
        }
      };

      try {
        switch (item.type) {
          case 'text':
            if (item.text) await draw(item.text, item, item.x, item.y);
            break;
          case 'edit': {
            page.drawRectangle({ ...rect(item), color: hex(item.bg) }); // hides the original text
            if (item.text) {
              const font = await getFont(item);
              const textWidth = font.widthOfTextAtSize(item.text, item.size) / display.width;
              const u =
                item.align === 'center'
                  ? item.x + (item.w - textWidth) / 2
                  : item.align === 'right'
                    ? item.x + item.w - textWidth
                    : item.x;
              await draw(item.text, item, u, item.by);
            }
            break;
          }
          case 'highlight':
            page.drawRectangle({ ...rect(item), color: hex(item.color), opacity: 0.35 });
            break;
          case 'rect':
            page.drawRectangle({ ...rect(item), borderColor: hex(item.color), borderWidth: 1.5 });
            break;
          case 'ink':
            for (let i = 1; i < item.points.length; i++) {
              const from = item.points[i - 1];
              const to = item.points[i];
              if (!from || !to) continue;
              page.drawLine({
                start: mapPoint(from[0], from[1], pageWidth, pageHeight, rotation),
                end: mapPoint(to[0], to[1], pageWidth, pageHeight, rotation),
                thickness: 1.8,
                color: hex(item.color),
              });
            }
            break;
        }
      } catch (e) {
        const text = message(e);
        throw new Error(
          /WinAnsi|encode/i.test(text)
            ? `"${('text' in item ? item.text : '').slice(0, 30)}" has characters the built-in fonts can't draw (Latin letters, digits and common punctuation only).`
            : text,
        );
      }
      p((index + 1) / items.length);
    }
    return doc.save();
  },

  async optimize({ buffer }, p) {
    const doc = await load(buffer);
    p(0.5);
    return doc.save({ useObjectStreams: true });
  },
};

ctx.onmessage = async ({ data }) => {
  const { id, task, payload } = data;
  try {
    const handler = tasks[task] as (
      input: TaskPayloads[TaskName],
      onProgress: (value: number) => void,
    ) => Promise<TaskResults[TaskName]>;
    const result = await handler(payload, (value) => progress(id, value));
    const parts = Array.isArray(result) ? result : [result];
    const transfer = parts.map((part) => part.buffer as ArrayBuffer);
    const response: WorkerResponse = { id, type: 'done', result };
    ctx.postMessage(response, transfer);
  } catch (e) {
    const response: WorkerResponse = {
      id,
      type: 'error',
      message: message(e) || 'Processing failed.',
    };
    ctx.postMessage(response);
  }
};
