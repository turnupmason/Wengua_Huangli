// 周日晚上说一句下周（D-0043）
import { expect, it } from 'vitest';
import { weekNotes } from '../src/domain/weekNote';
import type { DigestDay } from '../src/domain/digest';
import { plus } from '../src/domain/familyDays';

const days = (from: string, n: number, good: string[] = []) => Array.from({ length: n }, (_, i) => { const d = plus(from, i); return { d, ...(good.includes(d) ? { j: true } : {}) } as DigestDay; });
it('只说下周一到周日的；自己的在前，吉利的在后；什么都没有就不响', () => {
  // 2026-12-27 是周日
  const w = weekNotes('2026-12-22', [{ name: '奶奶的农历生日', date: '2026-12-31' }, { name: '搬家', date: '2026-12-26' }], days('2026-12-22', 20, ['2026-12-30', '2027-01-01']));
  expect(w).toEqual([{ at: '2026-12-27T19:00', title: '下周怎么安排', body: '周四是奶奶的农历生日。周三、周五日子好，要办事先挑这几天。', hash: '#/zhou' }]);
});
it('当天就是周日：说今晚这条；末尾不满一周的不说半截', () => {
  expect(weekNotes('2026-12-27', [], days('2026-12-27', 8, ['2027-01-03'])).map((x) => [x.at, x.body])).toEqual([['2026-12-27T19:00', '周日日子好，要办事先挑这天。']]);
  expect(weekNotes('2026-12-27', [], days('2026-12-27', 7, ['2026-12-30']))).toEqual([]);
});
it('多于三件说还有几件', () => {
  const own = ['28', '29', '30', '31'].map((d) => ({ name: `事${d}`, date: `2026-12-${d}` }));
  expect(weekNotes('2026-12-27', own, days('2026-12-27', 8))[0].body).toBe('周一是事28，周二是事29，周三是事30，还有 1 件。');
});
