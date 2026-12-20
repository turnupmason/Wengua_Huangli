import { describe, expect, it } from 'vitest';
import { holidayOf, needsHolidayCalendar, publishedHoliday } from '../src/domain/holidays';

describe('选日首屏的轻量假日表', () => {
  it.each(['cn', 'hk', 'tw', 'sg', 'my', 'us', 'ca'] as const)('%s 在不需要估算的日期与完整查询一致', (region) => {
    let count = 0;
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2029, 0, 1); t += 86400000) {
      const d = new Date(t);
      if (needsHolidayCalendar(d.getUTCFullYear(), d.getUTCMonth() + 1, region)) continue;
      const date = d.toISOString().slice(0, 10);
      expect(publishedHoliday(date, region), date).toEqual(holidayOf(date, region));
      count++;
    }
    expect(count).toBeGreaterThan(360);
  });
  it('公布年份交界可直接查表，借用未公布年份的日期须加载推算', () => {
    expect(needsHolidayCalendar(2027, 1, 'cn')).toBe(false);
    expect(needsHolidayCalendar(2027, 12, 'cn')).toBe(true);
    expect(needsHolidayCalendar(2028, 2, 'hk')).toBe(true);
    expect(needsHolidayCalendar(2028, 2, 'us')).toBe(false);
    expect(holidayOf('2028-01-01', 'cn')).toMatchObject({ name: '元旦', guess: true });
    expect(publishedHoliday('2028-01-01', 'cn')).toBeNull();
  });
});
