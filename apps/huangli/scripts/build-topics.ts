// 官网专用，放在 build-kb 后。只保存公开预告，无个人资料、原始判定或会员详情。
import { mkdirSync, writeFileSync } from 'node:fs';
import { publicTopicMonth } from '../server/almanac';
import { answerAt, at0, beijingToday, nextMonth, topicEvents, type TopicPreview } from '../server/zeri';
import { monthWindow, overHour, wedMonth, type WedYear } from '../server/zeriMonth';
import { RULESET_TAG } from '../src/domain/almanacShared';

const start = Date.now();
const days = Array.from({ length: 135 }, (_, i) => ({
  date: beijingToday(new Date(start + i * 86400000)),
  rules: RULESET_TAG,
  events: {} as Record<string, TopicPreview>,
  wed: {} as WedYear,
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
    const months = rows.map(r => r.preview), ans = answerAt(id, date, months); // 目录和按事页同一天
    events[id] = { day, months, ...(ans ? { ans } : {}) };
  }
  // 写的就是当天的：几点过了、换成哪天（就是第二天打开看到的那一天）。最后一天没有第二天，不写
  days.forEach(({ date, events }, i) => {
    const a = events[id].ans, next = days[i + 1]?.events[id].ans, h = a && next && (at0(a).date === date || a.soon === date) ? overHour(id, date) : undefined;
    if (h) { const { over: _, ...n } = at0(next!); a!.over = { h, ...n }; }
  });
}
// 结婚、领证每个月看哪天：一个月要比十二个生肖，约一秒，打包时算好（页面上当场算十二个月太慢）
const wedAll = new Map<string, WedYear[string]>();
for (const row of days) for (const m of monthWindow(row.date)) for (const cert of [false, true]) {
  const k = `${m}${cert ? 'c' : ''}`;
  if (!wedAll.has(k)) wedAll.set(k, wedMonth(m, cert));
  row.wed[k] = wedAll.get(k)!;
}
const dir = 'dist/kb/zeri';
mkdirSync(dir, { recursive: true });
for (const row of days) {
  if (Object.keys(row.events).length !== topicEvents.length) throw Error('专题不全 ' + row.date);
  writeFileSync(dir + '/' + row.date + '.json', JSON.stringify(row));
}
console.log('公开专题', days[0].date, days.at(-1)!.date, topicEvents.length, '项 ×', days.length, '天', Date.now() - start, 'ms');
