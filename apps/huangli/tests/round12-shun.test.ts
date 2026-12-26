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
  it('满 3 天先给一句，满 7 天给对照，满 14 天说准不准（L02-B、N08-1）；有一边不满 5 天的说还差几天（N08-15）', () => {
    expect(shunSays({})).toEqual([]);
    expect(shunSays(make(2, () => ({ v: 1, j: true })))).toEqual(['记了 2 天。再点 1 天就能先看一眼。']);
    expect(shunSays(make(3, (i) => ({ v: i ? 1 : 0, j: i === 1 })))).toEqual(['黄历说吉利的只有12月2日，那天你过得顺。', '记了 3 天：顺 2 天，平常 1 天。', '再记 4 天，和黄历说的对一对。']);
    expect(shunSays(make(7, (i) => ({ v: i % 2 ? 1 : 0, j: i < 3 })))).toEqual(['目前还看不出差别：黄历说吉利的 3 天，你顺了 1 天；别的日子 4 天，你顺了 2 天。', '记了 7 天：顺 3 天，平常 4 天。', '天数还少，准不准先不下结论，接着记。']);
    // 没得比的，头一句也用自己记的数说话，不是「看不出准不准」（026-1）
    expect(shunSays(make(45, () => ({ v: 1, j: false }))).slice(0, 2)).toEqual(['记了 45 天：顺 45 天。', '这些天黄历没说哪天特别好，看不出说得准不准。']);
    for (const ji of [0, 1, 3, 7, 14]) for (const n of [14, 20, 70]) {
      const t = shunSays(make(n, (i) => ({ v: i % 3 ? 1 : 0, j: i < ji }))).join('');
      if (!ji) expect(t, `${ji}/${n}`).toMatch(/看不出说得准不准/); else if (ji >= 5 && n - ji >= 5) expect(t, `${ji}/${n}`).toMatch(/准|对得上/); else expect(t, `${ji}/${n}`).toMatch(/天数还少，再记几天：.*还差 \d 天/);
    }
  });
  it('对得上、对不上、差不多都照数说', () => {
    const pick = (jv: (i: number) => 1 | 0 | -1, ov: (i: number) => 1 | 0 | -1) => shunSays(make(20, (i) => (i < 10 ? { v: jv(i), j: true } : { v: ov(i), j: false }))).join('');
    expect(pick(() => 1, () => 0)).toMatch(/^对得上，对你说得挺准。黄历说吉利的 10 天，你顺了 10 天；别的日子 10 天，你一天也没顺。/); // 首页问的是准不准，先答准不准（L01h-3）
    expect(pick(() => -1, () => 1)).toContain('和说的反过来');
    expect(pick((i) => (i % 2 ? 1 : 0), (i) => (i % 2 ? 1 : 0))).toContain('两边差不多');
  });
  it('一边不满 5 天不下结论；冲属相满 3 天才说', () => {
    const xs = shunSays(make(16, (i) => ({ v: i < 2 ? -1 : 1, j: i < 2, c: i < 3 ? '卯' : '子' })), '卯');
    expect(xs).toContain('这些天黄历没说哪天特别好，看不出说得准不准。'); // 说吉利的两天都冲他，不算说了好话（L02-H）
    expect(xs).toContain('冲你属相的 3 天里，不顺的有 2 天。');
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
