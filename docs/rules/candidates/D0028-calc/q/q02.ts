// Q02 协纪卷三十五专门吉日表计票（B007 C-B007-24、C-28；表 r14 docs/sources/data/B007-j35.json，映射照 r14 B007 s7_impact.ts）
// A：表列吉日《协纪》一票记「宜」（这天《协纪》原已说忌——月表诸事不宜等——的仍忌）；斩草排除月破日（C-28）
import { diff, show } from '../lib';
import J35 from '/Users/masonliu/Documents/Wengua_Huangli_r14/docs/sources/data/B007-j35.json';
const T = Object.fromEntries((J35 as any).tables.map((t: any) => [t.table, t.rows]));
const MN = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const MAP: [string, string][] = [['anmen', '逐月造门吉日'], ['niulan', '逐月作牛栏吉日'], ['majiu', '逐月作马枋吉日'], ['yangcan', '养蚕作茧吉日'], ['chengfu', '逐月成服吉日'], ['chuling', '逐月除服吉日'], ['xiezhen', '逐月塑绘神像吉日'], ['dingsang', '定磉扇架吉日'], ['pochou', '斩草吉日']];
let tot = { n: 0, up: 0, dn: 0, out: 0, into: 0 };
for (const [ev, tb] of MAP) {
  const listed = (f: any) => { const r = T[tb]?.[MN[f.monthNo - 1]]; return !!r && [...r.正, ...r.外].includes(f.ganzhi) && !(ev === 'pochou' && f.jianchu === '破'); };
  const h = { dz: (_e: any, f: any, dz: any) => (listed(f) ? { ...dz, books: dz.books.map((b: any) => (b.id === 'xieji' && b.verdict !== '忌' ? { ...b, verdict: '宜', hits: [tb] } : b)) } : dz) };
  const r = diff(h, [ev as any], listed);
  show(`Q02-A ${ev}（${tb}）`, r);
  tot = { n: tot.n + r.n, up: tot.up + r.up, dn: tot.dn + r.dn, out: tot.out + r.out, into: tot.into + r.into };
}
console.log('Q02-A 合计', JSON.stringify(tot));
