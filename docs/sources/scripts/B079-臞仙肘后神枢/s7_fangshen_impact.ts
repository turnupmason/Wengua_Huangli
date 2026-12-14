/**
 * B079 服务器副本 apps/huangli/server/data/B079-fangshen.json 若同步成 docs/sources/data/B079-fangshen.json（V3a 改正后），现行判定会变几天。
 * 只读：在内存里把 import 进来的服务器副本换成 docs 版，逐日比 shichenOf 的输出与 almanac 用到的字段；不改任何文件。
 * 运行（在仓库根目录，约 3 分钟）：apps/huangli/node_modules/.bin/vite-node --config apps/huangli/vite.config.ts --root . docs/sources/scripts/B079-臞仙肘后神枢/s7_fangshen_impact.ts
 * 统计 2025-01-01 至 2028-12-31，每天 × （不指定事 + 全部入口）。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { readFileSync } from 'node:fs';
import QX from '../../../../apps/huangli/server/data/B079-fangshen.json';
import { shichenOf } from '../../../../apps/huangli/server/shichen';
import { EVENTS } from '../../../../apps/huangli/server/yuxiaji';

// 服务器代码里读到的副本字段（静态扫）
const src = ['shichen.ts', 'today-extra.ts', 'almanac.ts', 'zonghe.ts', 'duizhao.ts'].map((f) => {
  try { return readFileSync(new URL(`../../../../apps/huangli/server/${f}`, import.meta.url), 'utf8'); } catch { return ''; }
}).join('\n');
console.log('服务器代码引用副本的位置：', [...src.matchAll(/QUXIAN_FANG[^;\n]*/g)].map((m) => m[0].slice(0, 120)));

const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const evs = [undefined, ...EVENTS.map((e) => e.id)] as (Parameters<typeof shichenOf>[1])[];
const snap = () => days.map((d) => evs.map((e) => JSON.stringify(shichenOf(d, e))).join('\u0001'));
const before = snap();
const neu = JSON.parse(readFileSync(new URL('../../data/B079-fangshen.json', import.meta.url), 'utf8'));
const q = QX as unknown as Record<string, unknown>;
for (const k of Object.keys(q)) delete q[k];
Object.assign(q, neu);
const after = snap();
let dayDiff = 0, cellDiff = 0;
before.forEach((b, i) => {
  if (b === after[i]) return;
  dayDiff++;
  const x = b.split('\u0001'), y = after[i].split('\u0001');
  cellDiff += x.filter((s, j) => s !== y[j]).length;
});
console.log(`2025–2028 共 ${days.length} 天 × ${evs.length} 种（含不指定事）：时辰判定会变的天数 ${dayDiff}，「事×日」${cellDiff}`);
