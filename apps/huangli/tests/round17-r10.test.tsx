/**
 * 第十轮独立回归（regress10，2026-12-12）后的修复。资料全部虚构。
 */
import { describe, expect, it } from 'vitest';
import { yankeFestSay } from '../src/domain/almanacShared';
import { taishenHeed } from '../src/domain/taishen';
import { jielingOf } from '../src/ui/common';

describe('B3-28：免费版宴客开席逢节日也说照常办（和会员同一句）', () => {
  it('免费（没有逐日结论）按撕页节日认', () => {
    expect(jielingOf('yanke', null, { festival: '春节', jieqi: '', lunarLabel: '正月初一' })).toBe('春节');
    expect(jielingOf('yanke', null, { festival: '元旦', jieqi: '', lunarLabel: '冬月廿四' })).toBe('元旦');
    expect(jielingOf('yanke', null, { festival: '', jieqi: '', lunarLabel: '冬月廿五' })).toBe('');
    expect(yankeFestSay('春节')).toBe('这天是春节：按节令一家人聚餐、团圆饭的，照常办，不必另挑日子');
  });
  it('会员仍取逐日结论里的那句', () => {
    expect(jielingOf('yanke', { cautions: [`${yankeFestSay('元旦')}；下面的等级是给另外择日办的人看的`] }, null)).toBe('元旦');
  });
});

describe('安灶胎神月：最吉卡不直接叫人改期', () => {
  it('月胎神在灶（含这天也在灶）：介意的才改，等级不变', () => {
    expect(taishenHeed('冬月初七', '甲午', 'anzao')).toBe('这个月胎神在灶，介意的安灶可提前或延后（老说法，只提醒，等级不变）');
  });
});
