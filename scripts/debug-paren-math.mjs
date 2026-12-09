import { renderMarkdownWithMath } from '../src/lib/render-markdown.ts';

const line =
  '边界条件为 (F(i,0)=i\\cdot d)，(F(0,j)=j\\cdot d)。填表完成后 (F(n,m)) 即全局最优分，从 ((n,m)) 沿记录的前驱指针回溯至 ((0,0)) 得到对齐序列。';

const block = `$$\nF(i,j)=\\max\\begin{cases} a \\\\ b \\end{cases}\n$$\n\n${line}`;

for (const input of [line, block]) {
  const html = renderMarkdownWithMath(input);
  console.log('--- input length', input.length);
  console.log('raw (F(i,0):', html.includes('(F(i,0)'));
  console.log('math-inline:', (html.match(/math-inline/g) || []).length);
  console.log(html.slice(0, 400));
}