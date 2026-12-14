/**
 * B015《董公选择日要览》现行董公一票逐格重算与候选影响（STANDARD S7；只读，不改代码）。
 * 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root . "docs/sources/scripts/B015-董公选择日要览/votes.ts"
 * 取票照 apps/huangli/server/duizhao.ts 的 duizhaoOf 中董公一栏（宜忌栏点名 → 百事诸事忌 → 安葬只写破土不算宜 → 干支细判 dongXi）；
 * 月忌日卷十例外、鳌头专栏只管协纪／诹吉／鳌头，与董公无关，不重算。
 * 影响天数：2026-01-01 至 2035-12-31 逐日按节气月 × 日干支查格，十年合计 ÷ 10 = 每年约几天。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import DZ from '../../../../apps/huangli/server/data/duizhao-720.json';
import B015 from '../../data/B015-dong-yueri.json';
import { ALIASES, dongXi } from '../../../../apps/huangli/server/duizhao';
import { dayFacts, EVENTS } from '../../../../apps/huangli/server/yuxiaji';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

type Cell = { yi: string[]; ji?: string[]; buyi?: boolean; xi?: string; xl?: string };
const MONTHS = DZ.months as unknown as Record<string, Record<string, { dong: Cell }>>;
const ALL_JI = /诸事不宜|诸事不吉|百事不吉|百事不宜|凡事不宜|凡事不吉/;
const hit = (l: string[] | undefined, al: string[]) => (l ?? []).filter((t) => al.some((a) => t.includes(a)));
const NAME = Object.fromEntries(EVENTS.map((e) => [e.id, e.label])) as Record<string, string>;

function vote(ev: EventId, b: Cell, extra: string[] = []): '宜' | '忌' | '未提' | '笼统' {
  const al = [...(ALIASES[ev] ?? []), ...extra];
  let v: '宜' | '忌' | '未提' = '未提';
  let hits: string[] = [];
  const yi = hit(b.yi, al), ji = hit(b.ji, al);
  const allJi = b.buyi || [...(b.ji ?? []), ...b.yi].some((t) => ALL_JI.test(t));
  if (ji.length) v = '忌';
  else if (yi.length) [v, hits] = ['宜', yi];
  else if (allJi) v = '忌';
  if ((ev === 'anzang' || ev === 'libei') && v === '宜' && hits.every((h) => !h.includes('安葬'))) v = '未提';
  if (v === '未提') {
    const x = dongXi(ev, b);
    if (x?.named) return x.v;
    if (x) return '笼统';
  }
  return v;
}

/** B015 JSON 里这一格的等级（细判优先，没有细判用当日总断）。 */
function lvl(m: number, gz: string): string {
  const day = (B015 as any).months[m - 1].days.find((x: any) => x.zhi === gz[1]);
  const det = day.ganzhi[gz] ?? day.ganzhi['余' + gz[1]] ?? {};
  return det.level || day.verdict;
}
// 十年日历：格 → 天数
const days: Record<string, number> = {};
for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2035, 11, 31); t += 864e5) {
  const f = dayFacts(new Date(t).toISOString().slice(0, 10));
  const k = `${f.monthNo}|${f.ganzhi}`;
  days[k] = (days[k] ?? 0) + 1;
}
NAME.jiaqu ??= '结婚嫁娶'; NAME.qifu ??= '祈福';
const events = (Object.keys(ALIASES) as EventId[]).filter((e) => NAME[e]);
const cells = Object.entries(MONTHS).flatMap(([m, row]) => Object.entries(row).map(([gz, c]) => ({ m: +m, gz, c: c.dong })));

// 一、现行票的总体分布
const tally: Record<string, number> = { 宜: 0, 忌: 0, 未提: 0, 笼统: 0 };
for (const { c } of cells) for (const e of events) tally[vote(e, c)]++;
console.log(`现行董公一票：720 格 × ${events.length} 个入口 =`, tally);

// 二、宜忌栏里没有任何入口别名能接住的用事词（只在细判 xi 里才认的叫法）
const terms = new Map<string, number>();
for (const { c } of cells) for (const t of [...c.yi, ...(c.ji ?? [])]) terms.set(t, (terms.get(t) ?? 0) + 1);
const orphan = [...terms].filter(([t]) => !events.some((e) => (ALIASES[e] ?? []).some((a) => t.includes(a))) && !/百事|诸事|凡事/.test(t));
console.log('宜忌栏中没有入口接得住的词（词：格数）：', orphan.map(([t, n]) => `${t}:${n}`).join('，'));

// 三、候选：逐条改格，比较票变化
type Mod = { id: string; title: string; edit: (m: number, gz: string, c: Cell) => Cell | null; extra?: Partial<Record<EventId, string[]>> };
const DONG_EXTRA: Partial<Record<EventId, string[]>> = {
  jiaqu: ['娶亲'], anzang: ['埋葬', '葬'], libei: ['埋葬'], chuxing: ['远行'], ruxue: ['上学'], xiuzao: ['造作', '修作', '修整', '兴工', '营为'],
  banjia: ['徙居', '迁居', '移居'], dongtu: ['兴工动土'], shuzhu: ['拴架'], shangliang: ['拴架'], dingsang: ['定磉'], famu: ['伐木'], pochou: ['斩草', '开山'],
};
const mods: Mod[] = [
  { id: 'K1', title: '正月平巳：宜忌栏「百事」原文没有（段 13），删去', edit: (m, gz, c) => (m === 1 && gz[1] === '巳' ? { ...c, ji: (c.ji ?? []).filter((t) => t !== '百事'), buyi: false } : null) },
  { id: 'K2', title: '四月满未：「婚姻起造二事不载」是没写，不是忌（段 53），删去忌栏「婚姻」「起造（不载）」', edit: (m, gz, c) => (m === 4 && gz[1] === '未' ? { ...c, ji: (c.ji ?? []).filter((t) => t !== '婚姻' && t !== '起造（不载）') } : null) },
  { id: 'K3', title: '宜忌栏也认董公叫法（埋葬、娶亲、徙居、造作、兴工、定磉、拴架、伐木、斩草等），与细判同一张词表', edit: (_m, _gz, c) => c, extra: DONG_EXTRA },
  { id: 'K4a', title: '干支细判或总断等级为「不可用」「忌用」「不宜」（＝不宜用事）而没点名事的，与日下「不宜用事」一样按诸事忌记票', edit: (m, gz, c) => (!c.buyi && /^(不可用|忌用|不宜)$/.test(lvl(m, gz)) ? { ...c, buyi: true } : null) },
  { id: 'K4b', title: '反过来：日下只写「不宜用事」的四处（正月收亥、二月建卯、三月平未、七月执丑）不再折成「百事」忌', edit: (m, gz, c) => ((m === 1 && gz[1] === '亥') || (m === 2 && gz[1] === '卯') || (m === 3 && gz[1] === '未') || (m === 7 && gz[1] === '丑') ? { ...c, ji: (c.ji ?? []).filter((t) => !t.startsWith('百事')), buyi: false } : null) },
  { id: 'K5', title: '五月建午：「馀午日埋葬亦不利，若别事用之主招官司」——余午（丙戊庚壬）作诸事忌；甲午只宜埋葬', edit: (m, gz, c) => (m === 5 && gz[1] === '午' && gz !== '甲午' ? { ...c, buyi: true } : null) },
  { id: 'K6', title: '六月建未：忌栏只属乙未（原文「乙未煞入中宫、不利修造婚姻入宅开张上官诸事」）——余未不记忌（两说，建议维持现行）', edit: (m, gz, c) => (m === 6 && gz[1] === '未' && gz !== '乙未' ? { ...c, ji: [] } : null) },
  { id: 'K7', title: '八月定丑按语日（xl「不用（按语）」）：服务端 DONG_BAD 正则漏了这个等级，细判里转引的「《协纪》云丁丑宜婚姻嫁娶」被当成董公说宜；按语结论是「总以不用为稳」，应算凶类', edit: (_m, _gz, c) => (c.xl === '不用（按语）' ? { ...c, xl: '不可用' } : null) },
];
for (const mod of mods) {
  const chg: Record<string, { cells: number; days: number; from: Record<string, number> }> = {};
  let ncell = 0;
  for (const { m, gz, c } of cells) {
    const c2 = mod.edit(m, gz, c);
    if (!c2) continue;
    let touched = false;
    for (const e of events) {
      const a = vote(e, c), b = vote(e, c2, mod.extra?.[e] ?? []);
      if (a === b) continue;
      touched = true;
      const k = `${NAME[e]}`;
      chg[k] ??= { cells: 0, days: 0, from: {} };
      chg[k].cells++;
      chg[k].days += (days[`${m}|${gz}`] ?? 0) / 10;
      chg[k].from[`${a}→${b}`] = (chg[k].from[`${a}→${b}`] ?? 0) + 1;
    }
    if (touched) ncell++;
  }
  const rows = Object.entries(chg).sort((a, b) => b[1].cells - a[1].cells);
  const tot = rows.reduce((s, [, v]) => s + v.days, 0);
  console.log(`\n${mod.id} ${mod.title}\n  变动格 ${ncell}；入口×天（每年）合计约 ${tot.toFixed(1)}；入口 ${rows.length} 个`);
  for (const [k, v] of rows.slice(0, 60)) console.log(`  ${k}：${v.cells} 格，约每年 ${v.days.toFixed(1)} 天（${Object.entries(v.from).map(([x, n]) => `${x} ${n}`).join('，')}）`);
}
