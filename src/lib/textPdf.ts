// Pure helpers for the small Text → PDF writer: a deliberately limited
// markup syntax (headings and bullets) and width-aware word wrapping.

export type TextKind = 'h1' | 'h2' | 'body' | 'bullet';

export interface TextLine {
  kind: TextKind;
  text: string;
}

/** Parse `# title`, `## heading`, `- bullet` and plain paragraphs. */
export function parseText(source: string): TextLine[] {
  return source
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((raw) => {
      const text = raw.trim();
      if (!text) return { kind: 'body', text: '' };
      if (text.startsWith('# ')) return { kind: 'h1', text: text.slice(2).trim() };
      if (text.startsWith('## ')) return { kind: 'h2', text: text.slice(3).trim() };
      if (/^[-*]\s+/.test(text)) return { kind: 'bullet', text: text.replace(/^[-*]\s+/, '') };
      return { kind: 'body', text };
    });
}

/** Wrap words to a maximum measured width; split words that cannot fit. */
export function wrapText(
  text: string,
  maxWidth: number,
  measure: (value: string) => number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let current = '';
  const flush = () => {
    if (current) lines.push(current);
    current = '';
  };

  for (const word of words) {
    if (measure(word) <= maxWidth) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate) <= maxWidth) current = candidate;
      else {
        flush();
        current = word;
      }
      continue;
    }
    flush();
    let chunk = '';
    for (const char of word) {
      if (chunk && measure(chunk + char) > maxWidth) {
        lines.push(chunk);
        chunk = char;
      } else chunk += char;
    }
    current = chunk;
  }
  flush();
  return lines.length ? lines : [''];
}
