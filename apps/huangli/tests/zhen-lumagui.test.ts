/**
 * 1.35.0 本命真禄、真马、真贵人到山向（创始人 2026-12-15「真贵、真马给我弄好，没依据就去查」）。
 * 取法《协纪》卷三十四「本命飞遁真禄、真贵、真马，以太岁入中宫遁到山向」；对照《铅弹子》卷七书页 418 定局（贵人取「岁」一说）。
 */
import { describe, expect, it } from 'vitest';
import { xiangzhuOf, zhenDao, zhenLuMaGui } from '../server/xiangzhu';
import { dayFacts } from '../server/yuxiaji';
import { plainXz } from '../src/domain/plain';
import { RULESET } from '../src/domain/almanacShared';

// 1.36.0 只改祈福还愿进宜忌栏（R-YXJ-1Z0-001），真禄马贵人不变
it('规则集版本 1.35.0 起', () => expect(RULESET.version.localeCompare('1.35.0', undefined, { numeric: true })).toBeGreaterThanOrEqual(0));

// 《铅弹子》书页 418 表（真禄；阳贵、阴贵取岁；马按生年三合两栏）
const BOOK: Record<string, [string, string, string, string]> = {
  甲子: ['丙寅', '丙寅', '辛未', '丁丑'], 甲午: ['丙寅', '壬申', '辛未', '丁丑'],
  己酉: ['庚午', '乙亥', '丙子', '壬申'], 己卯: ['庚午', '己巳', '丙子', '壬申'],
  乙丑: ['己卯', '丁亥', '甲申', '戊子'], 乙未: ['己卯', '辛巳', '甲申', '戊子'],
  庚辰: ['甲申', '戊寅', '己丑', '癸未'], 庚戌: ['甲申', '甲申', '己丑', '癸未'],
  丙申: ['癸巳', '庚寅', '丁酉', '己亥'], 丙寅: ['癸巳', '丙申', '丁酉', '己亥'],
  辛巳: ['丁酉', '己亥', '庚寅', '甲午'], 辛亥: ['丁酉', '癸巳', '庚寅', '甲午'],
  丁酉: ['丙午', '辛亥', '辛亥', '己酉'], 丁卯: ['丙午', '乙巳', '辛亥', '己酉'],
  壬子: ['辛亥', '壬寅', '癸卯', '乙巳'], 壬午: ['辛亥', '戊申', '癸卯', '乙巳'],
  戊辰: ['丁巳', '甲寅', '乙丑', '己未'], 戊戌: ['丁巳', '庚申', '乙丑', '己未'],
  癸丑: ['甲子', '癸亥', '丁巳', '乙卯'], 癸未: ['甲子', '丁巳', '丁巳', '乙卯'],
};

describe('本命真禄马贵人', () => {
  it('十干各两种生年，与《铅弹子》定局逐格相同', () => {
    for (const [gz, [lu, ma, g1, g2]] of Object.entries(BOOK)) {
      const t = zhenLuMaGui(gz);
      expect(t.find(([n]) => n === '真禄')![1], gz).toBe(lu);
      expect(t.find(([n]) => n === '真马')![1], gz).toBe(ma);
      expect(t.filter(([n]) => n === '真贵人').map(([, x]) => x).sort(), gz).toEqual([g1, g2].sort());
    }
  });
  it('《协纪》例：甲子生人，乙丑年太岁入中，丙寅到乾（禄马）、辛未到坤、丁丑到艮', () => {
    // 按六十甲子数步、除以九：乙丑入中，丙寅一步（乾）、辛未六步（坤）、丁丑十二步（12÷9 余 3，艮）
    const f = dayFacts('2045-06-15');
    expect(f.yearGanzhi).toBe('乙丑');
    expect(zhenDao('乾', f, '甲子')).toContain('今年（乙丑入中）丙寅到坐乾山（真禄、真马）');
    expect(zhenDao('坤', f, '甲子')).toContain('今年（乙丑入中）辛未到坐坤山（真贵人）');
    expect(zhenDao('艮', f, '甲子')).toContain('今年（乙丑入中）丁丑到坐艮山（真贵人）');
    expect(zhenDao('巽', f, '甲子')).toContain('今年（乙丑入中）丙寅到向首乾（真禄、真马）');
  });
  it('竖造填了生年才看；只算一次，等级不变；白话说清哪几样、今年还是这个月、坐向哪边', () => {
    const d = '2045-06-15', f = dayFacts(d);
    const a = xiangzhuOf(d, 'xiuzao', f, { shan: '乾', gz: '甲子' });
    const b = xiangzhuOf(d, 'xiuzao', f, { shan: '乾' });
    const n = a.notes.filter((t) => t.startsWith('真禄马贵人到山向：'));
    expect(n).toHaveLength(1);
    expect(b.notes.some((t) => t.startsWith('真禄马贵人'))).toBe(false);
    expect([...a.veto, ...a.minor].some((t) => /真禄|真马|真贵/.test(t))).toBe(false);
    expect(xiangzhuOf(d, 'anzang', f, { shan: '乾', gz: '甲子', wang: '甲子' }).notes.some((t) => t.startsWith('真禄马贵人'))).toBe(false);
    expect(plainXz(n[0])).toMatch(/^当家人出生年的「真禄」「真马」.*今年.*飞到房子坐的那一方/);
    expect(plainXz(n[0])).not.toMatch(/协纪|入中|乙丑/);
  });
});
