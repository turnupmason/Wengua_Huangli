/** @vitest-environment jsdom
 * 会员：名单里标「12月最好」「最吉」的那天，结论卡上一定看得到（不折在「为什么」里），两处不会各说各的。 */
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import type { EventId } from '../src/domain/almanacShared';
import { rowSay, withStar, type CardOpts, type CardRow } from '../src/domain/pickCard';
import { PickView } from '../src/ui/PickView';

const NOW = new Date('2026-11-30T02:00:00Z');
const JIA = JSON.stringify({ birth: '1985-06-12', shan: '卯' }), TWO = JSON.stringify({ birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子', partners: [{ name: '甲', birth: '1990-02-03' }] });
const plain = (e: Element | null) => (e?.textContent ?? '').replace(/[\s\u200b\u2060]/g, '');
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); localStorage.clear(); });

const open = (event: EventId, month: string, jia: string, member = true) => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(NOW);
  localStorage.setItem('huangli.holiday', ''); if (jia) localStorage.setItem('huangli.jia.v1', jia);
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://test');
    const res = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(res.body), { status: res.status });
  });
  return render(<PickView initial={{ event, month, date: null, bride: '', groom: '' }} entitlement={member ? 'member' : 'free'} onRetryEntitlement={() => {}} onRoute={() => {}} />).container;
};
const rowsOf = (c: Element) => [...c.querySelectorAll('.pick-sum > .pick-sum-row')].map(plain);

const EVENTS: EventId[] = ['banjia', 'zhuangxiu', 'dongtu', 'kaiye', 'qiyue', 'anchuang', 'titou', 'shangren', 'chuxing', 'dinghun'];
const MONTHS = ['2026-12', '2027-02', '2027-05', '2027-12'];
it.each(EVENTS.flatMap((e) => MONTHS.map((m) => [e, m] as const)))('%s %s：名单标「最好」的那天在结论卡上', async (e, m) => {
  const bad: string[] = [];
  for (const jia of ['', JIA, TWO]) {
    const c = open(e, m, jia);
    await waitFor(() => { expect(c.querySelector('.pick-sum-row')).not.toBeNull(); expect(plain(c)).not.toMatch(/正在(为|找这个月|往后找)/); }, { timeout: 30000 });
    const star = [...c.querySelectorAll('.alm-list li')].filter((li) => /最好|最吉/.test(plain(li.querySelector('.seal.is-best')))).map((li) => `${Number(m.slice(5))}月${Number(li.querySelector('.d b')!.textContent)}日`), rows = rowsOf(c);
    if (rows.length > 3) bad.push(`${rows.length} 行`);
    if (star.length && !rows.some((r) => star.some((d) => r.includes(d)))) bad.push(`${jia ? jia.length : '没填'}：名单 ${star}，卡上 ${rows.join(' / ')}`);
    if (process.env.SHOW && star.length) console.log(e, m, jia.length, '名单', star.join(), '\n   ' + rows.join('\n   '));
    cleanup(); localStorage.clear();
  }
  expect(bad).toEqual([]);
}, 90000);

it('搬家 2027-12（新房朝西）：第二行就是 31 日（1.43.0 前是 16 日），写为什么更好；头一行说逢月忌', async () => {
  const c = open('banjia', '2027-12', JIA);
  await waitFor(() => expect(plain(c)).toContain('12月最好：'), { timeout: 30000 });
  const rows = rowsOf(c);
  expect(rows).toHaveLength(3);
  expect(rows[0]).toMatch(/12月2日.*最早的好日子.*逢月忌（每月初五、十四、廿三），介意的看下面/);
  expect(rows[1]).toMatch(/^12月最好：2027年12月31日（周五）次吉好在丈夫出生年的「贵人」（主有人相助），还有\d+天/);
  expect(rows[2]).toContain('12月19日');
}, 60000);
it('免费的不多给：没有「12月最好：」那行，最多两行', async () => {
  const c = open('banjia', '2027-12', JIA, false);
  await waitFor(() => expect(c.querySelectorAll('.pick-sum-row').length).toBeGreaterThan(1), { timeout: 30000 });
  expect(rowsOf(c)).toHaveLength(2); expect(plain(c)).not.toContain('12月最好：');
}, 60000);
it('最好那天正是周末那行：并成一行，两个名头', () => {
  const day = (d: string) => ({ date: d, tier: '次吉' }), o: CardOpts = { month: '2027-12', today: '2026-11-30', weekend: () => true };
  const rows: CardRow[] = [{ day: day('2027-12-02'), tags: ['12月最早的好日子'] }, { day: day('2027-12-19'), tags: ['12月最早的周末好日子', '12月最好的一天'] }];
  const got = withStar(rows, [{ day: day('2027-12-19'), why: '好在和你的生肖三合' }], '12月最好', '逢月忌');
  expect(got.map((r) => r.day.date)).toEqual(['2027-12-02', '2027-12-19']);
  expect([got[1].pre, rowSay(got[1], o)]).toEqual(['12月最好：', expect.stringMatching(/^好在和你的生肖三合，也是12月最早的周末好日子，还有/)]);
  expect(withStar(rows, [{ day: day('2027-12-02'), why: '' }], '12月最好')).toBe(rows);
});
// iPhone 看图 F中7：「先标 1 天，其余要会员」「点哪天都能看」「别的点开看」三句三个意思
it('免费能看什么、会员多什么，一页只说一句；这个月就一天的不提会员', async () => {
  const seen = new Set<string>();
  for (const e of ['titou', 'banjia', 'kaiye', 'qiyue', 'chuxing'] as const) for (const m of ['2026-12', '2027-03']) {
    const c = open(e, m, '', false);
    await waitFor(() => { expect(c.querySelector('.pick-sum-row')).not.toBeNull(); expect(plain(c)).not.toMatch(/正在(为|找这个月|往后找)/); }, { timeout: 30000 });
    const t = plain(c), say = plain(c.querySelector('.alm-calnote'));
    expect(t, `${e} ${m}`).not.toMatch(/其余要会员|别的点开看/); expect(t.match(/点哪天都能看/g)?.length ?? 0).toBeLessThanOrEqual(1);
    if (/还有1天好日子|有1天好日子/.test(t)) { expect(say).toMatch(/^(?:点哪天都能看「[^」]+」行不行。)?$/) /* 签约问「哪天签」的那行占着这儿，不说 */; seen.add('一天'); }
    if (say.includes('会员')) { expect(say).toMatch(/^点哪天都能看「[^」]+」行不行；(月历(先标\d+天|上还没标)，会员一次标全，还有理由|会员还有理由和十二个时辰)。$/); seen.add('会员'); }
    cleanup(); localStorage.clear();
  }
  expect([...seen]).toContain('会员');
}, 90000);
