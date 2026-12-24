/** 分享图折行（2026-12-17 改版）：末行不剩一个字；短书名不从中间断开。 */
import { describe, expect, it } from 'vitest';
import { hang, noWidow, splitDate, wrapRows } from '../src/domain/shareImage';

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
  it('词不从中间断：「西南偏西」「不碍事」各自整块；按词排多出一行的退回逐字排', () => {
    const m = (s: string) => s.length * 10, text = '大门朝西南偏西，这个月不碍事';
    for (const w of [50, 60, 70, 90, 120, 130]) {
      const rows = wrapRows(m, text, w);
      expect(rows.join(''), `${w}`).toBe(text);
      expect(rows.filter((r) => /不$|^偏西|^南偏|^碍事|^事$/.test(r)), `${w} ${rows.join('|')}`).toEqual([]);
    }
    expect(wrapRows(m, '宜请客吃饭，见好消息', 40)).toEqual(['宜请客', '吃饭，见', '好消息']); // 「吃｜饭」「好消｜息」不拆
    expect(wrapRows(m, '请客吃饭请客吃饭请客', 30)).toEqual(['请客吃', '饭请客', '吃饭请', '客']); // 按词要 5 行，逐字 4 行：不多占一行
  });
  it('靠左的一行行首是开括号的往左挪半个字，别的不挪', () => {
    const ctx = { measureText: (s: string) => ({ width: s.length * 38 }) as TextMetrics };
    expect(hang(ctx, '（次吉）可以办')).toBe(19);
    expect(hang(ctx, '「千日」大约是三岁以前')).toBe(19);
    expect(hang(ctx, '可以办（次吉）')).toBe(0);
  });
  it('日期拆成年月与日', () => {
    expect(splitDate('2026年12月16日')).toEqual({ ym: '2026年12月', day: '16' });
  });
});
