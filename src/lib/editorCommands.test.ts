// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import {
  currentRange,
  formatBlock,
  getActiveFormats,
  insertHtml,
  insertText,
  setInlineStyle,
  toggleInline,
  toggleList,
} from './editorCommands';

afterEach(() => {
  window.getSelection()?.removeAllRanges();
  document.body.innerHTML = '';
});

function setup(html = '<p>Hello world</p>'): HTMLElement {
  document.body.innerHTML = `<div id="editor" contenteditable>${html}</div>`;
  return document.getElementById('editor')!;
}

function select(root: HTMLElement, text: string): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const at = node.data.indexOf(text);
    if (at >= 0) {
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + text.length);
      const selection = window.getSelection()!;
      selection.removeAllRanges();
      selection.addRange(range);
      return;
    }
  }
  throw new Error(`Text "${text}" not found`);
}

function caretAtEnd(root: HTMLElement): void {
  const range = document.createRange();
  range.selectNodeContents(root);
  range.collapse(false);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
}

describe('editor commands', () => {
  it('toggles inline formatting on a selection', () => {
    const root = setup();
    select(root, 'Hello');
    toggleInline(root, 'strong');
    expect(root.querySelector('strong')?.textContent).toBe('Hello');
    expect(getActiveFormats(root).bold).toBe(true);

    select(root, 'Hello');
    toggleInline(root, 'strong');
    expect(root.querySelector('strong')).toBeNull();
    expect(getActiveFormats(root).bold).toBe(false);
  });

  it('applies and updates inline styles', () => {
    const root = setup();
    select(root, 'world');
    setInlineStyle(root, 'font-size', '18pt');
    expect(root.querySelector('span')?.getAttribute('style')).toContain('font-size: 18pt');

    select(root, 'world');
    setInlineStyle(root, 'font-size', '24pt');
    expect(root.querySelectorAll('span')).toHaveLength(1);
    expect(root.querySelector('span')?.getAttribute('style')).toContain('font-size: 24pt');
    expect(getActiveFormats(root).size).toBe('24pt');
  });

  it('changes the block type and toggles back to a paragraph', () => {
    const root = setup();
    select(root, 'Hello');
    formatBlock(root, 'H2');
    expect(root.firstElementChild?.tagName).toBe('H2');
    expect(getActiveFormats(root).heading).toBe('h2');

    select(root, 'Hello');
    formatBlock(root, 'H2');
    expect(root.firstElementChild?.tagName).toBe('P');
  });

  it('toggles a list around selected blocks', () => {
    const root = setup('<p>One</p><p>Two</p>');
    select(root, 'One');
    toggleList(root, 'ol');
    expect(root.querySelector('ol')?.querySelectorAll('li')).toHaveLength(1);
    expect(getActiveFormats(root).list).toBe('ol');

    select(root, 'One');
    toggleList(root, 'ol');
    expect(root.querySelector('ol')).toBeNull();
    expect(root.textContent).toBe('OneTwo');
  });

  it('inserts sanitised HTML and plain text at the caret', () => {
    const root = setup('<p>Hello</p>');
    caretAtEnd(root);
    insertHtml(root, '<strong>done</strong>');
    expect(root.querySelector('strong')?.textContent).toBe('done');

    caretAtEnd(root);
    insertText(root, '<script>');
    expect(root.textContent).toContain('<script>');
    expect(root.querySelector('script')).toBeNull();
  });

  it('ignores selections outside the editor', () => {
    const root = setup();
    document.body.insertAdjacentHTML('beforeend', '<p id="outside">Outside</p>');
    select(document.getElementById('outside')!, 'Outside');
    expect(currentRange(root)).toBeNull();
    toggleInline(root, 'strong');
    expect(root.querySelector('strong')).toBeNull();
  });

  it('reports quote and link formatting', () => {
    const root = setup('<blockquote><a href="https://example.com">Hello</a></blockquote>');
    select(root, 'Hello');
    expect(getActiveFormats(root)).toMatchObject({ quote: true, link: true });
  });
});
