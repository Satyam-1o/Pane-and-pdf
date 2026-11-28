// Modern, typed replacements for the deprecated document.execCommand API.
// All commands operate on one contentEditable root and use Selection/Range,
// so formatting survives across browsers without browser-specific behaviour.

const BLOCK_TAGS = new Set([
  'P',
  'DIV',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'BLOCKQUOTE',
  'LI',
  'PRE',
]);

export type ListTag = 'ul' | 'ol';

export interface EditorFormats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  link: boolean;
  quote: boolean;
  heading: string | null;
  list: ListTag | null;
  font: string | null;
  size: string | null;
  color: string | null;
}

export const emptyFormats: EditorFormats = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  link: false,
  quote: false,
  heading: null,
  list: null,
  font: null,
  size: null,
  color: null,
};

/** The current range, but only when the selection is inside this editor. */
export function currentRange(root: HTMLElement): Range | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  return root.contains(range.commonAncestorContainer) ? range : null;
}

/** Remember the caret so toolbar controls (which take focus) can restore it. */
export function saveSelection(root: HTMLElement): Range | null {
  const range = currentRange(root);
  return range ? range.cloneRange() : null;
}

export function restoreSelection(range: Range | null): void {
  if (!range) return;
  const selection = window.getSelection();
  if (!selection) return;
  selection.removeAllRanges();
  selection.addRange(range);
}

function selectRange(range: Range): void {
  const selection = window.getSelection();
  if (!selection) return;
  selection.removeAllRanges();
  selection.addRange(range);
}

function selectElements(elements: HTMLElement[]): void {
  if (!elements.length) return;
  const range = document.createRange();
  range.setStartBefore(elements[0]!);
  range.setEndAfter(elements[elements.length - 1]!);
  selectRange(range);
}

function textNodesIn(root: HTMLElement, range: Range): Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (range.intersectsNode(node)) nodes.push(node);
  }
  return nodes;
}

/** The part of `node` that falls inside `range`, or null when it doesn't overlap. */
function intersectNode(node: Text, range: Range): Range | null {
  const nodeRange = document.createRange();
  nodeRange.selectNodeContents(node);
  if (nodeRange.compareBoundaryPoints(Range.START_TO_START, range) < 0) {
    nodeRange.setStart(range.startContainer, range.startOffset);
  }
  if (nodeRange.compareBoundaryPoints(Range.END_TO_END, range) > 0) {
    nodeRange.setEnd(range.endContainer, range.endOffset);
  }
  return nodeRange.collapsed ? null : nodeRange;
}

function makeElement(tag: string, attrs: Record<string, string> = {}): HTMLElement {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  return element;
}

function matchesAttrs(element: HTMLElement, attrs: Record<string, string>): boolean {
  return Object.entries(attrs).every(([name, value]) => {
    const actual = element.getAttribute(name) ?? '';
    return name === 'style'
      ? value
          .split(';')
          .every((declaration) => declaration.trim() && actual.includes(declaration.trim()))
      : actual === value;
  });
}

function closest(
  element: Element | null,
  root: HTMLElement,
  predicate: (el: HTMLElement) => boolean,
): HTMLElement | null {
  let current: Element | null = element;
  while (current && current !== root) {
    if (current instanceof HTMLElement && predicate(current)) return current;
    current = current.parentElement;
  }
  return null;
}

const closestBlock = (element: Element | null, root: HTMLElement): HTMLElement | null =>
  closest(element, root, (el) => BLOCK_TAGS.has(el.tagName));

/** Wrap every text node in the selection, or set the style at a collapsed caret. */
function wrapInline(root: HTMLElement, tag: string, attrs: Record<string, string>): void {
  const range = currentRange(root);
  if (!range) return;

  if (range.collapsed) {
    const wrapper = makeElement(tag, attrs);
    wrapper.appendChild(document.createTextNode('\u200b'));
    range.insertNode(wrapper);
    const caret = document.createRange();
    caret.setStart(wrapper.firstChild!, 1);
    caret.collapse(true);
    selectRange(caret);
    return;
  }

  const wrappers: HTMLElement[] = [];
  for (const node of textNodesIn(root, range)) {
    const local = intersectNode(node, range);
    if (!local) continue;
    const parent = node.parentElement;
    const existing = closest(
      parent,
      root,
      (el) => el.tagName === tag.toUpperCase() && matchesAttrs(el, attrs),
    );
    if (existing) {
      for (const [name, value] of Object.entries(attrs)) existing.setAttribute(name, value);
      continue;
    }
    const wrapper = makeElement(tag, attrs);
    try {
      local.surroundContents(wrapper);
      wrappers.push(wrapper);
    } catch {
      // A boundary cut through a non-text node; leave that fragment untouched.
    }
  }
  selectElements(wrappers);
}

/** Remove one inline wrapper around the selection (second click on Bold, etc.). */
function unwrapInline(root: HTMLElement, tag: string): void {
  const range = currentRange(root);
  if (!range) return;
  const targets = new Set<HTMLElement>();
  for (const container of [range.startContainer, range.endContainer]) {
    const element = container instanceof Element ? container : container.parentElement;
    const wrapper = closest(element, root, (el) => el.tagName === tag.toUpperCase());
    if (wrapper) targets.add(wrapper);
  }
  for (const wrapper of targets) {
    const parent = wrapper.parentNode;
    if (!parent) continue;
    while (wrapper.firstChild) parent.insertBefore(wrapper.firstChild, wrapper);
    parent.removeChild(wrapper);
  }
}

export function toggleInline(
  root: HTMLElement,
  tag: string,
  attrs: Record<string, string> = {},
): void {
  const range = currentRange(root);
  if (!range) return;
  const container = range.startContainer;
  const element = container instanceof Element ? container : container.parentElement;
  const active = closest(
    element,
    root,
    (el) => el.tagName === tag.toUpperCase() && matchesAttrs(el, attrs),
  );
  if (active) unwrapInline(root, tag);
  else wrapInline(root, tag, attrs);
}

function styleObject(element: HTMLElement): Record<string, string> {
  const out: Record<string, string> = {};
  for (const declaration of element.getAttribute('style')?.split(';') ?? []) {
    const at = declaration.indexOf(':');
    if (at > 0) out[declaration.slice(0, at).trim()] = declaration.slice(at + 1).trim();
  }
  return out;
}

/** Apply or update one CSS property on the selection's inline wrapper. */
export function setInlineStyle(root: HTMLElement, property: string, value: string): void {
  const range = currentRange(root);
  if (!range) return;
  const container = range.startContainer;
  const element = container instanceof Element ? container : container.parentElement;
  const existing = closest(
    element,
    root,
    (el) => el.tagName === 'SPAN' && property in styleObject(el),
  );
  if (existing) {
    const styles = styleObject(existing);
    if (value) styles[property] = value;
    else delete styles[property];
    const text = Object.entries(styles)
      .map(([key, val]) => `${key}: ${val}`)
      .join('; ');
    if (text) existing.setAttribute('style', text);
    else existing.removeAttribute('style');
    return;
  }
  if (value) wrapInline(root, 'span', { style: `${property}: ${value}` });
}

/** Turn the block containing the caret into another block (toggle back to P). */
export function formatBlock(root: HTMLElement, tag: string): void {
  if (!/^(P|DIV|H[1-6]|BLOCKQUOTE|PRE)$/.test(tag)) return;
  const range = currentRange(root);
  if (!range) return;
  const container = range.startContainer;
  const element = container instanceof Element ? container : container.parentElement;
  const block = closestBlock(element, root);
  const nextTag = block?.tagName === tag ? 'P' : tag;
  const replacement = makeElement(nextTag);

  if (!block) {
    while (root.firstChild) replacement.appendChild(root.firstChild);
    root.appendChild(replacement);
  } else {
    while (block.firstChild) replacement.appendChild(block.firstChild);
    block.replaceWith(replacement);
  }
  const select = document.createRange();
  select.selectNodeContents(replacement);
  selectRange(select);
}

/** Wrap selected blocks in a list, or unwrap them when toggled off. */
export function toggleList(root: HTMLElement, tag: ListTag): void {
  const range = currentRange(root);
  if (!range) return;
  const blocks: HTMLElement[] = [];
  for (const node of textNodesIn(root, range)) {
    const block = closestBlock(node.parentElement, root);
    if (block && !blocks.includes(block)) blocks.push(block);
  }
  if (!blocks.length) return;

  const listTag = tag.toUpperCase();
  const listItem = (block: HTMLElement): HTMLLIElement | null =>
    block.tagName === 'LI'
      ? (block as HTMLLIElement)
      : block.parentElement instanceof HTMLLIElement
        ? block.parentElement
        : null;
  const parentList = (block: HTMLElement): HTMLElement | null =>
    listItem(block)?.parentElement ?? null;
  const alreadyListed = blocks.every((block) => parentList(block)?.tagName === listTag);

  if (alreadyListed) {
    for (const block of blocks) {
      const li = listItem(block)!;
      const list = parentList(block)!;
      while (li.firstChild) list.insertBefore(li.firstChild, li);
      li.remove();
      if (!list.querySelector('li')) {
        const parent = list.parentNode;
        if (parent) {
          while (list.firstChild) parent.insertBefore(list.firstChild, list);
        }
        list.remove();
      }
    }
    return;
  }

  const list = makeElement(tag);
  blocks.forEach((block, index) => {
    const item = makeElement('li');
    while (block.firstChild) item.appendChild(block.firstChild);
    if (index === 0) block.replaceWith(list);
    else block.remove();
    list.appendChild(item);
  });
  selectElements([list]);
}

function insertFragment(root: HTMLElement, content: DocumentFragment | Text): void {
  let range = currentRange(root);
  if (!range) {
    range = document.createRange();
    range.selectNodeContents(root);
    range.collapse(false);
  }
  range.deleteContents();
  const last = content.lastChild;
  range.insertNode(content);
  if (last) {
    const caret = document.createRange();
    caret.setStartAfter(last);
    caret.collapse(true);
    selectRange(caret);
  }
}

/** Insert trusted, already-sanitised HTML at the caret. */
export function insertHtml(root: HTMLElement, html: string): void {
  const template = document.createElement('template');
  template.innerHTML = html;
  insertFragment(root, template.content);
}

/** Insert plain text (used for pastes, so pasted markup never enters the document). */
export function insertText(root: HTMLElement, text: string): void {
  insertFragment(root, document.createTextNode(text));
}

/** Reflect the caret's formatting in the toolbar. */
export function getActiveFormats(root: HTMLElement): EditorFormats {
  const selection = window.getSelection();
  if (!selection?.anchorNode) return emptyFormats;
  // An element boundary points at a child index; inspect that child instead of
  // the container, so a range around a <strong> reports bold as active.
  const anchorNode =
    selection.anchorNode.nodeType === Node.ELEMENT_NODE
      ? (selection.anchorNode.childNodes[selection.anchorOffset] ??
        selection.anchorNode.childNodes[selection.anchorOffset - 1] ??
        selection.anchorNode)
      : selection.anchorNode;
  const element = anchorNode instanceof HTMLElement ? anchorNode : anchorNode.parentElement;
  if (!element || !root.contains(element)) return emptyFormats;

  const chain: HTMLElement[] = [];
  let current: HTMLElement | null = element;
  while (current && current !== root) {
    chain.push(current);
    current = current.parentElement;
  }
  const has = (predicate: (el: HTMLElement) => boolean) => chain.some(predicate);
  const style = (property: string) =>
    chain.map(styleObject).find((styles) => styles[property])?.[property] ?? null;
  const list = chain.find((el) => el.tagName === 'UL' || el.tagName === 'OL');

  return {
    bold: has((el) => el.tagName === 'STRONG' || el.tagName === 'B'),
    italic: has((el) => el.tagName === 'EM' || el.tagName === 'I'),
    underline: has((el) => el.tagName === 'U'),
    strike: has((el) => el.tagName === 'S' || el.tagName === 'DEL'),
    link: has((el) => el.tagName === 'A'),
    quote: has((el) => el.tagName === 'BLOCKQUOTE'),
    heading: chain.find((el) => /^H[1-6]$/.test(el.tagName))?.tagName.toLowerCase() ?? null,
    list: list ? (list.tagName.toLowerCase() as ListTag) : null,
    font: style('font-family'),
    size: style('font-size'),
    color: style('color'),
  };
}
