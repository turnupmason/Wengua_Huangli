/**
 * 推算「修房动土方位」：年神、月家飞宫按《协纪辨方书》推法算；这里核书中例子、卷八立成表，并与卷十四至十九年表六十年逐项对照。
 * 年表印误（各年 print_notes 已记）照推法；丙申巡山罗睺一格 2026-12-24 核图（印「亥」）后也记进了 print_notes（见 docs/sources/tools/xiufang.md）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import XiufangTool from '../src/ui/dianji/tools/XiufangTool';
import { JIAZI } from '../src/domain/ganzhi';
import { CHUYOU, chuyouOf, nianShen, sanyuanZibai, xiufang, yearGz, yueShen, wuhu } from '../src/domain/xiufang';

const data = (n: string) => JSON.parse(readFileSync(path.resolve('../../docs/sources/data', `${n}.json`), 'utf8'));
const NB = data('B007-nianbiao');
const J8 = data('B007-p306-334');
const set = (s = '') => [...s].filter((c) => c.trim() && c !== '/').sort().join('');
const gzOf = (z: string) => JIAZI.find((x) => x[1] === z)!;

describe('年神（卷三、卷八推法）', () => {
  it('书中例子：大将军子年酉、寅年子；奏书博士对冲；岁德甲年甲、乙年庚', () => {
    expect(nianShen('甲子').大将军).toBe('酉');
    expect(nianShen('丙寅').大将军).toBe('子');
    expect([nianShen('甲子').奏书, nianShen('甲子').博士]).toEqual(['乾', '巽']);
    expect([nianShen('甲子').岁德, nianShen('乙丑').岁德]).toEqual(['甲', '庚']);
    // 金神：甲己年午未申酉（曹震圭五虎遁例）
    expect(nianShen('己巳').金神).toBe('午未申酉');
    // 五虎遁：甲己年戊己在辰巳、庚辛在午未；乙庚年戊己在寅卯子丑（卷三十三推算表）
    expect([nianShen('甲子').戊己煞, nianShen('甲子').天金神]).toEqual(['辰巳', '午未']);
    expect(set(nianShen('乙丑').戊己煞)).toBe(set('寅卯子丑'));
    expect(wuhu(0)['寅']).toBe('丙');
    // 年天喜：子酉、丑申……亥戌
    expect([...'子丑寅卯辰巳午未申酉戌亥'].map((z) => nianShen(gzOf(z)).年天喜).join('')).toBe('酉申未午巳辰卯寅丑子亥戌');
    // 出游日：甲子东游、戊子游中宫，共二十五日
    expect(chuyouOf('甲子')).toBe('东');
    expect(chuyouOf('己巳')).toBeUndefined();
    expect(CHUYOU.flatMap(([, d]) => d)).toHaveLength(25);
  });

  it('六十年与《协纪》年表文字逐项相同（印误照各年 print_notes）', () => {
    const miss: string[] = [];
    for (const y of NB.years) {
      const n = nianShen(y.year) as Record<string, string>;
      const x = y.xiong_text;
      const j = y.ji_text;
      const flat: Record<string, string> = { ...x['开山立向修方凶'], ...x['开山凶'], ...x['立向凶'], ...x['修方凶'] };
      for (const k of ['岁德', '岁德合', '岁支德', '阳贵人', '阴贵人', '岁禄', '岁马', '奏书', '博士']) flat[k] = j[k];
      for (const k of ['太阳', '太阴', '龙德', '福德']) flat[k] = j['四利三元'][k];
      delete flat['年克山家'];
      for (const [k, v] of Object.entries(flat)) {
        expect(k in n, k).toBe(true);
        if (set(v) === set(n[k])) continue;
        const noted = (y.print_notes as string[]).some((t) => t.includes(k));
        if (!noted) miss.push(`${y.year} ${k} 印${v} 推${n[k]}`);
      }
      // 三元紫白：年表六十年按序为甲子至癸亥（上元 1864 起）
      const zb = sanyuanZibai(1864 + NB.years.indexOf(y));
      for (const k of ['一白', '六白', '八白', '九紫'] as const) {
        if (j['三元紫白']['上元'][k] === zb[k]) continue;
        if (!(y.print_notes as string[]).some((t) => t.includes('紫白'))) miss.push(`${y.year} 上元${k}`);
      }
    }
    expect(miss).toEqual([]);
  });

  it('年表六十年月表：飞宫、月破、月紫白等与推法相合（印本错格、串行除外，总体九成以上）', () => {
    let ok = 0;
    let all = 0;
    const ROWS = ['天官符', '地官符', '小月建', '大月建', '飞大煞', '丙丁独火', '月游火', '劫煞', '灾煞', '月煞', '月破', '天德', '月德', '月空', '天道', '月紫白_一白', '月紫白_六白', '月紫白_八白', '月紫白_九紫'];
    const byRow: Record<string, [number, number]> = {};
    for (const y of NB.years)
      for (let m = 1; m <= 12; m++) {
        const u = yueShen(y.year, m) as Record<string, string>;
        for (const k of ROWS) {
          let p: string = (y.month_tables[k]?.[m - 1] ?? '').replace(/\//g, '');
          if (['天官符', '地官符', '小月建', '大月建', '飞大煞'].includes(k) && p.length === 3) p = p[1];
          const hit = k === '丙丁独火' ? set(p) === set(u[k]) : p === u[k];
          all++;
          ok += +hit;
          byRow[k] = [(byRow[k]?.[0] ?? 0) + +hit, (byRow[k]?.[1] ?? 0) + 1];
        }
      }
    expect(ok / all).toBeGreaterThan(0.93);
    for (const [k, [a, b]] of Object.entries(byRow)) expect(a / b, k).toBeGreaterThan(0.8);
  });

  it('卷八立成表逐格相同（小月建阳年四月图印「震」，推法「艮」）', () => {
    const G = { 申子辰: '子', 巳酉丑: '酉', 寅午戌: '午', 亥卯未: '卯' } as Record<string, string>;
    for (let m = 1; m <= 12; m++) {
      for (const [k, z] of Object.entries(G)) {
        expect(yueShen(gzOf(z), m).天官符).toBe(J8.飞天官符.rows[k][m - 1]);
        expect(yueShen(gzOf(z), m).飞大煞).toBe(J8.飞大煞.rows[k][m - 1]);
      }
      for (const z of '子丑寅卯辰巳午未申酉戌亥') {
        expect(yueShen(gzOf(z), m).地官符).toBe(J8.飞地官符.rows_年支[z][m - 1]);
        expect(yueShen(gzOf(z), m).月游火).toBe(J8.月游火.rows_年支[z][m - 1]);
      }
      for (const [k, row] of Object.entries(J8.大月建['书定(依元经改正, 图同)'] as Record<string, string[]>)) expect(yueShen(gzOf(k[0]), m).大月建).toBe(row[m - 1]);
      expect(yueShen('甲子', m).小月建).toBe(J8.小月建.rows_rule['阳年(子寅辰午申戌)'][m - 1]);
      expect(yueShen('乙丑', m).小月建).toBe(J8.小月建.rows_printed['阴年(丑卯巳未酉亥)'][m - 1]);
      for (const [k, row] of Object.entries(J8.丙丁独火.rows_年干 as Record<string, { 丙: string; 丁: string }[]>)) {
        const r = row[m - 1];
        expect(yueShen(JIAZI.find((x) => x[0] === k[0])!, m).丙丁独火).toBe(r.丙 === r.丁 ? r.丙 : `${r.丙}/${r.丁}`);
      }
    }
    // 卷八按语例：子年天官符正月中宫、三月甲震乙；地官符正月庚兑辛、二月戌乾亥；甲己年正月丙丁独火中宫与乾宫
    expect([yueShen('甲子', 1).天官符, yueShen('甲子', 3).天官符, yueShen('甲子', 1).地官符, yueShen('甲子', 2).地官符]).toEqual(['中', '震', '兑', '乾']);
    expect(yueShen('甲子', 1).丙丁独火).toBe('中/乾');
    // 大月建还位（与月建同宫）只在子午卯酉年正、七月，辰戌丑未年八、九月，寅申巳亥年十一月（卷三十四按语）
    const huan: Record<string, number[]> = { 子: [], 辰: [], 寅: [] };
    const ZG: Record<string, string> = { 子: '坎', 丑: '艮', 寅: '艮', 卯: '震', 辰: '巽', 巳: '巽', 午: '离', 未: '坤', 申: '坤', 酉: '兑', 戌: '乾', 亥: '乾' };
    for (const z of Object.keys(huan)) for (let m = 1; m <= 12; m++) if (yueShen(gzOf(z), m).大月建 === ZG[yueShen(gzOf(z), m).月建]) huan[z].push(m);
    expect(huan).toEqual({ 子: [1, 7], 辰: [8, 9], 寅: [11] });
  });
});

describe('修方四档', () => {
  it('2026 丙午年：岁破在子、戊己煞在戌亥 → 不宜动；甲年六月三德会于甲方', () => {
    expect(yearGz(2026)).toBe('丙午');
    const r = xiufang(2026, '子');
    expect(r.picks[0].grade).toBe('bu');
    expect(r.picks[0].items.map((i) => i.name)).toContain('岁破');
    expect(xiufang(2026, '亥').picks[0].items.some((i) => i.name === '戊己煞（都天）' && i.kind === 'bu')).toBe(true);
    // 太岁午：子午卯酉年太岁叠大煞（打头火）→ 不宜动
    const t = xiufang(2026, '午').picks[0];
    expect(t.grade).toBe('bu');
    expect(t.items.find((i) => i.name === '太岁')?.say).toContain('大煞');
    const ji = xiufang(2024, '甲', { m: 6 }).picks[0].items.map((i) => i.name);
    expect(ji).toEqual(expect.arrayContaining(['岁德', '天德', '月德']));
    // 一宫三山逐山判；每年二十四山里不宜动的不过半
    expect(xiufang(2026, '坎').picks.map((p) => p.shan)).toEqual(['壬', '子', '癸']);
    // 四维：写「艮宫」是一整方，单写「艮」是艮山
    expect(xiufang(2026, '艮宫').picks.map((p) => p.shan)).toEqual(['丑', '艮', '寅']);
    expect(xiufang(2026, '艮').picks.map((p) => p.shan)).toEqual(['艮']);
    for (let y = 1901; y <= 2099; y++) expect(xiufang(y, '坎').rows.flatMap((r) => r.shans).filter((s) => s.items.every((i) => i.kind !== 'bu')).length).toBeGreaterThan(12);
  });

  it('修山修向修中宫按坐山另看：坐子向午 2026 中宫太岁在向不可修；修向坐山逢岁破', () => {
    const z = xiufang(2026, '中', { shan: '子', m: 5 });
    expect(z.zhongGrade).toBe('bu');
    expect(z.extra.some((e) => /太岁在向/.test(e.text))).toBe(true);
    const q = xiufang(2026, '午', { shan: '子', where: '前' });
    expect(q.extra.some((e) => e.grade === 'bu' && /岁破/.test(e.text))).toBe(true);
    const h = xiufang(2026, '子', { shan: '子', where: '后' });
    expect(h.extra.some((e) => /太岁在大门这一边（午）/.test(e.text))).toBe(true);
    // 中宫忌戊己日，辰戌丑未月尤忌
    expect(xiufang(2027, '中', { m: 3 }).extra.some((e) => /尤其要忌/.test(e.text))).toBe(true);
  });

  it('他书异说只列不同的：子年巡山罗睺《永宁》《鳌头》在乙；甲戌年大月建正月《永吉》按年干在艮', () => {
    const r = xiufang(2020, '乙');
    const lh = r.other.filter((o) => o.name.includes('罗睺') && o.theirs === '乙');
    expect(lh.map((o) => o.book)).toEqual(expect.arrayContaining(['《永宁通书》', '《鳌头通书》']));
    expect(lh.every((o) => o.ours === '癸' && o.hit)).toBe(true);
    expect(r.other.some((o) => o.book === '《选择求真》' && o.name.includes('罗睺'))).toBe(false);
    const d = xiufang(1994, '艮', { m: 1 });
    expect(d.other.some((o) => o.book === '《永吉通书》' && o.name === '大月建' && o.theirs === '艮' && o.ours === '中' && o.hit)).toBe(true);
    for (let y = 1901; y <= 2099; y++) for (const o of xiufang(y, '子', { m: 1 }).other) expect(o.theirs).not.toBe(o.ours);
  });

  it('输入不对就报错', () => {
    expect(() => xiufang(1900, '子')).toThrow();
    expect(() => xiufang(2026, '东')).toThrow();
    expect(() => xiufang(2026, '子', { m: 13 })).toThrow();
    expect(() => xiufang(2026, '子', { shan: '戊' })).toThrow();
  });
});

describe('页面', () => {
  it('各种选法都列得出、不漏内部字样', () => {
    const BAD = /\$|undefined|NaN|null|\[object|[{}]|B0\d\d|底本|审定|AI/;
    for (const [y, m, fang, shan, where] of [['2026', '11', '子', '子', '后'], ['2027', '3', '中', '午', '中'], ['2030', '', '坤', '', ''], ['1994', '1', '艮', '艮', '前']]) {
      cleanup();
      const { container } = render(createElement(XiufangTool));
      const sel = container.querySelectorAll('select');
      fireEvent.change(container.querySelector('input')!, { target: { value: y } });
      fireEvent.change(sel[0], { target: { value: m } });
      if (fang === '中') fireEvent.click(screen.getByRole('button', { name: '房子正中' })); else fireEvent.change(sel[1], { target: { value: fang } });
      fireEvent.change(sel[2], { target: { value: shan } });
      fireEvent.change(sel[3], { target: { value: where } });
      fireEvent.click(screen.getByRole('button', { name: /看方位/ }));
      const text = container.querySelector('.dj-result')!.textContent!;
      expect(text, `${y} ${fang}`).toMatch(/：.*(是吉方，可以动|可以动|能不动就不动|别动)/);
      expect(text).toMatch(/这一方为什么这样说/);
      expect(text.match(BAD), `${y} ${fang}`).toBeNull();
    }
  });
});
