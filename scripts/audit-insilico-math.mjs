import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import {
  normalizeTex,
  renderMarkdownWithMath,
} from '../src/lib/render-markdown.ts';

const mdPath = path.resolve(
  process.cwd(),
  '../personal-knowledge-wiki/raw/3-blog/product/Helixiq/insilico.md',
);
const md = fs.readFileSync(mdPath, 'utf8');
const body = md.replace(/^---[\s\S]*?---\r?\n/, '');
const lines = body.split(/\r?\n/);

const blocks = [];
let inBlock = false;
let blockStart = 0;
const buf = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.trim() === '$$') {
    if (!inBlock) {
      inBlock = true;
      blockStart = i + 1;
      buf.length = 0;
    } else {
      inBlock = false;
      const tex = buf.join('\n').trim();
      const normalized = normalizeTex(tex);
      let ok = true;
      let err = '';
      try {
        katex.renderToString(normalized, {
          displayMode: true,
          throwOnError: true,
          strict: 'ignore',
        });
      } catch (e) {
        ok = false;
        err = e?.message?.split('\n')[0] ?? String(e);
      }
      blocks.push({ line: blockStart, tex, ok, err });
    }
    continue;
  }
  if (inBlock) buf.push(line);
}

const badBlocks = blocks.filter((b) => !b.ok);
console.log(`$$ blocks: ${blocks.length}, failed: ${badBlocks.length}`);
for (const b of badBlocks) {
  const preview = b.tex.replace(/\s+/g, ' ').slice(0, 160);
  console.log(`\n[L${b.line}] ${b.err}\n  ${preview}`);
}

const html = renderMarkdownWithMath(body);
const fallback = (html.match(/math-fallback/g) || []).length;
const display = (html.match(/math-display/g) || []).length;
const inline = (html.match(/math-inline/g) || []).length;
console.log(`\nHTML: display=${display}, inline=${inline}, math-fallback=${fallback}`);

const reportPath = path.resolve(process.cwd(), 'scripts/insilico-math-audit.json');
fs.writeFileSync(
  reportPath,
  JSON.stringify({ badBlocks, display, inline, fallback }, null, 2),
  'utf8',
);
console.log('Wrote', reportPath);