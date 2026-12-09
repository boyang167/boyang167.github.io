import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdownWithMath } from '../src/lib/render-markdown.ts';

const mdPath = path.resolve(
  process.cwd(),
  '../personal-knowledge-wiki/raw/3-blog/product/Helixiq/insilico.md',
);
const md = fs.readFileSync(mdPath, 'utf8');
const start = md.indexOf('## 4. Algorithm');
const end = md.indexOf('## 5. Business');
const ch4 = md.slice(start, end);
const html = renderMarkdownWithMath(ch4);

console.log('math-inline:', (html.match(/math-inline/g) || []).length);
console.log('katex-error:', (html.match(/katex-error/g) || []).length);
console.log('raw _{\\text{open}}:', html.includes('_{\\text{open}}'));
console.log('raw (F(i,0):', html.includes('(F(i,0)'));

const i = html.indexOf('边界条件');
console.log('\n--- snippet ---\n');
console.log(html.slice(i, i + 800));