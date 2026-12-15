// B044《大六壬指南》S7：本书与现行择时口径相交的两处，逐日实算 2025-01-01～2028-12-31 有几天不同。
// ① 月将按中气换（段 3「正月雨水后……入亥宫，乃登明将」）：现行 shichen.ts shichenOf 用 getPrevQi(true) 取前一中气，
//    再到 B007-p269-305.json「贵登天门时_图」cols 找月将列。比：本书 B044-yuejiang.json 按同一中气查得的将 是否＝现行列名里的将。
// ② 月将加时（段 3「以此值月之将而加来人所占之正时上顺布十二宫辰」）：贵人临天门（亥）之时＝月将＋(亥−贵人支)。
//    比：按本书加时法推得的时辰 是否＝现行「贵登天门时_图」该格（贵人支用现行协纪「天乙贵人」表，本书未列贵人表）。
// 用法：node b044_s7_check.cjs <仓库根>   只读，不改任何文件。
const path = require('path');
const root = path.resolve(process.argv[2]);
const { Solar } = require(path.join(root, 'apps/huangli/node_modules/lunar-javascript'));
const X = require(path.join(root, 'apps/huangli/server/data/B007-p269-305.json'));
const YJ = require(path.join(root, 'docs/sources/data/B044-yuejiang.json')).rows;
const Z = '子丑寅卯辰巳午未申酉戌亥', G = '甲乙丙丁戊己庚辛壬癸';
const tu = X['贵登天门时_图'], ty = X['天乙贵人'].rows;
const byQi = Object.fromEntries(YJ.map((r) => [r['中气'], r['宫']]));
let days = 0, d1 = 0, d2 = 0;
const ex = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
  const dt = new Date(t), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
  const lunar = Solar.fromYmd(y, m, d).getLunar();
  const qi = lunar.getPrevQi(true).getName();
  const col = tu.cols.findIndex((c) => c.startsWith(qi));
  const appJiang = tu.cols[col].slice(-2, -1);
  const ourJiang = byQi[qi];
  days++;
  if (appJiang !== ourJiang) { d1++; ex.push(`${y}-${m}-${d} ${qi}: 现行${appJiang} 本书${ourJiang}`); }
  const gan = lunar.getDayGan(), gi = G.indexOf(gan);
  const key = gan === '戊' || gan === '庚' ? '戊庚' : gan;
  for (const [yy, row] of [['阳', '阳贵(昼)'], ['阴', '阴贵(夜)']]) {
    const gui = ty[row][gi];
    const want = Z[(Z.indexOf(ourJiang) + 11 - Z.indexOf(gui) + 24) % 12];
    if (tu.rows[key + yy][col] !== want) { d2++; ex.push(`${y}-${m}-${d} ${gan}${yy}: 现行${tu.rows[key + yy][col]} 推得${want}`); }
  }
}
console.log(`逐日 ${days} 天：① 月将不同 ${d1} 天；② 贵人临亥之时（阳、阴各一）不同 ${d2} 处`);
ex.slice(0, 10).forEach((s) => console.log('  ' + s));
if (d1 || d2) process.exitCode = 1;
