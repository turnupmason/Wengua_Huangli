import { expect, it } from 'vitest';
import { LunarYear, Solar } from 'lunar-javascript';
import '../src/domain/lunarCache';

it('一月来回切两个农历年，不重算整年（原来撕页慢六倍）；算出来的日子不变', () => {
  const a = LunarYear.fromYear(2026);
  LunarYear.fromYear(2027);
  expect(LunarYear.fromYear(2026)).toBe(a);
  expect(Solar.fromYmd(2027, 1, 23).getLunar().toString()).toBe('二〇二六年腊月十六');
  expect(Solar.fromYmd(2027, 2, 6).getLunar().toString()).toBe('二〇二七年正月初一');
});
