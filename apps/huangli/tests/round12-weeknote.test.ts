// 周日晚上说一句下周（D-0043）
import { afterEach, expect, it, vi } from 'vitest';
import { planned, readRemind, saveRemind } from '../src/services/remind';
import { weekNotes } from '../src/domain/weekNote';
import type { DigestDay } from '../src/domain/digest';
import { plus } from '../src/domain/familyDays';

const days = (from: string, n: number, good: string[] = []) => Array.from({ length: n }, (_, i) => { const d = plus(from, i); return { d, ...(good.includes(d) ? { j: true } : {}) } as DigestDay; });
it('只说下周一到周日的；自己的在前，吉利的在后；什么都没有就不响', () => {
  // 2026-12-27 是周日
  const w = weekNotes('2026-12-22', [{ name: '奶奶的农历生日', date: '2026-12-31' }, { name: '搬家', date: '2026-12-26' }], days('2026-12-22', 20, ['2026-12-30', '2027-01-01']));
  expect(w).toEqual([{ at: '2026-12-27T19:00', title: '下周怎么安排', body: '周四是奶奶的农历生日。周三、周五都吉利，要办事先挑这几天。', hash: '#/zhou' }]);
});
it('当天就是周日：说今晚这条；末尾不满一周的不说半截', () => {
  expect(weekNotes('2026-12-27', [], days('2026-12-27', 8, ['2027-01-03'])).map((x) => [x.at, x.body])).toEqual([['2026-12-27T19:00', '周日吉利，要办事先挑这天。']]);
  expect(weekNotes('2026-12-27', [], days('2026-12-27', 7, ['2026-12-30']))).toEqual([]);
  expect(weekNotes('2026-12-27', [{ name: '续租', date: '2027-01-01' }], days('2026-12-27', 8, ['2027-01-01']))[0].body).toBe('周五续租。周五也吉利。'); // 只有一天吉利、就是定好的那天，不再叫他「先挑这天」（5.11）
});
it('多于三件说还有几件', () => {
  const own = ['28', '29', '30', '31'].map((d) => ({ name: `续租${d}`, date: `2026-12-${d}` }));
  expect(weekNotes('2026-12-27', own, days('2026-12-27', 8))[0].body).toBe('周一续租28，周二续租29，周三续租30，还有 1 件。');
});

afterEach(() => { vi.useRealTimers(); localStorage.clear(); });
it('开关存得住；打开才排，和家里的日子一起', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-22T04:00:00Z'), toFake: ['Date'] });
  saveRemind({ week: true });
  expect(readRemind()).toEqual({ week: true });
  localStorage.setItem('huangli.family.v1', JSON.stringify([{ id: 'a', kind: 'birth', name: '奶奶', m: 11, d: 23 }]));
  const xs = (await planned({ week: true }, days('2026-12-22', 20, ['2026-12-30']))).filter((x) => x.hash === '#/zhou');
  expect(xs[0]).toMatchObject({ at: '2026-12-27T19:00', title: '下周怎么安排' });
  expect(xs[0].body).toContain('周四是奶奶的农历生日');
  expect((await planned({ fest: true }, days('2026-12-22', 20, ['2026-12-30']))).some((x) => x.hash === '#/zhou')).toBe(false);
});
