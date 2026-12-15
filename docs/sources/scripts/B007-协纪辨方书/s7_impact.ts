/**
 * B007 S7：协纪新候选对现行判定的影响天数（只读调用 apps/huangli/server，不改代码）。
 * 运行（在 apps/huangli 下）：npx vite-node ../../docs/sources/scripts/B007-协纪辨方书/s7_impact.ts
 * 统计 2026-01-01 至 2030-12-31 共 1 826 天；候选编号见 docs/rules/candidates/B007-buqi.md。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { dayFacts, judge, EVENTS } from '../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf, aoTitou } from '../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import J35 from '../../data/B007-j35.json';
import YB from '../../data/B007-yuebiao.json';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const days: string[] = [];
for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2030, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const hasEv = (id: string) => EVENTS.some((e) => e.id === id);
type Dz = ReturnType<typeof duizhaoOf>;
const tierOf = (d: string, ev: EventId, dz?: Dz) => {
  const f = dayFacts(d);
  const lv = judge(ev, d, undefined, f).level;
  return zongheOf(d, ev, lv, f, dz ?? duizhaoOf(d, ev, f)).tier;
};
const withXieji = (dz: Dz, verdict: '宜' | '忌' | '未提', hits: string[] = []): Dz => ({ ...dz, books: dz.books.map((b) => (b.id === 'xieji' ? { ...b, verdict, hits } : b)) });
const out: Record<string, unknown> = {};

// C-B007-21 十二月乙巳「破土、安葬、启攒」不注宜
for (const ev of ['anzang', 'libei', 'pochou', 'gaizang', 'shigu'] as EventId[]) {
  if (!hasEv(ev)) continue;
  let n = 0, ch = 0;
  for (const d of days) {
    const f = dayFacts(d);
    if (f.monthNo !== 12 || f.ganzhi !== '乙巳') continue;
    const dz = duizhaoOf(d, ev, f);
    if (dz.books.find((b) => b.id === 'xieji')?.verdict !== '宜') continue;
    n++;
    if (tierOf(d, ev, dz) !== tierOf(d, ev, withXieji(dz, '未提'))) ch++;
  }
  out[`C21 ${ev}`] = { 协纪说宜的天数: n, 综合等级会变: ch };
}

// C-B007-22 别名：cangku 不认「开仓库出货财」、diaoyu 不认「畋猎」
const MO = (YB as unknown as { months: Record<string, { 日: Record<string, { 宜: string[]; 忌: string[]; 诸事不宜: boolean }> }> }).months;
const vd = (c: { 宜: string[]; 忌: string[]; 诸事不宜: boolean }, al: string[]) => {
  const h = (l: string[]) => l.filter((t) => al.some((a) => t.includes(a)));
  return h(c.忌).length ? '忌' : h(c.宜).length ? '宜' : c.诸事不宜 ? '忌' : '未提';
};
for (const [ev, al] of [['cangku', ['修仓库', '作仓', '造仓']], ['diaoyu', ['取鱼', '捕鱼', '结网']]] as [EventId, string[]][]) {
  let n = 0, ch = 0;
  for (const d of days) {
    const f = dayFacts(d);
    const dz = duizhaoOf(d, ev, f);
    const cur = dz.books.find((b) => b.id === 'xieji')!.verdict;
    const nv = vd(MO[String(f.monthNo)].日[f.ganzhi], al) as '宜' | '忌' | '未提';
    if (cur === nv) continue;
    n++;
    if (tierOf(d, ev, dz) !== tierOf(d, ev, withXieji(dz, nv))) ch++;
  }
  out[`C22 ${ev}`] = { 协纪一票会变的天数: n, 综合等级会变: ch };
}

// C-B007-23 月表四格「月德」当作月恩／月德合／时德：剃头《鳌头》剃头篇用协纪吉神
const FIX: Record<string, string> = { '6辛未': '月恩', '8乙未': '月德合', '10己酉': '月德合', '12丙寅': '时德' };
for (const ev of ['titou'] as EventId[]) {
  let n = 0, vch = 0, ch = 0;
  for (const d of days) {
    const f = dayFacts(d);
    const k = `${f.monthNo}${f.ganzhi}`;
    if (!FIX[k]) continue;
    n++;
    const dz = duizhaoOf(d, ev, f);
    const xj = dz.books.find((b) => b.id === 'xieji')!;
    const a = aoTitou(f, xj.jishen), b = aoTitou(f, xj.jishen.map((x) => (x === '月德' ? FIX[k] : x)));
    if (a.yi.length === b.yi.length) continue;
    vch++;
    const ao = dz.books.find((x) => x.id === 'aotou')!;
    const nv = b.ji.length ? '忌' : b.yi.length ? '宜' : '未提';
    const dz2 = { ...dz, books: dz.books.map((x) => (x.id === 'aotou' && ao.verdict === '宜' && nv !== '宜' ? { ...x, verdict: '未提' as const } : x)) };
    if (tierOf(d, ev, dz) !== tierOf(d, ev, dz2)) ch++;
  }
  out[`C23 ${ev}`] = { 四格出现天数: n, 鳌头剃头篇宜项会少: vch, 综合等级会变: ch };
}

// C-B007-24 卷三十五事类总集逐月吉日：现行《协纪》一票在这些事上恒为「未提」（诸事不宜日除外）；列出协纪表说吉而玉匣记专项说忌的天数
const T = Object.fromEntries((J35 as unknown as { tables: { table: string; rows: Record<string, { 正: string[]; 外: string[] }> }[] }).tables.map((t) => [t.table, t.rows]));
const MN = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const MAP: [EventId, string][] = [['anmen', '逐月造门吉日'], ['niulan', '逐月作牛栏吉日'], ['majiu', '逐月作马枋吉日'], ['yangcan', '养蚕作茧吉日'],
  ['chengfu', '逐月成服吉日'], ['chuling', '逐月除服吉日'], ['xiezhen', '逐月塑绘神像吉日'], ['dingsang', '定磉扇架吉日'], ['pochou', '斩草吉日']];
for (const [ev, tb] of MAP) {
  if (!hasEv(ev) || !T[tb]) continue;
  let ji = 0, both = 0, xv = 0;
  for (const d of days) {
    const f = dayFacts(d);
    const r = T[tb][MN[f.monthNo - 1]];
    if (!r || ![...r.正, ...r.外].includes(f.ganzhi)) continue;
    const lv = judge(ev, d, undefined, f).level;
    const v = duizhaoOf(d, ev, f).books.find((b) => b.id === 'xieji')!.verdict;
    xv += v === '未提' ? 1 : 0;
    if (lv === '忌') ji++; else both++;
  }
  out[`C24 ${ev}（${tb}）`] = { 协纪表列为吉日: ji + both, 其中现行协纪票为未提: xv, 玉匣记专项说忌: ji };
}
console.log(JSON.stringify(out, null, 1));
