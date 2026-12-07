import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baziCount, goodCombos, gradeOf, norm81, relWord, shapeWx, shu81, strokesOf, wuge, wxOfNum, yinyunHints, yongziHints, ziLib, type Wuge } from '../src/domain/qiming';

const D = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const wg = D('qiming-wuge.json');
const t81 = shu81(wg);
const lib = ziLib(D('qiming-zi.json'));
const yy = D('B096-yinyun.json');
const nannv = D('B096-nannv.json');
const yitizi = new Set<string>(D('B096-yitizi.json').groups.flatMap((g: { 异体: string[] }) => g.异体));

describe('起名：五格（三书合编）', () => {
  it('书中例名按书中笔画重算，与合编回验结果一致（只看单姓、复姓 × 单名、双名）', () => {
    const KEY: Record<string, keyof Wuge> = { 天格: 'tian', 人格: 'ren', 地格: 'di', 外格: 'wai', 总格: 'zong' };
    let n = 0;
    for (const e of wg.huiyan.例 as { 姓: [string, number][]; 名: [string, number][]; 统一算法?: Record<string, number> }[]) {
      if (!e.统一算法 || e.姓.length > 2 || e.名.length > 2) continue;
      const w = wuge(e.姓.map((x) => x[1]), e.名.map((x) => x[1]));
      for (const [k, v] of Object.entries(e.统一算法)) if (KEY[k]) expect(w?.[KEY[k]], JSON.stringify(e)).toBe(v);
      n++;
    }
    expect(n).toBeGreaterThan(100);
  });
  it('公式边界：单名外格 2；三字名不算', () => {
    expect(wuge([11], [9])).toEqual({ tian: 12, ren: 20, di: 10, wai: 2, zong: 20 });
    expect(wuge([8, 4], [4, 15])).toEqual({ tian: 12, ren: 8, di: 19, wai: 23, zong: 31 });
    expect(wuge([7], [8, 9, 10])).toBeNull();
  });
  it('81 数：用《五行起名详解》等级，超过 81 取余；尾数五行', () => {
    expect(t81.size).toBe(81);
    expect([...t81.values()].filter((g) => g === '吉').length).toBe(34);
    expect(norm81(82)).toBe(2);
    expect(norm81(161)).toBe(1);
    expect(gradeOf(81, t81)).toBe(t81.get(81));
    expect([1, 3, 5, 7, 9, 10].map(wxOfNum).join('')).toBe('木火土金水水');
    expect(relWord('木', '火')).toBe('木生火');
    expect(relWord('火', '木')).toBe('木生火');
    expect(relWord('金', '木')).toBe('金克木');
  });
  it('吉数组合：人格、地格、总格都是吉数', () => {
    const combos = goodCombos([11], 2, t81);
    expect(combos.length).toBeGreaterThan(10);
    for (const c of combos) {
      const w = wuge([11], c)!;
      expect([w.ren, w.di, w.zong].map((n) => gradeOf(n, t81))).toEqual(['吉', '吉', '吉']);
    }
  });
});

describe('起名：字库', () => {
  it('康熙笔画、繁体、部首五行', () => {
    expect(lib.get('张')!.kx).toBe(11);
    expect(lib.get('陈')!.kx).toBe(16);
    expect(lib.get('汇')!.fan).toBe('匯');
    expect(lib.get('張')!.z).toBe('张');
    expect(lib.isFan('張')).toBe(true);
    expect(shapeWx(lib.get('林'))).toBe('木');
    expect(shapeWx(lib.get('海'))).toBe('水');
    expect(shapeWx(lib.get('明'))).toBe('火');
    const fa = lib.get('发')!;
    expect(fa.fan_all?.length).toBeGreaterThan(1);
    expect(strokesOf(fa, '髮')).toBe(fa.fan_all!.find((x) => x.z === '髮')!.kx);
  });
});

describe('起名：读音与用字（《起名指南》书中例子）', () => {
  const has = (h: string[], s: string) => h.some((x) => x.includes(s));
  it('声调、声母、末字', () => {
    expect(has(yinyunHints('张湘江', ['zhang1', 'xiang1', 'jiang1'], 1, yy), '更拗口')).toBe(true);
    expect(yinyunHints('杨天丽', ['yang2', 'tian1', 'li4'], 1, yy).some((x) => x.includes('声调'))).toBe(false);
    expect(has(yinyunHints('东方晶', ['dong1', 'fang1', 'jing1'], 2, yy), '复姓')).toBe(true);
    expect(has(yinyunHints('东方闻樱', ['dong1', 'fang1', 'wen2', 'ying1'], 2, yy), '声调')).toBe(false);
    expect(has(yinyunHints('包宝茅', ['bao1', 'bao3', 'mao2'], 1, yy), '绕口令')).toBe(true);
    expect(has(yinyunHints('南乃兰', ['nan2', 'nai3', 'lan2'], 1, yy), 'n 和 l')).toBe(true);
    expect(has(yinyunHints('孙存春', ['sun1', 'cun2', 'chun1'], 1, yy), '翘舌')).toBe(true);
    expect(has(yinyunHints('于刚', ['yu2', 'gang1'], 1, yy), '鱼缸')).toBe(true);
    expect(has(yinyunHints('某满', ['mou3', 'man3'], 1, yy), '第三声')).toBe(true);
  });
  it('用字：表外字、繁体、异体、单名、叠名、小字头、常见名', () => {
    expect(has(yongziHints('李', '莉莉', '', lib, yitizi, nannv), '叠字')).toBe(true);
    expect(has(yongziHints('李', '小娟', '', lib, yitizi, nannv), '「小」字开头')).toBe(true);
    expect(has(yongziHints('王', '建国', '', lib, yitizi, nannv), '重名的人会很多')).toBe(true);
    expect(has(yongziHints('张', '偉', '', lib, yitizi, nannv), '繁体字')).toBe(true);
    expect(has(yongziHints('王', '明', '', lib, yitizi, nannv), '单名')).toBe(true);
    const yi = [...yitizi].find((c) => !lib.get(c));
    if (yi) expect(has(yongziHints('王', `${yi}明`, '', lib, yitizi, nannv), '异体')).toBe(true);
  });
});

describe('起名：八字五行（选填）', () => {
  it('八个字的本五行个数，不计藏干', () => {
    // 书中例（《五行起名详解》）：2008-01-03 丁亥 壬子 壬寅 丁未 → 木 1 火 2 水 4 土 1 金 0
    expect(baziCount(['丁亥', '壬子', '壬寅', '丁未'])).toEqual({ 金: 0, 木: 1, 水: 4, 火: 2, 土: 1 });
  });
});
