/** 第三十三批第 5 组（r24i、r26i）屏上那几句。资料全是虚构的。 */
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { see, settle, setup } from './one-voice/kit';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const Z = (s?: string | null) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');
let k = 0;
const text = async (at: string, hash: string, jia?: object, ls: Record<string, unknown> = {}, act?: (c: HTMLElement) => Promise<void>) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(at)); const p = await see(hash, { member: true, tag: `f2${k++}`, ...(jia ? { jia } : {}), ls, act: act ?? settle } as never); await settle(p.el); return p.el; };

it('r24i-2、r24j-3：冲他那天，大事不列在宜栏里，底下一句说清；常看那格写「冲你」，不写「上吉」', async () => {
  const t = Z((await text('2027-01-12T08:10', '#/today?d=2027-02-21&sx=丑&from=cal' /* 从每月一条点进来的 */)).textContent);
  expect(t).toMatch(/出行远行、[^。]*等9项，书上写着宜，这天冲你，另挑日子。/);
  const yi = /宜祭祀拜神(.*?)忌理发/.exec(t)![1]!; expect(yi).not.toMatch(/出行|装修|修造|上梁|买房/);
  expect(t).not.toMatch(/出远门(上吉|次吉|平)/); expect(t).toContain('出远门冲你'); expect(t).toContain('签约冲你'); expect(t).toContain('这天冲你，出远门、签约另挑日子。'); // 1.43.0：这天签约也好了，一起冲
}, 60_000);
// 1.43.0 换例：1 月 12 日签约成了「平」，常看那几格写当天的；换 3 月 7 日（三样当天都不合适，理发 11 日次吉、12 日上吉）
it('r26i-4：「理发改天，下周四可以」和下面常看那一格同一天', async () => {
  const t = Z((await text('2027-03-07T12:30', '#/today')).textContent);
  expect(t).toContain('理发改天，下周四可以，下周五更好');
  expect(t).toMatch(/理发11日次吉/);
}, 60_000);
it('r24i-6：搜拜太岁看过二月的，首页接着看二月，不推立春前的', async () => {
  const t = Z((await text('2026-12-20T08:10', '#/today', { name: '我', birth: '1998-01-15', single: true }, { 'huangli.last.v1': { e: 'qifu', d: '2026-12-20', m: '2027-02' } })).textContent);
  expect(t).toContain('接着看祈福还愿：2月');
}, 60_000);
it('r26i-3：只勾节气，不说「别的前一晚 8 点响」', async () => {
  const el = await text('2026-12-28T20:10', '#/tixing', undefined, {}, async (c) => { for (const b of [...c.querySelectorAll<HTMLInputElement>('.remind-feeds input')].slice(0, 2)) b.click(); await settle(c); });
  const t = Z(el.textContent);
  expect(t).toContain('节气和节日只标在日历上，不响。');
  expect(t).not.toMatch(/要响的把它关掉/);
}, 60_000);
