// @vitest-environment jsdom
/** 重走 r08i、r10i、r12i 三份里没好的（2026-12-25）。资料全是虚构的。 */
import { createElement } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); localStorage.clear(); location.hash = ''; });
afterEach(() => { cleanup(); vi.useRealTimers(); delete process.env.TZ; localStorage.clear(); });
const text = () => (document.body.textContent ?? '').replace(/[\u2060\u200b\u00a0]/g, '');
const at = (tz: string, t: string) => { process.env.TZ = tz; vi.setSystemTime(new Date(t)); };

it('08i-1 前一晚：回国、返程说护照机票，不说书包；开学照旧说书包', async () => {
  const { errandOf } = await import('../src/domain/errand');
  const { memoEve } = await import('../src/domain/after');
  expect(errandOf('回国', 'chuxing')?.eve).toContain('护照、机票、充电器今晚装好');
  expect(errandOf('返程', 'chuxing')?.eve).toContain('证件、票、充电器今晚装好');
  for (const n of ['回国', '返程']) expect(memoEve(`${n}的日子，路上慢一点，到了说一声`), n).toMatch(/(护照|证件).*今晚装好/);
  expect(memoEve('开学的日子，路上慢一点，到了说一声')).toContain('书包');
});
it('08i-2 每周几打电话：下回是哪天、别的日子不提、除夕照说；日历条每周响', async () => {
  at('Europe/London', '2027-01-22T08:40:00');
  const { nextWd, notCallDay } = await import('../src/services/meet');
  const { icsCalendar } = await import('../src/domain/ics');
  expect([nextWd('2027-01-22', 0), nextWd('2027-01-24', 0), nextWd('2027-01-24', 6)]).toEqual(['2027-01-24', '2027-01-24', '2027-01-30']);
  const mom = { name: '妈妈', birth: '1974-05-08', wd: 0 };
  expect(['2027-01-22', '2027-01-24', '2027-02-05'].map((d) => notCallDay(mom, d))).toEqual([true, false, false]);
  expect(notCallDay({ ...mom, wd: undefined }, '2027-01-22')).toBe(false);
  expect(icsCalendar([{ title: '给妈妈打电话', date: '2027-01-24', weekly: true }])).toMatch(/\r\nRRULE:FREQ=WEEKLY\r\n/);
  expect(icsCalendar([{ title: '给妈妈打电话', date: '2027-01-24' }])).not.toMatch(/RRULE/);
});
it('08i-4 年前自己飞回去的，不叫他寄快递', async () => {
  const { abroadYear } = await import('../src/domain/abroadYear');
  const it0 = (o: object) => abroadYear('2026-12-23', o).items.find((x) => x.key === '寄件')!;
  expect(it0({}).title).toBe('给家里的快递，赶在年前到');
  expect(it0({ back: '2026-12-28' })).toMatchObject({ title: '带回去的东西，先买好' });
  expect(it0({ back: '2026-12-28' }).how).toContain('12月28日就回去了，不用寄');
});
it('10i-3 复查写过的那句，下回那张单子上有；这回自己的、别的事的不拿', async () => {
  at('Asia/Shanghai', '2027-01-20T10:00:00');
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ qiuyi: ['2027-01-19', '2027-01-25'] }));
  localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'qiuyi|2027-01-19': { n: '复查' }, 'qiuyi|2027-01-25': { n: '复查' } }));
  localStorage.setItem('huangli.donenote.v1', JSON.stringify({ 'qiuyi|2027-01-19': '左眼 1.0' }));
  const { lastNote } = await import('../src/services/doneNote');
  expect(lastNote({ name: '复查', event: 'qiuyi', date: '2027-01-25' }, '2027-01-20')?.t).toBe('左眼 1.0');
  expect(lastNote({ name: '复查', event: 'qiuyi', date: '2027-01-19' }, '2027-01-20')).toBeUndefined();
  expect(lastNote({ name: '理发', event: 'titou', date: '2027-01-25' }, '2027-01-20')).toBeUndefined();
});
it('12i 婚礼单子两个人看：勾好的发过去，点开能合到自己那边；日子不对的不合；链接里没有生日', async () => {
  at('America/Chicago', '2026-12-29T11:00:00');
  const { keepSent, sentTicks, tickHash } = await import('../src/domain/tickLink');
  const { prepOf, stagesOf } = await import('../src/domain/nextThing');
  const { PrepList } = await import('../src/ui/NextThing');
  const all = stagesOf(prepOf('婚礼', 'jiaqu')!).flatMap(([, xs]) => xs), hash = tickHash('jiaqu', '2027-05-15', all.slice(0, 2));
  expect(new Set(all.map((t) => tickHash('jiaqu', '', [t]))).size).toBe(all.length);
  expect(hash).toMatch(/^#\/pick\?e=jiaqu&m=2027-05&d=2027-05-15&fx=1&tk=[a-z0-9.]+$/);
  keepSent(hash); keepSent('#/pick?e=jiaqu'); // 换了一页，记着的还在
  expect(sentTicks('jiaqu', '2027-05-16', all)).toEqual([]);
  render(createElement(PrepList, { name: '婚礼', event: 'jiaqu', date: '2027-05-15', today: '2026-12-29' }));
  expect(text()).toContain('发来的单子上，勾好了 2 样'); expect(text()).not.toContain('发给 TA');
  fireEvent.click([...document.querySelectorAll('button')].find((b) => /我这边也勾上/.test(b.textContent!))!);
  expect(document.querySelectorAll('input:checked')).toHaveLength(2);
  expect(text()).not.toContain('发来的单子上'); expect(text()).toContain('把勾好的 2 样发给 TA');
});
