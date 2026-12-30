import { afterEach, describe, expect, it, vi } from 'vitest';
import { holidayLine, holidayShort, isGuessYear, publishedHoliday, REGIONS } from '../src/domain/holidayTables';
import { holidayDefault } from '../src/services/holidayRegion';
import * as zone from '../src/services/deviceZone';

const at = (tz: string) => { const s = vi.spyOn(zone, 'deviceTimeZone').mockReturnValue(tz); const r = holidayDefault(); s.mockRestore(); return r; };
afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

it('澳门照官方表，一年 20 天，不套香港的（第四轮 v16m-1）', () => {
  const days = (y: number) => Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10)).filter((d) => publishedHoliday(d, 'mo'));
  expect([days(2026).length, days(2027).length]).toEqual([20, 20]);
  expect(['2026-12-08', '2026-12-22', '2027-02-07', '2026-12-26', '2027-12-27'].map((d) => publishedHoliday(d, 'mo')?.name)).toEqual(['圣母无原罪瞻礼', '冬至', '农历正月初二', undefined, undefined]);
});

describe('人在国外用中文手机（N36-1、N34-4）', () => {
  it('东京标日本、伦敦标英国；没收录的地方不标，不当成中国大陆', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['zh-CN']);
    expect(['Asia/Tokyo', 'Europe/London', 'Europe/Paris', 'Australia/Sydney', 'Asia/Seoul', 'America/Sao_Paulo'].map(at)).toEqual(['jp', 'uk', '', '', '', '']);
    expect(['Asia/Shanghai', 'Asia/Urumqi', 'Asia/Hong_Kong', 'Asia/Macau', 'Asia/Taipei', 'Asia/Singapore', 'Asia/Kuala_Lumpur', 'America/New_York', 'America/Toronto', 'America/Vancouver', 'America/Edmonton', ''].map(at)).toEqual(['cn', 'cn', 'hk', 'mo', 'tw', 'sg', 'my', 'us', 'ca-on', 'ca-bc', 'ca', 'cn']);
    localStorage.setItem('huangli.holiday', '"cn"'); // 自己选过的照旧
    expect(at('Asia/Tokyo')).toBe('cn');
  });
  it('日本、英国照官方表；没公布的年份说没公布；格子里最多三个字，日本的写全名（十七轮 N36-F）', () => {
    const on = (d: string, r: 'jp' | 'uk') => publishedHoliday(d, r)?.name;
    expect([on('2027-01-11', 'jp'), on('2027-02-23', 'jp'), on('2027-03-22', 'jp'), on('2027-02-08', 'jp')]).toEqual(['成人之日', '天皇诞生日', '春分补假', undefined]);
    expect([on('2026-12-28', 'uk'), on('2027-03-26', 'uk'), on('2028-01-03', 'uk'), on('2028-01-01', 'uk')]).toEqual(['节礼日补假', '耶稣受难日', '元旦补假', undefined]);
    expect(holidayLine(publishedHoliday('2027-01-11', 'jp')!, 'jp')).toBe('成人之日，放假');
    expect([isGuessYear(2027, 'jp'), isGuessYear(2028, 'jp'), isGuessYear(2029, 'uk'), isGuessYear(2030, 'uk')]).toEqual([false, true, false, true]);
    for (const r of REGIONS) for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2029, 11, 31); t += 864e5) {
      const h = publishedHoliday(new Date(t).toISOString().slice(0, 10), r);
      if (h) expect(holidayShort(h).length, h.name).toBeLessThanOrEqual(r === 'jp' ? 5 : 3);
    }
  });
});
