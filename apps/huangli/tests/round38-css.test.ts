/** 2026-12-24 三处样式的根因，合并时别被旧写法盖回去（真机上的样子由 e2e/span-leak.cjs、e2e/contrast.cjs、e2e/line-start.cjs 量）。 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = (f: string) => readFileSync(`src/${f}`, 'utf8');

it('标点、断点小 span 和只带 alm-nw 的不拆行块，不被旧的宽选择器改字号、颜色、内边距、边线，也不变成盒子', () => {
  const r = css('redesign.css');
  expect(r).toContain('.pq-l, .pq-r, .zw { display: inline !important; }');
  expect(r).toContain(".pq-l, .pq-r, .zw, span[class='alm-nw'] { font: inherit !important; color: inherit !important; padding: 0 !important; border: 0 !important; background: none !important; margin-block: 0 !important; }");
  expect(r).toContain('.zh { padding-inline-start: 0.5em !important; }'); // 上一条把内边距清了，补的半格要压得过它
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
  expect(t).toMatch(/喜神\{fw\.xi\}<FangMark to=\{fw\.xi\} \/><\/span><\/>\}<\/span>\{canCompass\(\) && <small>罗盘<\/small>[^}]*\}<span className="go" aria-hidden="true">›<\/span><\/CompassGo>/); // 第三十三批：整行能点的，箭头单放最右一格，字折行它也不掉下去
  expect(css('ui/r10-today.css') + css('ui/next.css')).toMatch(/\.leaf-fang[^{}]*\{[^}]*display: flex/);
  expect(s).toMatch(/<span className="alm-nw">\{quick\}<span className="go" aria-hidden="true"> ›<\/span><\/span>/);
});
it('候选清单叠成上下两行时，说明占满两栏（写 span 2：超大字只有一栏是明写的，-1 到不了等级章那一栏）', () => {
  const p = css('ui/pick.css');
  expect(p).toContain('.app .alm-list li .t { grid-column: 1 / span 2; }');
  expect(p).not.toContain('.app .alm-list li .t { grid-column: 1 / -1; }');
});
it('「今天还能用」那行：括号前补的半格放在前一块里面，不单放（单放时前一块占满一行，半格掉到下一行，括号不顶边）', () => {
  const t = css('ui/TodayView.tsx');
  expect(t).toMatch(/<span className="alm-nw">\{l\}\{squeeze\(body\)\}\{pad\}<\/span>/);
  expect(t).not.toMatch(/\{h && <span className="zw zh" \/>\}/);
});
it('五套真 iPhone 走查（2026-12-25）的几处根子：下拉框的长句不把整页撑宽；样单那行字号不等 keep.css；电话后的「（」补半格、不压号码', () => {
  expect(css('app.css')).toMatch(/select:not\(\[multiple\]\) \{[^}]*overflow: hidden;[^}]*text-overflow: ellipsis;/);
  expect(css('ui/pro.css')).toMatch(/\.pro-page button\.keep-line \{[^}]*font: var\(--fs-md\)/);
  expect(css('ui/ProView.tsx')).toMatch(/v\.phone!\.includes\('（'\) && <span className="zw zh" \/>/);
});
