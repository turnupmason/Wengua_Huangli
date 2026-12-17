/** 分享图折行（2026-12-17 改版）：末行不剩一个字；短书名不从中间断开。 */
import { describe, expect, it } from 'vitest';
import { noWidow, splitDate, wrapRows } from '../src/domain/shareImage';

describe('分享图折行', () => {
  it('末行只剩一个字时从上一行挪一个字下来', () => {
    expect(noWidow(['出行远行、搬家入宅', '等'])).toEqual(['出行远行、搬家入', '宅等']);
    expect(noWidow(['搬家入宅、开业，', '等'])).toEqual(['搬家入宅、开', '业，等']);
    expect(noWidow(['一行'])).toEqual(['一行']);
    expect(noWidow(['甲乙丙', '丁戊'])).toEqual(['甲乙丙', '丁戊']);
  });
  it('《玉匣记》不拆成「《玉匣」「记》」', () => {
    const rows = wrapRows((s) => s.length * 10, '3 部说可以，只有《玉匣记》说不宜', 110);
    expect(rows.some((r) => r.includes('《玉匣记》')), rows.join('|')).toBe(true);
  });
  it('日期拆成年月与日', () => {
    expect(splitDate('2026年12月16日')).toEqual({ ym: '2026年12月', day: '16' });
  });
});
