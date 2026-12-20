import { expect, test } from 'vitest';
import { isGuessYear } from '../src/domain/holidayTables';
import { holidayOf, holidayLine } from '../src/domain/holidays';
import { peekHoliday } from '../src/services/api';

test('今日页使用已公布的假日与联邦规则时，整年逐日与完整查询一致', () => {
  for (const region of ['cn', 'hk', 'tw', 'sg', 'my', 'us', 'ca'] as const) {
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += 86400000) {
      const d = new Date(t).toISOString().slice(0, 10);
      const h = holidayOf(d, region);
      const line = peekHoliday(d, region);
      const calculate = (region === 'hk' || region === 'cn') && isGuessYear(Number(d.slice(0, 4)), region);
      expect(line, region + d).toBe(calculate ? undefined : h ? holidayLine(h, region) : '');
    }
  }
});
test('跨年未公布时保留农历推算，其他地区不用下载农历', () => {
  for (const region of ['cn', 'hk'] as const) expect(peekHoliday('2032-01-01', region)).toBeUndefined();
  for (const region of ['tw', 'sg', 'my', 'us', 'ca'] as const) {
    for (const d of ['2031-12-31', '2032-01-01', '2032-02-29', '2032-07-01']) {
      const h = holidayOf(d, region);
      expect(peekHoliday(d, region)).toBe(h ? holidayLine(h, region) : '');
    }
  }
});
