// B013 S5：卷二万年历 1864–1923（B013-v2-wannianli.json）逐月与 lunar-javascript 1.7.7（现行历法库，寿星万年历口径）比对：
// 月序（含闰月）、大小、朔日干支。用法（仓库根）：node docs/sources/scripts/B013-鳌头通书/s5_wannianli.cjs
const path = require('path');
const { LunarYear } = require(path.resolve('apps/huangli/node_modules/lunar-javascript'));
const W = require(path.resolve('docs/sources/data/B013-v2-wannianli.json')).years;
const MN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
let n = 0, ok = 0; const bad = [];
for (const y of W) {
  const ly = LunarYear.fromYear(y['公历年']);
  const lib = ly.getMonths().filter((m) => m.getYear() === y['公历年']);
  const libLabel = lib.map((m) => (m.isLeap() ? '閏' : '') + MN[Math.abs(m.getMonth()) - 1]);
  const bookLabel = y.months.map((m) => m['月']);
  if (libLabel.join() !== bookLabel.join()) bad.push(`${y['干支']}(${y['公历年']}) 月序：书 ${bookLabel.join(' ')}｜库 ${libLabel.join(' ')}`);
  for (const m of y.months) {
    n++;
    const i = libLabel.indexOf(m['月']);
    if (i < 0) { bad.push(`${y['干支']} ${m['月']}月：库无此月`); continue; }
    const lm = lib[i];
    const big = lm.getDayCount() === 30 ? '大' : '小';
    const shuo = require(path.resolve('apps/huangli/node_modules/lunar-javascript')).Solar.fromJulianDay(lm.getFirstJulianDay()).getLunar().getDayInGanZhi();
    const d = [];
    if (big !== m['大小']) d.push(`大小 书${m['大小']} 库${big}`);
    if (shuo !== m['朔']) d.push(`朔 书${m['朔']} 库${shuo}`);
    if (d.length) bad.push(`${y['干支']}(${y['公历年']}) ${m['月']}月：${d.join('；')}`); else ok++;
  }
}
console.log(`万年历 ${W.length} 年 ${n} 月；与库全合 ${ok} 月；不合 ${bad.length} 条：`);
for (const b of bad) console.log('  ' + b);
