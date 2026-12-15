/**
 * B043《禽星易见》S7：本书择日凶日若并入现行综合评级，2025–2028 会动到多少「事×日」（只读 apps/huangli，不改代码）。
 * 跑法（在 apps/huangli 下）：
 *   ./node_modules/.bin/esbuild ../../docs/sources/scripts/B043-禽星易见/s7-impact.ts --bundle --platform=node --format=cjs --loader:.jsonl=text --outfile=<草稿>/b043-s7.cjs && node <草稿>/b043-s7.cjs
 * 口径：hit＝本书凶日命中天数；good＝命中日里现行综合等级为上吉／次吉的「事×日」个数（若本书凶日改判为忌，这些最可能降等）；
 *       已凶＝命中日里现行已是凶／大凶的个数（采用与否都不变）。月份两读：节气月（DayFacts.monthNo）与农历月。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { judgeAs } from '../../../../apps/huangli/server/almanac';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import { EVENT_LIST, HIDDEN_EVENTS } from '../../../../apps/huangli/src/domain/almanacShared';

const X = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const JZ = Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]);
const HEAD = '虚奎毕鬼翼氐箕';
const mod = (a: number, n: number) => ((a % n) + n) % n;

const days: string[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
const ALL = EVENT_LIST.map((e) => e.id).filter((id) => !HIDDEN_EVENTS.includes(id));
type F = ReturnType<typeof judgeAs>['facts'];
const facts = new Map<string, F>(days.map((d) => [d, judgeAs('jisi' as never, d).facts]));
const yuanOf = (f: F) => HEAD.indexOf(X[mod(X.indexOf(f.xiu) - JZ.indexOf(f.ganzhi), 28)]); // 0..6

const COUPLE = { bride: '子', groom: '寅' };
const tierCache = new Map<string, string>();
const tier = (ev: string, d: string) => {
  const k = ev + d;
  if (!tierCache.has(k)) {
    // 婚嫁要新人生肖：用基线同款虚构一对（子女、寅男），与 tests/make-baseline.test.ts 第一组相同
    const c = ev === 'jiaqu' ? COUPLE : undefined;
    const j = judgeAs(ev as never, d, c);
    tierCache.set(k, zongheOf(d, ev as never, j.level, j.facts, undefined, undefined, c).tier as string);
  }
  return tierCache.get(k)!;
};

const HT: Record<number, string> = { 1: '房星娄', 2: '虚室亢', 3: '星鬼室', 4: '房参虚', 5: '鬼翼觜', 6: '尾鬼星', 7: '昴觜虚牛', 8: '危娄尾星', 9: '昴娄房', 10: '亢翼娄室觜', 11: '翼鬼室虚', 12: '亢鬼昴房' };
const TY_XIU = ['尾', '室鬼', '翼', '参觜'];
const TY_ZHI = ['寅', '亥未', '巳', '申'];
const SHIE13 = '甲辰 乙巳 壬申 丙申 丁亥 庚辰 戊戌 癸亥 辛巳 己丑 丙子 己亥 丁丑'.split(' ');
const lm = (f: F) => Math.abs(f.lunarMonth);

// 名称 → [命中, 所涉之事]
const RULES: [string, (f: F) => boolean, string[]][] = [
  // 远游、任官、行兵、埋葬、嫁娶、经营、种作、起造（段 241）
  ['C01 横天伏断·节气月·龙=亢', (f) => HT[f.monthNo].includes(f.xiu), ['chuxing', 'shangren', 'anzang', 'jiaqu', 'kaiye', 'xingfan', 'zaizhong', 'xiuzao']],
  ['C01 横天伏断·农历月·龙=亢', (f) => HT[lm(f)].includes(f.xiu), ['chuxing', 'shangren', 'anzang', 'jiaqu', 'kaiye', 'xingfan', 'zaizhong', 'xiuzao']],
  // 修营、立寨、起造（段 242–244）
  ['C02 天影日·节气月·按宿', (f) => TY_XIU[(f.monthNo - 1) % 4].includes(f.xiu), ['xiuzao', 'dongtu', 'shangliang', 'gaiwu']],
  ['C02 天影日·节气月·按地支', (f) => TY_ZHI[(f.monthNo - 1) % 4].includes(f.zhi), ['xiuzao', 'dongtu', 'shangliang', 'gaiwu']],
  // 营谋百事、拜将出师（段 245–246）：只数本书比现行多出的日子
  ['C03 十恶大败13日（不分年月；其中现行同判 3 天）', (f) => SHIE13.includes(f.ganzhi), ALL],
  // 百事逢之克死临（段 206）
  ['C04 禽星入太白·奎娄角亢', (f) => '奎娄角亢'.includes(f.xiu), ALL],
  ['C05 四季暗金煞（日禽）', (f) => '箕轸参壁'[Math.floor((f.monthNo - 1) / 3)] === f.xiu, ALL],
  ['C06 七元大败煞（日禽）', (f) => '轸氐室虚鬼壁张'[yuanOf(f)] === f.xiu, ALL],
  ['C07 七元暗金煞（日禽，四元作虎＝尾，七元龙＝亢）', (f) => '鬼房星尾翼觜亢'[yuanOf(f)] === f.xiu, ALL],
  ['C08 毕宿六月十六（农历）', (f) => f.xiu === '毕' && f.lunarMonth === 6 && f.lunarDay === 16, ALL],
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
console.log(JSON.stringify(out, null, 1));
