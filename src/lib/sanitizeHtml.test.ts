// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from './sanitizeHtml';

describe('sanitizeHtml', () => {
  it('keeps safe document markup and formatting', () => {
    const html =
      '<h1>Title</h1><p>Hello <strong>world</strong> and <em>friends</em>.</p><ul><li>one</li></ul>';
    expect(sanitizeHtml(html)).toBe(html);
  });

  it('drops scripts, event handlers and unsafe URLs', () => {
    const html =
      '<p onclick="alert(1)">Hi<script>alert(2)</script><a href="javascript:alert(3)">bad</a><a href="https://example.com">good</a></p>';
    const clean = sanitizeHtml(html);
    expect(clean).not.toContain('script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('https://example.com');
  });

  it('only keeps approved styles and classes', () => {
    const clean = sanitizeHtml(
      '<div class="page-break"><span style="color: #ff0000; position: fixed; background: url(x)">x</span></div>',
    );
    expect(clean).toContain('class="page-break"');
    expect(clean).toContain('color: #ff0000');
    expect(clean).not.toContain('position');
    expect(clean).not.toContain('url(');
  });

  it('keeps text from unknown wrappers but rejects dangerous media', () => {
    const clean = sanitizeHtml(
      '<section>Text</section><img src="data:image/svg+xml;base64,PHN2Zz4=" onerror="x"><img src="data:image/png;base64,iVBOR" alt="pic">',
    );
    expect(clean).toContain('Text');
    expect(clean).not.toContain('svg+xml');
    expect(clean).toContain('alt="pic"');
  });
});
