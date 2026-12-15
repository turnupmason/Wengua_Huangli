// 《武经总要》（待定）「反支日」每六日一见 与 现行 isFanZhi（yuxiaji.ts，只取当月第一个反支日）比较，算 2025–2028 影响天数。
// 用法（在 apps/huangli 下）：node ../../docs/sources/scripts/B099-武经总要/fanzhi-impact.mjs
// 只读；建除用 lunar-javascript getZhiXing() 估计（与 App 交节日口径可能差个别天）。
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/');
const { Solar } = require('lunar-javascript');
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
let extra = 0, extraDingCheng = 0, extra30 = 0, cur = 0, both = 0;
for (let d = new Date(Date.UTC(2025, 0, 1)); d < new Date(Date.UTC(2029, 0, 1)); d.setUTCDate(d.getUTCDate() + 1)) {
  const s = Solar.fromYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  const l = s.getLunar();
  const day = l.getDay();
  const first = s.next(-(day - 1)).getLunar().getDayZhi();
  const f = 6 - Math.floor(ZHI.indexOf(first) / 2); // 当月第一个反支日（现行）
  const isCur = day === f;
  const isWj = day >= f && (day - f) % 6 === 0; // 武经：其后每六日
  if (isCur) cur++;
  if (isCur && isWj) both++;
  if (isWj && !isCur) { extra++; if (day === 30) extra30++; if ('定成'.includes(l.getZhiXing())) extraDingCheng++; }
}
console.log(JSON.stringify({ 现行反支日数: cur, 武经反支日数: cur + extra, 武经多出: extra, 其中三十日: extra30, 多出且为定成日: extraDingCheng, 现行均在武经内: both === cur }));
if (both !== cur) process.exitCode = 1;
