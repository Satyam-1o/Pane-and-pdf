import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

const samplePdf = join(tmpdir(), 'pane-e2e-sample.pdf');
const sampleImage = join(tmpdir(), 'pane-e2e-image.png');

test.beforeAll(async () => {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  writeFileSync(samplePdf, await doc.save());
  writeFileSync(
    sampleImage,
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
      'base64',
    ),
  );
});

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical',
  );
  expect(
    serious.map((violation) => `${violation.id}: ${violation.nodes.map((n) => n.target)}`),
  ).toEqual([]);
}

test('home loads and is accessible', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Work on your PDFs');
  await expectNoSeriousViolations(page);
});

test('an imported PDF survives a reload and opens in the viewer', async ({ page }) => {
  await page.goto('/library');
  await expect(page.getByRole('heading', { name: 'Browser storage' })).toBeVisible();
  await page.getByLabel('Drop PDFs to add them').setInputFiles(samplePdf);
  await expect(page.getByText('pane-e2e-sample.pdf')).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(page.getByText('pane-e2e-sample.pdf')).toBeVisible();
  await page.locator('a[href^="/view/"]').first().click();
  await expect(page.locator('canvas').first()).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('images become a PDF saved to the library', async ({ page }) => {
  await page.goto('/images-to-pdf');
  await page.locator('input[type=file]').setInputFiles(sampleImage);
  await expect(page.getByText('1. pane-e2e-image.png')).toBeVisible();
  await page.getByRole('button', { name: /Create PDF/ }).click();
  await expect(page.getByText('PDF created and saved to your Library')).toBeVisible({
    timeout: 30_000,
  });
});

test('text to PDF exports a draft and restores it after reload', async ({ page }) => {
  await page.goto('/write');
  const body = '# My title\n\n## Section\n\nA paragraph.\n- one\n- two';
  await page.getByRole('textbox', { name: 'Document text' }).fill(body);
  await expect(page.getByText('Saving…')).toBeVisible();
  await expect(page.getByText('Draft saved on this device')).toBeVisible();

  const preview = page.getByRole('region', { name: 'PDF preview' });
  await expect(page.getByText('1 page')).toBeVisible();
  const pageCanvas = preview.locator('canvas[aria-label="Page 1"]');
  await expect(pageCanvas).toBeVisible();
  await expect
    .poll(() => pageCanvas.evaluate((c) => c.getBoundingClientRect().height))
    .toBeGreaterThan(100);
  const portraitHeight = await pageCanvas.evaluate((c) => c.getBoundingClientRect().height);
  await page.getByLabel('Orientation').selectOption('landscape');
  await expect
    .poll(() => pageCanvas.evaluate((c) => c.getBoundingClientRect().height))
    .toBeLessThan(portraitHeight - 40);
  await page.getByLabel('Orientation').selectOption('portrait');

  await page.getByRole('button', { name: 'Export PDF' }).click();
  await expect(page.getByText('PDF created and saved to your Library')).toBeVisible({
    timeout: 30_000,
  });
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Document text' })).toHaveValue(body);
  await expectNoSeriousViolations(page);
});

test('the old studio link redirects to the writer', async ({ page }) => {
  await page.goto('/studio');
  await expect(page).toHaveURL(/\/write$/);
  await expect(page.getByRole('heading', { name: 'Text to PDF' })).toBeVisible();
});

test('library and writer have no serious accessibility issues', async ({ page }) => {
  for (const path of ['/library', '/write']) {
    await page.goto(path);
    await expectNoSeriousViolations(page);
  }
});
