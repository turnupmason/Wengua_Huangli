/**
 * 推算「小儿关煞」：两书各表逐格对照数据（B013-v3-guansha.json、B079-guansha.json 核定读法），几条手算例与不变式。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROWS, bzOf, guansha, judge, type Bz } from '../src/domain/guansha';

const load = (n: string) => JSON.parse(readFileSync(path.resolve('../../docs/sources/data', n), 'utf8'));
const MZ = '寅卯辰巳午未申酉戌亥子丑';
const MONTH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const SEA: Record<string, string> = { 春: '寅', 夏: '巳', 秋: '申', 冬: '亥' };
const base: Bz = { yGan: '甲', yZhi: '子', mZhi: '寅', dGan: '甲', dZhi: '子', tZhi: '子', nayin: '金', lm: 1, ld: 1 };
type Dim = 'yGan' | 'yZhi' | 'mZhi' | 'dGan' | 'nayin' | 'season' | 'month';
const bz = (dim: Dim, c: string): Bz => (dim === 'season' ? { ...base, mZhi: SEA[c] } : dim === 'month' ? { ...base, mZhi: MZ[MONTH.indexOf(c)] } : { ...base, [dim]: c });
const clean = (v: string) => v.replace(/\(\?\)|、|\(末字残\)|時/g, '');
const rule = (key: string, book: 'a' | 'q') => ROWS.find((r) => r.key === key)![book]!;
const zhisOf = (key: string, book: 'a' | 'q', b: Bz) => judge(rule(key, book), b).zhis;

describe('小儿关煞 · 《鳌头通书》对照数据', () => {
  const G = load('B013-v3-guansha.json')['關'];
  const SIMPLE: [string, string, Dim][] = [
    ['百日關（月→生時）', '百日关', 'mZhi'], ['千日關（日干→時）', '千日关', 'dGan'], ['鐵蛇關（年納音→時）', '铁蛇关', 'nayin'],
    ['短命關（年支→時）', '短命关', 'yZhi'], ['雞飛關（年干→時?）', '鸡飞关', 'yGan'], ['斷橋關（月→時）', '断桥关', 'month'],
    ['落井關（日干→時）', '落井关', 'dGan'], ['閻王取命關（季→時）', '阎王关', 'season'], ['李廣將軍箭（季→時）', '李广箭', 'season'],
    ['流霞（日干→時）', '流霞', 'dGan'], ['白虎關（納音→時）', '白虎关', 'nayin'], ['雷公打腦關（日干→時）', '雷公关', 'dGan'],
    ['天狗關（年支→時）', '天狗关', 'yZhi'], ['浴盆關（季→時）', '浴盆关', 'season'], ['湯火煞（年支→時）', '汤火煞', 'yZhi'],
    ['四季關（季→日）', '四季关', 'season'], ['急腳關（季→時）', '急脚关', 'season'], ['急腳煞（年干→時）', '急脚煞', 'yGan'], ['五鬼關（年支→時）', '五鬼关', 'yZhi'],
  ];
  it.each(SIMPLE)('%s 逐格', (jk, key, dim) => {
    for (const [k, v] of Object.entries(G[jk] as Record<string, string>)) {
      if (/note|主|解|弓|（頁/.test(k)) continue;
      const ks = dim === 'month' ? [k] : dim === 'mZhi' ? [...k.replace('月', '')] : [...k];
      for (const c of ks) expect(zhisOf(key, 'a', bz(dim, c)), `${jk} ${c}`).toBe(clean(v));
    }
  });
  it('鬼门关（三支一组按位对应）、四柱关（两月一组）、夜啼关例二', () => {
    for (const [k, v] of Object.entries(G['鬼門關（年支→時）'] as Record<string, string>)) [...k].forEach((c, i) => expect(zhisOf('鬼门关', 'a', bz('yZhi', c))).toBe(v[i]));
    const SZ: Record<string, string[]> = { 正七: ['正', '七'], 二八: ['二', '八'], 三九: ['三', '九'], 四十: ['四', '十'], 五十一: ['五', '十一'], 六十二: ['六', '十二'] };
    for (const [k, ms] of Object.entries(SZ)) for (const m of ms) expect(zhisOf('四柱关', 'a', bz('month', m))).toBe(G['四柱關（月→時）'][k]);
    for (const [k, v] of Object.entries(G['夜啼關']['例二（有驗）'] as Record<string, string>)) expect(zhisOf('夜啼关', 'a', bz('season', k))).toBe(v);
  });
  it('存疑的格子给出白话说明：短命关寅午戌、鸡飞关乙丙丁戊、急脚关冬、五鬼关未申（书页 187 看过扫描图：酉年「未」清楚，未、申两格印颠倒）', () => {
    expect(judge(rule('短命关', 'a'), bz('yZhi', '午')).doubt).toBeTruthy();
    expect(judge(rule('短命关', 'a'), bz('yZhi', '子')).doubt).toBeUndefined();
    expect(judge(rule('鸡飞关', 'a'), bz('yGan', '戊')).doubt).toBeTruthy();
    expect(judge(rule('急脚关', 'a'), bz('season', '冬')).doubt).toBeTruthy();
    for (const z of '未申') expect(judge(rule('五鬼关', 'a'), bz('yZhi', z)).doubt).toMatch(/印颠倒/);
    expect(judge(rule('五鬼关', 'a'), bz('yZhi', '酉')).doubt).toBeUndefined();
  });
  it('锁铁蛇关：戌宫起子年顺数、正月逆、初一顺、子时逆', () => {
    // 子年正月初一子时：停在戌宫 → 犯
    expect(rule('锁铁蛇关', 'a').calc!({ ...base, yZhi: '子', lm: 1, ld: 1, tZhi: '子' })).toMatchObject({ hit: true });
    // 丑年（亥）三月（逆二→酉）初五（顺四→丑）寅时（逆二→亥）：不犯
    expect(rule('锁铁蛇关', 'a').calc!({ ...base, yZhi: '丑', lm: 3, ld: 5, tZhi: '寅' }).say).toContain('亥宫');
    // 子年正月初四子时：戌顺三到丑 → 有救
    expect(rule('锁铁蛇关', 'a').calc!({ ...base, lm: 1, ld: 4, tZhi: '子' }).say).toContain('有救');
    expect(rule('锁铁蛇关', 'a').calc!({ ...base, tZhi: null }).hit).toBeNull();
  });
});

describe('小儿关煞 · 《臞仙肘后神枢》对照数据', () => {
  const Q = load('B079-guansha.json');
  it('按年、按月、按季、按纳音各表逐格', () => {
    const y = Q.guansha_by_year;
    for (const [jk, key] of [['短命关', '短命关'], ['鬼门关', '鬼门关'], ['撞命关', '撞命关']]) y.keys.forEach((z: string, i: number) => expect(zhisOf(key, 'q', bz('yZhi', z))).toBe(y[jk][i]));
    const m = Q.guansha_by_month;
    for (const [jk, key] of [['四柱关', '四柱关'], ['金锁关', '金锁关']]) m.keys.forEach((n: string, i: number) => expect(zhisOf(key, 'q', bz('month', n))).toBe(m[jk][i]));
    const s = Q.guansha_by_season;
    for (const [jk, key] of [['四季关', '四季关'], ['阎罗关', '阎王关'], ['急脚关', '急脚关']]) s.keys.forEach((n: string, i: number) => expect(zhisOf(key, 'q', bz('season', n))).toBe(s[jk][i]));
    const w = Q.guansha_by_nayin;
    for (const [jk, key] of [['铁蛇关', '铁蛇关'], ['鬼关', '鬼关'], ['白虎煞', '白虎关']]) w.keys.forEach((n: string, i: number) => expect(zhisOf(key, 'q', bz('nayin', n))).toBe(clean(w[jk][i])));
    for (const [k, v] of Object.entries(Q['百日关_by_month_group'] as Record<string, string>)) for (const n of k.match(/十二|十一|[正二三四五六七八九十]/g)!) expect(zhisOf('百日关', 'q', bz('month', n))).toBe(v);
    for (const [g, v] of Object.entries(Q['急脚煞_by_year_stem'] as Record<string, string>)) expect(zhisOf('急脚煞', 'q', bz('yGan', g))).toBe(v);
    for (const [jk, key] of [['鸡飞落井关_by_year_stem(核定)', '鸡飞关'], ['□胸关_by_year_stem(核定)', '胸关']])
      for (const [k, v] of Object.entries(Q[jk] as Record<string, string>)) if (k !== '据') for (const c of k) expect(zhisOf(key, 'q', bz('yGan', c))).toBe(v);
    // 戊年两表没刻：查不到，不算不犯
    expect(judge(rule('鸡飞关', 'q'), bz('yGan', '戊')).hit).toBeNull();
  });
});

describe('小儿关煞 · 整体', () => {
  it('两书同名的关并排：短命、鬼门、四柱、金锁、鸡飞、四季、阎王、急脚关、急脚煞、百日、铁蛇、白虎', () => {
    const both = ROWS.filter((r) => r.a && r.q).map((r) => r.key);
    expect(both).toEqual(['百日关', '铁蛇关', '短命关', '四柱关', '鸡飞关', '阎王关', '鬼门关', '白虎关', '四季关', '急脚关', '急脚煞', '金锁关']);
    expect(ROWS.filter((r) => r.a).length).toBe(24); // 26 条去掉直难关、坐栏轿日时
  });
  it('不填时刻：按时辰的关都是「不知」，按日的四季关照判', () => {
    const r = guansha(bzOf('2024-03-10'));
    expect(r.find((x) => x.key === '千日关')!.a!.hit).toBeNull();
    expect(typeof r.find((x) => x.key === '四季关')!.a!.hit).toBe('boolean');
  });
  it('八字：2024-03-10 09:30 甲辰年、丁卯月、卯月属春、巳时；纳音覆灯火', () => {
    const b = bzOf('2024-03-10', '09:30');
    expect([b.yGan + b.yZhi, b.mZhi, b.tZhi, b.nayin]).toEqual(['甲辰', '卯', '巳', '火']);
    // 甲辰年：天狗关在寅时；千日关看日干
    expect(judge(rule('天狗关', 'a'), b).zhis).toBe('寅');
  });
  it('立春当天、不填时刻：按当天算新的一年', () => {
    expect(bzOf('2024-02-04').yZhi).toBe('辰');
  });
});
