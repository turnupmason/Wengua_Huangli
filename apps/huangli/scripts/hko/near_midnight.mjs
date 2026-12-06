// 列出 1901–2100 距北京时间午夜 15 分钟内的朔与节气（astronomy-engine 独立计算），并标出 HKO 对照表是否记在同一天。
// astronomy-engine 不是本项目依赖：在临时目录 `npm install astronomy-engine@2.1.19` 后运行：
//   node scripts/hko/near_midnight.mjs tests/fixtures/hko/hko-1901-2100.json
import * as A from 'astronomy-engine';
import fs from 'node:fs';
const hko = JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const JQ = ['小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至'];
const hkoNew = new Set(), hkoJq = new Map();
const iso = (ms) => new Date(ms).toISOString().slice(0,10);
for (const y of hko.years) { const b = Date.UTC(y.y,0,1); for (const [i] of y.m) hkoNew.add(iso(b+i*864e5)); y.jq.forEach((i,k)=>hkoJq.set(iso(b+i*864e5), JQ[k])); }
const out = [];
const near = (t) => { const ms = t.date.getTime() + 8*3600e3; const d = new Date(ms); const secs = (((ms % 864e5) + 864e5) % 864e5)/1000; const m = Math.min(secs, 86400-secs); return { date: d.toISOString().slice(0,10), hms: d.toISOString().slice(11,19), margin: m }; };
let t = A.MakeTime(new Date('1900-12-01T00:00:00Z'));
while (true) { const n = A.SearchMoonPhase(0, t, 40); if (n.date.getUTCFullYear() > 2100) break; const r = near(n); if (r.margin < 900) out.push({kind:'朔', ...r, hko: hkoNew.has(r.date) ? 'same' : 'differs'}); t = n.AddDays(20); }
for (let y = 1901; y <= 2100; y++) for (let k = 0; k < 24; k++) { const lon = (285 + 15*k) % 360; const s = A.SearchSunLongitude(lon, A.MakeTime(new Date(Date.UTC(y,0,1))), 366); const r = near(s); if (r.margin < 900) out.push({kind: JQ[k], ...r, hko: hkoJq.get(r.date) === JQ[k] ? 'same' : 'differs'}); }
out.sort((a,b)=>a.margin-b.margin);
for (const o of out) console.log(`${o.kind}\t${o.date} ${o.hms}\tmargin=${o.margin.toFixed(0)}s\tHKO ${o.hko}`);
