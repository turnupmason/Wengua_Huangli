import { appendFileSync } from 'node:fs';
import { TODAY, add, opened } from './kit';
import { KNOWN } from './known';
import { missed, uniq, type Plan } from './cross';
import type { Hit, Root } from './rules';

export const FULL = process.env.ONE_VOICE === 'full';
const [SHARD, OF] = (process.env.ONE_VOICE_SHARD ?? '1/1').split('/').map(Number);
/** 全套分几份跑时，只有第一份跑那些和日子无关的。 */
export const FIRST = SHARD === 1;
const OUT = process.env.ONE_VOICE_OUT;
/** 抽样的日子：试用者撞见过矛盾的那些天。 */
const SAMPLE = ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-26', '2026-12-28', '2027-01-09', '2027-01-12', '2027-01-16', '2027-01-23', '2027-02-05', '2027-02-13'];
export const plan: Plan = {
  full: FULL,
  days: FULL ? Array.from({ length: 60 }, (_, i) => add(TODAY, i)).filter((_, i) => i % OF === SHARD - 1) : SAMPLE,
  months: ['2026-12', '2027-01', '2027-02'].filter((_, i) => !FULL || OF < 3 || i === (SHARD - 1) % 3).filter(() => !FULL || OF < 3 || SHARD <= 3),
};
/** 有不合格的就报错：哪天、哪件事、哪两处、各说了什么。KNOWN 只标出归谁修，不放行。 */
export function report(r: Root, hits: Hit[]) {
  const hs = uniq(hits);
  if (OUT) for (const h of hs) appendFileSync(OUT, `${JSON.stringify({ id: r.id, ...h })}\n`);
  if (!hs.length) return;
  const head = `${r.say}\n${KNOWN[r.id] ? `【已知·归 ${KNOWN[r.id]} 组，修好前一直红】` : '【新冒出来的】'}共 ${hs.length} 处${hs.length > 6 ? '，先列 6 处' : ''}：`;
  throw new Error([head, ...hs.slice(0, 6).map((h) => `  ${h.at}\n    ${h.a[0]}：${h.a[1]}\n    ${h.b[0]}：${h.b[1]}`)].join('\n'));
}
const t0 = performance.now();
export const done = () => console.log(`「一处一个说法」${FULL ? `全套第 ${SHARD}/${OF} 份` : '抽样'}：打开 ${opened} 屏，用了 ${Math.round((performance.now() - t0) / 1000)} 秒${missed.size ? `\n屏上没找到要比的话（改了说法，检查也要跟着改）：${[...missed].join('；')}` : ''}`);
