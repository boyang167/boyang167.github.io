import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdownWithMath } from '../src/lib/render-markdown.ts';

const mdPath = path.resolve(
  process.cwd(),
  '../personal-knowledge-wiki/raw/3-blog/product/Helixiq/insilico.md',
);
const body = fs.readFileSync(mdPath, 'utf8').replace(/^---[\s\S]*?---\r?\n/, '');
const html = renderMarkdownWithMath(body);

const katexError = (html.match(/katex-error/g) || []).length;
const display = (html.match(/class="math-display"/g) || []).length;
const inline = (html.match(/class="math-inline"/g) || []).length;
const fallback = (html.match(/math-fallback/g) || []).length;

console.log(`KaTeX error nodes: ${katexError}`);
console.log(`math-display: ${display}, math-inline: ${inline}, math-fallback: ${fallback}`);

function stripKatex(fragment) {
  return fragment
    .replace(/<span class="katex-html"[\s\S]*?<\/span>/gi, '')
    .replace(/<math[\s\S]*?<\/math>/gi, '')
    .replace(/<annotation[\s\S]*?<\/annotation>/gi, '');
}

const text = stripKatex(html)
  .replace(/<[^>]+>/g, '\n')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>');

const suspicious = [];
for (const line of text.split('\n')) {
  const t = line.trim();
  if (!t) continue;
  if (/\\(text|frac|sum|max|min|cdot|alpha|beta|mathrm)\b/.test(t)) {
    suspicious.push(t.slice(0, 140));
  } else if (/\b[A-Za-z]_[A-Za-z0-9{]/.test(t) && !t.includes('katex')) {
    suspicious.push(`underscore: ${t.slice(0, 120)}`);
  }
}

console.log(`\nSuspicious prose lines (sample ${Math.min(25, suspicious.length)} / ${suspicious.length}):`);
for (const s of suspicious.slice(0, 25)) console.log(' -', s);