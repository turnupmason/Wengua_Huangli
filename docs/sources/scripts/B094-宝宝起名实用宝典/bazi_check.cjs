// B094 第 1 章 16 例八字回验（lunar-javascript 1.7.7，取 apps/huangli/node_modules）。
// 用法：node bazi_check.cjs [仓库根]   默认按本文件位置推仓库根。
// 夜子时（23 点后）按书例十五：日柱不换、时干按次日起（lunar-javascript sect 2）。
const path = require('path');
const fs = require('fs');
const root = process.argv[2] || path.resolve(__dirname, '../../../..');
const { Solar, Lunar } = require(process.env.LUNAR_JS || path.join(root, 'apps/huangli/node_modules/lunar-javascript'));  // 工作树未装依赖时用 LUNAR_JS 指向主检出的 lunar-javascript
const ex = JSON.parse(fs.readFileSync(path.join(root, 'docs/sources/data/B094-shili.json'), 'utf8')).examples;
// 例号 → [阳/阴, 年, 月(闰月为负), 日, 时, 分]；例十一「1989 后 6 月」按阴历六月初八
const T = {1: ['S', 2007, 9, 10, 0, 47], 2: ['S', 2000, 9, 12, 5, 35], 3: ['S', 2002, 6, 17, 3, 40], 4: ['S', 2007, 7, 31, 11, 46],
  5: ['S', 2001, 4, 23, 11, 30], 6: ['S', 2007, 7, 2, 21, 45], 7: ['S', 2007, 7, 25, 19, 3], 8: ['L', 2006, 8, 21, 16, 50],
  9: ['S', 2007, 5, 1, 8, 35], 10: ['S', 1997, 11, 27, 11, 44], 11: ['L', 1989, 6, 8, 18, 0], 12: ['S', 2007, 8, 26, 9, 23],
  13: ['S', 2007, 8, 9, 22, 0], 14: ['L', 2004, -2, 16, 12, 20], 15: ['S', 2007, 9, 11, 23, 10], 16: ['L', 1973, 4, 5, 2, 0]};
const KNOWN = {1: '月柱书作己卯，按节气应为己酉'};
let bad = 0;
for (const e of ex) {
  const [k, y, m, d, h, mi] = T[e.no];
  const lunar = k === 'S' ? Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar() : Lunar.fromYmdHms(y, m, d, h, mi, 0);
  const ec = lunar.getEightChar();
  ec.setSect(2);
  const got = [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()];
  const same = got.join() === e.bazi.join();
  const ok = same || (KNOWN[e.no] && got.filter((x, i) => x !== e.bazi[i]).length === 1);
  if (!ok) bad++;
  console.log(`例${e.no} ${lunar.getSolar().toYmd()} 书 ${e.bazi.join(' ')} 算 ${got.join(' ')} ${same ? '合' : (KNOWN[e.no] || '不合')}`);
}
process.exit(bad ? 1 : 0);
