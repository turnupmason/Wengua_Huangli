// 启动页只需北京日期的望日和搜索「七夕」的日期。复用原算法生成，不让整个历法库阻塞首屏。
// 更新历法库或月相算法后运行 npx vite-node scripts/build-startup-calendar.ts 并跑 startup-calendar 测试。
import { writeFileSync } from 'node:fs';
import { Lunar, LunarYear, Solar } from 'lunar-javascript';
import { localDay, phaseMs } from '../src/domain/moon';

const full: number[] = [];
for (let k = -1300; k <= 1300; k++) {
  const date = localDay(phaseMs(k, 2));
  if (date >= '1901-01-01' && date <= '2100-12-31') full.push(Date.parse(date) / 86400000);
}
const qixi = Array.from({ length: 202 }, (_, i) => Lunar.fromYmd(i + 1900, 7, 7).getSolar().toYmd().slice(5));
// 相邻望日只相差 29 或 30 个公历日。保留首日与间距，避免首屏下载数千个长整数。
const steps = full.slice(1).map((day, i) => {
  const gap = day - full[i];
  if (gap !== 29 && gap !== 30) throw Error('望日间距异常：' + gap);
  return gap - 29;
}).join('');
writeFileSync('src/domain/startupCalendar.json', JSON.stringify({ first: full[0], steps, qixi }) + '\n');
// 搜索里说「下一次初一、尾牙、中秋是几号」用（searchAsk.ts，随搜索词典一起懒加载）：每个农历年 [春节, 闰几月（0 没有）, 各月大小（1 = 三十天）]。
const years = Object.fromEntries(Array.from({ length: 38 }, (_, i) => 2023 + i).map((y) => {
  const ms = LunarYear.fromYear(y).getMonthsInYear();
  return [y, [Lunar.fromYmd(y, 1, 1).getSolar().toYmd(), Math.max(0, -Math.min(...ms.map((m: { getMonth(): number; getDayCount(): number }) => m.getMonth()))), ms.map((m: { getMonth(): number; getDayCount(): number }) => m.getDayCount() - 29).join('')]];
}));
writeFileSync('src/domain/lunarYears.json', JSON.stringify(years) + '\n');
// 整张农历表（src/domain/lunarLite.ts 用）：months 每年四个 36 进制字，低 13 位是各月大小，再往上是闰几月；terms 每年十六个节气（分、至、十二节）比最早那天晚几天。
const span = Array.from({ length: 202 }, (_, i) => 1900 + i);
const months = span.map((y) => {
  const ms = LunarYear.fromYear(y).getMonthsInYear() as { getMonth(): number; getDayCount(): number }[];
  return (ms.reduce((v, m, i) => v | ((m.getDayCount() - 29) << i), 0) | (Math.max(0, ...ms.map((m) => -m.getMonth())) << 13)).toString(36).padStart(4, '0');
}).join('');
const FIRST = { 立春: '02-03', 春分: '03-19', 清明: '04-04', 立夏: '05-04', 夏至: '06-20', 立秋: '08-06', 秋分: '09-22', 立冬: '11-06', 冬至: '12-21', 小寒: '01-04', 惊蛰: '03-04', 芒种: '06-04', 小暑: '07-05', 白露: '09-06', 寒露: '10-07', 大雪: '12-06' };
const terms = span.map((y) => {
  const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
  return Object.entries(FIRST).map(([n, md]) => {
    const gap = (Date.parse(t[n === '冬至' ? 'DONG_ZHI' : n].toYmd()) - Date.parse(`${y}-${md}`)) / 86400000;
    if (gap < 0 || gap > 9) throw Error(`节气日期异常：${y} ${n} ${gap}`);
    return gap;
  }).join('');
}).join('');
writeFileSync('src/domain/lunarTable.json', JSON.stringify({ first: Date.parse(Lunar.fromYmd(1900, 1, 1).getSolar().toYmd()) / 86400000, months, terms }) + '\n');
