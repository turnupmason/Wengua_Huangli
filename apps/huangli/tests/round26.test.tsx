/** 第二十七批：剩下的小毛病。 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardTitle, type CardOpts } from '../src/domain/pickCard';
import { isOfficeDay } from '../src/domain/holidayTables';
import { holidayOf } from '../src/domain/holidays';
import { seasonPage } from '../server/zeriMonth';
import { see, setup } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T10:10:00+08:00')); });

describe('剩下的小毛病', () => {
  it('过户：好日子都在放假的，不说「有 1 天好日子」（r09e-2）', () => {
    const o = { month: '2027-01', today: '2026-12-23', weekend: () => false, office: (d: string) => isOfficeDay(d, holidayOf(d, 'cn')) } as CardOpts;
    expect(cardTitle({ top: 1, lead: { date: '2027-01-01', tier: '次吉' } as never }, o, '过户')).toBe('2027年1月的工作日里没有过户的好日子');
    expect(cardTitle({ top: 1, lead: { date: '2027-01-04', tier: '次吉' } as never }, o, '过户')).toBe('2027年1月有 1 天好日子');
  });
  it('去提醒页看过、没开的，那一行留着，回来还找得到（r26h 改掉 N29e-4：原来藏一个月，回来以为没了）', async () => {
    const ls = (d: string) => ({ 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1996-08-12' }] }), 'huangli.askremind.v1': JSON.stringify({ see: d }) });
    expect((await see('#/today', { ls: ls('2026-12-20') })).txt).toContain('想每天早上或晚上看一眼');
    expect((await see('#/today', { ls: ls('2026-11-20') })).txt).toContain('想每天早上或晚上看一眼');
  }, 60000);
  it('「明天只看不买」一屏只说一遍；不宜出远门那天「平常出门照常」也只说一遍（31d-4）', async () => {
    const ls = { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '2003-06-18', single: true }] }) };
    vi.setSystemTime(new Date('2027-01-26T08:10:00+08:00'));
    const a = (await see('#/today', { ls, tag: 'a' })).face.join('\n');
    const slow = /明天[^\n]*花钱缓一缓：([^›\n]+?) *›/.exec(a)?.[1] ?? '';
    expect(slow, a).toBeTruthy();
    expect(a.split(slow).length - 1, slow).toBe(1); // 四格的话换过一批，照屏上那句数
    expect(a).toMatch(/明天对你[^\n]*花钱、出门缓一缓/);
    vi.setSystemTime(new Date('2026-12-26T20:10:00+08:00'));
    expect((await see('#/today', { tag: 'b' })).face.join('\n').split('平常出门照常').length - 1).toBe(1);
  }, 60000);
  it('开工页的长图叫「开工」（r33e-2）', async () => {
    expect(JSON.stringify(seasonPage('kaigong', '2026-12-23'))).toContain('&year=1&n=%E5%BC%80%E5%B7%A5');
    expect((await see('#/pick?e=kaiye&year=1&n=开工', { member: true })).txt).toContain('2027年全年一览');
  }, 60000);
});
