/**
 * 六壬起课对照书中例式：B045 课经集（07 稿第 4 节逐课例式、2.2 伏吟杜传全例与自任自信、八专例）。
 * 每例给「日干支、占时、月将」→ 三传（及书中标注的天将）。
 */
import { liuren, liurenInputOf } from '../src/domain/liuren';

// 课名差异（三传相同）：庚戌例书称察微、甲午例书称缀瑕，按 B045 正文计数分别为涉害（辰深 3 重、寅 0 重）、见机（深度相等、辰临孟），
// 后者 07 稿存疑第 5 条已记。乙卯日寅时书中用昼贵（子），程序默认卯至申为昼，故此例显式指定昼贵。
const cases: [string, string, string, string, string | null, string, boolean?][] = [
  // 日, 时, 将, 三传, 天将（初中末，书中所注；null 不比）, 课, 夜贵（省略按时）
  ['甲子', '卯', '子', '午卯子', '青龙朱雀天后', '元首'],
  ['丙戌', '巳', '申', '申亥寅', '六合贵人玄武', '重审'],
  ['乙亥', '辰', '酉', '寅未子', '太阴青龙贵人', '重审'],
  ['壬辰', '巳', '辰', '戌酉申', '白虎太常玄武', '知一'],
  ['丁卯', '丑', '亥', '亥酉未', '朱雀贵人太阴', '涉害'],
  ['庚子', '戌', '申', '午辰寅', '螣蛇六合青龙', '见机'],
  ['庚戌', '辰', '申', '辰申子', null, '涉害'],
  ['甲午', '辰', '午', '辰午申', '六合青龙白虎', '见机'],
  ['乙卯', '寅', '子', '亥酉未', '天后玄武白虎', '涉害', false],
  ['壬辰', '巳', '申', '戌丑辰', '青龙太常天后', '蒿矢'],
  ['壬申', '申', '亥', '巳申亥', '贵人六合天空', '弹射'],
  ['戊申', '卯', '辰', '戌酉午', '玄武太常青龙', '昴星·虎视转蓬'],
  ['丁丑', '辰', '丑', '子辰戌', '螣蛇青龙天后', '昴星·冬蛇掩目'],
  ['丙辰', '卯', '辰', '亥午午', '贵人青龙青龙', '别责'],
];

describe('六壬起课：B045 课经集例式', () => {
  for (const [day, hour, jiang, chuan, jiangs, method, night] of cases) {
    it(`${day}日${hour}时${jiang}将 → ${chuan}（${method}）`, () => {
      const p = liuren({ dayGz: day, hourZhi: hour, jiang, night });
      expect(p.chuan.map((c) => c.zhi).join('')).toBe(chuan);
      expect(p.method).toBe(method);
      if (jiangs) expect(p.chuan.map((c) => c.jiang).join('')).toBe(jiangs);
    });
  }

  it('甲子日卯时子将四课：亥/甲、申/亥、酉/子、午/酉', () => {
    const p = liuren({ dayGz: '甲子', hourZhi: '卯', jiang: '子' });
    expect(p.ke.map((k) => `${k.up}/${k.down}`)).toEqual(['亥/甲', '申/亥', '酉/子', '午/酉']);
    expect(p.ke[3].rel).toBe('克');
  });

  // 伏吟（07 稿 2.2 第 7 项「杜传全例」与自任、自信三传）
  const fuyin: [string, string][] = [
    ['壬辰', '亥辰戌'], ['壬午', '亥午子'], ['乙亥', '辰亥巳'], ['乙酉', '辰酉卯'], ['丁卯', '卯子午'], ['己卯', '卯子午'], ['辛卯', '卯子午'],
    ['壬申', '亥申寅'], ['壬戌', '亥戌未'], ['壬子', '亥子卯'], ['壬寅', '亥寅巳'], ['乙丑', '辰丑戌'], ['乙未', '辰未丑'], ['乙巳', '辰巳申'], ['乙卯', '辰卯子'],
    ['丁酉', '酉未丑'], ['己酉', '酉未丑'], ['辛酉', '酉戌未'], ['丁亥', '亥未丑'], ['己亥', '亥未丑'], ['辛亥', '亥戌未'],
    ['甲子', '寅巳申'], ['丙子', '巳申寅'], ['戊子', '巳申寅'], ['庚子', '申寅巳'],
    ['丁巳', '巳申寅'], ['辛巳', '巳申寅'], ['己巳', '巳申寅'], ['丁丑', '丑戌未'], ['辛丑', '丑戌未'], ['己丑', '丑戌未'], ['丁未', '未丑戌'], ['辛未', '未丑戌'], ['己未', '未丑戌'],
  ];
  for (const [day, chuan] of fuyin) {
    it(`伏吟 ${day} → ${chuan}`, () => {
      expect(liuren({ dayGz: day, hourZhi: '子', jiang: '子' }).chuan.map((c) => c.zhi).join('')).toBe(chuan);
    });
  }

  it('八专：甲寅干上亥 → 丑亥亥；丁未支阴卯 → 丑巳巳（段 3018）', () => {
    expect(liuren({ dayGz: '甲寅', hourZhi: '卯', jiang: '子' }).chuan.map((c) => c.zhi).join('')).toBe('丑亥亥');
    const p = liuren({ dayGz: '丁未', hourZhi: '卯', jiang: '丑' });
    expect(p.ke[3].up).toBe('卯');
    expect(p.chuan.map((c) => c.zhi).join('')).toBe('丑巳巳');
    expect(p.method).toBe('八专');
  });

  it('返吟无克（井栏）：丁丑日以亥发用，中支上、末干上', () => {
    const p = liuren({ dayGz: '丁丑', hourZhi: '子', jiang: '午' });
    expect(p.chuan.map((c) => c.zhi).join('')).toBe('亥未丑');
    expect(p.method).toBe('返吟·无依（井栏）');
  });

  it('B044 简法涉害：丁卯日丑时亥将按孟仲取', () => {
    const p = liuren({ dayGz: '丁卯', hourZhi: '丑', jiang: '亥', shehai: 'B044' });
    expect(['见机', '察微', '缀瑕']).toContain(p.method);
  });

  it('公历日期定月将：2026-12-06 10:30 在小雪后，寅将；日干支甲寅、巳时', () => {
    expect(liurenInputOf(2026, 12, 6, 10, 30)).toEqual({ dayGz: '甲寅', hourZhi: '巳', jiang: '寅', qi: '小雪' });
    expect(liurenInputOf(2026, 12, 23, 10, 0).jiang).toBe('丑');
  });
});
