// B069 规则候选（docs/rules/candidates/B069-buqi.md）影响天数逐日实算，2025-01-01～2028-12-31（1461 天）。只读，不改代码。
// 不直接跑：由同目录 impact.py 建临时镜像（apps/huangli 的 server、src 复制件）后，在镜像根目录用 vite-node 跑；
// MODE=base 用原样代码，MODE=noyue 用把月家三煞（YUE_SANSHA_EV）清空的镜像，两次的逐日等级由 impact.py 对比。
// 「能选」＝综合等级上吉／次吉／平（src/domain/almanacShared.ts isGood）。
import { Solar } from 'lunar-javascript';
import { eventMonth } from './server/almanac';
import { dayFacts } from './server/yuxiaji';
import { xiangzhuOf, wuhuangGong } from './server/xiangzhu';
import { isGood } from './src/domain/almanacShared';
import ECL from './server/data/eclipses.json';

const MODE = process.env.MODE ?? 'base';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const GAN = '甲乙丙丁戊己庚辛壬癸';
const MONTHS = Array.from({ length: 48 }, (_, i) => `${2025 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`);
const pad = (n: number) => String(n).padStart(2, '0');
const DAYS: string[] = [];
for (let s = Solar.fromYmd(2025, 1, 1); s.getYear() <= 2028; s = s.next(1)) DAYS.push(s.toYmd());
/** 全期逐日等级：{日期: 等级}；ok＝能选。 */
const tiers = (event: string, zhu?: object) => {
  const out: Record<string, { tier: string; ok: boolean; veto: string[] }> = {};
  for (const m of MONTHS) for (const d of eventMonth(m, event as never, undefined, zhu as never).days) out[d.date] = { tier: d.zonghe!.tier, ok: isGood(d), veto: d.zonghe?.xz?.veto ?? [] };
  return out;
};
const res: Record<string, unknown> = { mode: MODE };

// ---- B03 月家三煞：12 个地支山，竖造（房子坐山）、安葬（坟的坐山）逐日等级（两个 MODE 都算，impact.py 对比）
const yue: Record<string, Record<string, string>> = {};
const yueVeto: Record<string, number> = {};
for (const z of ZHI) {
  for (const [ev, zhu] of [['xiuzao', { shan: z }], ['anzang', { fen: z }]] as const) {
    const t = tiers(ev, zhu);
    yue[`${ev}:${z}`] = Object.fromEntries(Object.entries(t).map(([d, x]) => [d, x.tier]));
    yueVeto[`${ev}:${z}`] = Object.values(t).filter((x) => x.veto.some((v) => v.includes('月三煞'))).length;
  }
}
res.yue = yue;
res.yueVeto = yueVeto;

if (MODE === 'base') {
  // ---- B01 日月食后七日：食的当天（北京时间）之后第 1–7 天
  const win = (vis: boolean) => {
    const s = new Set<string>();
    const list: string[] = [];
    for (const e of (ECL as { list: { k: string; peak: string; vis: string[] }[] }).list) {
      if (vis && !e.vis.includes('Asia/Shanghai')) continue;
      const bj = new Date(Date.parse(e.peak) + 8 * 3600e3);
      const d0 = Solar.fromYmd(bj.getUTCFullYear(), bj.getUTCMonth() + 1, bj.getUTCDate());
      let hit = false;
      for (let k = 1; k <= 7; k++) { const d = d0.next(k).toYmd(); if (d >= '2025-01-01' && d <= '2028-12-31') (s.add(d), (hit = true)); }
      if (hit) list.push(`${d0.toYmd()} ${e.k}`);
    }
    return { list, days: [...s].sort() };
  };
  const xz0 = tiers('xiuzao');
  const az0 = tiers('anzang');
  res.B01 = Object.fromEntries((['visShanghai', 'all'] as const).map((k) => {
    const w = win(k === 'visShanghai');
    return [k, { eclipses: w.list, windowDays: w.days.length, xiuzaoOk: w.days.filter((d) => xz0[d].ok).length, anzangOk: w.days.filter((d) => az0[d].ok).length }];
  }));

  // ---- B02 五黄会力士：年五黄所到宫与力士宫（寅卯辰巽、巳午未坤、申酉戌乾、亥子丑艮）同宫的年份
  const LISHI: Record<string, string> = { 寅: '巽', 卯: '巽', 辰: '巽', 巳: '坤', 午: '坤', 未: '坤', 申: '乾', 酉: '乾', 戌: '乾', 亥: '艮', 子: '艮', 丑: '艮' };
  const hit: string[] = [];
  for (let y = 2025; y <= 2043; y++) { const gz = GAN[(y - 4) % 10] + ZHI[(y - 4) % 12]; if (wuhuangGong(y) === LISHI[gz[1]]) hit.push(`${y}${gz}${LISHI[gz[1]]}`); }
  res.B02 = { hits2025to2043: hit, daysIn2025to2028: hit.filter((h) => +h.slice(0, 4) <= 2028).length };

  // ---- B05 戊己都天及夹煞：年干五虎遁（按立春换年），落在的山；竖造、安葬现能选的「山×日」
  const DUTIAN: Record<string, string> = { 甲: '辰巳巽', 己: '辰巳巽', 乙: '子寅丑卯甲', 庚: '子寅丑卯甲', 丙: '戌亥乾', 辛: '戌亥乾', 丁: '申酉庚', 壬: '申酉庚', 戊: '午未丁', 癸: '午未丁' };
  const dt: Record<string, { shan: string; days: number; xiuzaoOk: number; anzangOk: number }> = {};
  const cache: Record<string, Record<string, ReturnType<typeof tiers>[string]>> = {};
  for (const d of DAYS) {
    const f = dayFacts(d);
    const k = f.yearGanzhi;
    dt[k] ??= { shan: DUTIAN[f.yearGan], days: 0, xiuzaoOk: 0, anzangOk: 0 };
    for (const s of DUTIAN[f.yearGan]) {
      cache[`x${s}`] ??= tiers('xiuzao', { shan: s });
      cache[`a${s}`] ??= tiers('anzang', { fen: s });
      dt[k].days++;
      if (cache[`x${s}`][d].ok) dt[k].xiuzaoOk++;
      if (cache[`a${s}`][d].ok) dt[k].anzangOk++;
    }
  }
  res.B05 = dt;

  // ---- B07／B11 乌兔值日星（书页 6–11 推法，同 wutu_check.py）与「用乌兔太阳不忌年家诸煞」
  const YANG = '甲己丁壬戊癸';
  const GUA: Record<string, number> = { 子: 1, 丑: 8, 寅: 8, 卯: 3, 辰: 4, 巳: 4, 午: 9, 未: 2, 申: 2, 酉: 7, 戌: 6, 亥: 6 };
  const step = (n: number, k: number) => ((((n - 1 + k) % 9) + 9) % 9) + 1;
  const idx = (gz: string) => [...Array(60).keys()].find((i) => GAN[i % 10] + ZHI[i % 12] === gz)!;
  const wutuShuo = (shuo: string, k: number) => {
    const i = idx(shuo);
    let start = 1; // 变格：朔日即卯日，坎一起数（书页 10–11）
    if (shuo[1] !== '卯') {
      let j = i;
      while (ZHI[((j % 12) + 12) % 12] !== '卯') j--;
      const s = YANG.includes(GAN[((j % 10) + 10) % 10]) ? 1 : -1;
      start = GUA[ZHI[(((s * (i - j)) % 12) + 12) % 12]];
    }
    return step(start, (YANG.includes(shuo[0]) ? 1 : -1) * k);
  };
  const wutu = (date: string) => {
    const [y, m, dd] = date.split('-').map(Number);
    const sol = Solar.fromYmd(y, m, dd);
    const k = sol.getLunar().getDay() - 1;
    return wutuShuo(sol.next(-k).getLunar().getDayInGanZhi(), k);
  };
  // 自检：书中例题（起日诀 7–10、秘诀歌 4；同 wutu_check.py）
  const ok = (shuo: string, k: number, n: number) => { if (wutuShuo(shuo, k) !== n) throw new Error(`乌兔例题不合 ${shuo}+${k}`); };
  ok('丁亥', 6, 8); ok('丁亥', 15, 8); ok('丁亥', 24, 8); ok('乙丑', 0, 8); ok('乙丑', 9, 8); ok('乙丑', 6, 2);
  ok('戊戌', 4, 8); ok('戊戌', 13, 8); ok('戊戌', 22, 8); ok('戊戌', 7, 2); ok('辛未', 5, 8); ok('辛未', 14, 8);
  const star: Record<string, number> = {};
  for (const d of DAYS) star[d] = wutu(d);
  const cnt = (n: number) => DAYS.filter((d) => star[d] === n).length;
  res.B07 = { taiyang: cnt(8), taiyin: cnt(2), jinShuiMu: cnt(7) + cnt(1) + cnt(3), xiong: cnt(4) + cnt(5) + cnt(6) + cnt(9) };
  const SHAN24 = '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥';
  let pairs = 0;
  let vetoPairs = 0;
  const dayset = new Set<string>();
  for (const d of DAYS) {
    if (star[d] !== 8) continue;
    const f = dayFacts(d);
    for (const s of SHAN24) {
      const x = xiangzhuOf(d, 'xiuzao', f, { shan: s });
      const nian = [...x.veto, ...x.minor].filter((v) => /今年逢(岁破|坐三煞|年克|阴府)/.test(v));
      if (nian.length) { pairs++; dayset.add(d); if (x.veto.some((v) => /今年逢(岁破|坐三煞)/.test(v))) vetoPairs++; }
    }
  }
  res.B11 = { taiyangDays: cnt(8), shanDayPairs: pairs, vetoPairs, days: dayset.size };

  // ---- B12 安葬不论亡命：60 个过世的人生年，填与不填的逐日等级差（不填坟的坐山）
  const az = az0;
  const per: number[] = [];
  const better: number[] = [];
  for (let i = 0; i < 60; i++) {
    const w = tiers('anzang', { wang: GAN[i % 10] + ZHI[i % 12] });
    per.push(DAYS.filter((d) => w[d].tier !== az[d].tier).length);
    better.push(DAYS.filter((d) => !w[d].ok && az[d].ok).length);
  }
  const st = (a: number[]) => { const b = [...a].sort((p, q) => p - q); return { min: b[0], median: b[30], max: b[59], mean: Math.round(b.reduce((p, q) => p + q, 0) / 60) }; };
  res.B12 = { tierChanged: st(per), becomeSelectable: st(better) };
}
console.log(JSON.stringify(res));
