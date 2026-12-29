/**
 * 官网快照只含公开接口的通用结果。按日期独立下载，跨日、过期版本或自选时区仍由原接口兜底。
 * 在 vite build --mode site 后执行，公开结果的内容哈希同时标识清单和离线外壳。
 */
import { createHash } from 'node:crypto';
import { readdirSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { calCells, leafAnswer, oftenOf, tzFnOf } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { EVENT_LIST, RULESET_TAG, type EventId } from '../src/domain/almanacShared';
import { holidayOf, holidayLine } from '../src/domain/holidays';
import { toFan } from '../src/domain/fanti';
import { BIG_IDS } from '../src/domain/plain';
import { jiaojieOf } from '../src/domain/jiaojie';

// _headers 对本目录发一年强缓存，仅允许带内容指纹的 Vite 产物。
for (const name of readdirSync('dist/assets')) {
  if (!/-[\w-]{8}\.[^.]+$/.test(name)) throw Error('静态资源缺少构建指纹 ' + name);
}

const start = Math.floor(Date.now() / 86400000) - 14;
const count = 135;
const dateAt = (i: number) => new Date((start + i) * 86400000).toISOString().slice(0, 10);
const events: EventId[] = ['chuxing', 'titou', 'qiyue', 'banjia'];
// 同一 UTC 偏移的城市也可能有不同的日月食判定，不能按偏移合并等级。
const zones = ['Asia/Tokyo', 'America/New_York', 'America/Los_Angeles', 'America/Toronto', 'Europe/London', 'Europe/Paris', 'Australia/Sydney'];
const leaves = Array.from({ length: count }, (_, i) => leafAnswer(dateAt(i)));
const makeRegion = (zone?: string) => {
  const tz = tzFnOf(zone);
  if (tz === null || (zone && !tz)) throw Error('时区不可用 ' + zone);
  const daily = Array.from({ length: count + 7 }, (_, i) => {
    const date = dateAt(i);
    const extraIds: EventId[] = i >= count ? [] : [...new Set<EventId>(['muyu', 'qiuyi', 'kaoshi', ...BIG_IDS,
      ...EVENT_LIST.filter(e => e.id !== 'jiaqu' && leaves[i].yi.includes(e.label)).map(e => e.id),
    ])].filter(e => !events.includes(e));
    const tiers = oftenOf(date, 1, [...events, ...extraIds].map(e => ({ e })), tz).days[0].tiers;
    return { day: { date, tiers: tiers.slice(0, events.length) },
      extra: Object.fromEntries(extraIds.map((e, k) => [e, tiers[events.length + k]])) };
  });
  return leaves.map((_, i) => {
    const date = dateAt(i);
    const shift = tz?.(date) ?? 0;
    return { offset: 480 + shift, z: todayZiliao(date, shift), extra: daily[i].extra, days: daily.slice(i, i + 8).map(d => d.day) };
  });
};
const base = makeRegion();
const regions = zones.map(zone => {
  const results = makeRegion(zone);
  console.log('已生成', zone);
  return [zone, results] as const;
});
const hash = createHash('sha256');
const rows = leaves.map((leaf, i) => {
  const date = dateAt(i);
  // 只写不同的字段。每个时区先按原接口完整计算，夏令时切换周也逐日计算。
  const local = Object.fromEntries(regions.map(([zone, results]) => {
    const r = results[i];
    const diff = (key: 'z' | 'extra' | 'days') => JSON.stringify(r[key]) === JSON.stringify(base[i][key]) ? {} : { [key]: r[key] };
    return [zone, { offset: r.offset, ...diff('z'), ...diff('extra'), ...diff('days') }];
  }));
  const terms = [jiaojieOf(date), jiaojieOf(date, true), jiaojieOf(dateAt(i + 1))];
  const holidays = Object.fromEntries((['cn', 'hk', 'tw', 'my', 'sg', 'us', 'ca'] as const).map(region => {
    const holiday = holidayOf(date, region);
    return [region, holiday ? holidayLine(holiday, region) : ''];
  }));
  const json = JSON.stringify({ holidays, rules: RULESET_TAG, date, leaf, events, ...base[i], local, terms });
  hash.update(json);
  return { date, json, terms };
});
const id = hash.digest('hex').slice(0, 16);
const dir = 'dist/daily/' + id;
mkdirSync(dir, { recursive: true });
for (const [i, { date, json }] of rows.entries()) {
  writeFileSync(dir + '/' + date + '.json', json);
  // 月历只需要公开撕页。与完整日签共用内容指纹，避免为宜忌下载多个地区的时辰和常看。
  writeFileSync(dir + '/leaf-' + date + '.json', JSON.stringify({ rules: RULESET_TAG, leaf: leaves[i] }));
}
// 小组件、提醒、日历订阅的往后 35 天从这里取撕页（worker/index.ts builtLeaves），不在请求里逐日现算
mkdirSync('dist/kb', { recursive: true });
writeFileSync('dist/kb/leaves.json', JSON.stringify({ rules: RULESET_TAG, days: Object.fromEntries(leaves.map((leaf) => [leaf.date, leaf])) }));
// 月历格与免费月历接口完全相同，不包含所选事项、个人资料或会员等级。
const months: Record<string, string> = {};
// 将本月和下月的公开日期格随官网入口交付。月末跨时区或翻到下月都不必另等网络。
const initialMonths: Record<string, unknown> = {};
const bootNames: Record<string, string> = {};
const monthStart = new Date();
const allMonths: Record<string, unknown> = {}; // App 的月历从这里取（worker/index.ts builtAnswer），往后看两年
for (let shift = -2; shift <= 24; shift++) {
  const month = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + shift, 1)).toISOString().slice(0, 7);
  const data = { rules: RULESET_TAG, month, cells: calCells(month) };
  allMonths[month] = data.cells;
  if (shift > 10) continue;
  if (shift === 0 || shift === 1) {
    // 入口只放紧凑的日期格，省去重复字段名。每格保留完整日期，仍能校验错位。
    initialMonths[month] = { ...data, cells: data.cells.map(c => [c.date, c.sub, c.subKind, c.huangdao, c.baishi, ...(c.soft ? [true] : [])]) };
    for (const { sub } of data.cells) {
      const name = toFan(sub);
      if (name !== sub) bootNames[sub] = name;
    }
  }
  const json = JSON.stringify(data);
  const fingerprint = createHash('sha256').update(json).digest('hex').slice(0, 8);
  const name = 'month-' + month + '-' + fingerprint + '.json';
  months[month] = './assets/' + name;
  writeFileSync('dist/assets/' + name, json);
}
writeFileSync('dist/kb/months.json', JSON.stringify({ rules: RULESET_TAG, days: allMonths }));
const html = readFileSync('dist/index.html', 'utf8');
const sw = readFileSync('dist/sw.js', 'utf8');
// 入口 HTML 到达之前就可利用响应头开始下载主模块。相对地址兼容官网前缀和独立预览。
// 只提示内容寻址的入口，不在请求头里猜测用户将打开哪个频道。
const main = /<script type="module" crossorigin src="(\.\/assets\/index-[\w-]+\.js)"/.exec(html)?.[1];
const react = /<link rel="modulepreload" crossorigin href="(\.\/assets\/react-[\w-]+\.js)"/.exec(html)?.[1];
const style = /<link rel="stylesheet" crossorigin href="(\.\/assets\/index-[\w-]+\.css)"/.exec(html)?.[1];
if (!main || !react || !style) throw Error('官网入口缺少主模块、React 或主样式');
const preload = [react, main, style].map(file =>
  '<' + file + '>; rel=preload; as=' + (file === style ? 'style' : 'script') + '; crossorigin=anonymous' +
    (file === style ? '' : '; fetchpriority=high')).join(', ');
// 只有在选日链接上明确停留才准备首屏。直接复用本次构建的入口清单，不能猜测旧文件名。
const pick = /"(PickView-[\w-]+\.js)"/.exec(html)?.[1]; // 入口清单只写文件名
if (!pick) throw Error('官网入口缺少选日模块');
const leaf = /"(AlmanacLeaf-[\w-]+\.js)"/.exec(html)?.[1];
if (!leaf) throw Error('官网入口缺少日签模块');
const assets = [react, main, style, './assets/' + pick, './assets/' + leaf].map(file => '/huangli/app/' + file.slice(2));
// 介绍页仅在版本完全匹配时才能提示已安装的离线外壳。日签和月份变化也使提示失效。
const baseBuild = /const BUILD = '([a-f0-9]+)'/.exec(sw)?.[1];
if (!baseBuild) throw Error('官网入口缺少离线版本号');
const build = baseBuild + '-' + id + '-' + createHash('sha256').update(JSON.stringify(months)).digest('hex').slice(0, 8);
writeFileSync('dist/pick-intent.js', readFileSync('scripts/pick-intent.js', 'utf8')
  .replace("'__PICK_ASSETS__'", JSON.stringify(assets))
  .replace('__PICK_BUILD__', build));
const hints = '\n# Entry preload\n';
const headers = readFileSync('dist/_headers', 'utf8').split(hints)[0];
writeFileSync('dist/_headers', headers + hints + ['/', '/index.html'].map(path =>
  path + '\n  Link: ' + preload + '\n').join('\n'));
// 与日签使用完全相同的三项值，包含次日交节在海外落到前一天的情况。
// 0 表示三项均已核实为空。范围外仍由客户端按原算法计算。
const solarTerms = { rules: RULESET_TAG, start, days: rows.map(({ terms }) => terms.some(Boolean) ? terms : 0) };
if (!html.includes("'__SOLAR_TERMS__'") || !html.includes('__PUBLIC_DAYS__') || !html.includes('__PUBLIC_MONTHS__') || !html.includes('__INITIAL_MONTHS__')) throw Error('官网入口缺少日期清单');
writeFileSync('dist/index.html', html
  .replace("'__SOLAR_TERMS__'", () => JSON.stringify(solarTerms).replace(/</g, '\\u003c'))
  .replace("'__PUBLIC_MONTHS__'", JSON.stringify(months))
  .replace("'__INITIAL_MONTHS__'", () => JSON.stringify(initialMonths).replace(/</g, '\\u003c'))
  .replace("'__BOOT_NAMES__'", () => JSON.stringify(bootNames).replace(/</g, '\\u003c'))
  .replace('__PUBLIC_DAYS__', [dateAt(0), dateAt(count - 1), id].join(',')));
writeFileSync('dist/sw.js', sw.replace(`const BUILD = '${baseBuild}'`, `const BUILD = '${build}'`));
console.log('公开日签', dateAt(0), dateAt(count - 1), count, id);
