// B053《遵生八笺》S7 影响天数（2025-01-01 至 2028-12-31，逐日实算，不估）。
// 做法：先按现行 1.29.0 逐日跑 eventMonth（《玉匣记》专项等级＋综合等级），再在内存里把候选口径套进 EVENTS 规则对象，
//       重跑同一函数，逐日比对前后差别。只改内存，不改 apps/huangli 的任何文件。
// 用法（照 B050-s1-impact.ts 的先例）：复制到 apps/huangli/.b053tmp/impact.ts，在 apps/huangli 下
//   ./node_modules/.bin/vite-node .b053tmp/impact.ts ，跑完删除 .b053tmp（服务端要靠 vite 读 .jsonl，tsx 不行）。
// 结果写 docs/sources/books/B053/yingxiang.md。AI 录入整理；创始人 2026-12-06 授权默认审定。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { EVENTS, type DayFacts } from '../server/yuxiaji';
import { eventMonth } from '../server/almanac';

const ROOT = path.resolve(process.cwd(), '../..'); // 在 apps/huangli 下运行
const { Solar } = createRequire(path.join(ROOT, 'apps/huangli/package.json'))('lunar-javascript');
const months: string[] = [];
for (let y = 2025; y <= 2028; y++) for (let m = 1; m <= 12; m++) months.push(`${y}-${String(m).padStart(2, '0')}`);

type Day = { date: string; level: string; tier: string };
const run = (ev: string): Day[] =>
  months.flatMap((mo) => eventMonth(mo, ev as never).days.map((d: any) => ({ date: d.date, level: d.level, tier: d.zonghe?.tier ?? '?' })));
const lunarOf = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return Solar.fromYmd(y, m, d).getLunar();
};
const isFu = (date: string) => !!lunarOf(date).getFu();
const AB = (t: string) => t === '上吉' || t === '次吉';
const tally = (xs: Day[]) => {
  const c: Record<string, number> = {};
  for (const x of xs) c[x.tier] = (c[x.tier] ?? 0) + 1;
  return ['上吉', '次吉', '平', '凶', '大凶'].map((k) => `${k} ${c[k] ?? 0}`).join('、');
};

const out: string[] = [];
const P = (s = '') => out.push(s);
P('# B053《遵生八笺》对照现行规则：影响天数（脚本逐日实算）');
P();
P('> 生成：`docs/sources/scripts/B053-遵生八笺/impact.ts`（复制到 apps/huangli/.b053tmp/ 用 vite-node 运行；现行规则集 1.29.0；只在内存里套候选口径，不改代码）。AI 录入整理；创始人 2026-12-06 授权默认审定。');
P('> 范围：2025-01-01 至 2028-12-31，共 1461 天。「综合」＝综合等级（上吉／次吉／平／凶／大凶）；「专项」＝《玉匣记》专项（上吉／吉／忌）。');
P();

// C1 造曲加「三伏日」
const zj = EVENTS.find((e) => e.id === 'zaojiu')!;
const before = run('zaojiu');
const fuDays = before.filter((d) => isFu(d.date));
const oldMatch = zj.match!;
zj.match = (f: DayFacts) => oldMatch(f) ?? (isFu(f.date) ? { top: false, reason: '三伏日，《造曲吉日》所列' } : null);
const after = run('zaojiu');
zj.match = oldMatch;
const chgLevel = before.filter((d, i) => d.level !== after[i].level);
const chgTier = before.map((d, i) => [d, after[i]] as const).filter(([a, b]) => a.tier !== b.tier);
const tierPairs: Record<string, number> = {};
for (const [a, b] of chgTier) tierPairs[`${a.tier}→${b.tier}`] = (tierPairs[`${a.tier}→${b.tier}`] ?? 0) + 1;
const outsideFu = chgTier.filter(([a]) => !isFu(a.date)).length;
P('## C1 酿酒造曲：《造曲吉日》加「三伏日」（`zaojiu`）');
P();
P(`- 2025–2028 三伏共 ${fuDays.length} 天；现行综合等级：${tally(fuDays)}。`);
P(`- 套上「三伏日也算在《造曲吉日》之列」后：《玉匣记》专项变的 ${chgLevel.length} 天（全是三伏日：${chgLevel.every((d) => isFu(d.date)) ? '是' : '否'}）；综合等级变的 ${chgTier.length} 天（三伏以外 ${outsideFu} 天）。`);
P(`- 综合等级怎么变：${Object.entries(tierPairs).map(([k, v]) => `${k} ${v} 天`).join('；') || '无'}。`);
P(`- 改后三伏日综合等级：${tally(after.filter((d) => isFu(d.date)))}；全期「上吉＋次吉」由 ${before.filter((d) => AB(d.tier)).length} 天变 ${after.filter((d) => AB(d.tier)).length} 天。`);
P(`- 逐日（前 12 天示例）：${chgTier.slice(0, 12).map(([a, b]) => `${a.date} ${a.tier}→${b.tier}`).join('；')}`);
P();

// C2 造酒季节：建昌红酒「十一月至正月熟，余月不宜造」、腊酒「正腊中造」
const lm = (date: string) => Math.abs(lunarOf(date).getMonth());
const winter = (date: string) => [11, 12, 1].includes(lm(date));
const notWinterAB = before.filter((d) => !winter(d.date) && AB(d.tier));
const allAB = before.filter((d) => AB(d.tier));
P('## C2 酿酒造曲：建昌红酒「餘月不宜造」（只在农历十一、十二、正月造）');
P();
P(`- 现行综合「上吉＋次吉」共 ${allAB.length} 天，其中落在农历十一、十二、正月以外的 ${notWinterAB.length} 天——若照本条把「余月」判不宜，这些天要降；建议不采（见候选 C2），此数只供参考。`);
P(`- 现行综合等级在农历十一至正月的：${tally(before.filter((d) => winter(d.date)))}；其余月份：${tally(before.filter((d) => !winter(d.date)))}。`);
P();

// C3 六月六日：天门冬酒「六月六日麴」、芝麻酱「六月六日水」
const liuliu = (date: string) => { const l = lunarOf(date); return l.getMonth() === 6 && l.getDay() === 6; };
const hj = run('hejiang');
const ll = before.filter((d) => liuliu(d.date));
const llh = hj.filter((d) => liuliu(d.date));
P('## C3 六月六日造麴、取水做酱（`zaojiu`、`hejiang`）');
P();
P(`- 2025–2028 农历六月初六共 ${ll.length} 天：${ll.map((d) => d.date).join('、')}。`);
P(`- 现行酿酒造曲：${ll.map((d) => `${d.date} 专项${d.level}／综合${d.tier}`).join('；')}。`);
P(`- 现行做酱：${llh.map((d) => `${d.date} 专项${d.level}／综合${d.tier}`).join('；')}。`);
P(`- 若加一句提醒（候选 C3 建议只作资料、不加）：等级变 0 天；提醒 ${ll.length}＋${llh.length} 天次。`);
P();

const file = path.join(ROOT, 'docs/sources/books/B053/yingxiang.md');
fs.writeFileSync(file, out.join('\n') + '\n');
console.log(out.join('\n'));
if (fuDays.length !== 140) throw new Error('三伏天数不是 140（2025、2027 各 30，2026、2028 各 40）');
if (!chgLevel.every((d) => isFu(d.date)) || outsideFu) throw new Error('三伏以外的日子也变了，套法有误');
