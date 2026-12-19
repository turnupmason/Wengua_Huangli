/**
 * 官网快照只含公开接口的通用结果。按日期独立下载，跨日、过期版本或自选时区仍由原接口兜底。
 * 在 vite build --mode site 后执行，公开结果的内容哈希同时标识清单和离线外壳。
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { leafAnswer, oftenOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { RULESET_TAG, type EventId } from '../src/domain/almanacShared';

const start = Math.floor(Date.now() / 86400000) - 14;
const count = 135;
const dateAt = (i: number) => new Date((start + i) * 86400000).toISOString().slice(0, 10);
const events: EventId[] = ['chuxing', 'titou', 'qiyue', 'banjia'];
const days = Array.from({ length: count + 7 }, (_, i) =>
  oftenOf(dateAt(i), 1, events.map(e => ({ e }))).days[0]);
const hash = createHash('sha256');
const rows = Array.from({ length: count }, (_, i) => {
  const date = dateAt(i);
  const json = JSON.stringify({ rules: RULESET_TAG, date, leaf: leafAnswer(date), z: todayZiliao(date, 0), events, days: days.slice(i, i + 8) });
  hash.update(json);
  return { date, json };
});
const id = hash.digest('hex').slice(0, 16);
const dir = 'dist/daily/' + id;
mkdirSync(dir, { recursive: true });
for (const { date, json } of rows) writeFileSync(dir + '/' + date + '.json', json);
const html = readFileSync('dist/index.html', 'utf8');
const sw = readFileSync('dist/sw.js', 'utf8');
if (!html.includes('__PUBLIC_DAYS__')) throw Error('官网入口缺少日期清单');
writeFileSync('dist/index.html', html.replace('__PUBLIC_DAYS__', [dateAt(0), dateAt(count - 1), id].join(',')));
writeFileSync('dist/sw.js', sw.replace(/const BUILD = '([a-f0-9]+)'/, "const BUILD = '$1-" + id + "'"));
console.log('公开日签', dateAt(0), dateAt(count - 1), count, id);
