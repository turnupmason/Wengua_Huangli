import { describe, expect, it } from 'vitest';
import { manyueDay } from '../src/services/jia';
import { lunarManyue } from '../src/domain/lunarManyue';
import { dayHour } from '../src/ui/PickView';

describe('第三轮裁决建议里可直接改的几条', () => {
  it('B-26 农历满一个月：下个月同一天，闰月接着下一月', () => {
    expect(lunarManyue('2026-11-20')).toBe('2026-12-20'); // 十月十二 → 冬月十二
    expect(lunarManyue('2023-03-22')).toBe('2023-04-20'); // 闰二月初一 → 三月初一
    expect(manyueDay('2026-11-20')).toBe('2026-12-19');
  });
  it('C-02 白天按 7–21 点：卯时不算白天', () => {
    expect(dayHour([{ zhi: '卯', verdict: '大吉' }, { zhi: '戌', verdict: '吉' }])?.zhi).toBe('戌');
  });
});
