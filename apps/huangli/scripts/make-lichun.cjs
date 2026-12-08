/**
 * 重生成 src/domain/lichun.ts 的立春时刻表（1900–2100，每年 5 位：2 月几日、几点、几分，北京时间）。
 * 即 lunar-javascript getYearInGanZhiExact 换年的那一分钟。用法（在 apps/huangli 下）：node scripts/make-lichun.cjs
 * 输出按 100 字一行，贴回 lichun.ts 的 LICHUN；tests/lichun.test.ts 会逐年对照。
 */
const { Solar } = require('lunar-javascript');
const gz = (y, d, h, mi) => Solar.fromYmdHms(y, 2, d, h, mi, 0).getLunar().getYearInGanZhiExact();
let out = '';
for (let y = 1900; y <= 2100; y++) {
  const old = gz(y, 1, 0, 0);
  if (gz(y, 10, 0, 0) === old) throw new Error(`${y} 年 2 月 1–10 日没有换年`);
  let lo = 0;
  let hi = 9 * 1440; // 2 月 1 日 0:00 起的分钟数
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const r = mid % 1440;
    if (gz(y, 1 + Math.floor(mid / 1440), Math.floor(r / 60), r % 60) === old) lo = mid + 1;
    else hi = mid;
  }
  const r = lo % 1440;
  out += String(1 + Math.floor(lo / 1440)) + String(Math.floor(r / 60)).padStart(2, '0') + String(r % 60).padStart(2, '0');
}
console.log(out.match(/.{1,100}/g).map((s) => `  '${s}',`).join('\n'));
