// @vitest-environment jsdom
/** 盲审八 z52m-1：两人都填了、自己是「妻子／新娘」的，改成「一个人」，留下的是自己的生日，不是对方的。资料全是虚构的。 */
import { afterEach, beforeEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { JiaCard } from '../src/ui/JiaCard';
import { loadStore, type Jia } from '../src/services/jia';

const ME = { b: '1989-05-12', t: '08:30', n: '阿明' }, TA = { b: '1991-08-20', t: '21:15', n: '阿杰' };
const flat = (s: string) => s.replace(/[\u2060\u200b\s]/g, '');
const btn = (t: string) => [...document.querySelectorAll<HTMLButtonElement>('.alm-jia button')].find((b) => flat(b.textContent!) === t)!;
const tap = (t: string) => { const b = btn(t); if (!b) throw new Error(`没有「${t}」：${[...document.querySelectorAll('button')].map((x) => flat(x.textContent!)).join('｜')}`); fireEvent.click(b); };
const store = (j: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...j }] }));
const cur = () => loadStore().sets[0]!;
const two = (side: '男' | '女', more: Jia = {}): Jia => {
  const [m, f] = side === '男' ? [ME, TA] : [TA, ME];
  return { birth: m.b, time: m.t, tz: '', nanName: m.n, nvBirth: f.b, nvTime: f.t, nvTz: '', nvName: f.n, self: side, ...more };
};
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
afterEach(cleanup);

const CASES = (['男', '女'] as const).flatMap((side) => ([['已婚', {}], ['准备结婚', { engaged: true }]] as const).map(([who, more]) => ({ side, who, more })));
it.each(CASES)('$who、自己是$side：改「一个人」存下，生日、时刻、称呼都是自己的', ({ side, more }) => {
  store(two(side, more)); render(<JiaCard />); tap('一个人'); tap('保存');
  expect(cur()).toMatchObject({ single: true, birth: ME.b, time: ME.t, nanName: ME.n });
  expect(cur().nvBirth).toBeUndefined();
});
it.each(CASES)('$who、自己是$side：点了「一个人」又点回来再点一遍，两个人各在原处', ({ side, who, more }) => {
  store(two(side, { ...more, lead: '丈夫' })); const was = cur(); render(<JiaCard />);
  for (const w of ['一个人', who, '一个人', who]) tap(w);
  if (!btn('保存')?.disabled) tap('保存');
  expect(cur()).toEqual(was);
});
it('没说哪一方、以妻子为主的：留下妻子的（照「今天对你」一直认的那位）', () => {
  store(two('女', { self: undefined, lead: '妻子' })); render(<JiaCard />); tap('一个人'); tap('保存');
  expect(cur()).toMatchObject({ single: true, sex: '女', birth: ME.b });
});
it('自己是丈夫、只填了妻子的生日：改「一个人」不把妻子的当成自己的', () => {
  store({ self: '男', nvBirth: TA.b, lead: '妻子' }); render(<JiaCard />); tap('一个人');
  expect(document.querySelector<HTMLInputElement>('input[name="birth"]')?.value ?? '').not.toBe(TA.b);
});
