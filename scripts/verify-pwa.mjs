// Guard against a build that silently drops the PWA shell assets.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const required = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];
const missing = required.filter((file) => !existsSync(join('dist', file)));
if (missing.length) {
  console.error(`PWA files missing from dist: ${missing.join(', ')} — did the build succeed?`);
  process.exit(1);
}

const manifest = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
if (
  manifest.display !== 'standalone' ||
  !manifest.icons?.some((icon) => icon.sizes === '512x512')
) {
  console.error('PWA manifest is missing `display: standalone` or a 512px icon.');
  process.exit(1);
}

console.log('PWA manifest, service worker and icons are present.');
