import fs from 'node:fs';
import path from 'node:path';

const mdPath = path.resolve(
  process.cwd(),
  '../personal-knowledge-wiki/raw/3-blog/product/Helixiq/insilico.md',
);
let md = fs.readFileSync(mdPath, 'utf8').replace(/^---[\s\S]*?---\r?\n/, '');

const FENCE = /```[\s\S]*?```/g;
md = md.replace(FENCE, (m) => ' '.repeat(m.length));
md = md.replace(/`[^`\n]+`/g, (m) => ' '.repeat(m.length));

function looksLikeParenLatex(inner) {
  const s = inner.trim();
  if (!s || s.length > 400) return false;
  const noText = s.replace(/\\text\{[^}]*\}/g, '');
  if (/[\u4e00-\u9fff]/.test(noText)) return false;
  if (/\\[a-zA-Z]/.test(s)) return true;
  if (/[_^]/.test(s)) return true;
  if (/[=<>]/.test(s) && /[A-Za-z0-9]/.test(s)) return true;
  if (/^O\([^)]+\)$/.test(s)) return true;
  if (/^[A-Za-z]\([^)]*\)$/.test(s)) return true;
  if (/^[A-Za-z0-9]$/.test(s)) return true;
  if (/^[A-Za-z0-9]+,\s*[A-Za-z0-9]+$/.test(s)) return true;
  if (/,/.test(s) && /[_{}\\]/.test(s)) return true;
  if (/^[+\-]?\d+(?:\s*[×x*]\s*\d+|\s*=)/.test(s) || /\\cdot|\\times/.test(s)) return true;
  return false;
}

const remaining = [];
let i = 0;
while (i < md.length) {
  if (md[i] === '$') {
    i += md[i + 1] === '$' ? 2 : 1;
    continue;
  }
  if (md[i] === '(') {
  const prev = i > 0 ? md[i - 1] : '';
  if (prev === ']' || prev === '(') {
      i++;
      continue;
    }
    let depth = 0;
    let j = i;
    let closed = false;
    while (j < md.length) {
      const c = md[j];
      if (c === '(') depth++;
      else if (c === ')') {
        depth--;
        if (depth === 0) {
          closed = true;
          break;
        }
      }
      j++;
    }
    if (closed) {
      const inner = md.slice(i + 1, j);
      if (looksLikeParenLatex(inner)) {
        const line = md.slice(0, i).split('\n').length;
        remaining.push({ line, inner: inner.slice(0, 100) });
      }
      i = j + 1;
      continue;
    }
  }
  i++;
}

console.log('paren-like still not in $ (would need converter):', remaining.length);
for (const r of remaining.slice(0, 40)) {
  console.log(`L${r.line}: (${r.inner})`);
}