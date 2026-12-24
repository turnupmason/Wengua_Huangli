/** 2026-12-24 三处样式的根因，合并时别被旧写法盖回去（真机上的样子由 e2e/span-leak.cjs、e2e/contrast.cjs、e2e/line-start.cjs 量）。 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = (f: string) => readFileSync(`src/${f}`, 'utf8');

it('标点、断点小 span 不被旧的宽选择器改字号、颜色、变成盒子', () => {
  expect(css('redesign.css')).toMatch(/\.pq-l, \.pq-r, \.zw \{ display: inline !important; font: inherit !important; color: inherit !important; \}/);
});
it('图例只管自己那两层 span，不写成「后代 span」', () => {
  const a = css('almanac.css');
  expect(a).toContain('.alm-legend > span, .alm-legend-tiers > span {');
  expect(a).not.toMatch(/\.alm-legend span\s*\{/);
});
it('「最好／最该避开的一天」那行按钮不留浏览器默认灰底', () => {
  expect(css('almanac.css')).toMatch(/\.alm-rank-row button \{[^}]*background: none;/);
});
it('「财神、喜神」「分享」那行的「›」和前一个词绑在一起，字大了不单独落到下一行', () => {
  const t = css('ui/TodayView.tsx'), s = css('ui/ShareButtons.tsx');
  expect(t).toMatch(/喜神\{fang\.xi\}<FangMark to=\{fang\.xi\} \/><span className="go" aria-hidden="true"> ›<\/span><\/span>/);
  expect(s).toMatch(/<span className="alm-nw">\{quick\}<span className="go" aria-hidden="true"> ›<\/span><\/span>/);
});
