// Q30《鳌头》卷六 14 格忌栏衍文（B013-B13-07，yiwu 五之二 Y5T-02 等）：这些格的《鳌头》一票由「忌」改从宜栏
import { diff, show, IDS, BRIDES } from '../lib';
import { ALIASES } from '../app/server/duizhao';
const CELLS: [number, string, string][] = [[2, '己丑', '祭祀'], [4, '丁卯', '穿井'], [4, '辛卯', '栽种'], [5, '辛未', '安葬'], [6, '丙寅', '上官'], [6, '庚申', '动土'], [7, '癸未', '出行'], [7, '甲午', '出行'], [7, '甲午', '牧养'], [7, '丙辰', '上梁'], [8, '丁丑', '牧养'], [8, '甲申', '交易'], [8, '辛亥', '移徙'], [9, '辛卯', '嫁娶']];
const terms = (f: any) => CELLS.filter(([m, gz]) => m === f.monthNo && gz === f.ganzhi).map((c) => c[2]);
const h = { dz: (ev: any, f: any, dz: any) => {
  const ts = terms(f); const al: string[] = (ALIASES as any)[ev] ?? [];
  return { ...dz, books: dz.books.map((b: any) => {
    if (b.id !== 'aotou' || b.verdict !== '忌') return b;
    const ji = (b.ji as string[]).filter((t) => al.some((a) => t.includes(a)) && !ts.some((x) => t.includes(x)));
    const yi = (b.yi as string[]).filter((t) => al.some((a) => t.includes(a)));
    if (ji.length || !b.hits.some((t: string) => ts.some((x) => t.includes(x)))) return b;
    return { ...b, verdict: yi.length ? '宜' : '未提', hits: yi };
  }) };
} };
const hit = (f: any) => terms(f).length > 0;
const r = diff(h, IDS, hit); show('Q30-A', r);
show('Q30-A 婚嫁十二生肖', diff(h, ['jiaqu'], hit, { couples: BRIDES }), '生肖×日');
