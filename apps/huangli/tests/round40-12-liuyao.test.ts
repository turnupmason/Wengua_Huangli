// @vitest-environment node
/** N36：六曜按日本的旧历算。朔的日期、钟点照日本国立天文台：2026、2027 年历要项（rekiyou263、rekiyou273），2028 年 1 月历要项还没出，用该台天象表（phenomena_py?year=2028）。2026-12-24 查。 */
import { describe, expect, it } from 'vitest';
import { jpLunar, liuyao, LIUYAO_HREF, shuoHour } from '../src/domain/liuyao';
import { plus } from '../src/domain/familyDays';
import { readFileSync } from 'node:fs';

/** 日本时间的朔，对应旧历几月。2 月 7 日 0:56、1 月 27 日 0:13 在北京还是前一天。 */
const NAO: [string, string, number][] = [
  ['2026-12-09', '9:52', 11], ['2027-01-08', '5:24', 12], ['2027-02-07', '0:56', 1], ['2027-03-08', '18:29', 2], ['2027-04-07', '8:51', 3], ['2027-05-06', '19:59', 4], ['2027-06-05', '4:40', 5],
  ['2027-07-04', '12:02', 6], ['2027-08-02', '19:05', 7], ['2027-09-01', '2:41', 8], ['2027-09-30', '11:36', 9], ['2027-10-29', '22:37', 10], ['2027-11-28', '12:24', 11], ['2027-12-28', '5:12', 12], ['2028-01-27', '0:13', 1],
];
const FIRST = ['', '先胜', '友引', '先负', '佛灭', '大安', '赤口']; // 《中华择吉》那张表：正七先胜、二八友引……
describe('六曜', () => {
  it.each(NAO)('%s（%s 朔）是旧历初一，曜照书里的表', (day, at, m) => {
    expect(jpLunar(day)).toEqual([m, 1]);
    expect(liuyao(day)).toBe(FIRST[((m - 1) % 6) + 1]);
    expect(jpLunar(plus(day, -1))[0]).toBe(m === 1 ? 12 : m - 1);
    const [h, mi] = at.split(':').map(Number), jst = (h + mi / 60 + 23) % 24; // 换成北京时间
    const mine = shuoHour(jst >= 23 ? plus(day, -1) : day);
    expect(Math.abs(mine - jst)).toBeLessThan(0.05);
  });
  it('一个月里一天接一天轮；2026-12-09 到 2028-01-27 没有跳日', () => {
    const LOOP = ['先胜', '友引', '先负', '佛灭', '大安', '赤口'];
    for (let d = '2026-12-09'; d < '2028-01-27'; d = plus(d, 1)) {
      const [m, x] = jpLunar(d), [m1, x1] = jpLunar(plus(d, 1));
      if (m === m1) { expect(x1, d).toBe(x + 1); expect(LOOP.indexOf(liuyao(plus(d, 1))), d).toBe((LOOP.indexOf(liuyao(d)) + 1) % 6); } else expect(x1, d).toBe(1);
    }
    expect(liuyao('2027-01-21')).toBe('先胜');
    expect(liuyao('2027-02-06')).toBe('大安'); // 我们的大年初一，日本是腊月三十
  });
  it('闰月用前一个月的数（2025 年闰六月）', () => { expect(jpLunar('2025-07-25')).toEqual([6, 1]); expect(liuyao('2025-07-25')).toBe('赤口'); });
  it('点开的那一节在书里', () => {
    const q = new URLSearchParams(LIUYAO_HREF.split('?')[1]);
    expect(readFileSync(`../../docs/dianji/${q.get('b')}.md`, 'utf8')).toContain(`### ${q.get('s')}`);
  });
});
