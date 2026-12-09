/** 第五轮试用 H（今日页）、L（视觉字号）里能用纯函数核的几处。 */
import { describe, expect, it } from 'vitest';
import { folkYear } from '../src/ui/common';
import { clashBest, weekendOf } from '../src/ui/TodayView';
import { leafSummary } from '../src/domain/plain';
import { jiesuOf } from '../server/today-extra';
import { leafOf } from '../server/almanac';

describe('第五轮 H 区', () => {
  it('H-37：立春后春节前，页头的年和民间说法不一样时说一句', () => {
    expect(folkYear({ date: '2027-02-05', lunarLabel: '腊月廿九', yearGanzhi: '丁未' })).toBe('已过立春，按节气算已是羊年；民间过了春节才算羊年。');
    expect(folkYear({ date: '2027-02-06', lunarLabel: '正月初一', yearGanzhi: '丁未' })).toBe('');
    expect(folkYear({ date: '2026-12-08', lunarLabel: '十月三十', yearGanzhi: '丙午' })).toBe('');
    // 春节早于立春（2028 年春节 1 月 26 日、立春 2 月 4 日）
    expect(folkYear({ date: '2028-01-30', lunarLabel: '正月初五', yearGanzhi: '丁未' })).toBe('还没到立春，按节气仍是羊年；民间春节起就算猴年。');
  });
  it('H-09：一下翻到周末', () => {
    expect(weekendOf('2026-12-08')).toBe('2026-12-12'); // 周二 → 周六
    expect(weekendOf('2026-12-12')).toBe('2026-12-13'); // 周六 → 周日
    expect(weekendOf('2026-12-13')).toBe('2026-12-19'); // 周日 → 下周六
  });
  it('H-45：出远门要避开的时辰和「最好」撞上时点明', () => {
    expect(clashBest('走陆路出门避开辰、巳时。', ['巳', '申'])).toContain('巳时');
    expect(clashBest('走陆路出门避开辰、巳时。', ['申'])).toBe('');
  });
  it('H-01：总评只挑常见事说，冷门的留在宜栏', () => {
    const s = leafSummary('黄道', ['学手艺', '穿耳洞', '建鸡鸭舍', '雕塑神像', '认亲结拜'], []).text;
    expect(s).toBe('总的来说：吉利的一天，宜认亲结拜、学手艺等。');
    expect(s).not.toContain('穿耳洞');
  });
  it('H-05：黄道日又诸事不宜，头一句说清', () => {
    expect(leafSummary('黄道', [], ['诸事不宜']).text).toMatch(/^总的来说：这天虽是黄道日，但诸事不宜/);
  });
  it('H-38、H-40：正月初三赤狗日、冬至拜祖先进节俗', () => {
    expect(jiesuOf('2027-02-08').map(([k]) => k)).toContain('赤狗日');
    expect(jiesuOf('2026-12-22').find(([k]) => k === '冬至')?.[1]).toContain('拜祖先');
  });
  it('H-17：按我家另算的撕页带降等原因；不按我家时没有', () => {
    expect(leafOf('2026-12-16', { gz: '庚午' }).xzWhy?.[0]).toMatch(/天克地冲/);
    expect(leafOf('2026-12-16').xzWhy).toBeUndefined();
  });
});
