/**
 * B045《六壬大全》S7：本书出军忌日等若并入现行综合评级，2025–2028 会动到多少「事×日」（只读 apps/huangli，不改代码）。
 * 跑法（在 apps/huangli 下）：
 *   ./node_modules/.bin/esbuild ../../docs/sources/scripts/B045-六壬大全/s7-impact.ts --bundle --platform=node --format=cjs --loader:.jsonl=text --outfile=<草稿>/b045-s7.cjs && node <草稿>/b045-s7.cjs
 * 口径：hit＝命中天数；good＝命中日里现行综合等级为上吉／次吉的「事×日」（若改判为忌，这些最可能降等）；已凶＝现行已是凶／大凶。
 *       月份按节气月（DayFacts.monthNo，正月＝寅月），本书「正月」即寅月；天乙绝气、六穷按农历日。表值取自 docs/sources/data/B045-chujun.json。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { judgeAs } from '../../../../apps/huangli/server/almanac';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { EVENT_LIST, HIDDEN_EVENTS } from '../../../../apps/huangli/src/domain/almanacShared';
import CJ from '../../data/B045-chujun.json';

const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const ALL = EVENT_LIST.map((e) => e.id).filter((id) => !HIDDEN_EVENTS.includes(id));
type F = ReturnType<typeof judgeAs>['facts'];
const facts = new Map<string, F>(days.map((d) => [d, judgeAs('jisi' as never, d).facts]));
const COUPLE = { bride: '子', groom: '寅' };
const tierCache = new Map<string, string>();
const tier = (ev: string, d: string) => {
  const k = ev + d;
  if (!tierCache.has(k)) {
    const c = ev === 'jiaqu' ? COUPLE : undefined; // 婚嫁用基线同款虚构一对（子女、寅男）
    const j = judgeAs(ev as never, d, c);
    tierCache.set(k, zongheOf(d, ev as never, j.level, j.facts, undefined, undefined, c).tier as string);
  }
  return tierCache.get(k)!;
};
const R = CJ['日'] as Record<string, any>;
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const SEASON = ['春', '夏', '秋', '冬'];
const byMonth = (name: string) => (f: F) => R[name]['正月至十二月'][f.monthNo - 1] === f.zhi;
const monthGz = (name: string) => (f: F) => (R[name]['逐月'][MON[f.monthNo - 1]] as string[]).includes(f.ganzhi);
const season = (name: string) => (f: F) => (R[name]['按季'][SEASON[Math.floor((f.monthNo - 1) / 3)]] as string[]).includes(f.ganzhi);
const lm = (f: F) => Math.abs(f.lunarMonth);
const CURRENT_TIANHUO = '子酉午卯'; // server/b050.ts TIANHUO（正子二酉三午四卯）

const RULES: [string, (f: F) => boolean, string[]][] = [
  ['C01 触水龙多出三日（丁丑、戊寅、己卯；段1732）', (f) => ['丁丑', '戊寅', '己卯'].includes(f.ganzhi), ['xingchuan', 'zaochuan']],
  ['C02 飞廉大煞（正戌二巳三午……；段136、1842）', byMonth('飞廉大煞'), ['namao', 'zhujuan']],
  ['C03 天乙绝气（农历正月初六起逐月加一；段1558）', (f) => f.lunarDay === lm(f) + 5, ['chuxing']],
  ['C04 六穷（农历初四、十九、二十八；段1558、1846）', (f) => [4, 19, 28].includes(f.lunarDay), ['chuxing']],
  ['C05 五不归（逐月干支；段1843）', monthGz('五不归'), ['chuxing']],
  ['C06 八绝（逐月干支；段1845）·出行', monthGz('八绝'), ['chuxing']],
  ['C06 八绝·认亲结拜（《鳌头》结义忌八绝，现行未计）', monthGz('八绝'), ['jiebai']],
  ['C07 四绝四穷按季（春庚午庚申乙亥……；段1558、1822）', season('四绝（四穷）'), ['chuxing']],
  ['C08 五帝死葬（段1558）', (f) => (R['五帝死葬']['日'] as string[]).includes(f.ganzhi), ['chuxing']],
  ['C08 忌辰（乙巳丙辰丁巳癸亥；段1558）', (f) => (R['忌辰']['日'] as string[]).includes(f.ganzhi), ['chuxing']],
  ['C09 罪至（正午二子三未……；段1841）·诉讼（现行注「罪至未计」）', byMonth('罪至'), ['susong']],
  ['C10 六不成（正寅二午三戌……；段1844）·认亲结拜、学手艺（现行注未计）', byMonth('六不成（大败）'), ['jiebai', 'xueyi']],
  ['C11 大败（咸池，正卯逆四仲；段1836）·认亲结拜（现行注「咸池未计」）', byMonth('大败（咸池）'), ['jiebai']],
  ['C12 十恶大败十日不分年月（段6119）', (f) => (R['十恶大败']['日'] as string[]).includes(f.ganzhi), ALL],
  ['C13 天火狼藉（正子顺四仲；段1828）与现行天火不同之日·上梁', (f) => R['天火狼藉']['正月至十二月'][f.monthNo - 1] === f.zhi && CURRENT_TIANHUO[(f.monthNo - 1) % 4] !== f.zhi, ['shangliang']],
  ['C14 龙虎（段1840）', byMonth('龙虎'), ['chuxing']],
  ['C15 八龙七鸟九虎十蛇（段1830）', season('八龙七鸟九虎十蛇'), ['chuxing']],
  ['C16 兵禁（正寅逆六阳；段1835）', byMonth('兵禁'), ['chuxing']],
];

const out: Record<string, unknown> = { range: '2025-01-01..2028-12-31', days: days.length, events_all: ALL.length };
for (const [name, hit, evs] of RULES) {
  const hd = days.filter((d) => hit(facts.get(d)!));
  let good = 0, bad = 0, pairs = 0;
  const byEv: Record<string, number> = {};
  for (const d of hd) for (const ev of evs) {
    const t = tier(ev, d); pairs++;
    if (t === '上吉' || t === '次吉') { good++; byEv[ev] = (byEv[ev] ?? 0) + 1; }
    if (t === '凶' || t === '大凶') bad++;
  }
  const top = Object.entries(byEv).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}:${v}`).join(' ');
  out[name] = { hit: hd.length, events: evs.length === ALL.length ? '全部' : evs.join(','), pairs, good, 已凶: bad, top };
}
// 一致项核对：本书表与现行代码逐日同判
const W = '寅巳申亥卯午酉子辰未戌丑', GJ = '丑寅子';
out['核对·往亡（本书段1558＝现行 WANGWANG）逐日不同天数'] = days.filter((d) => { const f = facts.get(d)!; return (R['往亡']['正月至十二月'][f.monthNo - 1] === f.zhi) !== (W[f.monthNo - 1] === f.zhi); }).length;
out['核对·归忌（本书段1831＝现行 GUIJI）逐日不同天数'] = days.filter((d) => { const f = facts.get(d)!; return (R['归忌']['正月至十二月'][f.monthNo - 1] === f.zhi) !== (GJ[(f.monthNo - 1) % 3] === f.zhi); }).length;
console.log(JSON.stringify(out, null, 1));
