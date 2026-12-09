import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdownWithMath } from '../src/lib/render-markdown.ts';

const mdPath = path.resolve(
  process.cwd(),
  '../personal-knowledge-wiki/raw/3-blog/product/Helixiq/insilico.md',
);
const body = fs.readFileSync(mdPath, 'utf8').replace(/^---[\s\S]*?---\r?\n/, '');
const html = renderMarkdownWithMath(body);

let idx = 0;
let n = 0;
while (true) {
  const at = html.indexOf('katex-error', idx);
  if (at === -1) break;
  n++;
  const start = Math.max(0, at - 280);
  const snippet = html.slice(start, at + 120).replace(/\s+/g, ' ');
  console.log(`\n#${n}`, snippet);
  idx = at + 12;
}
console.log('\nTotal katex-error:', n);