// B016 S7：本书例课反推的「庚日贵人午寅」（庚辛逢马虎）若取代现行「庚日丑未」（xiangzhu.ts GUI、协纪天乙贵人），2025–2028 逐日实算会动到几天。
// 只读，不改代码。用法：node b016_s7_impact.cjs <lunar-javascript 目录>（仓库 apps/huangli/node_modules/lunar-javascript）
// ① 时辰：shichen.ts 按协纪阳贵、阴贵标「天乙贵人」时，只在日干为庚的日子变（丑未两时去、午寅两时来）。
// ② 日子：xiangzhu.ts「本命贵人在日支」只对生年干为庚的事主、日支在丑未（现行）或午寅（本书）的日子变。
// AI 录入整理；创始人 2026-12-06 授权默认审定。
const { Solar } = require(process.argv[2]);
let all = 0, geng = 0, zhiOld = 0, zhiNew = 0;
for (let s = Solar.fromYmd(2025, 1, 1); s.getYear() <= 2028; s = s.next(1)) {
  const gz = s.getLunar().getDayInGanZhi();
  all++;
  if (gz[0] === '庚') geng++;
  if ('丑未'.includes(gz[1])) zhiOld++;
  if ('午寅'.includes(gz[1])) zhiNew++;
}
console.log(JSON.stringify({ 天数: all, 庚日: geng, 日支丑未: zhiOld, 日支午寅: zhiNew, 生年庚的事主本命贵人日变动: zhiOld + zhiNew }));
