import { leafAnswer } from '../server/almanac';
import { todayShare } from '../src/domain/todayShare';
import { describe, expect, it } from 'vitest';
import { digestOf } from '../server/digest';

describe('每天一句（D-0038 第四节）', () => {
  const xs = digestOf('2026-12-22', 32);
  it('每天都有短题和一句话；不出现吓人的词、行话', () => {
    for (const x of xs) {
      expect(x.t.length, x.d).toBeGreaterThan(1);
      expect(x.s, x.d).not.toMatch(/大凶|凶日|逢「|这天|undefined|月破|破日/);
      expect(x.s, x.d).toMatch(/。$/);
      if (x.h) expect(x.h, x.d).toMatch(/^\d+–\d+(、\d+–\d+)* 点$/);
    }
  });
  it('没有大事可办的日子说一件做得到的平常事，后面一句大事另挑（D-0042 第三条：不再报下个吉利的日子）', () => {
    const x = xs.find((v) => v.d === '2026-12-28')!;
    expect(x.p.q).toBeUndefined();
    expect([x.t, x.s]).toEqual([x.p.t, `${x.p.s}。大事另挑日子。`]);
    const y = xs.find((v) => v.d === '2026-12-25')!;
    expect([y.t, y.p.book, y.p.q]).toEqual(['适合剪指甲', '协纪辨方书', '整手足甲']); // D-0042：洗澡不当一件事说，轮到下一件
  });
  it('今日页写「大事都不宜」的日子，忌也写大事，不只举一件小的；宜里不会同时有搬家、结婚', () => {
    const leaf = xs.filter((x) => x.ji[0] === '搬家、结婚等大事');
    expect(xs[0].ji).toEqual(['搬家、结婚等大事']); // 2026-12-22 破日
    for (const x of leaf) expect(x.yi.join(), x.d).not.toMatch(/搬家|结婚|嫁娶|开业/);
  });
  it('节日先说节俗', () => { expect(xs[0].n).toBe('冬至'); expect(xs[0].s).toMatch(/^冬至：/); });
  it('洛杉矶按当地钟点排', () => { expect(digestOf('2026-12-23', 1, () => -960)[0].d).toBe('2026-12-23'); });
  it('只给坐车、开车出远门挑的时辰，不算平常办事的钟点', () => {
    const [x] = digestOf('2027-01-12', 1);
    expect(x.h).toBe('11–13 点'); // 今日页：非办不可就挑午时；出远门的挑卯时
  });
  it('正月初四到初八：分享文字不把开业算进「大事另挑」，和今日页同一句', () => {
    let n = 0;
    for (const d of ['2027-02-13', '2028-01-29', '2030-02-09', '2032-02-14']) { const t = todayShare(leafAnswer(d)).summary; expect(t, d).not.toMatch(/开业这类/); if (/搬家、结婚这类大事/.test(t)) n++; }
    expect(n).toBe(4);
    expect(todayShare({ ...leafAnswer('2027-02-13'), lunarLabel: '正月初九' }).summary).toMatch(/结婚、开业这类/); // 别的日子照旧
  });
});
