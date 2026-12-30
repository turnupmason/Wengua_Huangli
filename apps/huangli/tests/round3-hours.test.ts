/**
 * 第三轮试用 C-11、C-17、F-18：时辰注语写明犯了什么、因果顺；化解写明化解了什么；理由第一行说人话。
 * 只验展示文字，等级不改。
 */
import { describe, expect, it } from 'vitest';
import { shichenOf } from '../server/shichen';
import { plainBooks, plainLead, xzFixWhat } from '../src/domain/plain';

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

describe('C-11 贵登天门又犯大忌的注语', () => {
  it('写明实际犯的几样，不套「时破、五不遇或冲月建」；结尾的等级就是时辰的等级', () => {
    let seen = 0;
    for (let i = 0; i < 90; i++) {
      const d = addDays('2026-12-01', i);
      for (const [ev, zhu] of [[undefined, undefined], ['banjia', undefined], ['banjia', { gz: '乙丑', nv: '戊辰', shan: '子' }]] as const) {
        for (const h of shichenOf(d, ev, zhu).hours) {
          const n = h.notes.find((x) => x.startsWith('两说：贵人登天门'));
          if (!n) continue;
          seen++;
          expect(n).not.toMatch(/或冲月建|定次吉/);
          if (!h.bad.some((x) => x.startsWith('时破'))) expect(n, `${d} ${h.zhi}`).not.toContain('时破');
          if (!h.bad.some((x) => x.startsWith('五不遇'))) expect(n, `${d} ${h.zhi}`).not.toContain('五不遇');
          if (h.bad.some((x) => x.startsWith('时冲太岁'))) expect(n, `${d} ${h.zhi}`).toContain('冲太岁');
          const last = /(?:降为|算)(大吉|吉|次吉|平|凶|大凶)[^吉凶平]*$/.exec(n);
          expect(last?.[1], `${d} ${h.zhi} ${n}`).toBe(h.verdict);
        }
      }
    }
    expect(seen).toBeGreaterThan(20);
  });
  it('2026-12-16 搬家子时：犯的是冲太岁', () => {
    const h = shichenOf('2026-12-16', 'banjia').hours[0];
    expect(h.notes.find((x) => x.startsWith('两说'))).toBe('两说：贵人登天门，《协纪》说神藏煞没、本是大吉；但这个时辰又犯冲太岁，诸书说凶，所以降为凶（大事时冲太岁最多算凶）'); // 1.38.0 追加 b：贵人登天门抵不过大事冲太岁
  });
});

describe('C-17 化解写明化解了什么', () => {
  it('五种化解各对应这天的一种不利；不是化解的给 null', () => {
    expect(xzFixWhat('合解冲：日支冲本命，丑时与本命六合')).toBe('冲家里人生肖');
    expect(xzFixWhat('合解冲：当日冲房子坐向（子山），丑时与坐向六合')).toBe('冲房子朝向');
    expect(xzFixWhat('通关：日干庚克本命甲，壬时属水，化克为生')).toBe('和出生年相克');
    expect(xzFixWhat('通关：日柱吊到子山（坎宫水）的是……')).toBe('五行克房子朝向');
    expect(xzFixWhat('化泄：日柱吊到子山的……')).toBe('五行耗泄房子朝向');
    expect(xzFixWhat('丑时与本命六合')).toBeNull();
    expect(xzFixWhat('丑时与本命六合（但这天天克地冲，时辰化解不了）')).toBeNull();
  });
});

describe('F-18 理由第一行说人话', () => {
  const z = (y: number, n: number) => ({ yes: Array(y).fill('x'), no: Array(n).fill('y') });
  it('先说能不能办，再说有没有书反对；不出书名', () => {
    expect(plainLead(z(3, 1), '次吉')).toBe('可以办，也有书不太赞成'); // 2026-12-17：不报部数
    expect(plainLead(z(4, 2), '上吉')).toBe('可以办，很好，也有书不太赞成');
    expect(plainLead(z(5, 0), '上吉')).toBe('可以办，很好，说到的 5 部古书都说可以'); // 第六轮回归 E-15：全站一种说法 // 第四轮 F-86：写上几部
    expect(plainLead(z(1, 5), '大凶')).toBe('很不宜办，说不宜的书更多');
    expect(plainLead(z(0, 4), '凶')).toBe('不宜办，说到的古书都说不宜');
  });
  it('书都赞成却被降等的，不说成「都赞成」了事', () => {
    expect(plainBooks(z(3, 0), '平')).toBe('古书都说可以，但另有不利');
    expect(plainBooks(z(4, 1), '凶')).toBe('多数古书说可以，但另有不利');
  });
});
