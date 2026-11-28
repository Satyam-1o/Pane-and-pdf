// Small allowlist sanitiser for the Studio document. Imports, autosaved drafts
// and pasted content all pass through here before they reach innerHTML.

const ALLOWED_ATTRS: Record<string, string[]> = {
  P: [],
  DIV: ['class'],
  SPAN: ['style'],
  BR: [],
  HR: ['class'],
  STRONG: [],
  B: [],
  EM: [],
  I: [],
  U: [],
  S: [],
  DEL: [],
  CODE: [],
  H1: [],
  H2: [],
  H3: [],
  H4: [],
  H5: [],
  H6: [],
  BLOCKQUOTE: [],
  PRE: [],
  UL: [],
  OL: [],
  LI: [],
  A: ['href', 'title'],
  IMG: ['src', 'alt'],
  TABLE: [],
  THEAD: [],
  TBODY: [],
  TR: [],
  TH: [],
  TD: [],
};

const DROP_ENTIRELY = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'FORM']);
const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|#)/i;
const SAFE_IMAGE = /^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i;
const SAFE_STYLE_VALUE = /^[\w\s#%.,'":+\-]+$/;
const SAFE_STYLE_PROPS = new Set([
  'color',
  'background-color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-align',
  'max-width',
  'height',
  'break-before',
]);

function cleanStyle(value: string): string {
  const declarations: string[] = [];
  for (const declaration of value.split(';')) {
    const at = declaration.indexOf(':');
    if (at < 0) continue;
    const property = declaration.slice(0, at).trim().toLowerCase();
    const content = declaration.slice(at + 1).trim();
    if (SAFE_STYLE_PROPS.has(property) && SAFE_STYLE_VALUE.test(content) && content.length <= 120) {
      declarations.push(`${property}: ${content}`);
    }
  }
  return declarations.join('; ');
}

function copyChildren(from: Node, to: Node): void {
  for (const child of Array.from(from.childNodes)) {
    const clean = copyNode(child);
    if (clean) to.appendChild(clean);
  }
}

function copyNode(node: Node): Node | null {
  if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent ?? '');
  if (node.nodeType !== Node.ELEMENT_NODE) return null;

  const element = node as Element;
  const tag = element.tagName.toUpperCase();
  if (DROP_ENTIRELY.has(tag)) return null;

  const allowed = ALLOWED_ATTRS[tag];
  if (!allowed) {
    // Unknown wrappers lose their tag and attributes but keep readable content.
    const fragment = document.createDocumentFragment();
    copyChildren(element, fragment);
    return fragment;
  }

  const clean = document.createElement(tag.toLowerCase());
  for (const attribute of allowed) {
    const value = element.getAttribute(attribute);
    if (!value) continue;
    const trimmed = value.trim();
    if (attribute === 'href' && !SAFE_HREF.test(trimmed)) continue;
    if (attribute === 'src' && !SAFE_IMAGE.test(trimmed)) continue;
    if (attribute === 'class' && trimmed !== 'page-break') continue;
    const final = attribute === 'style' ? cleanStyle(value) : value;
    if (final) clean.setAttribute(attribute, final);
  }
  copyChildren(element, clean);
  return clean;
}

/** Strip scripts, event handlers and unsafe URLs/styles while keeping document markup. */
export function sanitizeHtml(html: string): string {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const output = document.createElement('div');
  copyChildren(parsed.body, output);
  return output.innerHTML;
}
