/** 小六壬「有把握才说具体的」：拿不准时先说这一宫的大意，再问盼的是什么；点了只换说法，存、改、分享都带着，老存档照旧。 */
process.env.TZ = 'Asia/Shanghai';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { readAsks } from '../src/domain/asks';

import { GONGS, knows, WANTS } from '../src/domain/xiaoliuren';
import { readyLate } from '../src/ui/dianji/toolBase';
import XiaoliurenTool, { answerOf } from '../src/ui/dianji/tools/XiaoliurenTool';

const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, ''), btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b) === t)!;
const type = (c: Element, value: string) => fireEvent.change(c.querySelector('input[type=text]')!, { target: { value } });
const ask = (q: string) => { const c = render(<XiaoliurenTool />).container; type(c, ''); type(c, q); fireEvent.click(btn(c, '起一课')); return c; };
const head = (c: Element) => flat(c.querySelector('.dj-ans')!).split('你问')[0]!, on = (c: Element) => [...c.querySelectorAll('.xl-want [aria-pressed=true]')].map(flat);
beforeAll(async () => { await readyLate(); });
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = () => {}; vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline'))); location.hash = ''; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const Q = '隔壁会不会也开奶茶店';
it('拿不准的：六宫各说各的大意，不分好坏；四样点了各答各的', () => {
  const all = GONGS.map((g) => answerOf(g.name, Q)); expect(all.every((a) => a.ask && a.plain)).toBe(true);
  expect(new Set(all.map((a) => a.head)).size).toBe(6); expect(all.map((a) => a.head).join()).not.toMatch(/偏顺|偏不顺|多半|能成|不会|没丢/);
  for (const [w] of WANTS) expect(new Set(GONGS.map((g) => answerOf(g.name, Q, w).head)).size, w).toBe(6);
  expect(answerOf('大安', Q, 'no').head).toMatch(/多半不会/); expect(answerOf('大安', Q, 'yes').head).toMatch(/多半能如愿/); expect(answerOf('赤口', Q, 'when').head).toMatch(/晚/);
  expect(answerOf('大安', '明天面试能过吗', 'no')).toEqual(answerOf('大安', '明天面试能过吗')); // 认得准的，带着选过的也不变
});
it('点了还是这一宫，只换说法；单子、下回打开都记着；改了问题也带着，清空了才忘', () => {
  const c = ask(Q), gong = readAsks()[0]!.gong, first = head(c); expect(first).toContain(gong); expect(on(c)).toEqual([]); expect(readAsks()[0]!.want).toBeUndefined();
  fireEvent.click(btn(c, '盼它别来')); expect(head(c)).toContain(gong); expect(head(c)).not.toBe(first); expect(on(c)).toEqual(['盼它别来']);
  expect(readAsks()).toHaveLength(1); expect(readAsks()[0]).toMatchObject({ q: Q, gong, want: 'no', head: answerOf(gong, Q, 'no').head });
  expect(flat(c.querySelector('.xl-asks')!)).toContain(answerOf(gong, Q, 'no').head.replace(/\s/g, ''));
  type(c, '对门会不会也开烧烤摊'); fireEvent.click(btn(c, '起一课')); expect(on(c)).toEqual(['盼它别来']);
  type(c, ''); type(c, Q); fireEvent.click(btn(c, '起一课')); expect(on(c)).toEqual([]);
});
it('认得准的没有这排按钮；老存档没有「盼的是什么」照旧能看', () => {
  localStorage.setItem('huangli.asks', JSON.stringify([{ q: '面试能不能过', date: '2026-12-01', time: '10:00', gong: '大安', at: '2026-12-01', head: '平稳，照平常的样子去就好' }]));
  const c = ask('冰箱会不会坏'); expect(c.querySelector('.xl-want')).toBeNull(); expect(flat(c.querySelector('.xl-asks')!)).toContain('大安：平稳，照平常的样子去就好'); expect(readAsks()).toHaveLength(2);

});
it('办手续的几句不整页反问；问几时的头一句说快慢；说了丢在哪的照那个地方说', () => {
  for (const q of ['我的驾照补办下来没', '居住证批了没', '老人的养老金到账了没', '签证怎么还没下来', '生育津贴好了没']) expect(knows(q), q).toBe(true);
  for (const q of ['论文几号能过', '护照几时能到', '钥匙多久能找到', '成绩哪天出', '房子什么时候卖得掉', '网贷什么时候能还完']) for (const g of GONGS) expect(answerOf(g.name, q).head, q).toMatch(/快|慢|早|晚|等|拖|急|没动静|没个准|还没|按时/);
  for (const q of ['丢了的充电宝还在咖啡店吗', '伞忘在食堂还在不在']) { expect(answerOf('大安', q).head).toBe('没走远，多半还在原处'); for (const g of GONGS) expect(answerOf(g.name, q).head).not.toMatch(/家里|[东南西北]/); }
});
