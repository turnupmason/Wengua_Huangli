// 按大统历「平气」推 1624–1683 每月：月大小、朔日干支、朔日建除（按平气交节定月建）、朔日值宿、月内节气日＋时辰初正＋刻，
// 格式与《三台通书正宗》首卷下「未來流年」相同，供逐格对图（S4/S5）。朔日、宿取 lunar-javascript（只读调用 apps/huangli 依赖）；
// 节气＝冬至起每 365.2425/24 日一气，历元由本书 1624–1625 样本节气拟合（残差都在 ±0.035 日内）；闰月＝无中气之月（平气）。
// 用法：node gen_pingqi.cjs [起年=1624] [止年=1683] [json] > 推算.txt
// AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
const path = require('path');
const { Lunar, LunarYear, Solar } = require(path.resolve(__dirname, '../../../../apps/huangli/node_modules/lunar-javascript'));
const Z = '子丑寅卯辰巳午未申酉戌亥';
const JC = '建除滿平定執破危成收開閉';
const XIU_T = { 毕: '畢', 娄: '婁', 轸: '軫', 虚: '虛', 张: '張', 参: '參', 尾: '尾' };
const DAY = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const NUM = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const TERMS = ['冬至', '小寒', '大寒', '立春', '雨水', '驚蟄', '春分', '清明', '穀雨', '立夏', '小滿', '芒種', '夏至', '小暑', '大暑', '立秋', '處暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪'];
const Q = 365.2425 / 24;
// 历元：1623 年冬至（天启三年十一月）的民用日序（JD+0.5 取整）＋日内时刻；由 fit 得出
const civ = (s) => Math.floor(Solar.fromYmd(s.getYear(), s.getMonth(), s.getDay()).getJulianDay() + 0.5);
const T0 = civ(Lunar.fromYmd(1624, 1, 3).getSolar()) + (2 * 60 + 2 * 14.4 + 7) / 1440 - 4 * Q - 0.001;
const a = +(process.argv[2] || 1624), b = +(process.argv[3] || 1683), asJson = process.argv[4] === 'json';
// 朔：lunar-javascript 各月初一
const moons = [];
for (let y = a - 1; y <= b + 1; y++) for (const m of LunarYear.fromYear(y).getMonths()) {
  const s = Lunar.fromYmd(m.getYear(), m.getMonth(), 1).getSolar(); moons.push({ d: civ(s), gz: Lunar.fromYmd(m.getYear(), m.getMonth(), 1).getDayInGanZhi(), xiu: Lunar.fromYmd(m.getYear(), m.getMonth(), 1).getXiu() });
}
const uniq = [...new Map(moons.map((m) => [m.d, m])).values()].sort((x, y) => x.d - y.d);
const termAt = (N) => T0 + N * Q; // N=0：1623 冬至
const kOf = (t) => Math.round((t - T0) / Q);
const fmt = (t) => { const day = Math.floor(t); const mins = (t - day) * 1440; const tt = (mins + 60) % 1440; const zi = Math.floor(tt / 120); const half = tt % 120 >= 60 ? '正' : '初'; const ke = Math.floor((tt % 60) / 14.4); return { day, s: Z[zi] + half + '〇一二三四'[ke] }; };
const out = [];
let curYear = null, lastNo = 0;
for (let i = 0; i < uniq.length - 1; i++) {
  const m0 = uniq[i].d, m1 = uniq[i + 1].d;
  const terms = [];
  for (let N = kOf(m0) - 1; termAt(N) < m1 + 1; N++) { const t = termAt(N); const f = fmt(t); if (f.day >= m0 && f.day < m1) terms.push({ N, name: TERMS[((N % 24) + 24) % 24], dd: f.day - m0 + 1, s: f.s }); }
  const zhong = terms.find((x) => x.N % 2 === 0);
  let no, leap = false;
  if (zhong) { no = ((((zhong.N % 24) + 24) % 24) / 2 + 10) % 12 + 1; } else { no = lastNo; leap = true; }
  lastNo = no;
  // 年：正月初一所在公历年（正月所在月起算）
  const civYear = Solar.fromJulianDay(m0 - 0.5 + 0.5).getYear();
  if (no === 1 && !leap) curYear = Solar.fromJulianDay(m0).getYear();
  if (curYear === null || curYear < a || curYear > b) continue;
  // 朔日月建：按最近一个「节」（奇数 N）定
  const f1 = m0 + 0.99; let Nj = kOf(m0) + 1; while (termAt(Nj) > m0 + 1 - 1e-9 || Nj % 2 === 0) Nj--; // 节 N 奇数
  while (Math.floor(termAt(Nj + 2)) <= m0) Nj += 2;
  const jian = (((Nj - 1) / 2 % 12) + 12 + 0) % 12; // N=1 小寒→丑月
  const yueZhi = (jian + 1) % 12;
  const ri = Z.indexOf(uniq[i].gz[1]);
  const row = { 年: curYear, 月: (leap ? '閏' : '') + NUM[no], 大小: m1 - m0 === 30 ? '大' : '小', 朔: uniq[i].gz, 建除: JC[(ri - yueZhi + 12) % 12], 宿: XIU_T[uniq[i].xiu] || uniq[i].xiu, 節氣: terms.map((x) => DAY[x.dd] + x.s + x.name) };
  out.push(row);
  void f1; void civYear;
}
if (asJson) console.log(JSON.stringify(out));
else { let y = 0; for (const r of out) { if (r.年 !== y) { y = r.年; console.log(y); } console.log(`  ${r.月}月${r.大小} 初一${r.朔}${r.建除}${r.宿} ${r.節氣.join(' ')}`); } }
