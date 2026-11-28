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

test('studio formats text, inserts a link, and restores the draft after reload', async ({
  page,
}) => {
  await page.goto('/studio');
  const editor = page.getByRole('textbox', { name: 'Document editor' });
  await editor.click();
  await editor.fill('Modern editor flow');
  await page.keyboard.press('Control+A');
  await page.getByRole('button', { name: 'Bold' }).click();
  await expect(editor.locator('strong')).toContainText('Modern editor flow');

  await page.keyboard.press('Control+A');
  await page.getByRole('button', { name: 'Insert hyperlink' }).click();
  const dialog = page.getByRole('dialog', { name: 'Insert hyperlink' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Web address').fill('example.com');
  await dialog.getByRole('button', { name: 'Insert link' }).click();
  await expect(editor.locator('a[href="https://example.com"]')).toBeVisible();

  await expect(page.getByText('Saving…')).toBeVisible();
  await expect(page.getByText('Saving…')).toBeHidden();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Document editor' })).toContainText(
    'Modern editor flow',
  );
  await expect(page.locator('a[href="https://example.com"]')).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('library and studio have no serious accessibility issues', async ({ page }) => {
  for (const path of ['/library', '/studio']) {
    await page.goto(path);
    await expectNoSeriousViolations(page);
  }
});
