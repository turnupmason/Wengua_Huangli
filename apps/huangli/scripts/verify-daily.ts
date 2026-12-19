// npm run build:site 后运行 npx vite-node scripts/verify-daily.ts。用正式接口逐日核对产物。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answerFree, answerOften } from '../server/almanac';
import { RULESET_TAG } from '../src/domain/almanacShared';

const html = readFileSync('dist/index.html', 'utf8');
const match = /var range = '([0-9-]+),([0-9-]+),([a-f0-9]+)'/.exec(html);
assert.ok(match);
const [, first, last, id] = match;
let days = 0;
for (let ms = Date.parse(first); ms <= Date.parse(last); ms += 86400000) {
  const d = new Date(ms).toISOString().slice(0, 10);
  const x = JSON.parse(readFileSync('dist/daily/' + id + '/' + d + '.json', 'utf8'));
  assert.equal(x.date, d);
  assert.equal(x.rules, RULESET_TAG);
  const items = ['chuxing', 'titou', 'qiyue', 'banjia'].map(e => ({ e }));
  assert.deepEqual(x.events, items.map(i => i.e));
  for (const [key, answer] of [
    ['leaf', answerFree('/api/almanac/day', new URLSearchParams({ d }))],
    ['z', answerFree('/api/almanac/ziliao', new URLSearchParams({ d }))],
    ['often', answerOften({ d, n: 8, items })],
  ] as const) {
    assert.equal(answer.status, 200);
    assert.deepEqual(key === 'often' ? { days: x.days } : x[key], JSON.parse(JSON.stringify(answer.body)), d + ' ' + key);
  }
  days++;
}
assert.equal(days, 135);
console.log(days, '天的日签、东八区时辰、常看八天与三个公开接口逐字段一致');
