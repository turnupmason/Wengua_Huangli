import { describe, expect, it } from 'vitest';
import { digestOf } from '../server/digest';

describe('每天一句（D-0038 第四节）', () => {
  const xs = digestOf('2026-12-22', 32);
  it('每天都有短题和一句话；不出现吓人的词、行话', () => {
    for (const x of xs) {
      expect(x.t.length, x.d).toBeGreaterThan(1);
      expect(x.s, x.d).not.toMatch(/大凶|凶日|逢「|这天|undefined|月破|破日/);
      expect(x.s, x.d).toMatch(/。$/);
      if (x.h) expect(x.h, x.d).toMatch(/^\d+–\d+(、\d+–\d+)? 点$/);
    }
  });
  it('坏日子先说照常做什么，再给下一个吉利的日子', () => {
    const x = xs.find((v) => v.d === '2026-12-28')!;
    expect(x.t).toBe('大事缓一缓');
    expect(x.s).toMatch(/^上班、平常出门照常，大事先缓一缓。下个吉利的日子是1月8日（周五），宜/);
  });
  it('今日页写「大事都不宜」的日子，忌也写大事，不只举一件小的；宜里不会同时有搬家、结婚', () => {
    const leaf = xs.filter((x) => x.ji[0] === '搬家、结婚等大事');
    expect(xs[0].ji).toEqual(['搬家、结婚等大事']); // 2026-12-22 破日
    for (const x of leaf) expect(x.yi.join(), x.d).not.toMatch(/搬家|结婚|嫁娶|开业/);
  });
  it('节日先说节俗', () => { expect(xs[0].n).toBe('冬至'); expect(xs[0].s).toMatch(/^冬至：/); });
  it('洛杉矶按当地钟点排', () => { expect(digestOf('2026-12-23', 1, () => -960)[0].d).toBe('2026-12-23'); });
});
