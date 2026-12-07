/**
 * 奇门起局：qimen_pan.py 的 35 项例题自检逐条移植；1 080 盘与 B046-qimen-1080ju.json 全量比对；
 * 置闰对照 B046 卷一「置闰法」康熙五十六至五十八年例（zhirun_check.js 输出）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JIAZI, GAN } from '../src/domain/ganzhi';
import { RING, dipan, find, pan, qimenGe, qimenJu, segments } from '../src/domain/qimen';

const H = (gz: string) => JIAZI.indexOf(gz);
const STAR: Record<number, string> = { 1: '蓬', 2: '芮', 3: '冲', 4: '辅', 5: '禽', 6: '心', 7: '柱', 8: '任', 9: '英' };
const DOOR: Record<number, string> = { 1: '休', 2: '死', 3: '伤', 4: '杜', 6: '开', 7: '惊', 8: '生', 9: '景' };

describe('奇门转盘：B046/B047 例题', () => {
  const checks: [string, () => boolean][] = [
    ['阳一局丙寅 甲加丙在艮=龙返首', () => { const p = pan(true, 1, H('丙寅')); return p.fuAt === 8 && p.tian[8][1] === '戊' && p.di[8] === '丙'; }],
    ['阳三局丁卯 丙加戊于震=鸟跌穴', () => find(pan(true, 3, H('丁卯')), '丙', '戊').join() === '3'],
    ['阳二局壬申 天乙伏宫', () => { const p = pan(true, 2, H('壬申')); return p.fuAt === 6 && find(p, '庚', '戊').join() === '2'; }],
    ['阳九局庚午 天乙飞宫', () => { const p = pan(true, 9, H('庚午')); return p.fuAt === 2 && p.di[2] === '庚'; }],
    ['阴四局丙寅 大格', () => { const p = pan(false, 4, H('丙寅')); return find(p, '庚', '癸').join() === '8' && p.tian[8][0].startsWith('芮'); }],
    ['阳三局丙寅 刑格', () => find(pan(true, 3, H('丙寅')), '庚', '己').join() === '4'],
    ['阳五局癸酉 岁格', () => { const p = pan(true, 5, H('癸酉')); return find(p, '庚', '辛').join() === '8' && p.tian[8][0] === '柱'; }],
    ['阳八局丁卯 月格', () => { const p = pan(true, 8, H('丁卯')); return p.fuAt === 2 && find(p, '庚', '己').join() === '9'; }],
    ['阴五局丙寅 日格', () => { const p = pan(false, 5, H('丙寅')); return find(p, '庚', '己').join() === '4' && p.tian[7][0].startsWith('芮'); }],
    ['阳二局己丑 时格', () => { const p = pan(true, 2, H('己丑')); return p.zhifu === '辅' && p.fuAt === 3 && p.tian[3][1] === '庚'; }],
    ['阳四局戊子 腾蛇夭矫', () => { const p = pan(true, 4, H('戊子')); return find(p, '癸', '丁').join() === '1' && p.tian[1][0] === '英'; }],
    ['阴三局壬申 朱雀投江', () => { const p = pan(false, 3, H('壬申')); return find(p, '丁', '癸').join() === '7' && p.fuAt === 8; }],
    ['阴二局己亥 青龙逃走', () => { const p = pan(false, 2, H('己亥')); return find(p, '乙', '辛').join() === '8' && p.fuAt === 1; }],
    ['阴二局壬申 白虎猖狂', () => { const p = pan(false, 2, H('壬申')); return find(p, '辛', '乙').join() === '3' && p.tian[3][0] === '任'; }],
    ['阳一局癸酉 鸟跌穴、休门临坎', () => { const p = pan(true, 1, H('癸酉')); return find(p, '丙', '戊').join() === '1' && p.men[1] === '休'; }],
    ['阳四局乙未 龙逃走', () => find(pan(true, 4, H('乙未')), '乙', '辛').join() === '7'],
    ['阳二局辛巳 虎猖狂', () => find(pan(true, 2, H('辛巳')), '辛', '乙').join() === '1'],
    ['阴九局癸酉 英加巽、景使在离、开门乙临乾', () => { const p = pan(false, 9, H('癸酉')); return p.fuAt === 4 && p.men[9] === '景' && p.men[6] === '开' && p.tian[6][1] === '乙'; }],
    ['阳一局丁卯 休门到巽（B046 门方演卦）', () => pan(true, 1, H('丁卯')).men[4] === '休'],
    ['阳一局辛巳 值使到离（B046 符使演卦）', () => { const p = pan(true, 1, H('辛巳')); return p.zhishi === '死' && p.men[9] === '死'; }],
    ['阳二局戊寅 值符加二宫、伤门加七宫临腾蛇（B046 卷十）', () => { const p = pan(true, 2, H('戊寅')); return p.fuAt === 2 && p.men[7] === '伤' && p.shen[7] === '蛇'; }],
    ['同上 书言丁加癸，按转盘实为庚加癸（存疑）', () => { const p = pan(true, 2, H('戊寅')); return find(p, '庚', '癸').join() === '7' && find(p, '丁', '癸').length === 0; }],
    ['阴三局丙寅（阴遁寄艮）汉阴居士歌', () => { const p = pan(false, 3, H('丙寅'), 8); return p.fuAt === 8 && p.men[1] === '伤' && p.men[7] === '休' && p.shen[7] === '合' && p.tian[7][1].includes('丁'); }],
    ['同上若寄坤则冲到坤', () => pan(false, 3, H('丙寅')).fuAt === 2],
  ];
  for (const [name, f] of checks) it(name, () => expect(f()).toBe(true));

  it('星伏另有之时全因中五寄坤', () => {
    const starFu = new Set(['戊辰', '己卯', '庚寅', '辛丑', '壬子', '癸亥'].map(H));
    const XUN_YI = '戊己庚辛壬癸';
    for (const y of [true, false])
      for (let j = 1; j <= 9; j++)
        for (let h = 0; h < 60; h++) {
          const p = pan(y, j, h);
          if (RING.every((q) => p.tian[q][0][0] === STAR[q]) && !starFu.has(h) && h % 10) {
            const d = dipan(y, j);
            const w: Record<string, number> = {};
            for (const [q, g] of Object.entries(d)) w[g] = Number(q);
            expect(new Set([w[XUN_YI[(h - (h % 10)) / 10]], w[GAN[h % 10]]])).toEqual(new Set([2, 5]));
          }
        }
  });
  it('六癸时门伏', () => {
    for (const y of [true, false]) for (let j = 1; j <= 9; j++) for (let h = 9; h < 60; h += 10) for (const q of RING) expect(pan(y, j, h).men[q]).toBe(DOOR[q]);
  });
  it('禽符多一庚时门伏', () => {
    for (const [yang, ju, gz] of [[true, 1, '庚戌'], [true, 2, '庚子'], [true, 3, '庚寅'], [true, 4, '庚辰'], [true, 5, '庚午'], [true, 9, '庚申'], [false, 9, '庚戌'], [false, 1, '庚申']] as const) {
      const p = pan(yang, ju, H(gz), yang ? 2 : 8);
      expect(p.zhifu).toBe('禽');
      for (const q of RING) expect(p.men[q]).toBe(DOOR[q]);
    }
  });
  it('玉女守门六时', () => {
    for (const y of [true, false])
      for (let j = 1; j <= 9; j++)
        for (const gz of ['庚午', '己卯', '戊子', '丁酉', '丙午', '乙卯']) {
          const d = dipan(y, j);
          const dingAt = Number(Object.entries(d).find(([, g]) => g === '丁')![0]);
          expect(pan(y, j, H(gz)).shiAt).toBe(dingAt === 5 ? 2 : dingAt);
        }
  });

  it('1 080 盘与 B046-qimen-1080ju.json 逐宫一致', () => {
    const data = JSON.parse(readFileSync(resolve('../../docs/sources/data/B046-qimen-1080ju.json'), 'utf8'));
    let n = 0;
    for (const yang of [true, false])
      for (let ju = 1; ju <= 9; ju++) {
        const ju0 = data['局'][(yang ? '阳' : '阴') + ju];
        for (let h = 0; h < 60; h++) {
          const p = pan(yang, ju, h);
          const row = ju0['时'][JIAZI[h]];
          expect(p.zhifu).toBe(row['值符']);
          expect(p.zhishi).toBe(row['值使']);
          for (let q = 1; q <= 9; q++) expect(`${p.di[q]}/${q !== 5 ? p.tian[q].join('') : '-'}/${p.men[q] ?? '-'}/${p.shen[q] ?? '-'}`).toBe(row['宫'][String(q)]);
          n++;
        }
      }
    expect(n).toBe(1080);
  });
});

describe('奇门局数：超神接气置闰（B046 卷一置闰法）', () => {
  const at = (s: string) => segments(1700, 1720).find((x) => x.start === s)!;
  it('1718-06-14 甲子：不作夏至，作芒种闰奇', () => expect(at('1718-06-14')).toMatchObject({ jieqi: '芒种', run: true }));
  it('1718-06-29 己卯：始为夏至上局（接 7 日）', () => expect(at('1718-06-29')).toMatchObject({ jieqi: '夏至', diff: -7 }));
  it('1717-06-19 甲子：夏至符头，超 3 日', () => expect(at('1717-06-19')).toMatchObject({ jieqi: '夏至', diff: 3 }));
  it('1719-08-08 甲子：立秋正授，阴二局', () => expect(at('1719-08-08')).toMatchObject({ jieqi: '立秋', diff: 0 }));
  it('1700–1724 闰奇日期与 zhirun_check.js 一致', () => {
    expect(segments(1700, 1724).filter((x) => x.run).map((x) => x.start)).toEqual(['1701-06-13', '1704-06-12', '1706-12-14', '1709-12-13', '1712-12-12', '1715-12-12', '1718-06-14', '1721-06-13', '1724-06-12']);
  });
  it('自 1700 与自 1900 起推，1990–2040 各元一致', () => {
    const pick = (from: number) => segments(from, 2040).filter((x) => x.start >= '1990').map((x) => `${x.start}${x.jieqi}${x.run}`);
    expect(pick(1900)).toEqual(pick(1700));
  });
  it('2026-12-06 10:30：时干支己巳，日甲寅', () => {
    const j = qimenJu(2026, 12, 6, 10);
    expect(j.dayGz).toBe('甲寅');
    expect(j.hourGz).toBe('己巳');
    expect(j.yang).toBe(false);
    expect(j.ju).toBeGreaterThanOrEqual(1);
  });
  it('23 时属次日子时', () => expect(qimenJu(2026, 12, 6, 23).hourGz).toBe('丙子'));
  it('格局：阳一局丙寅见青龙返首', () => {
    expect(qimenGe(pan(true, 1, H('丙寅')), '甲子', '丙寅').map((g) => g.name)).toContain('青龙返首');
  });
});
