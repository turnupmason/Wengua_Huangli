// 启动页只需北京日期的望日和搜索「七夕」的日期。复用原算法生成，不让整个历法库阻塞首屏。
// 更新历法库或月相算法后运行 npx vite-node scripts/build-startup-calendar.ts 并跑 startup-calendar 测试。
import { writeFileSync } from 'node:fs';
import { Lunar } from 'lunar-javascript';
import { localDay, phaseMs } from '../src/domain/moon';

const full: number[] = [];
for (let k = -1300; k <= 1300; k++) {
  const date = localDay(phaseMs(k, 2));
  if (date >= '1901-01-01' && date <= '2100-12-31') full.push(Date.parse(date) / 86400000);
}
const qixi = Array.from({ length: 202 }, (_, i) => Lunar.fromYmd(i + 1900, 7, 7).getSolar().toYmd().slice(5));
writeFileSync('src/domain/startupCalendar.json', JSON.stringify({ full, qixi }) + '\n');
