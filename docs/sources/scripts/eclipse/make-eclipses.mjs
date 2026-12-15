// D-0026 第 4 条：1901–2099 日月食及 App 各办事城市能否看见（《剋择讲义》书页 559「能见地区凶，不见则不忌」）。
// 用法（在 apps/huangli 下）：node ../../docs/sources/scripts/eclipse/make-eclipses.mjs > server/data/eclipses.json
// 月食只算偏食、全食（半影月食肉眼难辨，不算）；某城在本影食期间月亮在地平线上即算看见。
// 日食用 SearchLocalSolarEclipse：初亏、食甚、复圆任一时刻太阳在地平线上即算看见（日出带食、日没带食都算）。
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/');
const A = require('astronomy-engine');

// App 办事地（src/domain/almanacShared.ts CITIES），坐标取城市中心
const CITY = {
  'Asia/Shanghai': [39.9042, 116.4074], 'Asia/Hong_Kong': [22.3193, 114.1694], 'Asia/Taipei': [25.033, 121.5654], 'Asia/Tokyo': [35.6762, 139.6503],
  'Asia/Singapore': [1.3521, 103.8198], 'Asia/Bangkok': [13.7563, 100.5018], 'Asia/Kuala_Lumpur': [3.139, 101.6869], 'Australia/Sydney': [-33.8688, 151.2093],
  'America/New_York': [40.7128, -74.006], 'America/Los_Angeles': [34.0522, -118.2437], 'America/Denver': [39.7392, -104.9903], 'America/Chicago': [41.8781, -87.6298],
  'America/Vancouver': [49.2827, -123.1207], 'America/Toronto': [43.6532, -79.3832], 'Europe/London': [51.5074, -0.1278], 'Europe/Paris': [48.8566, 2.3522],
};
const obs = Object.fromEntries(Object.entries(CITY).map(([z, [la, lo]]) => [z, new A.Observer(la, lo, 0)]));
const start = A.MakeTime(new Date('1901-01-01T00:00:00Z'));
const end = new Date('2100-01-01T00:00:00Z');
const iso = (t) => t.date.toISOString().slice(0, 16) + 'Z';
const alt = (body, t, o) => { const eq = A.Equator(body, t, o, true, true); return A.Horizon(t, o, eq.ra, eq.dec, 'normal').altitude; };

const out = [];
// 月食
for (let e = A.SearchLunarEclipse(start); e.peak.date < end; e = A.NextLunarEclipse(e.peak)) {
  if (e.kind === 'penumbral') continue;
  const vis = [];
  for (const [z, o] of Object.entries(obs)) {
    let seen = false;
    for (let m = -e.sd_partial; m <= e.sd_partial && !seen; m += 5) if (alt('Moon', e.peak.AddDays(m / 1440), o) > 0) seen = true;
    if (seen) vis.push(z);
  }
  out.push({ k: e.kind === 'total' ? '月全食' : '月偏食', peak: iso(e.peak), vis });
}
// 日食：先找全球日食，再逐城求当地食况
for (let g = A.SearchGlobalSolarEclipse(start); g.peak.date < end; g = A.NextGlobalSolarEclipse(g.peak)) {
  const vis = [];
  for (const [z, o] of Object.entries(obs)) {
    const l = A.SearchLocalSolarEclipse(g.peak.AddDays(-1.5), o);
    if (Math.abs(l.peak.time.ut - g.peak.ut) > 1.5) continue; // 这次全球日食在该城看不到
    if ([l.partial_begin, l.peak, l.partial_end].some((p) => p.altitude > 0)) vis.push(z);
  }
  out.push({ k: { total: '日全食', annular: '日环食', partial: '日偏食', hybrid: '日全环食' }[g.kind] ?? '日食', peak: iso(g.peak), vis });
}
out.sort((a, b) => (a.peak < b.peak ? -1 : 1));
process.stdout.write(JSON.stringify({ note: '《剋择讲义》书页 559 日月食；astronomy-engine 2.1.19 计算；vis 为能看见的办事地时区（D-0026 第 4 条）', cities: Object.keys(CITY), list: out }) + '\n');
