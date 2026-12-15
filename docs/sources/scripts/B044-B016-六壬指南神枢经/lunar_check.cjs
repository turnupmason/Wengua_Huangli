// B016 三个带年份的例课：查哪些年份的农历日期与日干支相合，并看当天已过哪个中气（核月将）。
// 用法：node lunar_check.cjs <lunar-javascript 目录>（只读用仓库 apps/huangli/node_modules/lunar-javascript）
const { Lunar } = require(process.argv[2]);
const ZQ = ['雨水','春分','谷雨','小满','夏至','大暑','处暑','秋分','霜降','小雪','冬至','大寒'];
const JIANG = '亥戌酉申未午巳辰卯寅丑子';
const cases = [
  { 段: 3, 年: '庚子', 月: 7, 日: 13, 日干支: '甲寅', 原书将: '巳' },
  { 段: 11, 年: '庚午', 月: 12, 日: 24, 日干支: '甲戌', 原书将: '子' },
  { 段: 18, 年: '庚申', 月: 3, 日: 28, 日干支: '甲子', 原书将: '酉' },
];
for (const c of cases) {
  const hits = [];
  for (let y = 1; y <= 3000; y++) {
    let l;
    try { l = Lunar.fromYmd(y, c.月, c.日); } catch { continue; }
    if (l.getYearInGanZhi() !== c.年 || l.getDayInGanZhi() !== c.日干支) continue;
    // 当天之前最近的中气
    const qi = l.getPrevQi(true).getName();
    const j = ZQ.includes(qi) ? JIANG[ZQ.indexOf(qi)] : null;
    hits.push(`${y}(${l.getSolar().toYmd()} 前一中气${qi}→${j}将${j === c.原书将 ? '合' : '不合'})`);
  }
  console.log(`段${c.段} ${c.年}年${c.月}月${c.日}日${c.日干支}：${hits.length ? hits.join('；') : '1–3000 年无相合年份'}`);
}
