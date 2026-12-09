import katex from 'katex';
import { marked } from 'marked';
import { annotateHtmlHeadings, type TocItem } from './markdown-toc';

const BLOCK_MATH = /\$\$([\s\S]*?)\$\$/g;
/** 块级 \\[ ... \\]（Typora / LaTeX 常见） */
const BLOCK_MATH_BRACKET = /\\\[([\s\S]*?)\\\]/g;
/** 行内 $...$（排除 $$） */
const INLINE_MATH = /(?<!\$)\$(?!\$)((?:\\.|[^$\\\n])+?)\$(?!\$)/g;
/** 行内 \\( ... \\) */
const INLINE_MATH_PAREN = /\\\(([\s\S]*?)\\\)/g;

const FENCED_CODE = /```[\s\S]*?```/g;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 转写过程中丢失 `_`、`\{` 等时的常见修复（作用于公式字符串） */
function repairCorruptedLatex(tex: string): string {
  let t = tex;
  t = t.replace(/\\Big\{/g, '\\Big\\{');
  t = t.replace(/\\big\{/g, '\\big\\{');
  t = t.replace(/\\Big\[/g, '\\Bigl[');
  t = t.replace(/\\Big\]/g, '\\Bigr]');
  t = t.replace(/\\big\[/g, '\\bigl[');
  t = t.replace(/\\big\]/g, '\\bigr]');
  t = t.replace(/\\(sum|prod|int)\{/g, '\\$1_{');
  t = t.replace(/(\})([a-z])(?![A-Za-z{])/g, '$1_$2');
  t = t.replace(/([A-Za-z0-9}])(?<!_)\{(\text\{)/g, '$1_{$2');
  t = t.replace(/\\mathcal\{([A-Z])\}\{([t])/g, '\\mathcal{$1}_{$2');
  t = t.replace(/\(a\{t/g, '(a_{t');
  t = t.replace(/\{h_t\}\{t=1\}/g, '{h_t}_{t=1}');
  t = t.replace(/r\^\{\\text\{vdW\}\}([a-z])/g, 'r^{\\text{vdW}}_$1');
  t = t.replace(/\\mathrm\{SAA\}\{j,/g, '\\mathrm{SAA}_{j,');
  t = t.replace(/\\right\rangle\{\\text\{MD\}\}/g, '\\right\\rangle_{\\text{MD}}');
  t = t.replace(/\rangle\{\\text\{MD\}\}/g, '\\rangle_{\\text{MD}}');
  t = t.replace(/m\{\\text\{try\}\}/g, 'm_{\\text{try}}');
  t = t.replace(/\{([0-9.]+)%\}/g, '{$1\\%}');
  return t;
}

/** 修正从 Word / Pandoc 转入时常见的 LaTeX 笔误 */
export function normalizeTex(tex: string): string {
  let out = repairCorruptedLatex(tex);
  out = out.replace(/,;/g, ',\\,');
  if (out.includes('\\begin{cases}')) {
    out = out.replace(
      /(\\text\{[^}]*\})\\ (?=[A-Za-z\\])/g,
      '$1\\\\ ',
    );
    out = out.replace(/(\\end\{[^}]*\})\\ (?=[A-Za-z\\])/g, '$1\\\\ ');
  }
  return out;
}

function renderTex(tex: string, displayMode: boolean): string {
  const trimmed = normalizeTex(tex.trim());
  if (!trimmed) return '';
  try {
    return katex.renderToString(trimmed, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
  } catch {
    return `<code class="math-fallback">${escapeHtml(trimmed)}</code>`;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
}

/** 将 marked 输出的 mermaid 代码块转为 Mermaid.js 可识别的节点 */
function transformMermaidInHtml(html: string): string {
  return html.replace(
    /<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/gi,
    (_, raw) => {
      const source = decodeHtmlEntities(raw).trim();
      return `<div class="mermaid-wrap"><pre class="mermaid">${escapeHtml(source)}</pre></div>`;
    },
  );
}

/** 半角 (...) 包裹、且形似 LaTeX 的片段（常见于技术长文）→ $...$ */
function looksLikeParenLatex(inner: string): boolean {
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
  if (
    /^[+\-]?\d+(?:\s*[×x*]\s*\d+|\s*=)/.test(s) ||
    /\\cdot|\\times/.test(s)
  ) {
    return true;
  }
  if (
    /\\(mathcal|operatorname|mathbb|mathrm|widehat|oplus|setminus|sim|mid|ge|le)/.test(
      s,
    )
  ) {
    return true;
  }
  return false;
}

/** 行内 `[ \\mathrm{...} ]` 转为块级 $$（与 Markdown 链接 `[text](url)` 区分） */
function convertBracketDisplayMath(segment: string): string {
  return segment.replace(
    /\[([^\[\]\n]{3,}?)\](?!\()/g,
    (match, inner, offset, whole) => {
      const trimmed = inner.trim();
      const before = whole.slice(Math.max(0, offset - 12), offset);
      if (!/\\[a-zA-Z]/.test(trimmed)) return match;
      if (/^\d+[\d\s,.\-]*$/.test(trimmed)) return match;
      if (/\\big|\\Big|\\left|\\right/.test(trimmed)) return match;
      if (/\\ln|\\log|\\exp|[(\[=:]$/.test(before)) return match;
      return `\n\n$$${trimmed}$$\n\n`;
    },
  );
}

function convertParenDelimitedMath(segment: string): string {
  let out = '';
  let i = 0;

  while (i < segment.length) {
    if (segment.startsWith('$$', i)) {
      const close = segment.indexOf('$$', i + 2);
      if (close === -1) {
        out += segment.slice(i);
        break;
      }
      out += segment.slice(i, close + 2);
      i = close + 2;
      continue;
    }

    if (segment[i] === '$') {
      const close = segment.indexOf('$', i + 1);
      if (close === -1) {
        out += segment.slice(i);
        break;
      }
      out += segment.slice(i, close + 1);
      i = close + 1;
      continue;
    }

    if (segment[i] === '(') {
      const prev = i > 0 ? segment[i - 1] : '';
      if (prev === ']') {
        out += '(';
        i++;
        continue;
      }

      let depth = 0;
      let j = i;
      let closed = false;
      while (j < segment.length) {
        const c = segment[j];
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
        const inner = segment.slice(i + 1, j);
        if (looksLikeParenLatex(inner)) {
          out += `$${inner}$`;
          i = j + 1;
          continue;
        }
      }
    }

    out += segment[i];
    i++;
  }

  return out;
}

function mapOutsideInlineCode(text: string, mapText: (segment: string) => string): string {
  return text
    .split(/(`[^`\n]+`)/g)
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`')) return part;
      return mapText(part);
    })
    .join('');
}

function mapOutsideCodeAndInlineCode(
  markdown: string,
  mapText: (text: string) => string,
): string {
  const chunks: string[] = [];
  let last = 0;
  for (const m of markdown.matchAll(FENCED_CODE)) {
    const start = m.index ?? 0;
    if (start > last) {
      chunks.push(mapOutsideInlineCode(markdown.slice(last, start), mapText));
    }
    chunks.push(m[0]);
    last = start + m[0].length;
  }
  if (last < markdown.length) {
    chunks.push(mapOutsideInlineCode(markdown.slice(last), mapText));
  }
  if (chunks.length === 0) return mapOutsideInlineCode(markdown, mapText);
  return chunks.join('');
}

function prepareMathInProse(segment: string): string {
  return convertParenDelimitedMath(convertBracketDisplayMath(segment));
}

function injectMath(markdown: string): string {
  const withParenMath = mapOutsideCodeAndInlineCode(markdown, prepareMathInProse);

  let out = withParenMath.replace(BLOCK_MATH, (_, tex) => {
    const html = renderTex(tex, true);
    return html ? `\n\n<div class="math-display">${html}</div>\n\n` : '';
  });
  out = out.replace(BLOCK_MATH_BRACKET, (_, tex) => {
    const html = renderTex(tex, true);
    return html ? `\n\n<div class="math-display">${html}</div>\n\n` : '';
  });
  out = out.replace(INLINE_MATH, (_, tex) => {
    const html = renderTex(tex, false);
    return html ? `<span class="math-inline">${html}</span>` : `$${tex}$`;
  });
  out = out.replace(INLINE_MATH_PAREN, (_, tex) => {
    const html = renderTex(tex, false);
    return html ? `<span class="math-inline">${html}</span>` : `\\(${tex}\\)`;
  });
  return out;
}

/** Markdown → HTML，支持 $ / $$ 与 \\( \\) / \\[ \\] 公式（KaTeX 静态渲染） */
export function renderMarkdownWithMath(
  markdown: string,
  preprocess?: (md: string) => string,
): string {
  const body = preprocess ? preprocess(markdown) : markdown;
  const withMath = injectMath(body);
  const html = marked.parse(withMath, { async: false, gfm: true }) as string;
  return transformMermaidInHtml(html);
}

export type RenderedMarkdownDocument = {
  html: string;
  toc: TocItem[];
};

/** 笔记正文：Markdown + 公式 + 标题锚点与目录 */
export function renderMarkdownDocument(
  markdown: string,
  preprocess?: (md: string) => string,
): RenderedMarkdownDocument {
  const html = renderMarkdownWithMath(markdown, preprocess);
  return annotateHtmlHeadings(html);
}