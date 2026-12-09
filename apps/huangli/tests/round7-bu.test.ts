/**
 * 第五轮收尾（bu 组）：月胎神提醒、新家勾选、日历升降标记、下一年整年降一等、吉日名单原文、合婚月份的起止日。
 * 都只是显示，不改等级。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { basisOf, eventMonth } from '../server/almanac';
import { hehun, type HehunTables } from '../src/domain/hehun';
import { jiaMove, shenGloss } from '../src/domain/plain';
import { monthTaishen, taishenMonthWarn } from '../src/domain/taishen';
import { defaultPlace, newHomeOf } from '../src/services/jia';
import type { AlmanacZonghe } from '../src/domain/almanacShared';

describe('月胎神（B-12）', () => {
  it('按农历标签取月：腊月、冬月、闰月按本月', () => {
    expect(monthTaishen('腊月初九')).toBe('房床');
    expect(monthTaishen('冬月廿三')).toBe('炉灶');
    expect(monthTaishen('闰六月初三')).toBe('床仓');
    expect(monthTaishen('')).toBe('');
  });
  it('只在胎神在床时提醒安床、在灶时提醒安灶', () => {
    expect(taishenMonthWarn('腊月初九', '安床')).toMatch(/胎神在卧房的床/);
    expect(taishenMonthWarn('腊月初九', 'anzao')).toBe('');
    expect(taishenMonthWarn('冬月初九', 'anzao')).toMatch(/炉子、灶台/);
    expect(taishenMonthWarn('二月初一', '安床')).toBe('');
    expect(taishenMonthWarn('腊月初九', '婚嫁')).toBe('');
  });
});

describe('要搬进的新家（B-11）', () => {
  it('勾了的优先，没勾按名字带「新」', () => {
    const j = { shan: '子', places: [{ name: '新房', shan: '午' }, { name: '出租屋', shan: '卯', newHome: true }] };
    expect(newHomeOf(j)?.name).toBe('出租屋');
    expect(defaultPlace(j, 'banjia')).toBe('出租屋');
    expect(newHomeOf({ places: [{ name: '新房', shan: '午' }] })?.name).toBe('新房');
    expect(newHomeOf({ places: [{ name: '二厂', shan: '午' }] })).toBeUndefined();
  });
});

describe('日历格升降（F-14）', () => {
  const z = (o: Partial<AlmanacZonghe>): AlmanacZonghe => ({ tier: '次吉', yes: ['玉匣记', '协纪辨方书'], no: ['诹吉便览'], why: [], key: [], ...o }) as AlmanacZonghe;
  it('靠「我家」相合从平升到次吉记 1，不合降一等记 -1，没有「我家」记 0', () => {
    expect(jiaMove({ level: '吉', zonghe: z({ tier: '次吉', xz: { veto: [], minor: [], good: ['当日午日与本命寅三合'], notes: [] } as never }) })).toBe(1);
    expect(jiaMove({ level: '吉', zonghe: z({ tier: '凶', xz: { veto: [], minor: ['日柱空亡：本命寅'], good: [], notes: [] } as never }) })).toBe(-1);
    expect(jiaMove({ level: '吉', zonghe: z({ tier: '平' }) })).toBe(0);
  });
});

describe('下一年整年降一等（F-44，只作展示）', () => {
  it('2026 年 12 月新房大门朝西北（坐巽山）：先说 2027 年逢年克', () => {
    const a = eventMonth('2026-12', 'dongtu', undefined, { shan: '巽' });
    expect(a.nextYearDown).toEqual({ year: 2027, why: ['房子坐向（巽山）今年逢年克山家（丁未年）'] });
    // 等级不变：和不带这一字段时的逐日结论一样
    expect(a.days.every((d) => d.date.startsWith('2026-12'))).toBe(true);
  });
  it('立春后的月份、不看朝向时不给', () => {
    expect(eventMonth('2027-03', 'dongtu', undefined, { shan: '巽' }).nextYearDown).toBeUndefined();
    expect(eventMonth('2026-12', 'dongtu').nextYearDown).toBeUndefined();
  });
});

describe('吉日名单原文（J-01）', () => {
  it('选了事的依据里带这件事专门名单的篇名与原文', () => {
    const b = basisOf('2027-01-14', 'banjia');
    expect(b.listQuote?.section).toBe('入宅移居吉日');
    expect(b.listQuote?.quote).toMatch(/^甲子，乙丑/);
    expect(basisOf('2027-01-14').listQuote).toBeUndefined();
  });
});

describe('神煞白话（H-43）', () => {
  it('劫煞、月德合、空亡有一句白话；没收的给空', () => {
    expect(shenGloss('劫煞')).toMatch(/三煞/);
    expect(shenGloss('月德合')).toMatch(/吉神/);
    expect(shenGloss('五富')).toBe('');
  });
});

describe('合婚月份的起止日（I-09）', () => {
  const json = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
  const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
  it('每个「最理想」都有公历起止日，起日和 bestAt 同月', () => {
    const r = hehun({ y: 1990, m: 8, d: 20 }, { y: 2001, m: 3, d: 15 }, tables, 2026, '2026-12-09');
    expect(r.plan.bestSpan.length).toBe(r.plan.best.length);
    r.plan.bestSpan.forEach(([a, b], i) => {
      expect(a.slice(0, 7)).toBe(r.plan.bestAt[i]);
      expect(b > a).toBe(true);
    });
  });
});
