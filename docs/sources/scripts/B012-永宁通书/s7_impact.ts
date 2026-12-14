// B012 S7：rules/candidates/B012-buqi.md 各候选的影响天数（2025-01-01 至 2028-12-31 逐日实算）。
// 「影响天数」＝本书条件命中、且现行《玉匣记》专项（server/yuxiaji.ts judge）该事当天不是「忌」的天数，即按本书会变差（或变好）的天数。
// 本书数据读 docs/sources/data/B012-*.json；现行判定直接调用 apps/huangli/server/yuxiaji.ts（同一份代码，不抄表）。
// 用法（在 apps/huangli 下）：npx tsx ../../docs/sources/scripts/B012-永宁通书/s7_impact.ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dayFacts, judge, baishiJi, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
type Row = { name: string; cells: string[] };
type Tab = { title: string; columns: string[]; rows: Row[] };
const J = (f: string): Tab[] => JSON.parse(readFileSync(path.join(DATA, f), 'utf8')).tables;
const row = (f: string, name: string, title?: string) => {
  for (const t of J(f)) if (!title || t.title.includes(title)) { const r = t.rows.find((x) => x.name === name); if (r) return r; }
  throw new Error(`${f} 无 ${name}`);
};
const LD = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const days = (cell: string) => cell.split('、').map((s) => LD.indexOf(s)).filter((n) => n > 0);
const byLunar = (r: Row) => r.cells.map(days); // 下标＝农历月－1
const RJX = 'B012-dj1b-rijia-xiong.json';
const LONG = byLunar(row(RJX, '长星')), SHORT = byLunar(row(RJX, '短星')), YG = byLunar(row(RJX, '杨公忌')), CHIKOU = byLunar(row(RJX, '赤口日'));
const ZHI_ROW = (n: string) => row(RJX, n).cells; // 下标＝节气月序－1
const TIANZEI = ZHI_ROW('天贼'), SHOUSI = ZHI_ROW('受死'), GUIJI = ZHI_ROW('归忌');
// 现行（yuxiaji.ts LONG_SHORT、YANGGONG）——用来找两边不同的日子
const CUR_LS: Record<number, number[]> = { 1: [7, 21], 2: [4, 19], 3: [1, 16], 4: [9, 25], 5: [15, 25], 6: [10, 20], 7: [8, 22], 8: [2, 5, 18, 19], 9: [3, 4, 16, 17], 10: [1, 14], 11: [12, 22], 12: [9, 25] };
const gzSet = (s: string) => new Set(s.split('、'));
const CF = J('B012-dj3-chengfu.json')[0].rows.map((r) => gzSet(r.cells[0]));
const CHUFU = J('B012-dj3-chufu.json')[0].rows.map((r) => new Set([...r.cells.join('、').split('、')].filter((x) => x.length === 2)));
const TIANNIU = gzSet(row('B012-dj3-tianniu.json', '通用').cells[0]);
const ZANG_ZT = J('B012-dj3-zangri-zhoutang.json').find((t) => t.title.includes('逐日'))!;

const cnt = new Map<string, number>();
const add = (k: string) => cnt.set(k, (cnt.get(k) ?? 0) + 1);
const ok = (id: EventId, f: DayFacts) => judge(id, f.date, undefined, f).level !== '忌';
/** 现行判忌、且忌的理由只有 pre 开头的那一条：去掉这一条就不是忌。 */
const onlyBy = (id: EventId, f: DayFacts, pre: string) => { const j = judge(id, f.date, undefined, f); return j.level === '忌' && j.ji.length > 0 && j.ji.every((x) => x.startsWith(pre)); };

for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
  const date = new Date(t).toISOString().slice(0, 10);
  const f = dayFacts(date);
  const lm = Math.abs(f.lunarMonth), d = f.lunarDay, m0 = f.monthNo - 1;
  const bookLS = LONG[lm - 1].includes(d) || SHORT[lm - 1].includes(d);
  const curLS = CUR_LS[lm].includes(d);
  // B12-01/02：长短星两说（本书有、现行无；现行有、本书无）
  if (bookLS !== curLS) for (const id of ['qiyue', 'shoucai', 'caiyi'] as EventId[])
    if (curLS ? onlyBy(id, f, '长短星') : ok(id, f)) add(`B12-01/02 长短星两说之日（本书${bookLS ? '有' : '无'}、现行${curLS ? '有' : '无'}）：${id} ${curLS ? '现行只因长短星判忌' : '现行非忌'}`);
  if (bookLS !== curLS) add(`B12-01/02 长短星两说之日（本书${bookLS ? '有' : '无'}、现行${curLS ? '有' : '无'}）：日数`);
  // B12-03：杨公忌六月初二（现行忌，本书无）
  if (lm === 6 && d === 2 && f.lunarMonth > 0) { add('B12-03 六月初二（现行杨公忌、本书无）：日数'); if (baishiJi(f).some((w) => w.name === '杨公忌日')) add('B12-03 六月初二：现行确判杨公忌');
    for (const id of ['banjia', 'kaiye', 'qiyue', 'chuxing', 'anzang', 'dongtu'] as EventId[]) if (onlyBy(id, f, '杨公忌')) add(`B12-03 六月初二：${id} 现行只因杨公忌判忌`); }
  // B12-04：长短星忌开店（现行开业不判）
  if (bookLS && ok('kaiye', f)) add('B12-04 长短星日（本书）开业现行非忌');
  // B12-05：赤口（本书 p164/p203 排法）忌会客、交易
  if (CHIKOU[lm - 1].includes(d)) {
    add('B12-05 赤口日（本书）：日数');
    if (ok('yanke', f)) add('B12-05 赤口日：宴客开席现行非忌');
    if (ok('qiyue', f)) add('B12-05 赤口日：签约交易现行非忌');
  }
  // B12-06：天贼忌入宅、开店、出行
  if (TIANZEI[m0] === f.zhi) for (const id of ['banjia', 'kaiye', 'chuxing'] as EventId[]) if (ok(id, f)) add(`B12-06 天贼日：${id} 现行非忌`);
  // B12-07：受死忌安床、裁衣
  if (SHOUSI[m0] === f.zhi) for (const id of ['anchuang', 'caiyi'] as EventId[]) if (ok(id, f)) add(`B12-07 受死日：${id} 现行非忌`);
  // B12-08：归忌忌嫁娶（现行 zonghe.wangGuiDown 嫁娶不计归忌）
  if (GUIJI[m0] === f.zhi) add('B12-08 归忌日：日数');
  // B12-09：成服吉日表（本书 vs 现行鳌头表）
  const inCF = CF[lm - 1]?.has(f.ganzhi) ?? false; // 本书按月：月序取农历月（表题「逐月」，书未说节气）；节气月另算
  const inCFj = CF[m0].has(f.ganzhi);
  const cur = ok('chengfu', f);
  if (inCFj && !cur) add('B12-09 本书成服吉日（节气月）而现行忌');
  if (!inCFj && cur) add('B12-09 现行成服可用而本书（节气月）不列');
  if (inCF !== inCFj) add('B12-09 成服按农历月与按节气月不同之日（参考）');
  // B12-10：除服（本书＝当月除日所列干支）vs 现行除灵
  const inCh = CHUFU[m0].has(f.ganzhi), curCh = ok('chuling', f);
  if (inCh && !curCh) add('B12-10 本书除服吉日而现行除灵忌');
  if (!inCh && curCh) add('B12-10 现行除灵可用而本书除服不列');
  // B12-11：天牛不守坟 vs 现行修坟改葬
  const inTN = TIANNIU.has(f.ganzhi), curGZ = ok('gaizang', f);
  if (inTN && !curGZ) add('B12-11 天牛不守坟日而现行修坟改葬忌');
  if (!inTN && curGZ) add('B12-11 现行修坟改葬可用而非天牛不守坟日');
  // B12-12：葬日周堂（值亡人吉，值人则少避）
  const zt = ZANG_ZT.rows[d - 1]?.cells[f.lunarMonthDays === 30 ? 0 : 1];
  if (ok('anzang', f)) { add('B12-12 安葬现行非忌：日数'); if (zt && zt !== '亡人') add('B12-12 安葬现行非忌且葬日周堂不值亡人'); }
  // B12-13：太阳四宿房虚昴星忌葬
  if ('房虚昴星'.includes(f.xiu) && ok('anzang', f)) add('B12-13 房虚昴星宿值日：安葬现行非忌');
}
for (const [k, v] of [...cnt].sort()) console.log(`${k}：${v}`);
