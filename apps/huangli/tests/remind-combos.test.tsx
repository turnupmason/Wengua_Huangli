/** 提醒怎么搭都排得出来（r35f-1：定了出远门又加了喜欢的人，三十几条一条不剩）。 */
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';
import type { RemindSet } from '../src/domain/remind';
import { setup } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
beforeEach(() => localStorage.clear());

const ALL: Required<RemindSet> = { daily: '21:00', wd: '12345', picked: true, moon: true, moonAm: true, ya: true, birth: true, fest: true, week: true, cut: true, gods: ['观音'], ta: true, zao: '23', full: true };
it('每个开关存了都读得回来（r05f-1）：新加一个，这里不写就编译不过', async () => {
  const { readRemind, saveRemind } = await import('../src/services/remind');
  saveRemind(ALL);
  expect(readRemind()).toEqual(ALL);
});

it('各种事情、各种家里人两两搭起来，哪一块都不出错，前一晚和当天都有', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const bad = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { planned } = await import('../src/services/remind'), { myDigest } = await import('../src/services/digest');
  const EV = ['chuxing', 'banjia', 'jiaqu', 'qiyue', 'titou', 'kaiye', 'kaoshi', 'qiuyi', 'manyue', 'zhuangxiu', 'anzang', 'yanke', 'shangren'];
  const WHO: Record<string, Record<string, unknown>> = {
    只有自己: {},
    喜欢的人: { 'huangli.ta.v1': { name: '小鹿', birth: '2005-10-10' } },
    只记着的人: { 'huangli.ta.v1': { name: '室友', birth: '2005-10-10', quiet: true } },
    家里的日子: { 'huangli.family.v1': [{ id: 'a', kind: 'birth', name: '妈妈', m: 12, d: 6 }, { id: 'b', kind: 'die', name: '外公', m: 12, d: 20, y: 2025 }] },
  };
  const D = ['2026-12-31', '2027-01-08', '2027-01-09', '2027-01-21']; // 周四、周五、周六、下下周四：周末、周五在外面各一种
  for (const now of ['2026-12-23T10:10', '2026-12-31T21:30']) for (const [who, ls] of Object.entries(WHO)) for (const e of EV) for (const d of D) {
    if (d <= now.slice(0, 10)) continue;
    localStorage.clear(); vi.setSystemTime(new Date(`${now}:00+08:00`));
    for (const [k, v] of Object.entries({ 'huangli.jia.v2': { cur: 0, sets: [{ name: '我家', birth: '2006-06-15', single: true }] }, 'huangli.picked.v1': { [e]: [d] }, 'huangli.kept.v1': { next: [{ name: '回程', date: '2027-01-24', hash: '#/today' }] }, ...ls })) localStorage.setItem(k, JSON.stringify(v));
    const xs = await planned(ALL, await myDigest());
    const say = `${now} ${who} ${e} ${d}`;
    expect(bad.mock.calls.map((c) => String(c[1] ?? c[0])).slice(0, 2), say).toEqual([]);
    expect(xs.length, say).toBeGreaterThan(20);
    expect(xs.every((x) => /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(x.at) && !/NaN|undefined|Invalid/.test(x.title + x.body)), say).toBe(true);
    if (d > '2027-01-01') expect(xs.some((x) => x.at.startsWith(d)), say).toBe(true);
  }
}, 600000);
