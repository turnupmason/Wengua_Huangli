// B031 存疑核定（Y161–Y320）辅助：用 lunar-javascript（apps/huangli 依赖）推农历月朔与干支日，核史例日名。
// 今法推步（定朔、无中气置闰），与魏晋行用历可差一日或闰月位置不同，只用来判断「某月有无某干支日」。
// 用法（在仓库根目录）：
//   node docs/sources/scripts/B031-开元占经/yiwu_part2_lunar.cjs months 年 [干支]   列该年各月朔日、天数，及干支日所在
//   node docs/sources/scripts/B031-开元占经/yiwu_part2_lunar.cjs scan 起年 止年 干支  列各年该干支日（年 月 日 当日20时北京时间对应的JD）
// JD 输出可直接交 yiwu_part2_planet.py 算月亮、行星黄经。
const path = require('path');
const { LunarYear, Lunar } = require(path.join(__dirname, '../../../../apps/huangli/node_modules/lunar-javascript'));
const [mode, ...a] = process.argv.slice(2);
function months(y, gz) {
  for (const m of LunarYear.fromYear(y).getMonths()) {
    if (m.getYear() !== y) continue;
    const mi = m.getMonth(), first = Lunar.fromYmd(y, mi, 1);
    let hit = '';
    if (gz) for (let d = 1; d <= m.getDayCount(); d++) {
      const x = Lunar.fromYmd(y, mi, d);
      if (x.getDayInGanZhi() === gz) hit = ` ${gz}=第${d}日 ${x.getSolar().toYmd()} JD${x.getSolar().getJulianDay()}`;
    }
    console.log(`${y}年${mi < 0 ? '闰' + -mi : mi}月 朔${first.getDayInGanZhi()} ${first.getSolar().toYmd()} ${m.getDayCount()}天${hit}`);
  }
}
if (mode === 'months') months(Number(a[0]), a[1]);
else if (mode === 'scan') {
  for (let y = Number(a[0]); y <= Number(a[1]); y++) for (const m of LunarYear.fromYear(y).getMonths()) {
    if (m.getYear() !== y) continue;
    const mi = m.getMonth();
    for (let d = 1; d <= m.getDayCount(); d++) {
      const x = Lunar.fromYmd(y, mi, d);
      if (x.getDayInGanZhi() === a[2]) console.log(y, mi < 0 ? '闰' + -mi : mi, d, x.getSolar().getJulianDay() + 0.5);
    }
  }
} else { console.error('用法见文件头'); process.exit(1); }
// 自检：正元二年（255）闰正月甲申朔（Y253 所用）
if (mode === 'months' && a[0] === '255') {
  const m = LunarYear.fromYear(255).getMonths().find(m => m.getYear() === 255 && m.getMonth() === -1);
  if (!m || Lunar.fromYmd(255, -1, 1).getDayInGanZhi() !== '甲申') throw new Error('自检失败');
}
