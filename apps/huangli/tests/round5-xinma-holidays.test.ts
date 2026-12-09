/** 第五轮 O-04（D-0022）：新加坡（人力部 2026、2027）、马来西亚（2027 联邦及跨州）假日。 */
import { describe, expect, it } from 'vitest';
import { holidayOf, isGuessYear, listedFrom } from '../src/domain/holidays';

const days = (y: number) => Array.from({ length: 366 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10)).filter((d) => d.startsWith(String(y)));
const dow = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

describe('新加坡', () => {
  it('2026 年 11 个法定假日（农历新年两天），逢星期日的补在星期一', () => {
    const hs = days(2026).filter((d) => holidayOf(d, 'sg'));
    expect(hs.filter((d) => !holidayOf(d, 'sg')!.name.endsWith('补假')).length).toBe(11);
    for (const d of ['2026-06-01', '2026-08-10', '2026-11-09']) expect([holidayOf(d, 'sg')?.name, dow(d)]).toEqual([expect.stringMatching(/补假$/), 1]);
    expect(holidayOf('2026-03-21', 'sg')?.name).toBe('开斋节'); // 星期六不补
    expect(holidayOf('2026-03-23', 'sg')).toBeNull();
  });
  it('2027 年：年初二逢星期日，2/8 补假；2028 年还没公布', () => {
    expect(holidayOf('2027-02-08', 'sg')?.name).toBe('农历新年补假');
    expect(holidayOf('2027-10-28', 'sg')?.name).toBe('屠妖节');
    // 每个逢星期日的法定假日，第二天都有补假（不在别的假日上）
    for (const y of [2026, 2027]) for (const d of days(y).filter((x) => holidayOf(x, 'sg') && dow(x) === 0)) {
      const next = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8) + 1)).toISOString().slice(0, 10);
      expect(holidayOf(next, 'sg'), d).not.toBeNull();
    }
    expect(isGuessYear(2028, 'sg')).toBe(true);
    expect(days(2028).some((d) => holidayOf(d, 'sg'))).toBe(false);
  });
});

describe('马来西亚', () => {
  it('2027 年全国性的照名标，只在部分州放的标「部分州」', () => {
    expect(holidayOf('2027-08-31', 'my')?.name).toBe('国庆日');
    expect(holidayOf('2027-09-16', 'my')?.name).toBe('马来西亚日');
    expect(holidayOf('2027-01-01', 'my')?.name).toBe('元旦，部分州');
    expect(holidayOf('2027-01-22', 'my')?.name).toBe('大宝森节，部分州');
    expect(holidayOf('2027-10-28', 'my')?.name).toBe('屠妖节，部分州');
    expect(holidayOf('2027-06-07', 'my')?.name).toBe('最高元首诞辰');
    expect(holidayOf('2027-06-08', 'my')?.name).toBe('回历元旦补假，部分州');
  });
  it('2026 年照官方 PDF 收录，2028 年还没公布', () => {
    expect(listedFrom('my')).toBe(2026);
    expect(holidayOf('2026-02-17', 'my')?.name).toBe('农历新年');
    expect(holidayOf('2026-11-08', 'my')?.name).toBe('屠妖节，部分州');
    expect(holidayOf('2026-12-24', 'my')).toBeFalsy(); // 只沙巴放，单州不收
    expect(listedFrom('sg')).toBe(2026);
    expect(isGuessYear(2026, 'my')).toBe(false);
    expect(days(2026).filter((d) => holidayOf(d, 'my')).length).toBe(24);
    expect(isGuessYear(2027, 'my')).toBe(false);
  });
});
