/**
 * 小六壬：《玉匣记》《鳌头通书》同一例题（三月初五辰时得小吉），及推法不变式。
 */
import { describe, expect, it } from 'vitest';
import { GONGS, lunarOf, stepsSay, xiaoliuren } from '../src/domain/xiaoliuren';

describe('小六壬', () => {
  it('书中例题：三月在速喜，初五在大安，辰时落小吉', () => {
    const x = xiaoliuren(3, 5, '辰');
    expect(x.steps.map((i) => GONGS[i].name)).toEqual(['速喜', '大安', '小吉']);
    expect(x.gong.name).toBe('小吉');
    expect(stepsSay(x).join('')).toContain('数到辰时是「小吉」');
  });
  it('正月初一子时是大安；每过六个月、六天、六个时辰回到同一宫', () => {
    expect(xiaoliuren(1, 1, '子').gong.name).toBe('大安');
    expect(xiaoliuren(7, 1, '子').gong.name).toBe('大安');
    expect(xiaoliuren(1, 7, '子').gong.name).toBe('大安');
    expect(xiaoliuren(1, 1, '午').gong.name).toBe('大安');
    expect(xiaoliuren(12, 30, '亥').gong.name).toBe(GONGS[(11 + 29 + 11) % 6].name);
  });
  it('空亡所主数两说并存；其余五宫只一说', () => {
    expect(GONGS.find((g) => g.name === '空亡')).toMatchObject({ shu: '一、五、七', shuAlt: '三、六、九' });
    expect(GONGS.filter((g) => g.shuAlt)).toHaveLength(1);
  });
  it('公历换农历：2026-04-21 是三月初五，8 点是辰时；23 点到 0 点仍算当天的子时（《鳌头通书》「半夜子时，上四刻属本日」），过了 0 点算第二天', () => {
    expect(lunarOf('2026-04-21', '08:00')).toEqual({ month: 3, leap: false, day: 5, zhi: '辰' });
    expect(xiaoliuren(3, 5, lunarOf('2026-04-21', '08:00').zhi).gong.name).toBe('小吉');
    expect(lunarOf('2026-04-21', '23:30')).toMatchObject({ day: 5, zhi: '子' });
    expect(lunarOf('2026-04-22', '00:10')).toMatchObject({ day: 6, zhi: '子' });
    expect(lunarOf('2025-07-30', '12:00')).toMatchObject({ month: 6, leap: true }); // 2025 闰六月
  });
  it('不对的输入报错；页面文字不漏占位符', () => {
    expect(() => xiaoliuren(13, 1, '子')).toThrow();
    expect(() => xiaoliuren(1, 1, '甲')).toThrow();
    for (const g of GONGS) expect(JSON.stringify(g)).not.toMatch(/undefined|NaN|null|\$|\{\}/);
  });
});
