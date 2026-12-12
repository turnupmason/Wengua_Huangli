/**
 * 1.22.0（R-YXJ-1L0-001，D-0019 实施后追加确认）：剃胎头＝理发剃头、满月酒＝宴客开席，新名字、沿用旧判定；
 * 剃胎头加两句提醒；「我家」孩子的满月日＝出生那天算起第 30 天。
 */
import { basisOf, eventMonth, TITAI_NOTES } from '../server/almanac';
import { manyueDay } from '../src/services/jia';

const strip = (d: { cautions: string[] }) => ({ ...d, cautions: [] });
/** 1.23.0（B-29）起剃胎头农历初五、三十另判不宜（见 tests/rule-1230.test.ts），这里只比其余日子。 */
const not530 = (d: { lunarLabel: string }) => !/月(初五|三十)$/.test(d.lunarLabel);

describe('1.22.0 宝宝入口', () => {
  it('剃胎头与理发剃头逐日同等级、同理由，只多两句提醒、少一句十五的官修说明（第二句已含）', () => {
    for (const mo of ['2027-01', '2027-02']) {
      const a = eventMonth(mo, 'titai').days.filter(not530);
      const b = eventMonth(mo, 'titou').days.filter(not530);
      expect(a.map(strip)).toEqual(b.map(strip));
      for (const [i, d] of a.entries()) {
        // 第五轮 F-72：逢丁才带「满月逢丁」，十五才带「十五两说」
        const exp = [d.ganzhi.startsWith('丁') && TITAI_NOTES[0], d.lunarLabel.endsWith('十五') && TITAI_NOTES[1]].filter(Boolean);
        expect(d.cautions.slice(d.cautions.length - exp.length)).toEqual(exp);
        expect(d.cautions.slice(0, d.cautions.length - exp.length)).toEqual(b[i].cautions.filter((c) => !c.includes('剃头忌每月十五日')));
      }
    }
    // 2027-01-22 腊月十五：理发剃头有官修十五的说明，剃胎头不重复
    expect(eventMonth('2027-01', 'titou').days[21].cautions.some((c) => c.includes('剃头忌每月十五日'))).toBe(true);
    expect(eventMonth('2027-01', 'titai').days[21].cautions.some((c) => c.includes('剃头忌每月十五日'))).toBe(false);
  });
  it('满月酒与宴客开席逐日完全相同（含依据页、时辰）', () => {
    // fix16 B3-28：宴客逢元旦、春节等多一句「按节令一家人聚餐照常」（只提醒），满月酒没有；其余逐日相同
    const strip = <T,>(x: T): T => JSON.parse(JSON.stringify(x), (k, v) => (k === 'cautions' && Array.isArray(v) ? v.filter((c: string) => !/^这天是\S+：按节令一家人聚餐/.test(c)) : v));
    expect(strip(eventMonth('2027-02', 'manyue'))).toEqual(strip(eventMonth('2027-02', 'yanke')));
    expect(strip(basisOf('2027-02-05', 'manyue'))).toEqual(strip(basisOf('2027-02-05', 'yanke')));
  });
  it('满月日：满三十天＝生日加 29 天（跨月、闰年二月）', () => {
    expect(manyueDay('2027-01-07')).toBe('2027-02-05');
    expect(manyueDay('2028-02-01')).toBe('2028-03-01');
    expect(manyueDay('2026-12-31')).toBe('2027-01-29');
  });
});
