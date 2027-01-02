/**
 * 1.24.0（R-YXJ-1N0-001，D-0020 追加 B-30）：剃头、剃胎头的《鳌头》一票按卷三「小兒剃頭」篇；
 * 丙丁、建破、十五加一句提醒。正反、边界例。
 */
import { basisOf, eventMonth } from '../server/almanac';
import { aoTitou, duizhaoOf } from '../server/duizhao';
import { dayFacts, judge } from '../server/yuxiaji';

const ao = (d: string, e = 'titou' as const) => duizhaoOf(d, e).books.find((b) => b.id === 'aotou')!;
const day = (mo: string, d: number) => eventMonth(mo, 'titai').days[d - 1];
const NOTE = '《鳌头通书》卷三剃头篇忌丙丁、建破、十五';

describe('B-30 《鳌头》剃头一票按卷三剃头篇', () => {
  it('2026-12-18 丙寅（满日）：逐日表没提，按剃头篇忌丙日；剃胎头由次吉变凶', () => {
    expect(dayFacts('2026-12-18').ganzhi).toBe('丙寅');
    const a = ao('2026-12-18');
    expect(a.verdict).toBe('忌');
    expect(a.hits).toEqual(['剃头篇忌丙日']);
    expect(a.note).toContain('这天逢丙日，所以算不宜');
    const d = day('2026-12', 18);
    expect(d.zonghe!.no).toContain('鳌头通书');
    expect(d.zonghe!.yes).toEqual(['玉匣记']); // 1.43.0：「人和」不再算一票，只剩一宜一忌（原来二宜一忌是平）
    expect(d.zonghe!.tier).toBe('凶');
    expect(d.cautions).toContain(NOTE);
  });
  it('丁日、建日、破日、十五（望日）都算忌，几项并见一起写', () => {
    expect(ao('2025-01-18').hits).toEqual(['剃头篇忌丁日']); // 丁亥 开
    expect(ao('2025-01-01').hits).toEqual(['剃头篇忌破日']); // 庚午 破
    expect(ao('2025-01-20').hits).toEqual(['剃头篇忌建日']); // 己丑 建
    expect(ao('2025-02-12').hits).toEqual(['剃头篇忌十五']); // 壬子 开，正月十五（十五、望日合一项）
    expect(ao('2025-02-26').hits).toEqual(['剃头篇忌建日、丙日']);
  });
  it('所列吉日、季月午日、天德月德益后续世、黄道算宜', () => {
    expect(ao('2025-01-10')).toMatchObject({ verdict: '宜', hits: ['剃头篇：己卯日是所列吉日，逢黄道'] });
    expect(ao('2025-01-25')).toMatchObject({ verdict: '宜', hits: ['剃头篇：是季月的午日'] }); // 甲午，丑月
    expect(ao('2025-03-06').hits).toEqual(['剃头篇：逢月德']);
    expect(ao('2025-08-14').hits).toEqual(['剃头篇：逢益后']);
    expect(ao('2025-01-19').hits).toEqual(['剃头篇：逢续世']);
  });
  it('边界：吉日本身是丙日的（丙子、丙戌）仍忌；逐日表说诸事不吉的，篇中说宜也从忌', () => {
    const f = dayFacts('2025-01-07'); // 丙子
    expect(f.ganzhi).toBe('丙子');
    expect(ao('2025-01-07').verdict).toBe('忌');
    const a = ao('2025-01-05'); // 甲戌 收，黄道；逐日表「诸事不吉」
    expect(a.verdict).toBe('忌');
    expect(a.note).toContain('但逐日表说这天不宜，所以算不宜');
  });
  it('篇中没说到的日子照逐日表（2025-02-03 癸卯 除：逐日表宜剃头）', () => {
    const f = dayFacts('2025-02-03');
    expect(aoTitou(f, duizhaoOf('2025-02-03').books.find((b) => b.id === 'xieji')!.jishen)).toEqual({ ji: [], yi: [] });
    expect(ao('2025-02-03')).toMatchObject({ verdict: '宜', hits: ['剃头'] });
    expect(ao('2025-02-03').note).toContain('篇中没说到这天；按它的逐日表，这天说可以'); // 第五轮 J-13
  });
  it('其他事不受影响：搬家的《鳌头》一票仍照逐日表，没有剃头篇说明', () => {
    expect(ao('2026-12-18', 'banjia' as never).note).toBeUndefined();
    expect(basisOf('2026-12-18', 'titai').duizhao!.books.find((b) => b.id === 'aotou')!.note).toContain('卷三专讲剃头');
  });
});

describe('B-30 提醒：丙丁、建破、十五才出现，理发剃头与剃胎头都有，《玉匣记》专项不变', () => {
  it('逢丙丁、建破、十五有提醒，其余日子没有', () => {
    for (const d of eventMonth('2027-03', 'titou').days) {
      const f = dayFacts(d.date);
      const hit = '丙丁'.includes(f.gan) || f.jianchu === '建' || f.jianchu === '破' || f.lunarDay === 15;
      expect(d.cautions.includes(NOTE), d.date).toBe(hit);
    }
    expect(day('2026-12', 18).cautions).toContain(NOTE);
  });
  it('专项等级不变：2026-12-18 丙寅（农历十一月初十）《玉匣记》仍按「初十」说可以', () => {
    expect(judge('titou', '2026-12-18').level).not.toBe('忌');
  });
});
