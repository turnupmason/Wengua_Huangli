// R-YXJ-1Z0-001（1.36.0）、R-YXJ-2A0-001（1.37.0）：宜忌栏只看几部书合看
import { describe, expect, it } from 'vitest';
import { judgeAs, leafOf, zongOf } from '../server/almanac';
import { dayFacts, today } from '../server/yuxiaji';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { goodYi, leafSummary } from '../src/domain/plain';

const DAYS = ['2026-12-16', '2026-12-19', '2026-12-31', '2025-05-22', '2025-08-09', '2025-02-06', '2025-01-05', '2026-12-10', '2027-03-02', '2026-12-03'];

describe('宜忌栏只看合看', () => {
  it('每件事：宜 ⇔ 上吉、次吉（诸事不宜的日子宜栏空）；忌 ⇔ 大凶，或凶且两部以上书说忌；《玉匣记》没专篇的事也一样', () => {
    for (const d of DAYS) {
      const l = leafOf(d);
      const t = today(d);
      const f = dayFacts(d);
      const buyi = l.ji.includes('诸事不宜');
      for (const e of EVENT_LIST.filter((x) => x.id !== 'jiaqu')) {
        const r = t.all.find((x) => x.id === e.id);
        const z = zongOf(e.id, r ? { date: d, level: r.j.level } : judgeAs(e.id, d), f, undefined, undefined, undefined, 0);
        expect(l.tiers![e.id], `${d} ${e.label}`).toBe(z.tier);
        expect(l.yi.includes(e.label), `${d} 宜 ${e.label}`).toBe(!buyi && /吉/.test(z.tier));
        if (!buyi || e.id === 'qifu') expect(l.ji.includes(e.label), `${d} 忌 ${e.label}`).toBe(z.tier === '大凶' || (z.tier === '凶' && z.no.length >= 2));
      }
    }
  });
  it('2026-12-16：《玉匣记》说祈福吉、合看凶，不在宜栏；总评点出都忌的几件', () => {
    const l = leafOf('2026-12-16');
    expect(today('2026-12-16').qifu.verdict).toMatch(/吉/);
    expect(l.yi).not.toContain('祈福还愿');
    expect(leafSummary(l.huangHei, l.yi, l.ji, '今天', l.tiers).text).toMatch(/^总的来说：今天上班、平常出门照常；虽是黄道日，但没有特别宜办的大事；[^。]*这些都忌/ /* 第十轮复测 p28-1：照常的话放最前 */);
  });
  it('页面：按我家合看不是上吉、次吉的不算进宜', () => {
    expect(goodYi(['祈福还愿', '祭祀拜神', '买房置产', '安床'], { qifu: '凶', jisi: '平', maifang: '大凶', anchuang: '次吉' } as never)).toEqual(['安床']);
    expect(goodYi(['祈福还愿'])).toEqual(['祈福还愿']);
  });
});
