// 官网专用，放在 build-kb 后。只保存公开预告，无个人资料、原始判定或会员详情。
import { mkdirSync, writeFileSync } from 'node:fs';
import { publicTopicMonth } from '../server/almanac';
import { answerOf, beijingToday, nextDay, nextMonth, topicEvents, type TopicPreview } from '../server/zeri';
import { judged } from '../server/zeriMonth';
import { RULESET_TAG, tierOf } from '../src/domain/almanacShared';

const start = Date.now();
const days = Array.from({ length: 135 }, (_, i) => ({
  date: beijingToday(new Date(start + i * 86400000)),
  rules: RULESET_TAG,
  events: {} as Record<string, TopicPreview>,
}));
for (const id of topicEvents) {
  // 同一事项连续 135 天共用不足八个月的计算。换事项后立即释放逐日判定。
  const cache = new Map<string, ReturnType<typeof publicTopicMonth>>();
  for (const { date, events } of days) {
    const month = date.slice(0, 7);
    const rows = [month, nextMonth(month), nextMonth(nextMonth(month))].map(m => {
      if (!cache.has(m)) cache.set(m, publicTopicMonth(m, id));
      return cache.get(m)!(date);
    });
    const day = rows[0].day;
    if (!day) throw Error('缺少专题当日等级 ' + date + ' ' + id);
    const months = rows.map(r => r.preview), at = nextDay(id, { day, months }) ? undefined : answerOf(id, date, months).date;
    events[id] = { day, months, ...(at ? { ans: { date: at, tier: tierOf(judged(id, at)) } } : {}) };
  }
}
const dir = 'dist/kb/zeri';
mkdirSync(dir, { recursive: true });
for (const row of days) {
  if (Object.keys(row.events).length !== topicEvents.length) throw Error('专题不全 ' + row.date);
  writeFileSync(dir + '/' + row.date + '.json', JSON.stringify(row));
}
console.log('公开专题', days[0].date, days.at(-1)!.date, topicEvents.length, '项 ×', days.length, '天', Date.now() - start, 'ms');
