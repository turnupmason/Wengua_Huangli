/** 盲审第五轮 w33m-3：头一行那天的好钟点都和新人不合，预告里另给一天没这毛病的，卡上直接说。 */
import { expect, it } from 'vitest';
import { warnSay } from '../src/domain/pickCard';
import { teaserOf } from '../server/almanac';

it('龙配马 2027年1月23日：另给2月21日', () => {
  const t = teaserOf('2027-01', 'jiaqu', { groom: '辰', bride: '午' }, '2026-12-30', undefined, undefined, false, '2026-12-30', undefined, 'now') as { hourOk?: { date: string; tier: string } };
  expect(t.hourOk).toEqual({ date: '2027-02-21', tier: '次吉' });
});
it('没有另一天的，照旧只说退到几点', () => {
  const d = { date: '2027-01-23', tier: '上吉', nh: true as const, nhAt: '5–7 点' };
  expect(warnSay(d, { ev: 'jiaqu' }).join()).toBe('好钟点都和新人不太合，非用这天的退一步挑清早 5–7 点');
  expect(warnSay(d, { ev: 'jiaqu', alt: '2月21日（周日，次吉）' }).join()).toContain('，介意的看2月21日（周日，次吉）');
});
