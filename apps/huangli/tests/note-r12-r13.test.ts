/**
 * ZHENGLI R12、R13（创始人 2026-12-06「按建议加注」）：杨公忌、月忌仍按《玉匣记》作百事忌，
 * 只在详情依据里加注通书说法；判定不变（基线测试覆盖）。
 */
import { basisOf } from '../server/almanac';
import { dayFacts, judge } from '../server/yuxiaji';

const rowOf = (date: string, name: string) => basisOf(date).rows.find((r) => r.k === '百事忌' && r.v === name);

describe('杨公忌、月忌的通书加注', () => {
  it('杨公忌（2027-02-18，正月十三）：仍为百事忌，依据加注通书说法', () => {
    expect([dayFacts('2027-02-18').lunarMonth, dayFacts('2027-02-18').lunarDay]).toEqual([1, 13]);
    expect(rowOf('2027-02-18', '杨公忌日')?.q).toContain('通书（象吉、永宁、鳌头）只说杨公忌「忌入宅、分居、归火」');
    expect(judge('kaiye', '2027-02-18').ji).toContain('杨公忌日');
  });
  it('月忌（2027-02-10，正月初五）：仍为百事忌，依据加注《永宁通书》说法', () => {
    expect(dayFacts('2027-02-10').lunarDay).toBe(5);
    expect(rowOf('2027-02-10', '月忌日')?.q).toContain('《永宁通书》只说月忌「忌经商、出行」');
    expect(judge('anchuang', '2027-02-10').ji).toContain('月忌日');
  });
});
