import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SANCAI_RANK, baziCount, buHow, clash, nameVerdict, soundWx, goodCombos, gradeOf, norm81, peizi, sancaiOf, relWord, shapeWx, shu81, strokesOf, wuge, wugeB094, wxOfNum, yinyunHints, yongziHints, ziLib, type Wuge } from '../src/domain/qiming';
import { plainXz } from '../src/domain/plain';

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
  it('公式边界：单名外格 2；复姓三字名不算', () => {
    expect(wuge([11], [9])).toEqual({ tian: 12, ren: 20, di: 10, wai: 2, zong: 20 });
    expect(wuge([8, 4], [4, 15])).toEqual({ tian: 12, ren: 8, di: 19, wai: 23, zong: 31 });
    expect(wuge([7, 8], [8, 9, 10])).toBeNull();
  });
  it('单姓三字名：默认前两字当姓（《五行起名详解》）；《宝宝起名实用宝典》程清晨原另算，与书中格数一致', () => {
    expect(wuge([12], [12, 11, 10])).toEqual({ tian: 24, ren: 23, di: 21, wai: 22, zong: 45 });
    expect(wugeB094([12], [12, 11, 10])).toMatchObject({ tian: 13, ren: 24, di: 21, zong: 45 });
    expect(wugeB094([12], [12, 11])).toBeNull();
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
    expect(has(yinyunHints('张湘江', ['zhang1', 'xiang1', 'jiang1'], 1, yy), '韵母又相近')).toBe(true); // 推算 C2：不再说「更拗口」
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
    expect(has(yongziHints('林', '狗蛋', '', lib, yitizi, nannv), '像玩笑或小名')).toBe(true); // 第十轮 p23-5
    expect(has(yongziHints('林', '子涵', '', lib, yitizi, nannv), '用得很多')).toBe(true);
    expect(has(yongziHints('李', '小娟', '', lib, yitizi, nannv), '「小」字开头')).toBe(true);
    expect(has(yongziHints('王', '建国', '', lib, yitizi, nannv), '重名的人会很多')).toBe(true);
    expect(has(yongziHints('张', '偉', '', lib, yitizi, nannv), '本字库对应的规范简化字「伟」')).toBe(true);
    expect(has(yongziHints('王', '明', '', lib, yitizi, nannv), '单名')).toBe(true);
    expect(yongziHints('王', '𠮷', '', lib, yitizi, nannv).join()).toContain('未在本字库中查到');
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

describe('起名：自动配字', () => {
  const pool = (D('qiming-peizi.json').zi as { z: string; wx: string | null; sex: string | null }[])
    .filter((e) => e.sex !== '女')
    .flatMap((e) => {
      const z = lib.get(e.z);
      return z ? [{ z: e.z, n: strokesOf(z, z.fan), wx: e.wx ?? '', py: '' }] : [];
    });
  // 测试里没有 pinyin-pro 的整句注音：用字库读音换成数字调
  const TONE: Record<string, [string, number]> = {};
  for (const [v, t] of [['āēīōūǖ', 1], ['áéíóúǘ', 2], ['ǎěǐǒǔǚ', 3], ['àèìòùǜ', 4]] as const) [...v].forEach((c, i) => (TONE[c] = ['aeiouü'[i], t]));
  const num = (py: string) => {
    let t = 5;
    const s = [...py].map((c) => (TONE[c] ? ((t = TONE[c][1]), TONE[c][0]) : c)).join('');
    return s + t;
  };
  for (const p of pool) p.py = num(lib.get(p.z)!.py![0]);
  it('配出的名字：人格、地格、总格都吉；读音没有提示；同一个字最多两次；补五行的排前', () => {
    const zhang = lib.get('张')!;
    const r = peizi('张', [strokesOf(zhang, zhang.fan)], [num(zhang.py![0])], pool, 2, t81, ['金', '水'], yy);
    expect(r.length).toBeGreaterThan(12); // 第三轮试用去掉一批老气字后，男孩可用的字少了（宁可少给）
    const cnt = new Map<string, number>();
    for (const p of r) {
      for (const k of ['ren', 'di', 'zong'] as const) expect(gradeOf(p.w[k], t81)).toBe('吉');
      expect(yinyunHints('张' + p.ming, [num(zhang.py![0]), ...[...p.ming].map((c) => num(lib.get(c)!.py![0]))], 1, yy)).toEqual([]);
      for (const c of p.ming) cnt.set(c, (cnt.get(c) ?? 0) + 1);
    }
    expect(Math.max(...cnt.values())).toBeLessThanOrEqual(2);
    const fills = r.filter((p) => !p.ming.includes('凡')) /* 第十一轮 r40-11：「凡：平凡」排最后 */.map((p) => ['金', '水'].filter((q) => p.wx.includes(q)).length * 10 + p.fill.length); // 第十轮 p23-3：靠字补的先排，同样多的再看连笔画格一共补几样
    expect(fills).toEqual([...fills].sort((a, b) => b - a));
  });
  it('第十轮 p23-3 p23-10：过多的那样五行排在后面；想要的字每个名里都有', () => {
    const zhang = lib.get('张')!;
    const go = (pick: { duo?: string[]; want?: string }) => peizi('张', [strokesOf(zhang, zhang.fan)], [num(zhang.py![0])], pool, 2, t81, [], yy, undefined, 30, false, pick);
    const n = (r: ReturnType<typeof go>, x: string) => r.filter((p) => p.wx.includes(x)).length;
    const duo = go({})[0].wx[0];
    expect(n(go({ duo: [duo] }), duo)).toBeLessThan(n(go({}), duo));
    const c = go({})[3].ming[0];
    const w = go({ want: c });
    expect(w.length).toBeGreaterThan(2);
    expect(w.every((p) => p.ming.includes(c))).toBe(true);
  });
});

describe('起名：配字字表与字义', () => {
  const zi = D('qiming-peizi.json').zi as { z: string; sex: string | null; lei: string | null }[];
  const ziyi = D('qiming-ziyi.json').ziyi as Record<string, string>;
  it('每个候选字都有一句不超过 12 字的字义；试用里的怪字已去掉', () => {
    for (const e of zi) expect([...(ziyi[e.z] ?? '')].length, e.z).toBeGreaterThan(0);
    expect(Object.values(ziyi).every((y) => [...y].length <= 12)).toBe(true);
    expect(zi.map((e) => e.z).filter((z) => '豹徐高根严耕剑敦慎季商望'.includes(z))).toEqual([]);
  });
  it('刚柔相冲、两个阳刚、男名字配女名字的不配在一起', () => {
    const P = (z: string, sex: string | null, lei: string | null) => ({ z, n: 1, wx: '', py: '', sex, lei });
    expect(clash(P('强', '男', '刚'), P('婷', '女', '柔'))).toBe(true);
    expect(clash(P('刚', null, '刚'), P('威', null, '刚'))).toBe(true);
    expect(clash(P('诗', '女', null), P('鸣', '男', null))).toBe(true);
    expect(clash(P('雅', '女', '柔'), P('婷', '女', '柔'))).toBe(false);
    expect(clash(P('俊', '男', null), P('宁', null, null))).toBe(false);
  });
});

describe('「我家」配合的白话', () => {
  it('不出事主、本命、天克地冲', () => {
    expect(plainXz('事主庚午命与日柱甲子天克地冲')).toBe('这天和丈夫的出生年正面相冲（天干相克、地支相冲），古书说最要避开');
    expect(plainXz('事主庚午命与日柱甲子天克地冲', true)).toContain('这天和你的出生年');
    expect(plainXz('日支子冲女主人本命午')).toBe('这天和妻子的生肖（属马）相冲');
    expect(plainXz('房子坐向（子山）今年逢岁破（午年冲子）')).toBe('房子坐的那一方（大门背后）今年逢岁破（背后正冲着今年的太岁）');
    expect(plainXz('辰时与房子坐向六合')).toBe('和房子朝向相合');
  });
});

it('恢复为规范字的异体（淼、喆）不提示淘汰', () => {
  expect(yitizi.has('喆') || yitizi.has('淼')).toBe(true);
  expect(yongziHints('张', '淼喆', '', lib, yitizi, nannv).join('')).not.toContain('淘汰');
});

describe('起名：三才（D6）', () => {
  const sc = { b095: D('B095-sancai.json'), b093: D('B093-sancai.json') };
  it('125 组都判得出等级；书中缺的火金金、火水水用《姓名判断术批判》补', () => {
    const W = ['木', '火', '土', '金', '水'];
    const num: Record<string, number> = { 木: 1, 火: 3, 土: 5, 金: 7, 水: 9 };
    let b93 = 0;
    for (const a of W) for (const b of W) for (const c of W) {
      const r = sancaiOf({ tian: num[a], ren: num[b], di: num[c], wai: 2, zong: 1 }, sc);
      expect(SANCAI_RANK[r.grade], a + b + c).toBeTypeOf('number');
      if (r.src.includes('姓名判断术批判')) b93++;
    }
    expect(b93).toBe(2);
  });
});

describe('起名：第三轮试用', () => {
  it('偏旁定不了的字按声母定五行：诺 n→火、知 zh→金、大 d→火、一 y→金（《五行起名详解》声母表）', () => {
    expect([soundWx('nuo4'), soundWx('zhi1'), soundWx('da4'), soundWx('yi1'), soundWx('ai4')]).toEqual(['火', '金', '火', '金', null]);
    const b092 = D('B092-zi-wuxing.json').shengmu_wuxing as Record<string, string>;
    for (const [i, w] of Object.entries(b092)) expect(soundWx(`${i}a1`), i).toBe(w);
  });
  it('补五行写明靠字还是靠格：陈俊光三字都属火，木靠总格补', () => {
    expect(buHow(['木'], [{ z: '俊', wx: '火' }, { z: '光', wx: '火' }], { tian: 17, ren: 25, di: 15, wai: 7, zong: 31 })).toEqual(['木靠总格 31 补']);
    expect(buHow(['木'], [{ z: '林', wx: '木' }], { tian: 17, ren: 24, di: 9, wai: 2, zong: 24 })).toEqual(['木靠「林」字补']);
  });
  it('陈思：ch 翘舌、s 平舌，不说「发音部位相同」，只说混用', () => {
    const h = yinyunHints('陈思', ['chen2', 'si1'], 1, yy);
    expect(h.join('')).not.toContain('发音部位相同');
    expect(h.join('')).toContain('翘舌音（zh ch sh）和平舌音（z c s）混在一起');
    expect(yinyunHints('陈晨', ['chen2', 'chen2'], 1, yy).join('')).toContain('都以 ch 开头');
  });
  it('繁体「詠」是「咏」的繁体，不说成已淘汰的异体字（香港常用）', () => {
    const h = yongziHints('鄭', '詠仁', '', lib, yitizi, nannv).join('');
    expect(h).not.toContain('已淘汰的异体字');
    expect(h).toContain('繁体字');
  });
  it('名字总评只串各节结果', () => {
    // 第四轮 I-58：先给一句结论，再串各节
    expect(nameVerdict({ grades: ['吉', '吉', '吉'], sancai: '吉', yin: 0, yong: 0, que: ['木'], bu: ['木'] })).toBe('整体不错：人格、地格、总格都是吉数，三才吉，读音顺口，用字没问题，出生时间里缺的木补上了。笔画算法只作参考，名字好不好，主要还在意思、读音和字形。');
    expect(nameVerdict({ grades: ['凶', '吉', '凶'], yin: 1, yong: 0, que: [], bu: [] })).toMatch(/^笔画上有书里说不吉的地方：人格、地格、总格里有 2 个凶数，读音有要留意的地方/);
    expect(nameVerdict({ grades: ['吉', '吉', '吉'], yin: 1, yong: 0, que: [], bu: [] })).toMatch(/^大体不错，有一两处可以再斟酌：/);
  });
  it('配名候选去掉老气字，每个字都有五行和字义；常见名字用字也有字义', () => {
    const pz = D('qiming-peizi.json').zi as { z: string; wx: string }[];
    const ziyi = D('qiming-ziyi.json').ziyi as Record<string, string>;
    expect(pz.filter((e) => '雁义祥荣忠宏育云春虹裕耀仁娅燕蕴美丰信光音'.includes(e.z))).toEqual([]);
    expect(pz.filter((e) => !e.wx || !ziyi[e.z]).map((e) => e.z)).toEqual([]);
    for (const c of '怡知夏诺一大') expect(ziyi[c], c).toBeTruthy();
  });
  it('三才断语不出「克妻子」这类吓人的话', () => {
    const sc = { b095: D('B095-sancai.json'), b093: D('B093-sancai.json') };
    const W = [1, 3, 5, 7, 9];
    for (const a of W) for (const b of W) for (const c of W) expect(sancaiOf({ tian: a, ren: b, di: c, wai: 2, zong: 1 }, sc).say).not.toMatch(/克妻|克夫|刑偶|伤子/);
  });
});

it('笔画：不作部首的氵等也还原（酒 11、匯 14、初 9），「成」按旧字形（城 10）；艹、辶不作部首时不还原（燁 16）', () => {
  const kx = (c: string) => lib.get(c)!.kx;
  expect([kx('酒'), kx('汇'), kx('初'), kx('城'), kx('烨'), kx('河')]).toEqual([11, 14, 9, 10, 16, 9]);
});
