// B094 S7：本书历法口径与现行判定不同处的影响天数（2025–2028，与 CHANGES 对照表同一窗口）。
// 用法：LUNAR_JS=<lunar-javascript 目录> node s7_compare.cjs   （缺省取工作树 apps/huangli/node_modules）
// 比的是：①附录页眉年干支／生肖／年九星按春节换年 vs 现行按立春（yuxiaji.ts dayFacts、today-extra.ts 年家紫白）；
//        ②附录底栏月干支按农历月 vs 现行按节气月（dayFacts monthGanzhi）；
//        ③本书 p040「土当令四季末各 18 日」vs 现行土王用事（yuxiaji.ts tuWangSpans：四立前黄经 18°）；
//        ④附录建除在交节日的取法（抽录 7 处）vs 现行（getZhiXing，交节当天按新月）——由 check_lifa.cjs 逐格比，这里只数交节日。
// 只读，不改任何现行代码。AI 录入整理；创始人 2026-12-06 授权默认审定。
'use strict';
const path = require('path');
const { Solar, ShouXingUtil } = require(process.env.LUNAR_JS || path.join(__dirname, '../../../../apps/huangli/node_modules/lunar-javascript'));
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
const J2000 = 2451545;
function tuWangSpans(year) { // 照抄 yuxiaji.ts tuWangSpans 的算法（只读复核）
  const table = Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable();
  return ['立春', '立夏', '立秋', '立冬'].map((name) => {
    const li = table[name];
    const t0 = li.getJulianDay() - J2000;
    const k0 = Math.round(((t0 + 293) / 365.2422) * 24);
    const k = [k0 - 1, k0, k0 + 1].reduce((a, b) => (Math.abs(ShouXingUtil.qiAccurate((b * Math.PI) / 12) - t0) < Math.abs(ShouXingUtil.qiAccurate((a * Math.PI) / 12) - t0) ? b : a));
    const tw = Solar.fromJulianDay(J2000 + ShouXingUtil.qiAccurate((k * Math.PI) / 12 - Math.PI / 10));
    return [tw.toYmd(), li.toYmd(), li.next(-18).toYmd()];
  });
}
let n = 0, yearDiff = 0, monthDiff = 0, tuApp = 0, tuBook = 0, tuDiff = 0;
const perYear = {}, tuLen = [];
for (let y = 2025; y <= 2028; y++) for (const [a, li, b] of tuWangSpans(y)) tuLen.push(`${li.slice(0, 7)} 现行 ${a} 起，书 ${b} 起`);
for (let s = Solar.fromYmd(2025, 1, 1); s.getYear() < 2029; s = s.next(1)) {
  const l = s.getLunar(), d = s.toYmd(); n++;
  if (l.getYearInGanZhi() !== l.getYearInGanZhiByLiChun()) { yearDiff++; perYear[s.getYear()] = (perYear[s.getYear()] || 0) + 1; }
  const lm = Math.abs(l.getMonth()), yg = GAN.indexOf(l.getYearGan());
  if (GAN[((yg % 5) * 2 + 2 + lm - 1) % 10] + ZHI[(lm + 1) % 12] !== l.getMonthInGanZhi()) monthDiff++;
  const sp = tuWangSpans(s.getYear());
  const app = sp.some(([a, li]) => d >= a && d < li), book = sp.some(([, li, b]) => d >= b && d < li);
  tuApp += app; tuBook += book; tuDiff += app !== book;
}
console.log(`窗口 2025-01-01～2028-12-31 共 ${n} 天`);
console.log(`① 年干支／生肖／年九星：春节换年与立春换年不同 ${yearDiff} 天 ${JSON.stringify(perYear)}`);
console.log(`② 月干支：农历月与节气月不同 ${monthDiff} 天`);
console.log(`③ 土旺：现行 ${tuApp} 天，书「四立前 18 日」${tuBook} 天，不同 ${tuDiff} 天`);
console.log('   ' + tuLen.join('；'));
