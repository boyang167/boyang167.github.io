import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdownWithMath } from '../src/lib/render-markdown.ts';

const mdPath = path.resolve(
  process.cwd(),
  '../personal-knowledge-wiki/raw/3-blog/product/Helixiq/insilico.md',
);
const md = fs.readFileSync(mdPath, 'utf8');
const body = md.replace(/^---[\s\S]*?---\r?\n/, '');
const html = renderMarkdownWithMath(body);

const stripped = html
  .replace(/<span class="katex[^"]*">[\s\S]*?<\/span>/g, '')
  .replace(/<div class="math-display">[\s\S]*?<\/div>/g, '')
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ');

const leakPatterns = [
  { name: 'backslash-commands', re: /\\(cdots|text|max|min|frac|begin|end|sum|int|cdot|times|alpha|beta|gamma|sigma|mathrm)\b/g },
  { name: 'subscript-underscore', re: /\b[A-Za-z]_[A-Za-z0-9{]/g },
  { name: 'superscript', re: /\^[0-9{(]/g },
  { name: 'O-notation', re: /\(O\([nm^0-9]+\)\)/g },
];

for (const { name, re } of leakPatterns) {
  const hits = [...stripped.matchAll(re)].map((m) => m[0]);
  const uniq = [...new Set(hits)];
  console.log(`${name}: ${hits.length} hits, ${uniq.length} unique`);
  console.log('  sample:', uniq.slice(0, 12).join(' | '));
}