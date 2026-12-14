// B011 又卷六 未来流年 今推对照：读 j05-09-build.py 写出的逐年逐月 JSON（同治三年甲子＝1864 起 60 年），
// 用 lunar-javascript 1.7.7（apps/huangli/node_modules）推该农历月的朔日干支、大小、十一／廿一日支与月内节气所在日，输出同形 JSON。
// 运行：node docs/sources/scripts/B011-象吉通书/j05-09-liunian-check.cjs <输入.json>（由 j05-09-build.py 调用）
const path = require('path');
const { LunarYear, Solar } = require(path.resolve(__dirname, '../../../../apps/huangli/node_modules/lunar-javascript'));
const yrs = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const MN = { 正: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
const DN = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五',
  '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const out = yrs.map((ms, i) => {
  const Y = 1864 + i;
  return ms.map(m => {
    const leap = m['月'].startsWith('闰');
    const mn = MN[m['月'].replace('闰', '')];
    let lm = null;
    for (const x of LunarYear.fromYear(Y).getMonths()) if (x.getYear() === Y && x.getMonth() === (leap ? -mn : mn)) lm = x;
    if (!lm) return { 无此月: true };
    const jd = lm.getFirstJulianDay();
    const L = k => Solar.fromJulianDay(jd + k).getLunar();
    const jq = {};
    for (let k = 0; k < lm.getDayCount(); k++) { const j = L(k).getJieQi(); if (j) jq[j] = DN[k]; }
    return { 朔: L(0).getDayInGanZhi(), 大小: lm.getDayCount() === 30 ? '大' : '小', 十一日支: L(10).getDayZhi(), 廿一日支: L(20).getDayZhi(), 节气: jq };
  });
});
process.stdout.write(JSON.stringify(out));
