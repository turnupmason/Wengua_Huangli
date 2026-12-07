// B095 书页 96–115 各生肖「出生日期」年份段 ↔ lunar-javascript 农历正月初一（起）与次年正月初一前一日（止）。
// 用法：node check_years_p085_p126.cjs [仓库根]   需 apps/huangli/node_modules/lunar-javascript
const path = require('path');
const root = process.argv[2] || path.resolve(__dirname, '../../../..');
const { Lunar } = require(path.join(root, 'apps/huangli/node_modules/lunar-javascript'));
const d = require(path.join(root, 'docs/sources/data/B095-shengxiao.json'));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (s) => `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())}`;
let bad = 0, n = 0;
for (const it of d.items) for (const r of it['出生年份段_书']) {
  const y = +r['起'].slice(0, 4);
  const start = ymd(Lunar.fromYmd(y, 1, 1).getSolar());
  const end = ymd(Lunar.fromYmd(y + 1, 1, 1).getSolar().next(-1));
  const gz = Lunar.fromYmd(y, 1, 1).getYearInGanZhi();
  n++;
  if (start !== r['起'] || end !== r['止'] || gz !== r['干支年']) {
    bad++;
    console.log(`${it['生肖']} ${r['干支年']} 书 ${r['起']}～${r['止']}  历算 ${gz} ${start}～${end}`);
  }
}
console.log(`共 ${n} 行，与历算不合 ${bad} 行`);
