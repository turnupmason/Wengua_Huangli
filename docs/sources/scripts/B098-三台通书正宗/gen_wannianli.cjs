// 用 lunar-javascript（apps/huangli 依赖，只读调用）推 1624–1683（天启四年甲子—康熙二十二年癸亥）每月
// 大小、朔日干支、朔日建除、朔日值宿、两节气（月内日＋时辰初正），供与《三台通书正宗》首卷下「未來流年」逐格比对。
// 用法：node gen_wannianli.cjs [起年=1624] [止年=1683] > 推算.txt
const path = require('path');
const { Lunar, LunarYear, Solar } = require(path.resolve(__dirname, '../../../../apps/huangli/node_modules/lunar-javascript'));
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const DAY = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
const NUM = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
function shichen(h, mi) { // 23–1 子；奇数整点为某时初、偶数整点为某时正
  const t = h * 60 + mi; const idx = Math.floor(((t + 60) % 1440) / 120); const half = ((t + 60) % 120) >= 60 ? '正' : '初';
  return ZHI[idx] + half;
}
const a = +(process.argv[2] || 1624), b = +(process.argv[3] || 1683);
const out = [];
for (let y = a; y <= b; y++) {
  const ly = LunarYear.fromYear(y);
  const months = ly.getMonths().filter((m) => m.getYear() === y);
  const rows = [];
  for (const m of months) {
    const mm = m.getMonth(); const l1 = Lunar.fromYmd(y, mm, 1);
    const jq = [];
    for (let d = 1; d <= m.getDayCount(); d++) {
      const l = Lunar.fromYmd(y, mm, d); const name = l.getJieQi();
      if (name) {
        const s = l.getJieQiTable()[name]; // Solar with time
        jq.push(DAY[d] + shichen(s.getHour(), s.getMinute()) + name);
      }
    }
    rows.push({ 月: (mm < 0 ? '閏' : '') + NUM[Math.abs(mm)], 大小: m.getDayCount() === 30 ? '大' : '小', 朔: l1.getDayInGanZhi(), 建除: l1.getZhiXing(), 宿: l1.getXiu(), 节气: jq });
  }
  out.push({ 公历年: y, 干支: Lunar.fromYmd(y, 1, 1).getYearInGanZhi(), months: rows });
}
if (require.main === module) {
  for (const yr of out) console.log(yr.公历年 + ' ' + yr.干支 + '\n  ' + yr.months.map((r) => `${r.月}${r.大小} ${r.朔}${r.建除}${r.宿} ${r.节气.join(' ')}`).join('\n  '));
}
module.exports = { gen: () => out };
