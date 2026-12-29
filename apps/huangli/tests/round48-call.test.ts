// @vitest-environment jsdom
/** 给家里打电话：从日历点回来，上回那行还在（32k-2）；打完点「两周后再响」（32k）。 */
process.env.TZ = 'America/Los_Angeles';
import { putAsk, readAsk } from '../src/services/homeLine';
import { CALL_IN, CALL_NOTE, callAgain, callBack, callIcs, callNext } from '../src/services/homePlan';

const at = (d: string, h: number) => { const [y, m, n] = d.split('-').map(Number); vi.setSystemTime(new Date(y, m - 1, n, h, 30)); };
beforeEach(() => { localStorage.clear(); localStorage.setItem('huangli.family.v1', JSON.stringify([{ id: 'a', kind: 'birth', name: '妈妈', m: 3, d: 8 }])); });

it('没开「写进备注」的，那一行不进日历、不进链接；开了的两处都有，清掉以后从链接记回来', () => {
  at('2027-02-19', 17);
  localStorage.setItem(CALL_NOTE, '妈妈3月8日体检&想吃车厘子');
  const off = callIcs(callNext('2027-02-19')!);
  expect(off.note + off.url!).not.toMatch(/体检|hua=/);
  putAsk(CALL_IN, '1');
  const on = callIcs(callNext('2027-02-19')!);
  expect(on.note).toContain('上回说的：妈妈3月8日体检&想吃车厘子');
  expect(on.url).toMatch(/call=1.*&from=cal$/);
  localStorage.clear();
  callBack(on.url!.slice(on.url!.indexOf('#')));
  expect([localStorage.getItem(CALL_NOTE), readAsk()[CALL_IN]]).toEqual(['妈妈3月8日体检&想吃车厘子', '1']);
  localStorage.setItem(CALL_NOTE, '后来记的');
  callBack(on.url!.slice(on.url!.indexOf('#')));
  expect(localStorage.getItem(CALL_NOTE)).toBe('后来记的');
});

it('两周后同一个钟点；两周里本来就有一通的不给；那边半夜的换成两边都醒着的', () => {
  at('2027-02-19', 17);
  const x = callNext('2027-02-19')!, a = callAgain(x, '2027-02-19')!;
  expect([a.title, a.date, a.at, a.note]).toEqual(['给家里打电话', '2027-03-05', [16, 17], '下午 4 点打，那时国内是第二天早上 8 点。']);
  at('2027-02-05', 9); // 除夕当天，两周后正好是元宵那通
  expect(callAgain(callNext('2027-02-05')!, '2027-02-05')).toBeUndefined();
  at('2027-01-10', 9); // 下一通是除夕早上 8 点（国内零点）：两周后不能照早上 8 点打
  const b = callAgain(callNext('2027-01-10')!, '2027-01-10')!, h = (b.at![0] + 16) % 24;
  expect([b.date, h >= 8 && h <= 21, b.note]).toEqual(['2027-01-24', true, expect.not.stringContaining('半夜')]);
  localStorage.setItem('huangli.ta.v1', JSON.stringify({ name: '妈妈', birth: '1960-04-03', wd: 0 })); // 说好每周日打的，不再给
  expect(callAgain(callNext('2027-01-10')!, '2027-01-10')).toBeUndefined();
});
