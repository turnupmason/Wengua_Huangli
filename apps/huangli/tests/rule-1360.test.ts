// R-YXJ-1Z0-001（1.36.0）：祈福还愿按几部书合看进宜忌栏
import { describe, expect, it } from 'vitest';
import { leafOf } from '../server/almanac';
import { today } from '../server/yuxiaji';
import { leafSummary, yiShown } from '../src/domain/plain';

describe('1.36.0 祈福还愿按合看进宜忌', () => {
  it('宜栏有祈福 ⇔ 合看上吉、次吉；忌栏有祈福 ⇔ 大凶，或凶且《玉匣记》说凶', () => {
    for (const d of ['2026-12-16', '2026-12-19', '2026-12-31', '2025-05-22', '2025-08-09', '2025-02-06', '2025-01-05', '2026-12-10']) {
      const l = leafOf(d);
      const t = l.tiers!.qifu!;
      const buyi = l.ji.includes('诸事不宜');
      expect(l.yi.includes('祈福还愿'), d).toBe(!buyi && (t === '上吉' || t === '次吉'));
      expect(l.ji.includes('祈福还愿'), d).toBe(t === '大凶' || (t === '凶' && today(d).qifu.verdict === '凶'));
    }
  });
  it('2026-12-16：《玉匣记》说吉、合看凶，不在宜栏；总评点出都忌的几件', () => {
    const l = leafOf('2026-12-16');
    expect(today('2026-12-16').qifu.verdict).toMatch(/吉/);
    expect(l.yi).not.toContain('祈福还愿');
    expect(leafSummary(l.huangHei, l.yi, l.ji, '今天', l.tiers).text).toMatch(/^总的来说：今天虽是黄道日，但没有特别宜办的事；[^。]*这些都忌/);
  });
  it('页面：按我家合看是凶的不算进宜', () => {
    expect(yiShown(['祈福还愿', '祭祀拜神', '买房置产'], { qifu: '凶', jisi: '平', maifang: '大凶' } as never)).toEqual(['祭祀拜神']);
    expect(yiShown(['祈福还愿'])).toEqual(['祈福还愿']);
  });
});
