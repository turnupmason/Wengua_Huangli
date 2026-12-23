/** 30 天复测第八张单（r01、r04–r08）：约会日子全列、考两天都进日历、成绩还不知道、斋日不漏、定了事的那天不推别的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { askFrom, type Ask } from '../src/domain/asks';
import { noZang } from '../src/domain/booksSay';
import { duoAhead } from '../src/domain/duo';
import { nextDays as zhaiNext, zhaiDays } from '../src/domain/shendan';
import { busyOn } from '../src/services/digest';
import { nextUp, putAsk, readAsk } from '../src/services/homeLine';
import { calSays } from '../src/services/nextAsk';
import { see, setup, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (d: string, t = '12:15') => vi.setSystemTime(new Date(`${d}T${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-24'); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const EXAMS = { 'huangli.pickdates.v1': JSON.stringify({ kaoshi: ['2026-12-26', '2026-12-27'] }) };

it('往后几天约：合适的一天不漏，两人都顺的也全列（r01-30-1、r04-30-2）', () => {
  const x = (d: string, best: boolean) => ({ d, best });
  const s = duoAhead([x('周四', true), x('周五', true), x('周六', true), x('周日', false)], (d) => d);
  for (const d of ['周四', '周五', '周六', '周日']) expect(s).toContain(d);
});
it('搜「约会」列出的，和「往后 7 天」里约人合适的是同一批（r04-30-1）', async () => {
  const { forMeDays } = await import('../src/services/forMe'); const { meetOf } = await import('../src/services/meet');
  const jia = { single: true, birth: '1998-03-25' } as never;
  const want = (await meetOf(await forMeDays('1998-03-25', '2026-12-24', 8, jia))).days.filter((d) => d > '2026-12-24');
  expect(want.length).toBeGreaterThan(2);
  const t = await face('#/pick', { jia, tag: 'r17c-meet', act: async (c) => { fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: '约会' } }); for (let i = 0; i < 40 && !/适合约人的日子/.test(c.textContent ?? ''); i++) await new Promise((r) => setTimeout(r, 200)); } });
  for (const d of want) expect(t).toContain(md(d));
});
it('考两天：放进日历说清两天都放（r06-N1）', () => {
  const s = calSays([{ name: '考试', date: '2026-12-26', event: 'kaoshi' }, { name: '考试', date: '2026-12-27', event: 'kaoshi' }]);
  expect(s).toMatch(/12月26日/); expect(s).toMatch(/12月27日/);
  expect(Number(/会放进去 (\d+) 条/.exec(s)![1])).toBeGreaterThanOrEqual(2);
});
it('成绩「还不知道」：两周里不问，到了再问（r06-N2）', () => {
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ kaoshi: '2026-12-20' }));
  const x = { name: '考试', event: 'kaoshi', date: '2026-12-20', key: 'k', hash: '' } as never;
  expect(nextUp(x)).toBe(true);
  putAsk(Object.keys(readAsk())[0] ?? '考试|2026-12-20', 'wait|2027-01-07');
  expect(nextUp(x)).toBe(false);
  at('2027-01-07'); expect(nextUp(x)).toBe(true);
});
it('问考研的，记了出成绩那天就从那天算；没记的等一个多月（r06-N4、L01-W）', () => {
  const a = { q: '考研能不能过', date: '2026-12-20', time: '12:00', gong: '大安' } as Ask;
  expect(askFrom(a, ['2026-12-26'], ['2027-02-20'])).toBe('2027-02-21');
  expect(askFrom(a, ['2026-12-26'])).toBe('2027-01-31');
  expect(askFrom({ ...a, q: '面试顺不顺' }, ['2026-12-26'])).toBe('2026-12-27');
});
it('接下来的斋日一天不漏（r05-30-2）', () => {
  const xs = zhaiNext('2026-12-24', 6), last = xs[xs.length - 1].date;
  for (let i = 1; ; i++) {
    const d = new Date(Date.parse('2026-12-24') + i * 864e5).toISOString().slice(0, 10);
    if (d > last) break;
    const x = zhaiNext(new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10), 1)[0];
    if (x.date === d && zhaiDays(x.lunar.days).includes(x.lunar.d)) expect(xs.map((y) => y.date)).toContain(d);
  }
});
it('理发的通用说法不提出殡；「不宜」那句不动（r01-30-3）', () => {
  expect(noZang('宜入殓、出殡、安灵；忌搬家。')).toBe('平常事照常；忌搬家。');
  expect(noZang('宜祭祀、出殡、理发，别的照常。')).toBe('宜祭祀、理发，别的照常。');
  expect(noZang('这天不宜出殡。')).toBe('这天不宜出殡。');
});
it('定了考试的那两天，往后几天不推别的（r06-N5、r07-N6）', () => {
  for (const [k, v] of Object.entries(EXAMS)) localStorage.setItem(k, v);
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ kaoshi: '2026-12-26' }));
  expect(busyOn('2026-12-24', '2026-12-26')).toBe(true);
  expect(busyOn('2026-12-24', '2026-12-28')).toBe(false);
});
it('点「想每天看一眼」过去，第一眼是每天一句，拜的神收着（r04-30-3）', async () => {
  let open: boolean | undefined;
  const t = await face('#/tixing?to=day', { tag: 'r17c-day', act: async (c) => { for (let i = 0; i < 30 && !c.querySelector('.remind-feeds'); i++) await new Promise((r) => setTimeout(r, 100)); open = c.querySelector('.remind-feeds')?.closest('details')?.open; } });
  expect(t).toMatch(/每天一句：今天宜什么、几点好/);
  expect(open).toBe(false);
});
