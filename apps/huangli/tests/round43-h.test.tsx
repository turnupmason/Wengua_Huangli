/** 第三十三批 h 组（31i、32i、34i 几位）：同一件事放进手机日历只有一条；几处说的是同一天、同一句。资料都是虚构的。 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { uidOf, type IcsDay } from '../src/domain/ics';
import { guonian } from '../src/domain/guonian';
import { memoAhead } from '../src/domain/after';
import { onlyNow } from '../src/domain/decisive';
import { rowSay, type CardOpts } from '../src/domain/pickCard';
import { laoSay } from '../src/domain/whyDay';
import { guonianIcs } from '../src/services/guonian';
import { hairNext } from '../src/services/goodDays';
import { callHead, callIcs, familyIcs } from '../src/services/homePlan';
import { comingDates, readKept } from '../src/services/picked';
import { pickedIcs } from '../src/services/pickedIcs';
import { roundIcs } from '../src/services/yearRound';
import { teaserOf } from '../server/almanac';
import { pickDefaults } from '../src/services/pickArgs';
import { readFamily } from '../src/services/family';
import { App } from '../src/ui/App';
import { setup, tap } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
afterEach(() => { cleanup(); localStorage.clear(); });
const at = (t: string, ls: Record<string, unknown> = {}) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); localStorage.clear(); sessionStorage.clear();
  for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
};
const KEPT = { 'huangli.kept.v1': {
  年后开工: [{ name: '年后开工', date: '2027-02-13', hash: '#/pick?e=kaiye&n=%E5%B9%B4%E5%90%8E%E5%BC%80%E5%B7%A5&d=2027-02-13' }],
  放假收工: [{ name: '放假收工', date: '2027-01-30', hash: '#/pick?e=kaiye&n=%E6%94%BE%E5%81%87%E6%94%B6%E5%B7%A5&d=2027-01-30' }],
}, 'huangli.family.v1': [{ id: 'h', kind: 'other', name: '厂房店面合同到期', m: 6, d: 30, lead: 30 }, { id: 'b', kind: 'birth', name: '妈妈', m: 3, d: 8 }] };

describe('放进手机日历', () => {
  it('同一件事同一天的编号只有一个：过年安排、一年到头（家里、开店）、定日卡、家里的日子、打电话，从哪儿放都是换掉同一条', async () => {
    const day = '2027-01-02'; at(`${day}T10:00`, KEPT);
    const g = guonian(day), call = callHead(day);
    const all: IcsDay[] = (await Promise.all([roundIcs('home'), roundIcs('shop'), guonianIcs(g, g.rows, {}, day), pickedIcs(comingDates(''), {}), familyIcs(readFamily(), day), call ? [callIcs(call)] : []])).flat();
    const ids = new Map<string, Set<string>>(); let twice = 0;
    for (const x of all) { const k = `${x.date} ${x.title.slice(0, 2)}`, s = ids.get(k) ?? new Set(); if (s.size) twice++; ids.set(k, s.add(x.uid ?? uidOf(x))); }
    expect([...ids].filter(([, s]) => s.size > 1).map(([k, s]) => [k, ...s])).toEqual([]);
    expect(twice).toBeGreaterThan(3); // 真有几处都放同一件的
  }, 60_000);

  it('一年到头：合同哪天到期填了没点「记下」，点「放进手机日历」一起记上、一起放（34i-2）', async () => {
    at('2027-01-12T09:00', { 'huangli.round.v1': 'shop' });
    history.replaceState(null, '', '#/wode');
    const c = render(<App />).container, box = () => c.querySelector<HTMLInputElement>('section[aria-label="一年到头"] input[type=date]');
    await vi.waitFor(() => expect(box()).toBeTruthy(), { timeout: 20_000 });
    fireEvent.change(box()!, { target: { value: '2027-08-31' } });
    URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await tap(/这一年的都放进手机日历/)(c);
    await vi.waitFor(() => expect(readKept().next).toMatchObject([{ name: '厂房店面合同到期', date: '2027-08-31' }]), { timeout: 20_000 });
    await vi.waitFor(() => expect(c.textContent).toMatch(/已放进手机日历，再放一次/), { timeout: 20_000 });
  }, 60_000);
});

describe('同一天同一句', () => {
  it('除夕也是好日子的，理发不只说年后（32i-3）', async () => {
    at('2027-02-04T09:00');
    expect(await hairNext('2027-02-04')).toMatch(/^明天除夕可以，店多半早关，.*2月14日也行$/);
  }, 60_000);
  it('忌里说理发改天的，月忌那句不说「理发不在内」（31h-9）', () => {
    expect(laoSay(['月忌日'], '腊月初五', '今天', true)[0]).toMatch(/看病不在内$/);
    expect(laoSay(['月忌日'], '腊月初五', '今天', true)[0]).not.toMatch(/理发/);
  });
  it('提前几天点开那件，不叫他「交好了勾一下」（34i-6）；签约只有清早能用的，定之前也说照约好的签（34i-5）', () => {
    expect(memoAhead('今天交房租，交好了，点开勾一下')).not.toMatch(/勾一下/);
    expect(onlyNow('qiyue', { date: '2027-03-01' }, '只有 7–9 点能用')).toMatch(/照约好的签就行$/);
    expect(onlyNow('qiyue', { date: '2027-03-01' }, '只有 13–15 点能用')).toBe('只有 13–15 点能用');
  });
  it('出远门：没有好钟点、照常走的「平」月历上也标；头一行不又说「照方便的钟点走」又说「只有几点能用」（32i-2）', () => {
    const a = pickDefaults('chuxing', { birth: '1993-06-15', single: true } as never, '2027-01-15'), t = teaserOf('2027-01', 'chuxing', a.couple, '2027-01-15', a.zhu, Object.assign(() => -960, { zone: 'America/Los_Angeles' }), false, '2027-01-15', undefined, 'now');
    expect(t.go?.length).toBeGreaterThan(0);
    for (const d of t.go!) { expect(d.tier).toMatch(/平|吉/); expect(d.date >= '2027-01-15').toBe(true); expect(t.days?.some((x) => x.date === d.date) ?? false).toBe(false); }
    const say = (warn: string[]) => rowSay({ day: { date: '2027-01-23', tier: '平' }, tags: ['这个月能走的，不好不坏，照方便的钟点走'] }, { today: '2027-01-15', month: '2027-01', weekend: () => false, must: true } as unknown as CardOpts, warn);
    expect(say([])).toMatch(/照方便的钟点走/);
    expect(say(['只有 11–13 点能用'])).not.toMatch(/照方便的钟点走/);
  });
});
