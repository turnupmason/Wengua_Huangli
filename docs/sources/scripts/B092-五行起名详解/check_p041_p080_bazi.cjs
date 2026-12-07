// B092《五行起名详解》PDF p041–p080：用 lunar-javascript 回验书中八字（第三、四章正文例与第五章实例 1–15）。
// 用法：node check_p041_p080_bazi.cjs [仓库根目录]   （先跑 build_p041_p080.py 生成 B092-shili.json）
// 排法：lunar-javascript 默认（节气换月、立春换年；23 点后日柱仍记当日、时干按次日起＝夜子时）。
// 阴历输入按 Lunar.fromYmdHms（闰月记负数）换成公历后排盘。出生地真太阳时书只在乌鲁木齐一例提到，该例用整理者折算的地方时。
// AI 录入整理；创始人 2026-12-06 授权默认审定。整理：Claude，2026-12-07。
const path = require('path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../../..'));
const { Solar, Lunar } = require(path.join(root, 'apps/huangli/node_modules/lunar-javascript'));
const data = require(path.join(root, 'docs/sources/data/B092-shili.json'));

function bazi(t) {
  const [d, hm] = (t.check_ymdhm || t.ymdhm).split(' ');
  const [y, m, dd] = d.split('-').map(Number);
  const [h, mi] = hm.split(':').map(Number);
  const solar = t.calendar === '阴历'
    ? Lunar.fromYmdHms(y, t.leap ? -m : m, dd, h, mi, 0).getSolar()
    : Solar.fromYmdHms(y, m, dd, h, mi, 0);
  const e = solar.getLunar().getEightChar();
  return { bz: [e.getYear(), e.getMonth(), e.getDay(), e.getTime()], solar: solar.toYmdHms() };
}

let bad = 0, n = 0;
const rows = [...data.bazi_examples.map(b => [b.page + ' ' + b.desc, b]),
              ...data.shili.map(s => [`例${s.no} ${s.title}`, s])];
for (const [label, x] of rows) {
  const r = bazi(x.time);
  const ok = r.bz.join() === x.bazi.join();
  n++; bad += !ok;
  console.log(`${ok ? 'OK ' : 'ERR'} ${label}：书 ${x.bazi.join(' ')}｜算 ${r.bz.join(' ')}（公历 ${r.solar}）`);
}
console.log(`八字回验 ${n} 例，不合 ${bad} 例`);
process.exit(bad ? 1 : 0);
