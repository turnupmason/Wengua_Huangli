import { Lunar, LunarMonth, Solar } from 'lunar-javascript';
import { lunarOf, lunarToSolar, MON_CN, monthDays, dayCn, jieOn, termOn } from '../src/domain/lunarLite';
import { localDay, phaseMs } from '../src/domain/moon';
import { qixi } from '../src/domain/startupCalendar.json';
import { fullMoonDays } from '../src/domain/fullMoonDays';
import { searchEvents } from '../src/domain/eventSearch';
import { ldayOf } from '../src/ui/common';
import { holidayDefault } from '../src/services/holidayRegion';

it('首页望日索引与原算法在 1901–2100 年全部望日逐一一致', () => {
  const dates = Array.from({ length: 2801 }, (_, i) => localDay(phaseMs(i - 1400, 2)))
    .filter(d => d >= '1901-01-01' && d <= '2100-12-31');
  expect(Array.from(fullMoonDays, day => new Date(day * 86400000).toISOString().slice(0, 10))).toEqual(dates);
  for (const d of dates) expect(ldayOf(d, '十五')).toBe('十五（望日）');
});

it('七夕当日保留当天，过了当天找下一年，1900–2101 年与农历库一致', () => {
  expect(qixi).toHaveLength(202);
  for (const [i, md] of qixi.entries()) {
    const year = i + 1900;
    const date = Lunar.fromYmd(year, 7, 7).getSolar().toYmd();
    expect(year + '-' + md).toBe(date);
    if (year === 2026 || year === 2027) {
      const today = new Date(date + 'T12:00:00');
      expect(searchEvents('七夕', today).link?.href).toBe('#/today?d=' + date);
      today.setDate(today.getDate() + 1);
      expect(searchEvents('七夕', today).link?.href).toBe('#/today?d=' + (year + 1) + '-' + qixi[i + 1]);
    }
  }
});

it('假日地区随用户设置，明确选不标假日时也保留', () => {
  try {
    for (const value of ['cn', 'hk', 'tw', 'sg', 'my', 'us', 'ca', '']) {
      localStorage.setItem('huangli.holiday', JSON.stringify(value));
      expect(holidayDefault()).toBe(value);
    }
  } finally { localStorage.removeItem('huangli.holiday'); }
});

it('农历表（lunarLite）1901–2100 年逐日和历法库一致：月日、闰月、换回公历、分至四立清明', () => {
  const KEY = /^(立[春夏秋冬]|[春秋]分|[夏冬]至|清明)$/, JIE = /^(立[春夏秋冬]|惊蛰|清明|芒种|小暑|白露|寒露|大雪|小寒)$/, bad: string[] = [];
  for (let t = Date.parse('1901-01-01'); t <= Date.parse('2100-12-31'); t += 864e5) {
    const date = new Date(t).toISOString().slice(0, 10), [y, m, d] = date.split('-').map(Number), l = Solar.fromYmd(y, m, d).getLunar(), got = lunarOf(date), jie = l.getJieQi();
    if (got.y !== l.getYear() || got.m !== l.getMonth() || got.d !== l.getDay() || lunarToSolar(got.y, got.m, got.d) !== date || termOn(date) !== (KEY.test(jie) ? jie : '') || jieOn(date) !== (JIE.test(jie) ? jie : '')) bad.push(date);
    if (got.d === 1 && (monthDays(got.y, got.m) !== LunarMonth.fromYm(got.y, got.m)!.getDayCount() || `${got.m < 0 ? '闰' : ''}${MON_CN[Math.abs(got.m) - 1]}` !== l.getMonthInChinese())) bad.push(date);
    if (y === 2026 && dayCn(got.d) !== l.getDayInChinese()) bad.push(date);
  }
  expect(bad).toEqual([]);
});
