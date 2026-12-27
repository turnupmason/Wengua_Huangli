/** 「超大」字逐屏看图改的几处（2026-12-27）：一个词不拆成两行，设置在手机上放得下。 */
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup as html } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { tidy } from '../src/ui/tidy';

const src = (f: string) => readFileSync(`src/${f}`, 'utf8').replace(/\r/g, '');
describe('超大字', () => {
  it('「每月」「每个月」「木曜」不拆', () => {
    for (const w of ['每月', '每个月', '木曜']) expect(html(<>{tidy(`北斗星君下凡的日子要看${w}初八和十四这几天`)}</>)).toContain(`<span class="alm-nw">${w}</span>`);
  });
  it('开通页底下那一句，「美元」不拆', () => { expect(src('ui/AccountSheet.tsx')).toContain(`.replace('美元', '美\\u2060元')`); });
  it('设置在 680 宽以内都贴着屏幕右边开，超大字时三个链接排一行', () => {
    const css = src('redesign.css');
    expect(css).toMatch(/@media \(max-width: 680px\) \{[^}]*\.app-fs-menu \{[^}]*position: fixed/);
    expect(css).toMatch(/html\[data-fs='3'\] \.app \.app-fs-menu \.app-fs-link \{[^}]*font-size: var\(--fs-sm\)/);
  });
  it('九宫格正中：「正在看」单独一行', () => { expect(src('ui/dianji/answer.tsx')).toContain(`'正在看\\n房子正中'`); expect(src('redesign.css')).toMatch(/content: attr\(data-at\);[^}]*white-space: pre;/); });
});
