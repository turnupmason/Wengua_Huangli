// npx vite-node scripts/verify-topics.ts [导出 HTML 的目录] [专题数据目录]
// 校验全部预计算文件，并把简繁每个页面与同一时刻实时计算的 HTML 逐字比较。
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { calCells } from '../server/almanac';
import { RULESET_TAG } from '../src/domain/almanacShared';
import { zeriPage, topicEvents, zeriSitemap, type TopicPreview } from '../server/zeri';
import { gengxinPage } from '../server/gengxin';
import { validTopic } from '../worker/topics';

const manifest = /window\.__huangliMonthFiles = (\{[^;]+\});/.exec(readFileSync('dist/index.html', 'utf8'));
assert(manifest, '缺少月历文件清单');
const months = JSON.parse(manifest[1]) as Record<string, string>;
assert.equal(Object.keys(months).length, 13);
for (const [month, file] of Object.entries(months)) {
  assert.match(file, /^\.\/assets\/month-\d{4}-\d{2}-[a-f0-9]{8}\.json$/);
  const monthData = JSON.parse(readFileSync(join('dist', file), 'utf8'));
  assert.deepEqual(monthData, { month, rules: RULESET_TAG, cells: calCells(month) });
}
console.log('13 个月的月历格与原接口判定一致');

const out = process.argv[2];
const dir = process.argv[3] || 'dist/kb/zeri';
const files = readdirSync(dir).filter(x => x.endsWith('.json')).sort();
assert.equal(files.length, 135);
const load = (file: string) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as {
  date: string; rules: string; events: Record<string, TopicPreview>;
};
const first = load(files[0]);
for (const [i, file] of files.entries()) {
  const x = load(file);
  assert.equal(x.date, new Date(Date.parse(first.date) + i * 86400000).toISOString().slice(0, 10));
  assert.equal(file, x.date + '.json');
  assert.equal(x.rules, RULESET_TAG);
  assert.equal(Object.keys(x.events).length, topicEvents.length);
  for (const id of topicEvents) assert(validTopic(x.events[id], x.date), x.date + ' ' + id);
}
if (out) mkdirSync(out, { recursive: true });
const now = new Date(first.date + 'T12:00:00+08:00');
const metrics = [];
for (const [, path] of zeriSitemap().matchAll(/<loc>https:\/\/wengualabs.com\/huangli(\/zeri\/[^<]*)<\/loc>/g)) {
  const id = path.slice('/zeri/'.length).replace(/\//g, '_') || 'index';
  for (const hant of [false, true]) {
    const file = id + (hant ? '-tw' : '') + '.html';
    const t = performance.now();
    const result = zeriPage(path, hant, now, first.events[id]);
    const cost = performance.now() - t;
    const t1 = performance.now();
    const live = zeriPage(path, hant, now);
    const realtime = performance.now() - t1;
    assert.equal(result.status, 200, file);
    assert.equal(result.html, live.html, file + ' 与实时版不一致');
    metrics.push({ file, path, hant, cost, realtime });
    if (out) writeFileSync(join(out, file), result.html);
  }
}
if (out) writeFileSync(join(out, 'gengxin.html'), gengxinPage(false)); // 标题字体也要有它的字
if (out) writeFileSync(join(out, 'stats.json'), JSON.stringify(metrics));
console.log(first.date, files.length, '天 ×', topicEvents.length, '项，简繁实时与预计算 HTML 一致', metrics.length, '页');
