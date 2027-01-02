/**
 * ZHENGLI R14、R15（创始人 2026-12-06「按建议执行」）：伐木、剃头判定仍从《玉匣记》，
 * 只在提示里加注官修《星历考原》与《四民月令》的说法；判定不变（基线测试覆盖）。
 */
import { dayFacts, judge } from '../server/yuxiaji';

const days2027 = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));

describe('伐木季节加注（R14）', () => {
  it('立春后（卯月 2027-03-10）有加注，冬季（丑月 2027-01-20、子月 2027-12-20）没有', () => {
    expect(dayFacts('2027-03-10').monthZhi).toBe('卯');
    expect(judge('famu', '2027-03-10').cautions.join()).toContain('伐木最好在立冬后、立春前');
    expect(judge('famu', '2027-01-20').cautions.join()).not.toContain('立冬后');
    expect(judge('famu', '2027-12-20').cautions.join()).not.toContain('伐木最好在立冬后');
  });
  it('《四民月令》只在正月至六月说不可伐；七至九月不引；十一月说「伐竹木」（2026-12-15 改正）', () => {
    const at = (z: string) => days2027.find((d) => dayFacts(d).monthZhi === z)!;
    expect(judge('famu', at('未')).cautions.join()).toContain('《四民月令》说正月到六月伐的竹木容易生蛀');
    for (const z of ['申', '酉', '戌']) expect(judge('famu', at(z)).cautions.join()).not.toContain('四民月令');
    expect(judge('famu', '2027-12-20').cautions.join()).toContain('《四民月令》说十一月宜「伐竹木」');
    expect(judge('famu', '2027-01-20').cautions.join()).not.toContain('四民月令');
  });
  it('戌月有、亥月（立冬后）没有', () => {
    const xu = days2027.find((d) => dayFacts(d).monthZhi === '戌')!;
    const hai = days2027.find((d) => dayFacts(d).monthZhi === '亥')!;
    expect(judge('famu', xu).cautions.join()).toContain('立冬后');
    expect(judge('famu', hai).cautions.join()).not.toContain('立冬后');
  });
});

describe('剃头十五日、建日加注（R15）', () => {
  it('农历十五：仍按《玉匣记》大吉，加注官修忌十五日', () => {
    const d = days2027.find((x) => dayFacts(x).lunarDay === 15 && dayFacts(x).gan !== '丁')!;
    const j = judge('titou', d);
    expect(j.level).not.toBe('忌');
    expect(j.cautions.join()).toContain('剃头忌每月十五日');
  });
  it('建日：加注官修忌建日，判定不因建日变忌', () => {
    const d = days2027.find((x) => dayFacts(x).jianchu === '建' && dayFacts(x).lunarDay === 3 && dayFacts(x).gan !== '丁')!;
    const j = judge('titou', d);
    expect(j.cautions.join()).toContain('剃头忌建日');
    expect(j.ji.join()).not.toContain('建');
  });
});
