// npm run build:site 后运行 npx vite-node scripts/verify-daily.ts。用正式接口逐日核对产物。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answerFree, answerOften } from '../server/almanac';
import { jiaojieOf } from '../src/domain/jiaojie';
import { holidayOf, holidayLine } from '../src/domain/holidays';
import { BIG_IDS } from '../src/domain/plain';
import { EVENT_LIST, RULESET_TAG } from '../src/domain/almanacShared';

const html = readFileSync('dist/index.html', 'utf8');
const match = /var range = '([0-9-]+),([0-9-]+),([a-f0-9]+)'/.exec(html);
assert.ok(match);
const [, first, last, id] = match;
const zones = ['Asia/Tokyo', 'America/New_York', 'America/Los_Angeles', 'America/Toronto', 'Europe/London', 'Europe/Paris', 'Australia/Sydney'];
const calendar = new Map<string, unknown>();
const plain = (x: unknown) => JSON.parse(JSON.stringify(x));
let days = 0;
for (let ms = Date.parse(last); ms >= Date.parse(first); ms -= 86400000) {
  const d = new Date(ms).toISOString().slice(0, 10);
  const x = JSON.parse(readFileSync('dist/daily/' + id + '/' + d + '.json', 'utf8'));
  assert.equal(x.date, d);
  assert.equal(x.rules, RULESET_TAG);
  const items = ['chuxing', 'titou', 'qiyue', 'banjia'].map(e => ({ e }));
  assert.deepEqual(x.events, items.map(i => i.e));
  const day = answerFree('/api/almanac/day', new URLSearchParams({ d }));
  assert.equal(day.status, 200);
  assert.deepEqual(x.leaf, plain(day.body), d + ' leaf');
  const next = new Date(ms + 86400000).toISOString().slice(0, 10);
  assert.deepEqual(x.terms, [jiaojieOf(d), jiaojieOf(d, true), jiaojieOf(next)]);
  for (const region of ['cn', 'hk', 'tw', 'my', 'sg', 'us', 'ca'] as const) {
    const holiday = holidayOf(d, region);
    assert.equal(x.holidays[region], holiday ? holidayLine(holiday, region) : '');
  }
  assert.deepEqual(Object.keys(x.local).sort(), [...zones].sort());
  const more = [...new Set(['muyu', 'qiuyi', 'kaoshi', ...BIG_IDS,
    ...EVENT_LIST.filter(e => e.id !== 'jiaqu' && x.leaf.yi.includes(e.label)).map(e => e.id)])].filter(e => !x.events.includes(e));
  for (const zone of ['', ...zones]) {
    const r = zone ? { ...x, ...x.local[zone] } : x;
    const at = new Date(d + 'T12:00:00Z');
    const local = new Intl.DateTimeFormat('sv-SE', { timeZone: zone || 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' }).format(at);
    const offset = (Date.parse(local.replace(' ', 'T') + 'Z') - at.getTime()) / 60000;
    assert.equal(r.offset, offset, d + ' ' + zone);
    const z = answerFree('/api/almanac/ziliao', new URLSearchParams({ d, tz: String(offset) }));
    assert.equal(z.status, 200);
    assert.deepEqual(r.z, plain(z.body), d + ' ' + zone + ' 时辰');
    const answer = answerOften({ d, n: 1, tzn: zone, items: [...items, ...more.map(e => ({ e }))] });
    assert.equal(answer.status, 200);
    const tiers = plain(answer.body).days[0].tiers;
    assert.deepEqual(r.extra, Object.fromEntries(more.map((e, i) => [e, tiers[items.length + i]])));
    // 逐日向前检查，八天窗口中的每一天以独立的接口结果作对照，避免重复计算。
    if (d === last) {
      const tail = answerOften({ d, n: 8, items, tzn: zone });
      assert.equal(tail.status, 200);
      for (const row of plain(tail.body).days) calendar.set(zone + row.date, row);
    }
    calendar.set(zone + d, { date: d, tiers: tiers.slice(0, items.length) });
    const expected = Array.from({ length: 8 }, (_, i) => calendar.get(zone + new Date(ms + i * 86400000).toISOString().slice(0, 10)));
    assert.deepEqual(r.days, expected, d + ' ' + zone + ' 常看');
  }
  days++;
}
assert.equal(days, 135);
console.log(days, '天，', zones.length + 1, '组时区，日签、交节、时辰、常看八天和宜栏等级逐字段一致');
