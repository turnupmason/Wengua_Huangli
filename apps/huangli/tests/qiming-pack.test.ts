/**
 * 起名紧凑包（docs/sources/data/qiming-app.json，第三轮试用 M-08）：解开后与 11 个原始表逐字段一样；
 * 几组姓名、生日用原始表和紧凑包各算一遍，笔画、五格、三才、字五行、读音用字提示、配名单逐项一样。
 * 原始表改了而没重新生成（npx vite-node scripts/build-qiming.ts），这里就不过。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Solar } from 'lunar-javascript';
import { pinyin } from 'pinyin-pro';
import { describe, expect, it } from 'vitest';
import { WX5, baziCount, sancaiOf, shapeWx, shu81, soundWx, strokesOf, unpackQiming, wuge, yinyunHints, yongziHints, ziLib, peizi, type PoolZi } from '../src/domain/qiming';

const D = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const FILES = ['qiming-zi.json', 'qiming-wuge.json', 'B096-yinyun.json', 'B096-nannv.json', 'B096-yitizi.json', 'B095-zidian.json', 'qiming-81-baihua.json', 'qiming-peizi.json', 'B095-sancai.json', 'B093-sancai.json', 'qiming-ziyi.json'];
type T = Record<string, any>;
const orig: T = Object.fromEntries(FILES.map((f) => [f, D(f)]));
const packed: T = unpackQiming(D('qiming-app.json'));

describe('紧凑包与原始表字段一样', () => {
  it('字库：每个字的简体、繁体、康熙笔画、部首、一简多繁（含次序）', () => {
    const z = (l: T[]) => l.map((e) => ({ z: e.z, fan: e.fan, kx: e.kx, bu: e.bu, fan_all: e.fan_all }));
    expect(packed['qiming-zi.json'].chars.length).toBe(8105);
    expect(z(packed['qiming-zi.json'].chars)).toEqual(z(orig['qiming-zi.json'].chars));
  });
  it('81 数等级、读音表、男女用字、异体字、字五行、白话、配字表、三才、字义', () => {
    expect(packed['qiming-wuge.json'].shu81.表).toEqual(orig['qiming-wuge.json'].shu81.表.map((r: T) => ({ 数: r.数, B092等级: r.B092等级 })));
    for (const k of ['initial_groups', 'loud_finals', 'homophone_bad']) expect(packed['B096-yinyun.json'][k]).toEqual(orig['B096-yinyun.json'][k]);
    const nn = orig['B096-nannv.json'];
    expect(packed['B096-nannv.json']).toEqual({ male_frequency: { top50_double: nn.male_frequency.top50_double, top50_single: nn.male_frequency.top50_single }, chars: nn.chars.map((e: T) => ({ 字: e.字, 倾向: e.倾向 })) });
    expect(packed['B096-yitizi.json'].groups.flatMap((g: T) => g.异体)).toEqual(orig['B096-yitizi.json'].groups.flatMap((g: T) => g.异体));
    expect(packed['B095-zidian.json'].entries).toEqual(orig['B095-zidian.json'].entries.filter((e: T) => e.五行).map((e: T) => ({ 字: e.字, 五行: e.五行 })));
    expect(packed['qiming-81-baihua.json'].白话).toEqual(orig['qiming-81-baihua.json'].白话);
    expect(packed['qiming-peizi.json'].zi).toEqual(orig['qiming-peizi.json'].zi.map((e: T) => ({ z: e.z, wx: e.wx, wxs: e.wxs, sex: e.sex, lei: e.lei })));
    expect(packed['B095-sancai.json'].items).toEqual(orig['B095-sancai.json'].items.map((x: T) => ({ 天: x.天, 人: x.人, 地: x.地, 等级: x.等级, 要点: x.要点 })));
    for (const k of ['chenggong_tian_ren', 'jichu_ren_di']) expect(packed['B093-sancai.json'][k]).toEqual(orig['B093-sancai.json'][k].map((x: T) => ({ pair: x.pair, jx: x.jx, kw: x.kw })));
    expect(packed['qiming-ziyi.json'].ziyi).toEqual(orig['qiming-ziyi.json'].ziyi);
  });
  it('生肖宜用部件（第三轮 I-17）：两书的宜用字根照抄', () => {
    expect(packed['B095-shengxiao-full.json'].items).toEqual(D('B095-shengxiao-full.json').items.map((x: T) => ({ 生肖: x.生肖, 宜用字根: x.宜用字根 })));
    expect(packed['B094-shengxiao.json'].items).toEqual(D('B094-shengxiao.json').items.map((x: T) => ({ 生肖: x.生肖, 宜用字根_书明言: x.宜用字根_书明言 })));
  });
});

/** 照 Tools.tsx 起名的取数与计算走一遍（字五行：B095 字库 → 配字表 → 偏旁 → 声母）。 */
function outcome(t: T, xing: string, ming: string, gender: string, len: 1 | 2, date: string) {
  const lib = ziLib(t['qiming-zi.json']);
  const t81 = shu81(t['qiming-wuge.json']);
  const sc = { b095: t['B095-sancai.json'], b093: t['B093-sancai.json'] };
  const pz: T[] = t['qiming-peizi.json'].zi;
  const wx = new Map<string, string>([...pz.map((e) => [e.z, e.wx] as [string, string]), ...t['B095-zidian.json'].entries.filter((e: T) => e.五行).map((e: T) => [e.字, e.五行] as [string, string])]);
  const yitizi = new Set<string>(t['B096-yitizi.json'].groups.flatMap((g: T) => g.异体));
  const num = (s: string) => pinyin(s, { toneType: 'num', type: 'array', surname: 'head', toneSandhi: false }) as string[];
  const fu = [...xing].length;
  const chars = [...xing, ...ming];
  const ents = chars.map((c) => lib.get(c));
  const n = ents.map((e) => (e ? strokesOf(e, e.fan) : 0));
  const py = num(xing + ming);
  const w = ming && ents.every(Boolean) ? wuge(n.slice(0, fu), n.slice(fu)) : null;
  const ec = Solar.fromYmdHms(...(date.split('-').map(Number) as [number, number, number]), 12, 0, 0).getLunar().getEightChar();
  const cnt = baziCount([ec.getYear(), ec.getMonth(), ec.getDay()]);
  const que = WX5.filter((x) => cnt[x] === 0);
  const pool: PoolZi[] = pz.flatMap((e) => {
    const z = lib.get(e.z);
    if (!z || xing.includes(e.z) || (gender && e.sex && e.sex !== gender) || (gender === '男' && e.lei === '柔') || (gender === '女' && e.lei === '刚')) return [];
    return [{ z: e.z, n: strokesOf(z, z.fan), wx: e.wx ?? '', py: pinyin(e.z, { toneType: 'num' }), sex: e.sex, lei: e.lei }];
  });
  return {
    ents: ents.map((e) => e && { z: e.z, fan: e.fan, fan_all: e.fan_all, kx: e.kx, bu: e.bu, isFan: lib.isFan(e.z) }),
    n,
    w,
    sancai: w && sancaiOf(w, sc),
    ziWx: chars.map((c, i) => wx.get(c) ?? wx.get(ents[i]?.z ?? '') ?? shapeWx(ents[i]) ?? soundWx(py[i] ?? '')),
    yin: ming ? yinyunHints(xing + ming, py, fu, t['B096-yinyun.json']) : [],
    yong: ming ? yongziHints(xing, ming, gender, lib, yitizi, t['B096-nannv.json']) : [],
    baihua: w && [w.ren, w.di, w.zong].map((x) => t['qiming-81-baihua.json'].白话[String(x > 81 ? ((x - 1) % 80) + 1 : x)]),
    ziyi: [...ming].map((c) => t['qiming-ziyi.json'].ziyi[lib.get(c)?.z ?? c]),
    peizi: ents.slice(0, fu).every(Boolean) ? peizi(xing, n.slice(0, fu), py.slice(0, fu), pool, len, t81, que, t['B096-yinyun.json'], sc) : [],
  };
}

describe('同一输入，原始表与紧凑包算出的结论一样', () => {
  const CASES: [string, string, string, 1 | 2, string][] = [
    ['张', '浩然', '男', 2, '2026-03-15'],
    ['陈', '思', '女', 2, '2025-08-01'],
    ['王', '', '', 1, '2025-08-01'],
    ['欧阳', '娜娜', '', 2, '2024-02-04'],
    ['黃', '詠', '女', 2, '2026-11-30'],
    ['刘', '一诺', '', 2, '2023-12-31'],
    ['林', '', '男', 2, '2026-06-06'],
    ['王', '小龘', '', 2, '2020-01-01'],
  ];
  for (const [xing, ming, g, len, date] of CASES)
    it(`${xing}${ming}（${g || '不分'}、${len} 字、${date}）`, () => {
      const a = outcome(orig, xing, ming, g, len, date);
      const b = outcome(packed, xing, ming, g, len, date);
      expect(b).toEqual(a);
      expect(a.peizi.length).toBeGreaterThan(0);
    });
});
