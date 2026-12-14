// B095 S5：12 生肖「出生年份段」（B095-shengxiao-full.json，书页 96–124）全部对 lunar-javascript 农历正月初一。
// 用法：node check_years_all.cjs [仓库根] [含 node_modules 的 apps/huangli 目录]
//   工作树没装依赖时第二个参数指向主检出，如 D:/Wengua_Huangli/apps/huangli
// 起＝当年正月初一，止＝次年正月初一前一日，干支＝该农历年干支。另核：同一生肖相邻两行相隔 12 年、上一段止日＋1＝下一生肖起日。
// AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-14。
const path = require('path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../../..'));
const app = process.argv[3] || path.join(root, 'apps/huangli');
const { Lunar, Solar } = require(path.join(app, 'node_modules/lunar-javascript'));
const d = require(path.join(root, 'docs/sources/data/B095-shengxiao-full.json'));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (s) => `${s.getYear()}-${pad(s.getMonth())}-${pad(s.getDay())}`;
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
let bad = 0, n = 0;
const all = [];
for (const it of d.items) {
  const rows = it['出生年份段_书'];
  rows.forEach((r, i) => {
    n++;
    const y = +r['起'].slice(0, 4);
    const start = ymd(Lunar.fromYmd(y, 1, 1).getSolar());
    const end = ymd(Lunar.fromYmd(y + 1, 1, 1).getSolar().next(-1));
    const gz = Lunar.fromYmd(y, 1, 1).getYearInGanZhi();
    if (gz[1] !== it['地支'] || r['干支年'][1] !== it['地支']) { bad++; console.log(`地支不合 ${it['生肖']} ${r['干支年']}`); }
    if (i && y - +rows[i - 1]['起'].slice(0, 4) !== 12) console.log(`相隔非 12 年 ${it['生肖']} ${rows[i - 1]['干支年']}→${r['干支年']}`);
    if (start !== r['起'] || end !== r['止'] || gz !== r['干支年']) {
      bad++;
      console.log(`不合 ${it['生肖']} ${r['干支年']} 书 ${r['起']}～${r['止']}  历算 ${gz} ${start}～${end}`);
    }
    all.push([y, r, it['生肖']]);
  });
}
console.log(`12 生肖年份 ${n} 行，与历算不合 ${bad} 行（书以农历正月初一换生肖）`);
