/** 第二十四批（30 天验收 r35 r36 r37 N18 L01）：同一个人同一天、同一趟车，几处的话不能相反。 */
process.env.TZ = 'Asia/Shanghai';
import { describe, expect, it } from 'vitest';
import { aloneSay, duoSay } from '../src/domain/duo';
import { inHours, tripSays } from '../src/domain/drive';
import { lineOf } from '../src/services/homeLine';
import { careOf } from '../src/domain/familyDays';

const f = (ren: string, men = '照常') => ({ date: '2027-01-21', items: [{ kind: 'ren', word: ren }, { kind: 'men', word: men }, { kind: 'shi', word: '照常' }, { kind: 'qian', word: '缓一缓' }] }) as never;
describe('只记着的那位，和约人那句说的是同一格（r35d-1）', () => {
  it('见面顺、花钱缓：不说成不顺', () => {
    expect(aloneSay(f('顺'), '室友', '明天')).toBe('明天室友那边挺顺');
    expect(duoSay(f('顺'), f('顺'), '室友', '明天')).toMatch(/合适|正好|挺好/);
  });
  it('见面缓才说不算特别顺', () => { expect(aloneSay(f('缓一缓'), '室友', '今天')).toBe('今天室友那边不算特别顺'); expect(aloneSay(f('照常'), '室友', '今天')).toMatch(/平平常常/); });
});
describe('下一趟的钟点（N18-R）', () => {
  it('9 点半不在 5–7、19–21 里；在 9–11 里', () => { expect(inHours('09:30', '挑 5–7 点、19–21 点')).toBe(false); expect(inHours('09:30', '9–11 点')).toBe(true); expect(inHours('09:30', '')).toBe(false); });
  it('自己开了「带上跑长途」的，平日子、不宜的日子都不评好坏，好走的才说（N18-S，第二十九批 r03g-1 改）', () => {
    const t = (d: string) => (d === '2027-01-05' ? '平' : d === '2027-01-06' ? '次吉' : '凶');
    expect(Object.values(tripSays(['2027-01-05', '2027-01-06', '2027-01-07'], t, false)).map((s) => /合适|不错/.test(s))).toEqual([false, true, false]);
    expect(tripSays(['2027-01-05', '2027-01-07'], t, false)).toEqual({ '2027-01-05': '', '2027-01-07': '' });
  });
});
it('只剩一件，直接写是哪件（r36c-4）', () => {
  const at = (key: string, name: string, date: string) => ({ key, name, date, sang: false, hash: '#/' }) as never;
  const l = lineOf([at('a', '奶奶的农历生日', '2027-01-15'), at('b', '搬家', '2027-01-23')], '2027-01-01')!;
  expect(l.soon).toBe('搬家还有 22 天');
  expect(lineOf([at('a', '奶奶的农历生日', '2027-01-15'), at('b', '搬家', '2027-01-23'), at('c', '理发', '2027-01-24')], '2027-01-01')!.soon).toBeUndefined();
});
it('同住的不写越洋电话（37d-1）', () => {
  expect(careOf({ birth: true, near: true, title: 'Emma的生日', date: '2027-03-07' }).join()).not.toMatch(/国内/);
});
describe('不推凶日、几处同一句（r22 r27）', () => {
  it('这个月只剩凶日：不拿它当「最近能去的」（r22d-1）', async () => {
    const { nearBetter } = await import('../src/domain/pickCard');
    const d = { date: '2026-12-30', tier: '凶' } as never;
    expect(nearBetter({ month: '2026-12', top: 0, flat: 0, least: d } as never, { month: '2026-12', today: '2026-12-23', weekend: () => false } as never)).toBeUndefined();
  });
  it('晚上 8 点以后，首页不说签约还能办（r27d-2）', async () => {
    const { bigLine } = await import('../src/domain/todayLead');
    const f = { date: '2027-01-21', ji: ['月忌日'] }, t = { qiyue: '次吉', banjia: '凶', kaiye: '凶' } as never;
    expect(bigLine(f, [], t, '', { h: 12 })).toContain('还能办');
    expect(bigLine(f, [], t, '', { h: 20 })).not.toContain('还能办');
  });
});
