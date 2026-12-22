// 「今天顺不顺」（D-0043 第三节）：问哪天、只数数照实说、坏数据不认
import { describe, expect, it } from 'vitest';
import { askDay, cleanShuns, shunSays, yearsAgo, type Shuns } from '../src/domain/shun';
import { putShun, readShuns, SHUN_KEY } from '../src/services/shun';

const make = (n: number, f: (i: number) => Shuns[string]): Shuns => Object.fromEntries(Array.from({ length: n }, (_, i) => [new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10), f(i)]));
describe('今天顺不顺', () => {
  it('下午五点以前问昨天，以后问今天，跨年跨月也对', () => {
    expect(askDay('2027-01-01', 8)).toBe('2026-12-31');
    expect(askDay('2027-01-01', 16)).toBe('2026-12-31');
    expect(askDay('2027-01-01', 17)).toBe('2027-01-01');
    expect(askDay('2027-03-01', 0)).toBe('2027-02-28');
  });
  it('不满 14 天只说还差几天', () => {
    expect(shunSays({})).toEqual([]);
    expect(shunSays(make(5, () => ({ v: 1, j: true })))).toEqual(['记了 5 天。再记 9 天，就能看黄历说的和你过的对不对得上。']);
  });
  it('对得上、对不上、差不多都照数说', () => {
    const pick = (jv: (i: number) => 1 | 0 | -1, ov: (i: number) => 1 | 0 | -1) => shunSays(make(20, (i) => (i < 10 ? { v: jv(i), j: true } : { v: ov(i), j: false }))).join('');
    expect(pick(() => 1, () => 0)).toContain('黄历说吉利的 10 天，顺的有 10 天；别的日子 10 天，顺的有 0 天。目前看，吉利的日子顺得多些。');
    expect(pick(() => -1, () => 1)).toContain('反倒是别的日子更顺');
    expect(pick((i) => (i % 2 ? 1 : 0), (i) => (i % 2 ? 1 : 0))).toContain('目前看差不多');
  });
  it('一边不满 5 天不比；冲属相满 3 天才说；不满 60 天写天数还少', () => {
    const xs = shunSays(make(16, (i) => ({ v: i < 2 ? -1 : 1, j: i < 4, c: i < 3 ? '卯' : '子' })), '卯');
    expect(xs.join('')).not.toContain('黄历说吉利');
    expect(xs).toContain('冲你属相的 3 天里，不顺的有 2 天。');
    expect(xs.at(-1)).toBe('天数还少，看着玩。');
    expect(shunSays(make(16, () => ({ v: 1, c: '卯' }))).join('')).not.toContain('冲');
  });
  it('存、改、去掉；坏的一条不认，别的留着', () => {
    localStorage.clear();
    expect(putShun('2026-12-22', { v: 1, j: true, c: '卯', n: ' 签了合同 ' })).toBe(true);
    expect(readShuns()).toEqual({ '2026-12-22': { v: 1, j: true, c: '卯', n: '签了合同' } });
    putShun('2026-12-22', null);
    expect(readShuns()).toEqual({});
    localStorage.setItem(SHUN_KEY, JSON.stringify({ '2026-12-20': { v: 9 }, bad: { v: 1 }, '2026-12-21': { v: 0, c: '猫', n: 3 } }));
    expect(readShuns()).toEqual({ '2026-12-21': { v: 0 } });
    expect(cleanShuns([1])).toEqual({});
  });
  it('去年今天写过的那一句', () => {
    expect(yearsAgo({ '2026-12-22': { v: 1, n: '搬进新家' }, '2027-12-22': { v: 1, n: '今天' } }, '2027-12-22')).toEqual({ n: 1, note: '搬进新家' });
    expect(yearsAgo({ '2026-12-22': { v: 1 } }, '2027-12-22')).toBeUndefined();
  });
});
