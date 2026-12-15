// Q01（B015-K4、K5）与 Q32（K1、K2、K3、K7、K6）：《董公》一票改格后综合等级逐日实算。格改写照 r14 docs/sources/scripts/B015-董公选择日要览/votes.ts 的 mods。
import { diff, show, IDS, BRIDES } from '../lib-F1';
import DZ from '../app-F1/server/data/duizhao-720.json';
import B015 from '/Users/masonliu/Documents/Wengua_Huangli_r14/docs/sources/data/B015-dong-yueri.json';
type Cell = { yi: string[]; ji?: string[]; buyi?: boolean; xi?: string; xl?: string };
const MONTHS = (DZ as any).months as Record<string, Record<string, { dong: Cell }>>;
function lvl(m: number, gz: string): string {
  const day = (B015 as any).months[m - 1].days.find((x: any) => x.zhi === gz[1]);
  const det = day.ganzhi[gz] ?? day.ganzhi['余' + gz[1]] ?? {};
  return det.level || day.verdict;
}
const EX: Record<string, string[]> = { jiaqu: ['娶亲'], anzang: ['埋葬', '葬'], libei: ['埋葬'], chuxing: ['远行'], ruxue: ['上学'], xiuzao: ['造作', '修作', '修整', '兴工', '营为'], banjia: ['徙居', '迁居', '移居'], dongtu: ['兴工动土'], shuzhu: ['拴架'], shangliang: ['拴架'], dingsang: ['定磉'], famu: ['伐木'], pochou: ['斩草', '开山'] };
type Ed = (m: number, gz: string, c: Cell) => Cell | null;
const K: Record<string, Ed> = {
  K1: (m, gz, c) => (m === 1 && gz[1] === '巳' ? { ...c, ji: (c.ji ?? []).filter((t) => t !== '百事'), buyi: false } : null),
  K2: (m, gz, c) => (m === 4 && gz[1] === '未' ? { ...c, ji: (c.ji ?? []).filter((t) => t !== '婚姻' && t !== '起造（不载）') } : null),
  K4a: (m, gz, c) => (!c.buyi && /^(不可用|忌用|不宜)$/.test(lvl(m, gz)) ? { ...c, buyi: true } : null),
  K4b: (m, gz, c) => ((m === 1 && gz[1] === '亥') || (m === 2 && gz[1] === '卯') || (m === 3 && gz[1] === '未') || (m === 7 && gz[1] === '丑') ? { ...c, ji: (c.ji ?? []).filter((t) => !t.startsWith('百事')), buyi: false } : null),
  K5all: (m, gz, c) => (m === 5 && gz[1] === '午' && gz !== '甲午' ? { ...c, buyi: true } : null),
  K5zang: (m, gz, c) => (m === 5 && gz[1] === '午' && gz !== '甲午' ? { ...c, ji: [...(c.ji ?? []), '埋葬'] } : null),
  K6: (m, gz, c) => (m === 6 && gz[1] === '未' && gz !== '乙未' ? { ...c, ji: [] } : null),
  K7: (_m, _gz, c) => (c.xl === '不用（按语）' ? { ...c, xl: '不可用' } : null),
};
const run = (tag: string, keys: string[], extra = false, evs = IDS, jq = false) => {
  const ed = (m: number, gz: string, c: Cell) => keys.reduce<Cell | null>((x, k) => K[k](m, gz, x ?? c) ?? x, null);
  const hit = (f: any) => extra || !!ed(f.monthNo, f.ganzhi, MONTHS[String(f.monthNo)][f.ganzhi].dong);
  const h: any = { dongCell: ed, ...(extra ? { dongExtra: EX } : {}) };
  show(tag, diff(h, (evs as any).filter((e: string) => e !== 'jiaqu'), hit));
  if (jq) show(tag + '·婚嫁十二生肖', diff(h, ['jiaqu'], hit, { couples: BRIDES }), '生肖×日');
};
const which = process.argv[2];
if (which === 'q01') {
  run('Q01-A 细判不宜用事也算诸事忌（K4a）', ['K4a'], false, IDS, true);
  run('Q01-B 日下四处也不折（K4b）', ['K4b'], false, IDS, true);
  run('Q01-B 附 K5 余午只记安葬忌', ['K5zang'], false, ['anzang', 'libei'] as any);
  run('Q01-A 附 K5 余午别事算诸事忌', ['K5all']);
} else {
  run('Q32 K1', ['K1'], false, IDS, true); run('Q32 K2', ['K2'], false, ['xiuzao', 'xiufang'] as any, true); run('Q32 K7', ['K7'], false, ['dinghun'] as any, true); run('Q32 K6（维持；若改）', ['K6'], false, IDS, true);
  run('Q32 K3', [], true, Object.keys(EX) as any, true);
  run('Q32-A K1+K2+K3+K7 合计', ['K1', 'K2', 'K7'], true, IDS, true);
}
