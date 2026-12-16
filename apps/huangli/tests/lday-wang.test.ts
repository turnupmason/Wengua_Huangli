/**
 * 撕页小字：望日按天文月圆那天（2026-12-15，D-0028 Q49 口径）；十五不是月圆就只写「十五」。
 */
import { describe, expect, it } from 'vitest';
import { Solar } from 'lunar-javascript';
import { ldayOf } from '../src/ui/common';
import { phaseOn } from '../src/domain/moon';

const lab = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return `${Solar.fromYmd(y, m, dd).getLunar().getMonthInChinese()}月${Solar.fromYmd(y, m, dd).getLunar().getDayInChinese()}`; };
describe('撕页初一、十五、望日', () => {
  it('2025–2028 每个月圆日都标「望日」；十五不月圆只写「十五」', () => {
    let wang = 0, fifteen = 0;
    for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
      const d = new Date(t).toISOString().slice(0, 10);
      const s = ldayOf(d, lab(d));
      if (phaseOn(d) === 2) { wang++; expect(s).toMatch(/望日/); } else expect(s).not.toMatch(/望/);
      if (/十五$/.test(lab(d))) { fifteen++; expect(s.startsWith('十五')).toBe(true); }
    }
    expect(wang).toBe(49);
    expect(fifteen).toBeGreaterThan(40);
  });
});
