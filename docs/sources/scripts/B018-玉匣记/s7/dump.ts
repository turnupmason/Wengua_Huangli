/** B018 S7：按 B018_KEY 的 touch／events，逐日算玉匣记专项等级与综合等级（2025-01-01～2028-12-31），JSON 打到标准输出。 */
import { PATCHES } from './patches';
import { dayFacts, judge, EVENTS } from '../../../../../apps/huangli/server/yuxiaji';
import { duizhaoOf } from '../../../../../apps/huangli/server/duizhao';
import { zongheOf } from '../../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../../apps/huangli/src/domain/almanacShared';

const p = PATCHES[process.env.B018_KEY!];
const evs = (p.events[0] === 'ALL' ? [...EVENTS.map((e) => e.id), 'qifu'] : p.events) as EventId[];
const out: Record<string, string> = {};
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
  const d = new Date(t).toISOString().slice(0, 10);
  const f = dayFacts(d);
  if (!p.touch(f)) continue;
  for (const ev of evs) {
    const lv = judge(ev, d, undefined, f).level;
    out[`${d} ${ev}`] = `${lv}/${zongheOf(d, ev, lv, f, duizhaoOf(d, ev, f)).tier}`;
  }
}
console.log('@@' + JSON.stringify(out));
