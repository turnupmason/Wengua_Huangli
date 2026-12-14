// B012 S7：rules/candidates/B012-buqi.md 十四条候选「若采纳」后的综合等级变动（2025-01-01 至 2028-12-31 逐日实算）。
// 现行等级＝server/zonghe.ts zongheOf（不填「我家」；婚嫁按只填女方生肖、十二生肖各算一遍）。
// 「若采纳」两种做法（候选表写明哪条用哪种）：
//   专项加忌／改表——在内存里改 yuxiaji.ts EVENTS 该事的 extraJi、byMonth、list（同一份代码重判，玉匣记那一票随之变），再跑 zongheOf；
//   综合降一等——zongheOf 结果再按 zonghe.ts 的 down 降一等（等同在末尾加一步降等，降到「凶」为止）。
// 计数：变动事×日＝等级不同的（事, 日）对；「跌出可用」＝由上吉／次吉／平变为凶／大凶（isGood 口径）。
// 用法（在 apps/huangli 下）：npx tsx ../../docs/sources/scripts/B012-永宁通书/s7_zonghe.ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVENTS, dayFacts, judge, baishiJi, wangGuiOf, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf, wangGuiDown } from '../../../../apps/huangli/server/zonghe';
import { b050Of } from '../../../../apps/huangli/server/b050';
import { TIERS, type EventId, type ZongTier, type Couple } from '../../../../apps/huangli/src/domain/almanacShared';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
type Row = { name: string; cells: string[] };
type Tab = { title: string; columns: string[]; rows: Row[] };
const J = (f: string): Tab[] => JSON.parse(readFileSync(path.join(DATA, f), 'utf8')).tables;
const row = (f: string, name: string) => { for (const t of J(f)) { const r = t.rows.find((x) => x.name === name); if (r) return r; } throw new Error(name); };
const LD = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const days = (c: string) => c.split('、').map((s) => LD.indexOf(s)).filter((n) => n > 0);
const RJX = 'B012-dj1b-rijia-xiong.json';
const LONG = row(RJX, '长星').cells.map(days), SHORT = row(RJX, '短星').cells.map(days), CHIKOU = row(RJX, '赤口日').cells.map(days);
const TIANZEI = row(RJX, '天贼').cells, SHOUSI = row(RJX, '受死').cells, GUIJI = row(RJX, '归忌').cells;
const gz = (s: string) => new Set(s.split('、').filter((x) => x.length === 2));
const CF = Object.fromEntries(J('B012-dj3-chengfu.json')[0].rows.map((r, i) => [i + 1, gz(r.cells[0])]));
const CHUFU = Object.fromEntries(J('B012-dj3-chufu.json')[0].rows.map((r, i) => [i + 1, gz(r.cells.join('、'))]));
const TIANNIU = gz(row('B012-dj3-tianniu.json', '通用').cells[0]);
const ZT = J('B012-dj3-zangri-zhoutang.json').find((t) => t.title.includes('逐日'))!.rows;

const down = (t: ZongTier): ZongTier => (TIERS.indexOf(t) <= TIERS.indexOf('平') ? TIERS[TIERS.indexOf(t) + 1] : t);
const good = (t: ZongTier) => TIERS.indexOf(t) <= 2;
const tierOf = (id: EventId, f: DayFacts, c?: Couple) => zongheOf(f.date, id, judge(id, f.date, c, f).level, f, undefined, undefined, c).tier;
const lsBook = (f: DayFacts) => { const m = Math.abs(f.lunarMonth) - 1; return LONG[m].includes(f.lunarDay) || SHORT[m].includes(f.lunarDay); };
type Ex = ((f: DayFacts) => string | string[] | null | false | undefined) | undefined;
const rule = (id: EventId) => EVENTS.find((e) => e.id === id)! as unknown as { extraJi?: Ex; byMonth?: Record<number, Set<string>>; list?: Set<string> };
/** 在内存里临时改某事的判定，跑 body 后复原。 */
function patched<T>(id: EventId, set: (r: ReturnType<typeof rule>) => void, body: () => T): T {
  const r = rule(id); const save = { extraJi: r.extraJi, byMonth: r.byMonth, list: r.list };
  set(r);
  try { return body(); } finally { Object.assign(r, save); }
}
const addJi = (hit: (f: DayFacts) => boolean, why: string) => (r: ReturnType<typeof rule>) => {
  const o = r.extraJi; r.extraJi = (f) => [...[o?.(f)].flat().filter((x): x is string => !!x), ...(hit(f) ? [why] : [])];
};

type Res = { n: number; worse: number; better: number; out: number; into: number };
const R = new Map<string, Res>();
const tally = (k: string, a: ZongTier, b: ZongTier) => {
  const r = R.get(k) ?? { n: 0, worse: 0, better: 0, out: 0, into: 0 }; R.set(k, r);
  if (a === b) return;
  r.n++; TIERS.indexOf(b) > TIERS.indexOf(a) ? r.worse++ : r.better++;
  if (good(a) && !good(b)) r.out++; if (!good(a) && good(b)) r.into++;
};

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
  const f = dayFacts(new Date(t).toISOString().slice(0, 10));
  const lm = Math.abs(f.lunarMonth) - 1, m0 = f.monthNo - 1;
  const T: Partial<Record<EventId, ZongTier>> = {};
  const cur = (id: EventId) => (T[id] ??= tierOf(id, f));

  // B12-01/02 长短星照本书（专项）：签约、纳财、裁衣的长短星忌改按本书日子
  const bookLS = lsBook(f);
  for (const id of ['qiyue', 'shoucai', 'caiyi'] as EventId[]) {
    const nt = patched(id, (r) => {
      const o = r.extraJi;
      r.extraJi = (x) => {
        let out = [o?.(x)].flat().filter((s): s is string => !!s);
        const had = out.some((s) => s.startsWith('长短星'));
        out = out.filter((s) => !s.startsWith('长短星'));
        if (id === 'qiyue' && had && x.gan === '己') out.push('彭祖百忌：己不破券，二主并亡'); // 原写法是「长短星 ? … : 己日 ? …」
        if (lsBook(x)) out.push('长短星日（永宁通书）');
        return out;
      };
    }, () => tierOf(id, f));
    tally(`B12-01/02 长短星照本书（专项）·${id}`, cur(id), nt);
  }
  // B12-03 六月初二不作杨公忌：专项跳过杨公忌，综合不再降那一等（重走 zongheOf 末段：b050、往亡归忌；不填我家时只有这几步）
  if (f.lunarMonth === 6 && f.lunarDay === 2) for (const id of ['banjia', 'kaiye', 'qiyue', 'chuxing', 'anzang', 'dongtu', 'xiuzao', 'anchuang', 'anmen'] as EventId[]) {
    if (!EVENTS.some((e) => e.id === id)) continue;
    const lv = judge(id, f.date, undefined, f, (n) => n === '杨公忌日').level;
    const z = zongheOf(f.date, id, lv, f);
    let nt = z.base ?? z.tier;
    const b5 = b050Of(id, f);
    if (b5.veto.length) nt = TIERS[Math.max(TIERS.indexOf(nt), TIERS.indexOf('凶'))]; else if (b5.down.length) nt = down(nt);
    if (wangGuiDown(id, wangGuiOf(f)).length) nt = down(nt);
    tally(`B12-03 六月初二不作杨公忌·${id}`, cur(id), nt);
  }
  // B12-04 开业逢长短星（本书）
  tally('B12-04 开业长短星·专项加忌', cur('kaiye'), patched('kaiye', addJi(lsBook, '长短星日：忌开店'), () => tierOf('kaiye', f)));
  tally('B12-04 开业长短星·综合降一等', cur('kaiye'), bookLS ? down(cur('kaiye')) : cur('kaiye'));
  // B12-05 赤口（本书排法）
  const ck = (x: DayFacts) => CHIKOU[Math.abs(x.lunarMonth) - 1].includes(x.lunarDay);
  for (const id of ['yanke', 'qiyue'] as EventId[]) {
    tally(`B12-05 赤口·专项加忌·${id}`, cur(id), patched(id, addJi(ck, '赤口日'), () => tierOf(id, f)));
    tally(`B12-05 赤口·综合降一等·${id}`, cur(id), ck(f) ? down(cur(id)) : cur(id));
  }
  // B12-06 天贼：搬家、开业、出行
  const tz = (x: DayFacts) => TIANZEI[x.monthNo - 1] === x.zhi;
  for (const id of ['banjia', 'kaiye', 'chuxing'] as EventId[]) {
    tally(`B12-06 天贼·专项加忌·${id}`, cur(id), patched(id, addJi(tz, '天贼日'), () => tierOf(id, f)));
    tally(`B12-06 天贼·综合降一等·${id}`, cur(id), tz(f) ? down(cur(id)) : cur(id));
  }
  // B12-07 受死：安床、裁衣
  const ss = (x: DayFacts) => SHOUSI[x.monthNo - 1] === x.zhi;
  for (const id of ['anchuang', 'caiyi'] as EventId[]) {
    tally(`B12-07 受死·专项加忌·${id}`, cur(id), patched(id, addJi(ss, '受死日'), () => tierOf(id, f)));
    tally(`B12-07 受死·综合降一等·${id}`, cur(id), ss(f) ? down(cur(id)) : cur(id));
  }
  // B12-08 归忌忌嫁娶：只填女方生肖，十二生肖各算（往亡、气往亡同日已降的不再降）
  if (GUIJI[m0] === f.zhi && !wangGuiDown('jiaqu', wangGuiOf(f)).length)
    for (const b of ZHI) { const c = { bride: b }; const a = tierOf('jiaqu', f, c); tally('B12-08 归忌·综合降一等·jiaqu（十二生肖合计）', a, down(a)); }
  // B12-09 成服改用本书逐月表（专项改表）
  tally('B12-09 成服改用本书表·专项改表', cur('chengfu'), patched('chengfu', (r) => { r.byMonth = CF; }, () => tierOf('chengfu', f)));
  // B12-10 除灵改用本书除服表（专项改表）
  tally('B12-10 除灵改用本书除服表·专项改表', cur('chuling'), patched('chuling', (r) => { r.byMonth = CHUFU; }, () => tierOf('chuling', f)));
  // B12-11 修坟改葬改用天牛不守坟 22 日（专项改表）
  tally('B12-11 修坟改葬改用天牛不守坟·专项改表', cur('gaizang'), patched('gaizang', (r) => { r.list = TIANNIU; }, () => tierOf('gaizang', f)));
  // B12-12 葬日周堂不值亡人（参考：若降一等）
  const zt = ZT[f.lunarDay - 1]?.cells[f.lunarMonthDays === 30 ? 0 : 1];
  tally('B12-12 葬日周堂不值亡人·综合降一等（参考）', cur('anzang'), zt && zt !== '亡人' ? down(cur('anzang')) : cur('anzang'));
  // B12-13 房虚昴星四宿忌葬
  const sx = (x: DayFacts) => '房虚昴星'.includes(x.xiu);
  tally('B12-13 房虚昴星·专项加忌·anzang', cur('anzang'), patched('anzang', addJi(sx, '房虚昴星宿值日'), () => tierOf('anzang', f)));
  tally('B12-13 房虚昴星·综合降一等·anzang', cur('anzang'), sx(f) ? down(cur('anzang')) : cur('anzang'));
  void lm; void baishiJi;
}
console.log('候选·做法·事｜变动事×日｜变差｜变好｜跌出可用｜进入可用');
for (const [k, r] of [...R].sort()) console.log(`${k}｜${r.n}｜${r.worse}｜${r.better}｜${r.out}｜${r.into}`);
