/**
 * 八字合婚：对照 B080 书中例（p053–p054 合婚软件例四柱与命卦）、吕才宫数年表（p042–p044，除 3 格书中误印）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { baziOf, hehun, lvcaiGong, type HehunTables } from '../src/domain/hehun';

const json = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };

describe('八字合婚（B080）', () => {
  it('书例四柱：男 1970-06-25 13:08、女 1972-11-24 13:08', () => {
    expect(baziOf({ y: 1970, m: 6, d: 25, hh: 13 })).toMatchObject({ year: '庚戌', month: '壬午', day: '丙子', time: '乙未', nayin: '钗钏金' });
    expect(baziOf({ y: 1972, m: 11, d: 24, hh: 13 })).toMatchObject({ year: '壬子', month: '辛亥', day: '己未', time: '辛未', nayin: '桑柘木' });
  });

  it('吕才宫数：书表 1925–1984 年（除 1930、1947、1967 三格误印）全合', () => {
    const printed: Record<string, string> = json('B080-hehun.json').lvcai_jiugong.year_table_printed;
    let n = 0;
    for (const [y, v] of Object.entries(printed)) {
      if (['1930', '1947', '1967'].includes(y)) continue;
      const g = lvcaiGong(Number(y));
      expect(`${g.male}-${g.female}`).toBe(v);
      n++;
    }
    expect(n).toBe(57);
  });

  it('书例命卦：男 1970 震三、女 1972 中宫', () => {
    expect(lvcaiGong(1970).male).toBe(3);
    expect(lvcaiGong(1972).female).toBe(5);
  });

  it('书例合婚各法逐项', () => {
    const r = hehun({ y: 1970, m: 6, d: 25, hh: 13 }, { y: 1972, m: 11, d: 24, hh: 13 }, tables, 2026, '2026-12-07');
    const by = (m: string) => r.items.find((i) => i.method === m)!;
    expect(by('纳音合婚').verdict).toBe('吉'); // 男金女木：吉（p038）
    expect(by('属相合婚').verdict).toBe('中'); // 戌子无合冲害刑
    expect(by('吕才九宫合婚').text).toContain('「游魂」，属于中婚'); // 3-8（女 5 寄艮）
    expect(by('不宜结婚的年份').text).toContain('男方兔年不宜结婚');
    expect(by('适合出嫁的月份').text).toContain('六月、十二月最好');
    expect(r.items.find((i) => i.method === '新娘择日要点')).toBeUndefined(); // 与「适合出嫁的月份」大利月相同，不重复列（AI 用户 u3）
    expect(r.summary).not.toMatch(/\d项/); // 不出「几项」这类内部计数（创始人 2026-12-07）
    expect(r.items.every((i) => i.verdict === '参考' || i.short)).toBe(true);
    // 婚期写成公历起止：2026 年农历六月已过，最早是农历十二月（2027 年 1–2 月）
    expect(r.hubu.text).toMatch(/缺|不缺/);
    expect(Object.values(r.hubu.male).reduce((x, y) => x + y, 0)).toBe(8);
    expect(r.plan.best[0]).toBe('2027年1月5日至2月3日（十二月）'); // 节气月：小寒到立春前一天
  });

  it('立春前出生，命年属上一年', () => {
    expect(baziOf({ y: 1984, m: 1, d: 20 }).year).toBe('癸亥');
    expect(baziOf({ y: 1984, m: 1, d: 20 }).yearSolar).toBe(1983);
  });
});
