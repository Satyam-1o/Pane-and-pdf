// Guard against a silent Tailwind misconfiguration: the build only warns when
// content globs match no source files, then ships an app with no utility CSS.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const assetsDir = 'dist/assets';
const file = readdirSync(assetsDir).find((name) => /^index-.*\.css$/.test(name));
if (!file) {
  console.error('No built index CSS found in dist/assets — did `npm run build` succeed?');
  process.exit(1);
}

const css = readFileSync(join(assetsDir, file), 'utf8');
const required = ['.mx-auto', '.grid', '.font-mono', '.border-line'];
const missing = required.filter((utility) => !css.includes(utility));
if (missing.length) {
  console.error(`Tailwind utilities missing from built CSS: ${missing.join(', ')}`);
  console.error('Check the content globs in tailwind.config.js (they must include .ts/.tsx).');
  process.exit(1);
}

console.log('Built CSS contains the expected Tailwind utilities.');
