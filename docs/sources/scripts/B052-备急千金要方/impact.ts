/**
 * B052《备急千金要方》规则候选影响天数实算（2025-01-01～2028-12-31，逐日），结果写进 docs/rules/candidates/B052-buqi.md。只算，不改 App。
 * 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root . docs/sources/scripts/B052-备急千金要方/impact.ts
 * 现行判定：server/yuxiaji.ts judge（玉匣记专项）＋ server/zonghe.ts zongheOf（综合等级，规则集 1.29.0）。
 * 每条输出：命中天数；命中日按现行综合等级分布；若「降一等／升一等／不取」会变等级的天数。
 * 只作历史文献对照，不作医疗建议。
 */
import { dayFacts, judge, type DayFacts } from '../../../../apps/huangli/server/yuxiaji';
import { zongheOf } from '../../../../apps/huangli/server/zonghe';
import type { EventId } from '../../../../apps/huangli/src/domain/almanacShared';

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const B = (s: string) => s.split('');
// 卷二十九 太医针灸宜忌（段 13095–13101，月序寅＝1）
const TIANYI = B('卯寅丑子亥戌酉申未巳午辰');
const XUEJI = B('丑未寅申卯酉辰戌巳亥午子');
const YUEYAN = B('戌酉申未午巳辰卯寅丑子亥');
const SIJI = B('戌戌戌丑丑丑辰辰辰未未未');
const YUEXING = B('巳子辰申午丑寅酉未亥卯戌');
const LIUHAI = B('巳辰卯寅丑子亥戌酉申未午');
const BAJIE = ['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'];

const days: { ds: string; f: DayFacts }[] = [];
for (let d = new Date(Date.UTC(2025, 0, 1)); d <= new Date(Date.UTC(2028, 11, 31)); d.setUTCDate(d.getUTCDate() + 1)) {
  const ds = d.toISOString().slice(0, 10);
  days.push({ ds, f: dayFacts(ds) });
}
const idx = new Map(days.map((x, i) => [x.ds, i]));
// 八节先后各一日：交节当天的前一天、后一天
const bajieAdj = new Set<string>();
days.forEach((x, i) => {
  if (BAJIE.includes(x.f.jieqi)) for (const k of [i - 1, i + 1]) if (days[k]) bajieAdj.add(days[k].ds);
});
// 腊日（唐制：冬至后第三戌日）；从 2024-12-01 起找冬至，2025 年初的腊日也算上
const lari = new Set<string>();
for (let d = new Date(Date.UTC(2024, 11, 1)); d <= new Date(Date.UTC(2028, 11, 31)); d.setUTCDate(d.getUTCDate() + 1)) {
  if (dayFacts(d.toISOString().slice(0, 10)).jieqi !== '冬至') continue;
  const e = new Date(d);
  for (let n = 0; n < 3; ) {
    e.setUTCDate(e.getUTCDate() + 1);
    if (dayFacts(e.toISOString().slice(0, 10)).zhi === '戌') n++;
  }
  if (idx.has(e.toISOString().slice(0, 10))) lari.add(e.toISOString().slice(0, 10));
}

const TIERS = ['上吉', '次吉', '平', '凶', '大凶'];
const tierCache = new Map<string, string>();
function tier(ev: EventId, ds: string, f: DayFacts) {
  const k = ev + ds;
  if (!tierCache.has(k)) tierCache.set(k, zongheOf(ds, ev, judge(ev, ds, undefined, f).level, f).tier);
  return tierCache.get(k)!;
}

type Cand = { id: string; ev: EventId; what: string; hit: (f: DayFacts, ds: string) => boolean; effect: 'down' | 'up' | 'veto' | 'note' };
const C: Cand[] = [
  { id: 'B052-Q01', ev: 'qiuyi', what: '每月初六、十五、十八、廿二、廿四及小尽日「疗病令人长病」', effect: 'down',
    hit: (f) => [6, 15, 18, 22, 24].includes(f.lunarDay) || (f.lunarMonthDays === 29 && f.lunarDay === 29) },
  { id: 'B052-Q02', ev: 'qiuyi', what: '月刑、六害日「不疗病」', effect: 'down',
    hit: (f) => YUEXING[f.monthNo - 1] === f.zhi || LIUHAI[f.monthNo - 1] === f.zhi },
  { id: 'B052-Q03', ev: 'qiuyi', what: '戊午、甲午「大忌刺出血，服药、针灸皆凶」', effect: 'veto', hit: (f) => ['戊午', '甲午'].includes(f.ganzhi) },
  { id: 'B052-Q04', ev: 'qiuyi', what: '天医日（正卯逆行，十、十一月巳、午）「呼师治病吉」', effect: 'up', hit: (f) => TIANYI[f.monthNo - 1] === f.zhi },
  { id: 'B052-Q05', ev: 'qiuyi', what: '八节（四立二分二至）先后各一日、五辰五酉五未日「皆凶」', effect: 'down',
    hit: (f, ds) => bajieAdj.has(ds) || '辰酉未'.includes(f.zhi) },
  { id: 'B052-Q06', ev: 'qiuyi', what: '针灸凶日：甲辰庚寅乙卯丙辰辛巳；男忌壬辰甲辰己巳丙午丁未；女忌甲寅乙卯乙酉乙巳丁巳；八会日甲子壬子甲午丙辰丁巳辛卯癸卯乙亥', effect: 'note',
    hit: (f) => '甲辰庚寅乙卯丙辰辛巳壬辰己巳丙午丁未甲寅乙酉乙巳丁巳甲子壬子甲午辛卯癸卯乙亥'.match(/../g)!.includes(f.ganzhi) },
  { id: 'B052-Q07', ev: 'qiuyi', what: '男避除日、女避破日；男忌戌日、女忌巳日', effect: 'note', hit: (f) => f.jianchu === '除' || f.zhi === '戌' },
  { id: 'B052-Q08', ev: 'qiuyi', what: '血忌、月厌、四激日「忌针灸」', effect: 'note',
    hit: (f) => [XUEJI, YUEYAN, SIJI].some((t) => t[f.monthNo - 1] === f.zhi) },
  { id: 'B052-Q09', ev: 'famu', what: '「诸山有孔穴，入采宝者，唯三月、九月」（入山）', effect: 'note', hit: (f) => ![3, 9].includes(Math.abs(f.lunarMonth)) },
  { id: 'B052-Q10', ev: 'yanke', what: '「每当腊日，勿歌舞，犯者必凶」（腊日＝冬至后第三戌）', effect: 'note', hit: (_f, ds) => lari.has(ds) },
  { id: 'B052-Q11', ev: 'qiusi', what: '交会（求子）避丙丁日及弦望晦朔', effect: 'note',
    hit: (f) => '丙丁'.includes(f.gan) || [1, 8, 15, 23].includes(f.lunarDay) || f.lunarDay === f.lunarMonthDays },
];

const out: string[] = [];
for (const c of C) {
  const dist: Record<string, number> = {};
  let hit = 0, change = 0, good = 0;
  for (const { ds, f } of days) {
    if (!c.hit(f, ds)) continue;
    hit++;
    const t = tier(c.ev, ds, f);
    dist[t] = (dist[t] ?? 0) + 1;
    if (t === '上吉' || t === '次吉') good++;
    const i = TIERS.indexOf(t);
    if (c.effect === 'down' && i < 4) change++;
    if (c.effect === 'up' && i > 0) change++;
    if (c.effect === 'veto' && i < 3) change++;
  }
  const d = TIERS.filter((t) => dist[t]).map((t) => `${t} ${dist[t]}`).join('、');
  out.push(`${c.id}｜${c.ev}｜${c.what}｜命中 ${hit} 天（${d}）；其中现行上吉／次吉 ${good} 天｜若照本书${{ down: '降一等', up: '升一等', veto: '封顶为凶', note: '只提醒' }[c.effect]}：等级变 ${c.effect === 'note' ? 0 : change} 天`);
}
void idx;
console.log(`2025-01-01～2028-12-31 共 ${days.length} 天；八节先后日 ${bajieAdj.size} 天；腊日 ${lari.size} 天`);
console.log(out.join('\n'));
