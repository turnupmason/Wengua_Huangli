// @vitest-environment jsdom
/** 第三十三批第 5 组第三批：闰月生的、海外生的（夏令时、换日线两边）——农历生日、哪天提醒、几点都对得上；按农历填的就按农历提醒。人都是虚构的。 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';
import { see, setup, settle, store } from './one-voice/kit';
import { nowClock } from '../src/domain/almanacShared';
import { toBeijing } from '../src/services/jia';
beforeAll(setup);
afterEach(() => { process.env.TZ = 'Asia/Shanghai'; });

const now = (at: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(at)); };
const Z = (s?: string | null) => (s ?? '').replace(/[\u2060\u200b\u00a0\s]/g, '');

describe('海外出生的，换成北京时间', () => {
  it.each([
    ['1987-08-10', '20:30', 'America/Los_Angeles', '1987-08-11 11:30'], // 夏令时，差 15 小时
    ['1987-01-10', '20:30', 'America/Los_Angeles', '1987-01-11 12:30'], // 冬令时，差 16 小时
    ['1993-01-24', '03:20', 'Pacific/Auckland', '1993-01-23 22:20'], // 换日线那头，夏令时，早 5 小时
    ['1993-07-24', '03:20', 'Pacific/Auckland', '1993-07-23 23:20'],
    ['1990-02-03', '18:00', 'Pacific/Honolulu', '1990-02-04 12:00'], // 换日线这头，过了立春
  ])('%s %s %s → %s', (d, t, z, want) => expect(toBeijing(d, t, z).join(' ')).toBe(want));
});

describe.each([
  ['洛杉矶，闰六月十六生的', 'America/Los_Angeles', '2027-07-10T09:00:00-07:00', { birth: '1987-08-10', time: '20:30', tz: 'America/Los_Angeles', bd: '农历' }, '2027-07-19', '六月十六', '闰六月的，按六月过'],
  ['奥克兰，正月初二生的', 'Pacific/Auckland', '2027-02-01T09:00:00+13:00', { birth: '1993-01-24', time: '03:20', tz: 'Pacific/Auckland', bd: '农历' }, '2027-02-07', '正月初二', ''],
  ['夏威夷，那边不拨夏令时', 'Pacific/Honolulu', '2027-03-05T09:00:00-10:00', { birth: '1990-03-14' }, '2027-03-14', '', ''],
  ['洛杉矶，生日正好是拨快钟那天', 'America/Los_Angeles', '2027-03-05T09:00:00-08:00', { birth: '1990-03-14' }, '2027-03-14', '', ''],
] as [string, string, string, object, string, string, string][])('%s', (_who, tz, at, me, date, lunar, note) => {
  it('「我的」、提醒、手机日历都是同一天，早上 8 点还是当地的 8 点', async () => {
    process.env.TZ = tz; now(at);
    const jia = { name: '我', single: true, ...me } as never;
    store({ jia });
    const [{ familyAll, familyIcs, homeDays }, { myDigest }, { myTalks }, { planned }] = await Promise.all([import('../src/services/homePlan'), import('../src/services/digest'), import('../src/services/talk'), import('../src/services/remind')]);
    const today = nowClock().day; expect(today).toBe(at.slice(0, 10));
    const h = homeDays(familyAll(today, jia), today)[0];
    expect(h.date).toBe(date); if (lunar) expect(h.lunar).toBe(lunar); if (note) expect(h.note).toBe(note);
    expect((await familyIcs(familyAll(today, jia), today))[0].date).toBe(date);
    const days = await myDigest(), xs = await planned({ daily: '08:00', birth: true }, days, await myTalks(days));
    const mine = xs.filter((x) => /生日/.test(x.title + x.body));
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.some((x) => x.at.slice(0, 10) === date), JSON.stringify(mine)).toBe(true);
    for (const x of mine) { const d = new Date(x.at); expect(`${d.getHours()}`, x.at).toBe(`${+x.at.slice(11, 13)}`); expect(d.getDate()).toBe(+x.at.slice(8, 10)); }
    const p = await see('#/wode', { member: true, tag: `r405d${date}${tz}`, jia, ls: {} });
    await settle(p.el);
    expect(Z(p.el.textContent)).toContain(`${+date.slice(5, 7)}月${+date.slice(8)}日`);
    if (note) expect(Z(p.el.textContent)).toContain(note);
  }, 60_000);
});

it('「我家」里按农历填的生日，存下就是过农历，填的地方当场写明；按公历填的不变', async () => {
  process.env.TZ = 'Asia/Shanghai'; now('2027-03-10T10:00:00+08:00');
  const p = await see('#/today?jia=1', { member: true, tag: 'r405dfill', ls: {}, act: async (c) => {
    await waitFor(() => expect(c.querySelector('.alm-jia-cal')).not.toBeNull(), { timeout: 20_000 });
    fireEvent.click([...c.querySelectorAll<HTMLButtonElement>('.alm-jia-cal button')].find((b) => b.textContent === '农历')!);
    await waitFor(() => expect(c.querySelector('.alm-jia-lunar input')).not.toBeNull(), { timeout: 20_000 });
    fireEvent.change(c.querySelector('.alm-jia-lunar input')!, { target: { value: '1987' } });
    for (const [i, v] of [[0, '-6'], [1, '16']] as const) fireEvent.change(c.querySelectorAll('.alm-jia-lunar select')[i], { target: { value: v } });
    expect(Z(c.querySelector('.alm-jia-lunar small')!.textContent)).toBe('换成公历是1987年8月10日，每年按农历提醒');
    fireEvent.click([...c.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === '保存')!);
  } });
  await settle(p.el);
  expect(JSON.parse(localStorage['huangli.jia.v2']).sets[0]).toMatchObject({ birth: '1987-08-10', bd: '农历' });
}, 60_000);
