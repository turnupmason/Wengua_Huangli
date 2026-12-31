import { readdirSync, readFileSync } from 'node:fs';
import { fireEvent, render } from '@testing-library/react';
import { App } from '../src/ui/App';
import { expect, it, vi } from 'vitest';

const css = (f: string) => readFileSync(`src/${f}`, 'utf8');

it('特大、超大字号的全年列表：日期那格按「10/18」的宽撑开，不压在等级牌底下（y40m-1）', () => {
  expect(css('app.css')).toMatch(/\[data-fs='3'\]\) \.alm-list button \{ grid-template-columns: minmax\(3em, max-content\)/);
});
it('平板上会员、登录弹层在屏中间，底下不再垫 48 的空（y44f-4、26）', () => {
  for (const f of ['account.css', 'ui/AccountContent.css', 'ui/Compass.css']) expect(css(f)).toContain('--acct-b');
});
it('深色下三颗「按钮样的框」边线和别的按钮一样亮（y42f-3）', () => {
  expect(css('app.css')).toMatch(/\.keep-file, \.pro-io label, \.alm-jia > summary\):not\(\.alm-cell\) \{ --rule-2/);
});
it('「还差：以谁为主」点了要找得到那一组：不按读屏名找，繁體下名字会转（y16f-3）', () => {
  const s = css('ui/JiaCard.tsx');
  expect(s).toContain('aria-label="以谁为主" data-lead');
  expect(s).not.toContain('[aria-label="以谁为主"]');
});
it('设置窗开着按 Tab 在窗里转圈，不跑到后面那页（y20m）', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); vi.stubGlobal('scrollTo', () => {});
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('offline'))));
  sessionStorage.setItem('huangli.setopen', '1');
  location.hash = '#/today';
  const { container } = render(<App />);
  const menu = container.querySelector<HTMLElement>('.app-fs-menu')!, all = [...menu.querySelectorAll<HTMLElement>(':is(button, select):not(:disabled), a[href]')];
  all.at(-1)!.focus();
  fireEvent.keyDown(all.at(-1)!, { key: 'Tab' });
  expect(document.activeElement).toBe(all[0]);
  fireEvent.keyDown(all[0], { key: 'Tab', shiftKey: true });
  expect(document.activeElement).toBe(all.at(-1));
  expect(container.querySelector('.app-fs-menu')).not.toBeNull();
});
it('行尾的 › 一个大小、贴着右边：没有哪一处再往里缩 3（y41f-3）', () => {
  for (const f of ['app.css', 'ui/feel.css', 'ui/mine.css', 'ui/next.css', 'ui/tear.css']) expect(css(f)).not.toMatch(/(?:\.go|::after) \{ (?:content: '›'; )?position: absolute; right: 3px/);
});

it('日期都写「1月23日（周六）」，不写「1月23日 周六」「周六 1月23日」；留着的几处各有理由', () => {
  const week = String.raw`(?:周[一二三四五六日]|(?:周|星期)\$?\{|\$\{(?:weekOf|wk)\()`;
  const bad = new RegExp(String.raw`(?:日|(?:mdOf|dayOf|dayCn|cnDate|cn|md)\([^)]*\)+)[\`'}]*(?:</?\w+[^>]*>)*[ 　]*(?:<\w+[^>]*>)*\{?${week}|${week}[^\n{}]{0,60}\}[ 　]*\$?\{?(?:mdOf|dayOf|dayCn|cnDate|cn|md)\(`);
  expect(['`${mdOf(d)} ${weekOf(d)}`', '`${m}月${d}日 周${WEEK[0]}`', '`${weekOf(d)} ${mdOf(d)}`', '1月23日 周六'].filter((s) => !bad.test(s))).toEqual([]);
  expect(bad.test('`${mdOf(d)}（${weekOf(d)}）`')).toBe(false);
  const KEEP: [string, string][] = [
    ['ui/PickView.tsx', '{Number(d.date.slice(8))}日<small>周'], ['ui/PickView.tsx', '{Number(d.slice(8))}日<small>周'], // 只有几号的小按钮，两截
    ['ui/PickView.tsx', '${c.day}日 周${WEEK[c.weekday]}'], // 月历格子念给读屏听的
    ['ui/MyDays.tsx', '<b>{cn(j.date)}</b><small>{wk('], // 列表左栏，上下两行
    ['ui/ProView.tsx', '${cnDate(it.date)}　星期'], // 日课单印稿，正式写法
    ['ui/dianji/tools/WenchangTool.tsx', '${md(exam.date, year)}${wk('], // wk 自己带括号
  ];
  const hits = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/domain\/fanti/.test(f)).flatMap((f) => css(f).split('\n')
    .map((l) => KEEP.reduce((s, [k, t]) => (k === f ? s.replaceAll(t, '') : s), l.replace(/\/\*.*?\*\//g, '').replace(/(^|\s)\/\/.*|^\s*\/?\*.*/, '')))
    .flatMap((l) => { const m = bad.exec(l); return m ? [`${f}：${m[0]}`] : []; }));
  expect(hits).toEqual([]);
});
