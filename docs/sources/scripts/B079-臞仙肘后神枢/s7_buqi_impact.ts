/**
 * B079 S7：候选（docs/rules/candidates/B079-buqi.md）对现行判定的影响天数。只读调用 apps/huangli/server，不改代码。
 * 运行（在仓库根目录）：apps/huangli/node_modules/.bin/vite-node --config apps/huangli/vite.config.ts --root . docs/sources/scripts/B079-臞仙肘后神枢/s7_buqi_impact.ts
 * 统计 2025-01-01 至 2028-12-31 共 1 461 天。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { dayFacts, judge } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import BH from '../../data/B079-baohe.json';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const all: string[] = [];
for (let t = Date.UTC(2024, 5, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) all.push(new Date(t).toISOString().slice(0, 10));
const inRange = (d: string) => d >= '2025-01-01';
const F = new Map(all.map((d) => [d, dayFacts(d)]));
const tier = (d: string, ev: EventId) => { const f = F.get(d)!; return zongheOf(d, ev, judge(ev, d, undefined, f).level, f).tier; };
const good = (t: string) => t === '上吉' || t === '次吉';
const out: Record<string, unknown> = {};
const count = (name: string, ev: EventId | null, hit: (d: string) => boolean, want: (t: string) => boolean = good) => {
  const ds = all.filter((d) => inRange(d) && hit(d));
  out[name] = ev ? { 天数: ds.length, [`现行${ev}为${want === good ? '上吉次吉' : '平及以下'}`]: ds.filter((d) => want(tier(d, ev))).length } : { 天数: ds.length };
};
// 社日、三伏、腊日、入梅出梅（按 B079 2.pdf p4–p6；社日交节午后用第六戊一条未计时刻，只另报立春立秋当日即戊的天数）
const after = (start: string, gan: string | null, zhi: string | null, n: number) => {
  let k = 0;
  for (const d of all) { if (d < start) continue; const f = F.get(d)!; if ((gan && f.gan === gan) || (zhi && f.zhi === zhi)) { if (++k === n) return d; } }
  return '';
};
const jq = (name: string) => all.filter((d) => F.get(d)!.jieqi === name);
const she = [...jq('立春'), ...jq('立秋')].map((d) => after(d, '戊', null, 5));
const sheEdge = [...jq('立春'), ...jq('立秋')].filter((d) => inRange(d) && F.get(d)!.gan === '戊').length;
const fu = jq('夏至').flatMap((x) => { const li = jq('立秋').find((d) => d > x)!; return [after(x, '庚', null, 3), after(x, '庚', null, 4), after(li, '庚', null, 1)]; });
const la = jq('冬至').map((x) => after(x, null, '戌', 3));
const mei = jq('芒种').map((x) => after(x, '丙', null, 1)).concat(jq('小暑').map((x) => after(x, null, '未', 1)));
count('C-2 社日（洗头沐浴忌）', 'muyu' as EventId, (d) => she.includes(d)); out['C-2 立春立秋当日即戊（午前午后定第一戊）'] = sheEdge;
count('C-3 三伏起伏日（洗头沐浴忌）', 'muyu' as EventId, (d) => fu.includes(d));
count('C-4 腊日（资料）', null, (d) => la.includes(d));
count('C-5 入梅出梅日（资料）', null, (d) => mei.includes(d));
// 墓日（逐月吉凶日阴文「墓」）
const MU: Record<number, string> = { 1: '乙未', 2: '乙未', 3: '乙未', 4: '丙戌', 5: '丙戌', 6: '丙戌', 7: '辛丑', 8: '辛丑', 9: '辛丑', 10: '壬辰', 11: '壬辰', 12: '壬辰' };
count('C-6 墓日（资料／若入凶）', null, (d) => MU[F.get(d)!.monthNo] === F.get(d)!.ganzhi);
// 会客宴会（保合太和章）
const Y = 'yanke' as EventId, M = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const bh = BH as unknown as Record<string, any>;
count('C-7 忌会客（丁酉己酉辛酉、破日）降等', Y, (d) => ['丁酉', '己酉', '辛酉'].includes(F.get(d)!.ganzhi) || F.get(d)!.jianchu === '破');
count('C-8 会客主破家 降等', Y, (d) => bh['会客主破家'].includes(F.get(d)!.ganzhi));
count('C-9 忌请客往来日 降等', Y, (d) => bh['忌请客往来日'][M[F.get(d)!.monthNo - 1]] === F.get(d)!.zhi);
count('C-10 圣心日 宜宴会', Y, (d) => bh['圣心日_宜宴会'][M[F.get(d)!.monthNo - 1]] === F.get(d)!.zhi, (t) => !good(t));
count('C-11 会客大吉日', Y, (d) => bh['会客大吉'].includes(F.get(d)!.ganzhi), (t) => !good(t));
// 建延生醮（斋醮祈福）
const Q = 'qifu' as EventId, jz = bh['建延生醮吉日'];
count('C-12 建延生醮 忌日（不宜凶、伤人、天火、忌斋主、遭贼）降等', Q, (d) => ['不宜凶', '伤人', '天火百事凶', '忌斋主', '遭贼'].some((k) => jz[k].includes(F.get(d)!.ganzhi)));
count('C-13 建延生醮 宜日（存亡受福、吉）', Q, (d) => ['存亡受福', '吉'].some((k) => jz[k].includes(F.get(d)!.ganzhi)), (t) => !good(t));
console.log(JSON.stringify(out, null, 1));
