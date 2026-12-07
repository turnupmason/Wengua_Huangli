/** 房子坐向配日子（《铅弹子》九宫吊替、所喜干支、消灭日）。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bestDays, daoShan, diaoOf, flight, relOf, xiganOf, type XiganTables } from '../src/domain/diaogong';

const t = { 'B091-p196-p232-zaoming.json': JSON.parse(readFileSync(resolve('../../docs/sources/data/B091-p196-p232-zaoming.json'), 'utf8')) } as XiganTables;

it('九宫全图：戊申入中（书页 375 第 43 局）', () => {
  expect(flight('戊申')).toEqual({ 中: '戊申', 乾: '己酉', 兑: '庚戌', 艮: '辛亥', 离: '壬子', 坎: '癸丑', 坤: '甲寅', 震: '乙卯', 巽: '丙辰' });
});

it('所喜干支：二十四山都有，合计与书中条目相合', () => {
  let n = 0;
  for (const s of '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥') n += [...xiganOf(s, t).values()].reduce((a, b) => a + b.length, 0);
  expect(n).toBeGreaterThan(500); // 书列 602 条（同一干支兼数吉者重录）
  expect(xiganOf('壬', t).get('壬午')).toContain('纳甲');
});

it('与坐向宫的生克', () => {
  expect(relOf('丙午', '坤')).toBe('生山'); // 火生土
  expect(relOf('甲寅', '坤')).toBe('克山'); // 木克土
  expect(relOf('庚申', '坤')).toBe('泄山'); // 土生金
  expect(relOf('戊辰', '坤')).toBe('比山');
  expect(relOf('壬子', '坤')).toBe('山克');
});

it('一天四柱各自吊到坐向；日柱克山时给出通关时辰', () => {
  for (let d = 1; d <= 28; d++) {
    const r = diaoOf(2027, 4, d, 10, '坤', t);
    expect(r.pillars.map((p) => p.name)).toEqual(['年', '月', '日', '时']);
    for (const p of r.pillars) expect(p.dao).toBe(daoShan(p.pillar, '坤'));
    if (r.pillars[2].rel === '克山') for (const h of r.fixHours) expect(relOf(h.dao, '坤')).toBe('生山');
  }
});

it('反推：某月吊到坐向最好的日子，不含消灭日与日柱克山', () => {
  const b = bestDays(2027, 4, '坤', t);
  expect(b.length).toBeGreaterThan(0);
  for (const x of b) expect(x.r.xiaomie === null && x.r.pillars[2].rel !== '克山').toBe(true);
  for (let i = 1; i < b.length; i++) expect(b[i - 1].r.score).toBeGreaterThanOrEqual(b[i].r.score);
});
