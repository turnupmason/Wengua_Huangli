/**
 * 推算「我家九宫格」（2026-12-24）：按大门朝向、哪个节气月、家里人的出生年，八方和正中每格说一句住着就用得上的话。
 * 只把别的几页已经算好的合到一张图上，不另立规则，不进选日子判定：
 * - 动工避不避：修房动土方位（xiufang.ts，《协纪辨方书》卷三、卷八、卷三十三）。一边分三段，三段都不能动的才标「动工避开」，三段都能动的才标「动工可以」。
 * - 书桌：文昌位（wenchang.ts）。婚床：迎亲方位（yingqin.ts）。挪床的好年份、谁的出生年落在哪一边：本命与流年（benmingFei.ts）。
 * - 睡觉头朝哪边、上香挂画选哪边（奏书方）、坐着朝哪边（天道方）三样，依据、异说与取舍见 docs/sources/tools/wojia.md。
 * 书里没写的格子就空着，页面上写「照常住」；水晶、铜钱、鱼缸这类书里没有的不写。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { CALENDAR_ONLY } from './flags';
import { SHAN_RING, menXiang } from './almanacShared';
import { feiGong, zhenLuMaGui } from './benmingFei';
import { mainZhi, wenchang } from './wenchang';
import { GONG, GONG_DIR, SH24, gongOf, gradeOf, nianShen, xiufang, yearGz, yueShen, type Grade, type Item } from './xiufang';
import { yingqin } from './yingqin';

// ---------------------------------------------------------------- 节气月
const JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', 'XIAO_HAN', 'LI_CHUN'];
const table = new Map<number, string[]>();
/** 立春起算的 y 年，十二个节气月各从哪天起；末一个是下一年立春。 */
function starts(y: number): string[] {
  if (!table.has(y)) {
    const t = Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();
    table.set(y, JIE.map((k) => t[k].toYmd() as string));
  }
  return table.get(y)!;
}
const dayBefore = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
type Ym = { y: number; m: number };
/** 一个节气月：立春起算的哪一年、第几个月，头一天 a、末一天 b（含）。 */
export interface JieMonth extends Ym { a: string; b: string }
/** 和「修房动土方位」页同一个算法，tests/round40-17 逐月核。 */
export const jieMonth = (y: number, m: number): JieMonth => ({ y, m, a: starts(y)[m - 1], b: dayBefore(starts(y)[m]) });
export function jieMonthOf(date: string): JieMonth {
  const c = Number(date.slice(0, 4)), y = date < starts(c)[0] ? c - 1 : c;
  return jieMonth(y, starts(y).slice(0, 12).filter((d) => d <= date).length);
}
/** 往后（负数往前）数 k 个节气月。 */
export const stepMonth = ({ y, m }: Ym, k: number): JieMonth => { const n = y * 12 + m - 1 + k; return jieMonth(Math.floor(n / 12), (n % 12) + 1); };

// ---------------------------------------------------------------- 书上的原话
/** text 里「」内是原话，对过哪一页见 docs/sources/tools/wojia.md。 */
export interface Src { book: string; juan: string; text: string }
const XJ = '《协纪辨方书》';
export const SRC = {
  desk: { book: '《永宁通书》', juan: '天集卷三', text: '文昌星按出生那年的天干定。「甲乙生人修屋用巳午方向，或用巳午日时。」' },
  desk2: { book: '《选择求真》', juan: '卷六', text: '「假如甲子年生命，以巳为文昌。」' },
  bed: { book: '《备急千金要方》', juan: '卷二十七', text: '「凡人卧，春夏向东，秋冬向西，头勿北卧，及墙北亦勿安床。」' },
  bed2: { book: '《梦林玄解》', juan: '卷二十八', text: '「春卧东首，夏卧南首，秋卧西首，惟冬月可北首。」' },
  bed3: { book: '《鳌头通书》', juan: '卷三', text: '「……东首而寝……」没有分四季。' },
  altar: { book: XJ, juan: '卷三', text: '「奏书者，岁之贵神也。……所理之地，宜祭祀求福、营建宫室、修饰垣墙。」' },
  sit: { book: XJ, juan: '卷五', text: '「天道者，天之元阳顺理之方也。其地宜兴举众务，向之上吉。」' },
  move: { book: XJ, juan: '卷三十三', text: '「本命飞遁真禄真贵真马……以太岁入中宫，遁到山向中宫，造葬安床入宅俱大吉。」' },
  ok: { book: XJ, juan: '卷三十三', text: '「方之可修者，有三种：一曰空利方……择吉月、吉日以修之，亦自平稳。二曰修吉神方……」' },
} satisfies Record<string, Src>;
/** App 首版不收梦书，点不开的不引。 */
const BED2 = CALENDAR_ONLY ? [] : [SRC.bed2];
/** 「动工避开」依据哪一条：落在这一边的神 → 卷次、原话。次序照卷三十三「修方神煞」说的轻重，页面只取最重的两条。 */
const DIG: [string, string, string][] = [
  ['岁破', '卷三', '「岁破者，太岁所冲之辰也。其地不可兴造……」'],
  ['戊己煞', '卷三十三', '「方之必不可修者，曰本年戊己方也……」'],
  ['太岁', '卷三', '「黎庶修营宅舍，筑垒墙垣，并须回避。」'],
  ['大月建', '卷八', '「大月建忌修方动土。」'],
  ['小月建', '卷八', '「小月建即月建飞宫也。修造最重太岁，次则月建，故忌之。」'],
  ['劫煞', '卷三', '「劫煞者，岁之阴气也……所理之方忌有兴造……」'],
  ['灾煞', '卷三', '「灾煞者，五行阴气之位也……所理之方不可抵向、营造……」'],
  ['岁煞', '卷三', '「岁煞之地不可穿凿、修营……」'],
  ['伏兵', '卷三', '「所理之方忌出兵、行师及修造。」'],
  ['大祸', '卷三', '「所理之方忌出兵、行师及修造。」'],
  ['大煞', '卷三', '「所理之地出军不可向之，并忌修造。」'],
  ['天官符', '卷八', '「天官符为太岁三合五行方旺之气，故修造避之……」'],
  ['地官符', '卷三', '「所理之方不可兴土工……」'],
  ['大将军', '卷三', '「凡兴造皆不可犯。」'],
  ['岁刑', '卷三', '「动土、兴工亦须回避。」'],
  ['金神', '卷三', '「所理之地忌筑城池、建宫室……」'],
  ['月破', '卷四', '「月破者，月建所冲之日也，与岁破义同。」'],
  ['月劫煞', '卷六', '「月劫煞义与岁劫煞同。」'],
  ['月灾煞', '卷六', '「月灾煞义与岁灾煞同。」'],
  ['月煞', '卷六', '「在岁为岁煞，在月为月煞，无二义也。」'],
  ['飞天官符', '卷八', '「月家飞宫天官符，即本年天官符逐月飞吊之位……」'],
  ['飞地官符', '卷八', '「地官符忌修方。」'],
  ['飞大煞', '卷八', '「打头火忌修方。」'],
  ['丙丁独火', '卷八', '「丙丁独火忌修方。」'],
];
/** 名字在上面没有原话的，用卷三十三论修方的总说。 */
const DIG_ALL: Src = { book: XJ, juan: '卷三十三', text: '「三曰修凶煞方……皆可制而修也。」要请师傅化解过才动，不是照常就能动。' };
export function digSrc(items: Item[], n = 2): Src[] {
  const has = new Set(items.filter((i) => i.kind === 'bu' || i.kind === 'zhi').map((i) => i.name.replace(/（.*$/, '')));
  const out = DIG.filter(([k]) => has.has(k)).slice(0, n).map(([, juan, text]) => ({ book: XJ, juan, text }));
  return out.length ? out : [DIG_ALL];
}

// ---------------------------------------------------------------- 一格一格算
/** 「北」→「正北」；两个字的不动。 */
export const full = (dir: string) => (dir.length === 1 ? `正${dir}` : dir);
/** 二十四山之一 → 「正南」「南偏东」（和迎亲、文昌两页同一写法）。 */
export const fangOf = (s: string) => full(menXiang(SHAN_RING[(SHAN_RING.indexOf(s) + 12) % 24]).dir);
/** 三段的名字：中间一段写「正东北」（和修方页同一写法）。 */
const partName = (s: string) => (SH24.indexOf(s) % 3 === 1 ? `正${GONG_DIR[GONG.indexOf(gongOf(s))]}` : fangOf(s));
export const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export const canDig = (g: Grade) => g === 'ji' || g === 'kong';

/** 家里的一个人。kid：孩子只看书桌，不看挪床、动工。 */
export interface Who { name: string; gz: string; kid?: boolean }
export interface Home { /** 坐山（大门朝向的对面） */ shan: string; people?: Who[]; /** 正在办婚事的：新娘属什么（地支） */ bride?: string; /** 租的、还没说是不是自己的：不动工，动工那些话一句不写（r17i-1） */ rent?: true }
export type Key = 'desk' | 'hun' | 'bed' | 'head' | 'altar' | 'sit' | 'no' | 'ok';
/** 一句。short 图上那几个字，say 点开的一句，why 怎么来的；no 说的是别这么做（红字）。 */
export interface Say { key: Key; no?: true; short: string; say: string; why?: string; src: Src[] }
export interface Part { name: string; grade: Grade; items: Item[]; /** 二十四山之一；正中没有 */ shan?: string; /** 正中为什么能动、不能动：书上单有一条，不在 items 里 */ say?: string }
export interface Cell {
  gong: string;
  /** 北、东北……；正中是「正中」 */
  dir: string;
  says: Say[];
  /** 正中只有一段 */
  parts: Part[];
  /** 动工：整边避开／有的地方能动／整边能动（只看修方那一套） */
  dig: 'no' | 'part' | 'ok';
  /** 家里哪几个大人的出生年这一年飞到这一边（《造命宗镜集》《永吉通书》「年的」，和「本命与流年」页同一个算法）：也别在这边大修、动土 */
  ming: string[];
  /** 自己的房子，动工要当心、says 里又没有一句的：落了出生年的写「动工避开」，三段不一样的写「动工要分着看」（盲审二 s28m-4：图上原来写「照常住」） */
  mark?: { short: string; no?: true };
}
/** 这一年挪床是好年份：谁的哪颗星，到了大门对面、大门这边还是正中。 */
export interface Move { who: string; star: '真禄' | '真马' | '真贵人'; at: 'back' | 'door' | 'mid'; dir: string }
export interface Wojia extends JieMonth {
  /** 这一年（立春换年）的干支、末一天 */
  gz: string;
  yearEnd: string;
  /** 大门那边、背靠那边（宫） */
  door: string;
  back: string;
  /** 八格照 GONG 的次序（北、东北……西北），末一格是正中 */
  cells: Cell[];
  move?: Move;
  /** 这个月坐着朝、睡觉头朝、上香挂画选哪一方；办婚事的不说睡觉头朝哪 */
  sit: string;
  bed: string;
  altar: string;
  rent?: true;
}

/** 家里哪几个大人的出生年，y 年（立春起）落在这一宫。修房动土方位也用它。 */
export const mingOf = (people: Who[], y: number, g: string) => people.filter((p) => !p.kid && feiGong(yearGz(y), p.gz) === g).map((p) => p.name);
const dirOfGong = (g: string) => (g === '中' ? '正中' : GONG_DIR[GONG.indexOf(g as never)]);
const altarOf = (y: number) => dirOfGong(gongOf(nianShen(yearGz(y)).奏书));
const sitOf = ({ y, m }: Ym) => yueShen(yearGz(y), m).天道;

export function wojia(home: Home, ym: Ym): Wojia {
  const { shan, people = [], bride, rent } = home, { y, m } = ym;
  if (!SHAN_RING.includes(shan)) throw new Error(`坐山不对：${shan}`);
  const span = jieMonth(y, m), r = xiufang(y, '中', { m, shan, where: '中' });
  const back = gongOf(shan), door = gongOf(SHAN_RING[(SHAN_RING.indexOf(shan) + 12) % 24]);
  const spring = m <= 6, sit = sitOf(ym), altar = altarOf(y), next = stepMonth(ym, 1);
  // 奏书三年一换（寅卯辰、巳午未、申酉戌、亥子丑年各一方）
  const altarTo = [y + 1, y + 2, y + 3].find((x) => altarOf(x) !== altar)!;
  const ying = bride ? yingqin(bride, span.a) : undefined;
  const bed = ying ? '' : spring ? '东' : '西';
  const desks = people.map((p) => ({ name: p.name, ...mainZhi(wenchang(p.gz, span.a)) }));
  const grown = people.filter((p) => !p.kid);

  const cell = (g: string): Cell => {
    const dir = dirOfGong(g), here = g === '中' ? '房子正中' : full(dir), side = g === '中' ? '房子正中这一块' : '这一边';
    const says: Say[] = [];
    const mine = desks.filter((d) => gongOf(d.zhi) === g);
    if (mine.length) {
      const whose = people.length === 1 ? '' : `${mine.map((d) => d.name).join('、')}的`, two = mine.find((d) => d.others.length);
      says.push({
        key: 'desk', short: whose ? `${whose}书桌` : '书桌放这边', say: `${whose}书桌放在屋里${here}这一边。挪桌子不动工，哪天都行。`,
        why: `老书说文昌星管读书、考试，方位按出生那年定。${two ? `《永宁通书》把甲年、乙年生的合在一起说，${whose ? `${two.name}的` : ''}放${fangOf(two.others[0].zhi)}也行。` : ''}`,
        src: two ? [SRC.desk, SRC.desk2] : [SRC.desk],
      });
    }
    if (ying && gongOf(ying.chuang.zuo) === g)
      says.push({ key: 'hun', short: '婚床头靠这边', say: `婚床的床头靠${fangOf(ying.chuang.zuo)}，床尾朝${fangOf(ying.chuang.xiang)}。`, why: '婚床按新娘的属相定，只管新婚那张床。', src: [{ book: '《诹吉便览》', juan: '安床坐帐方', text: `「${ying.group}女：${ying.chuang.rooms}，坐${ying.chuang.zuo}向${ying.chuang.xiang}。」` }] });
    if (bed && dir === bed)
      says.push({ key: 'bed', short: '睡觉头朝这边', say: `${spring ? '春天、夏天' : '秋天、冬天'}睡觉，头朝${dir}。`, why: `到${spring ? '立秋' : '立春'}（${md(starts(spring ? y : y + 1)[spring ? 6 : 0])}）换成朝${spring ? '西' : '东'}。床不好挪的，不用跟着来回搬。`, src: [SRC.bed, ...BED2, SRC.bed3] });
    // 婚床另有一套（有的属相床头正好靠北），办婚事的不说这句
    if (bed && dir === '北')
      says.push({ key: 'head', no: true, short: '头别朝这边', say: '睡觉头别朝北，床也别贴着北墙。挪不开的照旧睡，不用硬挪。', why: `${CALENDAR_ONLY ? '也有老书' : '《梦林玄解》'}说得松一些：冬天头可以朝北。`, src: [SRC.bed, ...BED2] });
    if (dir === altar)
      says.push({ key: 'altar', short: '上香挂画选这边', say: `过年过节拜祖先、上香，桌子摆在屋里${here}这一边；想挂画、刷墙，也先从这边来。`, why: `书上叫「奏书」，是这一年的贵神。${altarTo}年立春换到${full(altarOf(altarTo))}。家里有固定供位的，不用挪。`, src: [SRC.altar] });
    if (dir === sit)
      says.push({ key: 'sit', short: '坐着朝这边', say: `这个月办要紧的事、和人商量事情，坐着脸朝${here}。`, why: `书上叫「天道」，一个月换一边，${md(next.a)}起换到${full(sitOf(next))}。`, src: [SRC.sit] });
    const row = r.rows.find((x) => x.gong === g);
    const parts: Part[] = row ? row.shans.map((s) => ({ name: partName(s.shan), grade: gradeOf(s.items), items: s.items, shan: s.shan })) : [{ name: here, grade: r.zhongGrade!, items: r.zhong, say: r.extra.find((e) => e.grade === r.zhongGrade)?.say }];
    const dig = !parts.some((p) => canDig(p.grade)) ? 'no' : parts.every((p) => canDig(p.grade)) ? 'ok' : 'part';
    const ming = mingOf(people, y, g);
    if (dig === 'no' && !rent) says.push({ key: 'no', no: true, short: '动工避开', say: `要砸墙、挖地、大修，先避开${side}。平常住着没事，打孔、挂画、装柜子照常做。`, src: digSrc(parts.flatMap((p) => p.items)) });
    if (dig === 'ok' && !ming.length && !rent) says.push({ key: 'ok', short: '动工可以', say: `这个月要砸墙、大修，${side}没有忌，方位上能动，哪天动另挑日子。`, src: [SRC.ok] });
    const mark = rent || dig === 'no' ? undefined : ming.length ? { short: '动工避开', no: true as const } : dig === 'part' ? { short: '动工要分着看' } : undefined;
    return { gong: g, dir, says, parts, dig, ming, ...(mark && { mark }) };
  };
  // 挪床的好年份：头一个对得上的人；大门对面最先说，其次大门这边、正中
  const move = grown.flatMap((p) => ([['back', back], ['door', door], ['mid', '中']] as const).flatMap(([at, g]) =>
    zhenLuMaGui(p.gz).filter(([, x]) => feiGong(r.gz, x) === g).map(([star]): Move => ({ who: p.name, star: star as Move['star'], at, dir: g === '中' ? '房子正中' : full(dirOfGong(g)) }))))[0];
  return { ...span, gz: r.gz, yearEnd: jieMonth(y, 12).b, door, back, cells: [...GONG, '中'].map(cell), move, sit, bed, altar, ...(rent && { rent }) };
}

/** 动工整边要避的（no，落了家里人出生年的也算）、整边能动的（ok）：「北」「东北」……正中另说，不在内。 */
export const digOf = (w: Wojia, k: 'no' | 'ok') => (w.rent ? [] : w.cells).filter((c) => c.gong !== '中' && (c.ming.length ? 'no' : c.dig) === k).map((c) => c.dir);
/** 一边里有的能动、有的不能：「正西南能动，西南偏南、西南偏西先别动」（和修方页大字同一句）。 */
export const partSay = (c: Cell) => ((f: (ok: boolean) => string) => `${f(true)}能动，${f(false)}先别动`)((ok) => c.parts.filter((p) => canDig(p.grade) === ok).map((p) => p.name).join('、'));
/** 往后一年里，这一格头一个整边能动、也没碰上家里人出生年的节气月。 */
export function nextFree(home: Home, from: Ym, gong: string): JieMonth | undefined {
  for (let k = 1; k <= 12; k++) {
    const w = wojia(home, stepMonth(from, k)), c = w.cells.find((x) => x.gong === gong)!;
    if (c.dig === 'ok' && !c.ming.length) return w;
  }
  return undefined;
}
/** 一句话说完一个月，提醒、日历同一句：「坐着办事朝西，睡觉头朝西；动工避开北、南、西、西北」。 */
export function monthSay(w: Wojia): string {
  const no = digOf(w, 'no'), ok = digOf(w, 'ok');
  return `坐着办事朝${w.sit}${w.bed ? `，睡觉头朝${w.bed}` : ''}${w.rent ? '' : `；${no.length ? `动工避开${no.join('、')}` : '动工没有整边要避的'}${ok.length ? `，${ok.join('、')}可以动` : ''}`}`;
}
/** 从 a 那个月到 b 那个月，图上变了什么，一条一句。 */
export function changes(a: Wojia, b: Wojia): string[] {
  const out: string[] = [];
  if (a.sit !== b.sit) out.push(`坐着办事：从朝${a.sit}换成朝${b.sit}。`);
  if (a.bed && b.bed && a.bed !== b.bed) out.push(`睡觉头：从朝${a.bed}换成朝${b.bed}。`);
  if (b.move && !a.move) out.push('挪床、换床：从这天起是好年份。');
  if (a.altar !== b.altar) out.push(`上香、挂画：从${a.altar}边换到${b.altar}边。`);
  if (b.rent) return out;
  const [no0, no, ok0, ok] = [digOf(a, 'no'), digOf(b, 'no'), digOf(a, 'ok'), digOf(b, 'ok')];
  const dig = ([[no.filter((d) => !no0.includes(d)), '开始要避'], [ok.filter((d) => !ok0.includes(d)), '可以动了'], [no0.filter((d) => !no.includes(d) && !ok.includes(d)), '有的地方能动了']] as const).filter(([d]) => d.length).map(([d, s]) => `${d.join('、')}${s === '有的地方能动了' && d.length > 1 ? '这几边，' : ''}${s}`);
  // 整边还说不上「要避」「可以动」，只是里头几个方位变了的，也说一声（盲审四 v28m-6：东南偏东从能动变成少动，漏了）
  const told = [no.filter((d) => !no0.includes(d)), ok.filter((d) => !ok0.includes(d)), no0.filter((d) => !no.includes(d))].flat();
  const part = (now: boolean) => b.cells.flatMap((c) => (c.gong === '中' || c.ming.length || told.includes(c.dir) ? [] : c.parts.filter((p, i) => canDig(p.grade) === now && canDig(a.cells.find((x) => x.gong === c.gong)!.parts[i].grade) !== now).map((p) => p.name)));
  for (const [xs, s] of [[part(false), '先别动了'], [part(true), '能动了']] as const) if (xs.length) dig.push(`${xs.join('、')}${s}`);
  out.push(dig.length ? `动工：${dig.join('；')}。` : '动工：要避的几边没变。');
  return out;
}
