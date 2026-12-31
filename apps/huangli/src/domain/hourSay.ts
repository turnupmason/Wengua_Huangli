/**
 * 十二时辰「为什么」的第一层：每个时辰一句白话结论（第二轮试用 n1、n2、u4：每个时辰 5–10 行，读到午时就放弃了）。
 * 只用服务器已给的等级与吉凶项（server/shichen.ts），不另判；书名、神煞全名、推法都留在第二层「看依据」。
 * 先给一句「早上 7–9 点还行」，再说原因（第三轮 C-16，y1）；原因不再重复等级、不出五不遇、相刑这类术语（C-15）。
 * 黄道却判凶、黑道却判吉的，在这一句里点明原因（「虽是黄道，但……」）。
 */
import { sameTimeNote, type ZiliaoHour } from './almanacShared';
import { DEFAULT_WINDOW, NOON, hourLabel, hourTag, hourWindow, jieTag, zhiRange } from './hourLabels';
export { hourLabel, hourTag, hourWindow, jieTag } from './hourLabels';

/** 可推荐的时段（7–21 点）：辰巳午未申酉戌。「最好」先列这些（第二轮试用 n2、n4：凌晨的时辰带娃、上班都用不上）。 */
export const isDayHour = (zhi: string) => '辰巳午未申酉戌'.includes(zhi);
export { zhiRange };
/** 坐车、开车出远门要避开的时辰（截路、旬空；和 todayShare.ts farBad、选日子「出行」同一判法）。 */
export const farHour = (h: { notes?: string[] }) => !!h.notes?.some((n) => n.startsWith('出门注意') || n.startsWith('嫁娶、上任、修造注意'));
/**
 * 「长途避」（出差、旅行、回老家）的名单只此一处（第十一轮 r08-1、r27-1、r27-2、r30-8：盘上、「出远门」那行、「也可以」各算一份，对不上）：
 * 盘上的标、「出远门」一行、「最好」「也可以」的提醒、首屏那句都取它。标「凶」的、交节前的、冲主事人的（skip），盘上另有写法，不进名单。
 */
export const farAvoid = (hours: ZiliaoHour[], skip?: { has(zhi: string): boolean }): string[] => hours.filter((h) => farHour(h) && !/凶/.test(h.verdict) && !jieTag(h) && !skip?.has(h.zhi)).map((h) => h.zhi);
/** 接在「避开」后面：「23–7、21–23 点」看不懂，头一段说「早上 7 点以前」（盲审四 v18m-6）；后面还是数字的留一个空格。 */
export const beforeDawn = (v: string) => ` ${v}`.replace(/^ 23–(\d+)(?=、)/, (_, b: string) => `${+b > 5 ? '早上' : '凌晨'} ${b} 点以前`);
/** 「出远门」那一行：避开哪几个时辰。abroad：人在海外说飞机、火车（r17-10）；must：前面已说「非走不可的」。 */
/** none：今天剩下的时辰个个是凶，没有可避的（盲审三 t01f-4、t02m-11）。 */
export const farRowSay = (v: string, none = false, w = '' /* 白天「大凶」的几段：和选日子那张卡一样点出来 */) => none ? '今天剩下的钟点都不算好，照方便的走，路上慢一点。' : w && !v ? `最要避开 ${w}；别的标「凶」的也别挑。` /* 先说最要避开两个、又说避开标凶的就行，读两遍才懂（盲审七 y49m-12） */ : `${w ? `最要避开 ${w}；` : ''}避开${v ? `${beforeDawn(v)}，标「凶」的也别挑` : '标「凶」的时辰就行'}。`;
export const isNightHour = (zhi: string) => '亥子丑寅'.includes(zhi);
/** 交节注意先写办事地钟点，括号里的北京时间不参与时辰显示。 */
export function jieClock(h: { notes?: string[] }) {
  const m = /在(前一天)?(?:北京时间|当地)?(次日)? ?(\d+):(\d{2})(?:（[^）]*）)? ?交(\S+?)之前/.exec(h.notes?.find((x) => x.startsWith('交节注意')) ?? '');
  return m && { at: `${m[1] ?? ''}${m[2] ? '次日 ' : ''}${Number(m[3])}:${m[4]}`, name: m[5] };
}
/** 钟点后面接汉字时留一个空格（「北京时间 22:10 交小寒」）；以「）」收尾的（「当地 6:10（北京时间 22:10）」）不加（第九轮 RF5：全站钟点数字前后一个空格）。 */
export const clockGap = (c: string) => (/\d$/.test(c) ? `${c} ` : c);
/** 跨节时辰只取交节后的部分，子时到当天 01:00。 */
export function jieSpan(h: Pick<ZiliaoHour, 'notes' | 'range'>) {
  const clock = jieClock(h);
  const end = /–(\d+) ?点$/.exec(h.range);
  return clock && end ? `${clock.at} 至 ${end[1]}:00` : '交节后的部分'; // 第九轮 X5（v8-T1）：前后都不补零（「8:18 至 9:00」）
}
/** 推荐里的午时注明取前半段（1.26.0，D-0022 第 20 点；C-18 新娘中午 12 点前进门）。 */
export const NOON_NOTE = '宜取 11–12 点' /* 原写「11 点到 12 点前半段」，看不出到 12 点还是 12 点半（盲审二 s16m-14） */;
/** 午时注明只给婚嫁：D-0022 第 20 点这句出自 C-18「台湾新娘中午 12 点前进门」（第六轮回归 rC 新发现：别的事不该加）。 */
export const noonNote = (ev?: string) => ev === 'jiaqu';
/** 《剋择讲义》六十女的「孤辰寡宿」时辰说清是哪一个（fix16 C1-08）：孤辰只落寅巳申亥、寡宿只落辰戌丑未（通行口诀）。选日子、日课单同一句。 */
export const guSuName = (z: string) => `新娘本命的${'寅巳申亥'.includes(z) ? '孤辰' : '寡宿'}`;
export const recLabel = (h: { zhi: string; range: string; notes?: string[] }, ev?: string) => (h.zhi === '午' && noonNote(ev) ? hourLabel(h).replace(/）$/, `，${NOON_NOTE}）`) : hourLabel(h));

/** 时辰的家常说法「午时（11–13 点，中午）」：和 hourLabel 同一来源（第九轮 X4；D-0037 追加）。 */
export const PERIOD: Record<string, string> = Object.fromEntries([...'子丑寅卯辰巳午未申酉戌亥'].map((z) => [z, hourLabel({ zhi: z, range: zhiRange(z) })]));
/**
 * 连着的几个时辰并成一段：「辰巳时（7–11 点，早上到上午）」「申时（15–17 点，下午）」（D-0037 追加：今日页、分享原先「7–11 点（辰巳时）」先写钟点，统一成时辰在前、带时段词）。
 * extra 带着自己的分隔号放进同一个括号（「，已过」「；戌时冲丈夫」），不出括号连括号。
 */
export function runLabel(zs: string[], extra = '') {
  const i0 = ZHI.indexOf(zs[0]);
  const i1 = ZHI.indexOf(zs[zs.length - 1]);
  const [a, b] = [NOON[zs[0]], NOON[zs[zs.length - 1]]];
  return `${zs.map((z) => `${z}时`).join('、')}（${(2 * i0 + 23) % 24}–${2 * i1 + 1} 点，${a === b ? a : `${a}到${b}`}${extra}）`;
}
const PLAIN: Record<string, string> = { 大吉: '很好', 吉: '好', 次吉: '还行', 平: '一般', 凶: '不宜，避开', 大凶: '别用' }; // 通读 C71：「很不宜」不是口语

// 逐条吉凶项 → 短语（按严重程度排，句子里最多说两样）；不出术语（第三轮 C-15：五不遇、相刑、空亡看不懂）
const BAD: [RegExp, string][] = [
  // 时破、五不遇直接定等级（1.21.0），放最前，句子里一定说到
  [/^时破/, '和这天相冲'],
  [/^五不遇/, '和这天相克'],
  [/^交节前/, '还没交节，按上个月算这天不宜'],
  // 直接压到「凶」的几条（server/shichen.ts b5）：说真原因，不说成「几部古书说不好」（盲审五 w09m-2）
  [/^这个时辰（\S+）的纳音克坟的坐山/, '时辰的纳音（五行）克坟的坐山，新安葬不用'],
  [/^这个时辰（\S+）是坟坐向的八煞/, '这个时辰是坟的坐山的八煞，不用'],
  [/^这个时辰（\S+）是房子坐向的八煞/, '这个时辰是房子朝向的八煞，不用'],
  [/^天罡四杀时/, '按过世的人的出生年，这个坐山的坟忌这个时辰'],
  [/^(天兵时|地兵时|雷兵时|截路空（|天狗下食时)/, '《剋择讲义》说这件事忌这个时辰'],
  // 安床的是女主人，不都是新娘（第四轮 C-13）
  [/^你家：女命/, '对女方不利'],
  [/^你家：\S时冲新[郎娘]的生肖/, '和新人的生肖相冲'],
  [/^你家：时支\S冲本命/, '和我家人的生肖相冲'],
  [/^你家：\S时与新[郎娘]的生肖相害/, '和新人的生肖相害，婚嫁不推荐'],
  [/^你家：\S时与新[郎娘]的生肖相刑/, '和新人的生肖相刑，婚嫁不推荐'],
  [/^你家：\S时与新[郎娘]的生肖相破/, '和新人的生肖相破，婚嫁不推荐'],
  [/^你家：\S时冲房子坐向/, '和我家房子朝向相冲'],
  [/^时冲月建/, '和这个月相冲'],
  [/^时冲太岁/, '和今年太岁相冲'],
  // 第五轮 C-29、C-05：「走陆路」看不懂，与今日页同说「坐车、开车出远门」
  [/^截路空亡/, '坐车、开车出远门犯忌'],
  // 第五轮 C-21：「容易落空」吓人；C-30：「对婚姻不利」写明是哪一条
  [/^旬中空亡/, '老说法这个时辰「落空」（旬空），办这件事不太稳妥'],
  // 第六轮 C-07：和《剋择讲义》按新娘生年的「本命孤辰寡宿」分开叫
  [/^(孤辰|寡宿)/, '逢时家孤辰寡宿（按日排，婚嫁忌）'],
  [/^玉堂时不利泥灶/, '玉堂时，砌灶、修灶不宜'],
  [/^勾陈时起造安葬/, '勾陈时，盖房、下葬最忌'],
  [/择时断例/, '这件事最忌这个时辰'],
  [/^时刑/, '和这天稍有相犯'],
  [/^时害/, '和这天有些不和'],
  [/^(天罡|河魁)/, '碰上凶神'],
];
const GOOD: [RegExp, string][] = [
  [/^大殓吉时/, '古书列为入殓吉时'],
  [/^暗金伏断时/, '正是治白蚁、塞鼠穴用的暗金伏断时'],
  [/^贵人登天门/, '贵人当值'],
  // 「化解」说清化解的是什么（第三轮 C-17）
  [/^你家：合解冲/, '能化解这天冲我家的不利'],
  // fix16 C2-11：说清克在哪（天干克出生年，还是五行克坐向），不笼统说「克你家」
  [/^你家：通关：日干/, '能调和这天天干克我家出生年的不利'],
  [/^你家：通关/, '能调和这天五行克坐向的不利'],
  [/^你家：化泄/, '能补这天泄坐向的不利'],
  [/^你家：.*房子坐向/, '和我家房子朝向相合'],
  [/^你家：/, '和我家相合'],
  [/择时断例/, '正宜办这件事'],
  [/^(天乙贵人|天官贵人|福星贵人|吉星贵人星)/, '有贵人'],
  [/^(时合|与日支三合)/, '和这天相合'],
  [/^八禄/, '主财禄'],
  [/^喜神时/, '喜神当值'],
  [/^驿马/, '利出门'],
  [/^吉星/, '有吉星'],
];
/** 「你家」项写明是谁（第四轮 C-09）：传进来的是去掉「你家：」的原话，返回白话；女命一类整句太长，不走这里。 */
export type XzName = (raw: string) => string;
// 每一项只认表里第一条对上的短语（「旬中空亡（本事所忌，《选择》择时断例）」不再同时算成「最忌这个时辰」）
const phrases = (xs: string[], table: [RegExp, string][], name?: XzName) => {
  const hit: [number, string][] = [];
  for (const x of xs) {
    const i = table.findIndex(([re]) => re.test(x));
    // 第五轮 C-32：冲、害新人的点名是新郎还是新娘
    // 第八轮 F19：婚嫁刑、破、害新人的写「婚嫁不推荐」
    const nw = /^你家：\S时(冲|与)(新[郎娘])的生肖(相害|相刑|相破)?（(属.)）(：婚嫁不推荐)?/.exec(x);
    if (i >= 0) hit.push([i, nw ? `和${nw[2]}（${nw[4]}）的生肖${nw[3] ?? '相冲'}${nw[5] ? '，婚嫁不推荐' : ''}` : name && /^你家：(?!女命)/.test(x) ? name(x.slice(3)) : table[i][1]]);
  }
  return [...new Set(hit.sort((a, b) => a[0] - b[0]).map(([, p]) => p))];
};
/** 「和这天相克、和这天稍有相犯」→「和这天相克、稍有相犯」。 */
const join2 = (ps: string[]) => sameWho(ps) ?? ps.slice(0, 2).map((p, i) => (i && p.startsWith('和这天') && ps[0].startsWith('和这天') ? p.slice(3) : p))
  .join(ps.slice(0, 2).some((p) => p.includes('，')) ? '；' : '、'); // 2026-12-17：带逗号的半句用顿号连着读不通
/** 第三十批 7-15：同一位新人的两样不合只点一次名（原来「和新娘（属虎）的生肖相害，婚嫁不推荐；和新娘（属虎）的生肖相刑，婚嫁不推荐」）；选日子、今日、日课单同一句。不是这种情况给 undefined。 */
const NEW_WHO = /^(和新[郎娘]（属.）的生肖)(相.)(，婚嫁不推荐)?$/;
function sameWho(ps: string[]): string | undefined {
  const [a, b] = [NEW_WHO.exec(ps[0] ?? ''), NEW_WHO.exec(ps[1] ?? '')];
  return a && b && a[1] === b[1] ? `${a[1]}${a[2]}、${b[2]}${a[3] ?? b[3] ?? ''}` : undefined;
}

/** 家里人：[称呼, 生年地支]（第六轮 C-02、B-16：时辰和「属牛的家人」相刑，属牛的就是本人，写「你（属牛）」或称呼）。 */
export type HourPeople = [string, string][];
const SHU = (z: string) => '鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(z)];
/** 「属牛的家人」→ 填了的人名（同属相几个人一起写）；对不上的照旧。 */
const pplWord = (t: string, ppl?: HourPeople) => {
  const m = /^属(\S)的家人$/.exec(t);
  const zhi = m ? zhiOfShu(m[1]) : '';
  const names = zhi && ppl ? [...new Set(ppl.filter(([, z]) => z === zhi).map(([n]) => n))] : [];
  // 「属马的孩子」不再补「（属马）」（第二次回归 s4 新发现 5）
  return names.length ? `${names.join('、')}${names.some((n) => n.includes(`属${SHU(zhi)}`)) ? '' : `（属${SHU(zhi)}）`}` : t;
};
const zhiOfShu = (shu: string) => '子丑寅卯辰巳午未申酉戌亥'['鼠牛虎兔龙蛇马羊猴鸡狗猪'.indexOf(shu)] ?? '';
/** 这个时辰和哪几个家里人的生年地支相合（六合、三合）。 */
const heZhi = (h: Pick<ZiliaoHour, 'good'>) => (h.good ?? []).filter((g) => g.startsWith('你家：') && /(六合|三合)/.test(g)).flatMap((g) => [...(/本命(\S)/.exec(g)?.[1] ?? '')]);
/**
 * 这个人和这个时辰已说了相合（六合、三合），刑破害就不再说（巳申既六合又相刑：同一个人一句里不又合又刑）。
 * who：服务器原话里的人（「属猴的家人」「过世的人（属猴）」「蔡小姐（属马）」），按其生肖认人（fix14 K26，k23：以前只认「属×的家人」）。
 * 选日子逐时说明、按你挑、日课单（hourWhy）与分享（share.ts hourHeed）同一条。
 */
export const heAlso = (h: Pick<ZiliaoHour, 'good'>, who: string) => { const shu = /属(\S)/.exec(who)?.[1]; return !!shu && heZhi(h).includes(zhiOfShu(shu)); };
/** 「看依据」里的原话也换成人名、店名（第六轮 C-02、C-09）。 */
export const pplText = (s: string, ppl?: HourPeople, shop?: string) => s.replace(/属\S的家人/g, (t) => pplWord(t, ppl)).replace(/房子坐向/g, (t) => (shop ? `「${shop}」的坐向` : t));
/** 这个时辰要提醒的相犯、刑破害（第六轮回归 C-15：推荐里的也要说，按你挑时辰的理由不能漏）。said：前半句已说过的，「相犯」不重复。 */
export function mindOf(h: Pick<ZiliaoHour, 'notes' | 'good'>, ppl?: HourPeople, shop?: string, said = ''): string[] {
  const mind = [
      h.notes.some((n) => n.startsWith('时刑注意')) && !said.includes('稍有相犯') && !said.includes('和这天有些不和') && '和这天稍有相犯',
      ...h.notes
        .map((n) => /^刑破害注意：\S时与(.+?)(相刑|相破|相害)（只提醒，不改等级）$/.exec(n))
        .filter((m): m is RegExpExecArray => !!m && !heAlso(h, m[1]))
        .map((m) => `和${pplText(shop ? m[1] : m[1].replace(/房子坐向（.山）/, '房子朝向') /* 上一格写「和房子朝向相合」，一样东西一个叫法（盲审三 t05m-12） */, ppl, shop)}${m[2]}`),
  ].filter(Boolean) as string[];
  return [...new Set(mind)];
}
/** 丧事不说财禄（第十轮 p19-3）：选日子的丧事页整页都过这一道。 */
export const noLu = (s: string) => s.replace(/（主福气、财禄）/g, '').replace(/但主财禄(?!、)/g, '但有吉神照着').replace(/、主财禄|主财禄、/g, '').replace(/，(?:又)?主财禄/g, '');
/** 原因（不含等级）：出日课的推荐时辰按钮已写等级，只接这一句（第三轮 C-12、C-16）。ppl：家里人的称呼，「属X的家人」换成人名。 */
/** shop：按店铺的大门排时辰时的店名（第六轮 C-09、B-20：「和房子坐向相害」写成店）。 */
/** rec：这个时辰在推荐里（第二次回归 C-15，D-0023 补记：推荐了就不能再叫人避开），相刑相破相害只说「只作提醒，不影响推荐」。 */
export function hourWhy(h: ZiliaoHour, name?: XzName, ppl?: HourPeople, shop?: string, rec = false): string {
  const before = jieTag(h) === '交节前，按上月';
  // 回归 rg2 v13-T2、N9：推荐的时辰，时刑（只提醒不降等）有别的不利时不并进「所以差一点」（否则后面接「不碍事」，前后打架）；不推荐的照旧「……稍有相犯，所以差一点，介意的可避开」
  const bads = join2(((ps) => (rec && ps.length > 1 ? ps.filter((p) => p !== '和这天稍有相犯') : ps))(phrases(h.bad, BAD, name)));
  // 2026-12-18：「逢丈夫出生年的贵人」已说了，不再跟一句「有贵人」；回归 rg2 N9：「逢某某出生年的禄（主福气、财禄）」已说了，不再跟「主财禄」
  const goods = join2(((ps) => ps.filter((p) => !(p === '有贵人' && ps.some((q) => q.includes('出生年的「贵人」'))) && !(p === '主财禄' && ps.some((q) => q.includes('出生年的「禄」')))))(phrases(h.good, GOOD, name).filter((p) => p !== '贵人当值' && !(p === '利出门' && farHour(h)) /* 第十一轮 r27-13：要避开出门的时辰不说「利出门」 */)));
  const tianmen = h.good.some((x) => x.startsWith('贵人登天门'));
  const dao = h.huang ? '黄道' : '黑道';
  let s: string;
  switch (h.verdict) {
    case '大吉':
      s = tianmen ? (h.huang ? '黄道，又有贵人当值' : '虽是黑道，但有贵人当值，凶神都躲开') : h.huang ? `黄道${goods ? `，又${goods.replace(/^喜神/, '逢喜神')}` : ''}` : `虽是黑道，但${goods || '有吉神照着'}`;
      break;
    case '吉':
      // 有降等原因的写出来（第四轮 C-05：相害、孤辰降了等，理由却只讲好处）
      // 时刑只提醒、不降等，下面另说
      s = (h.huang ? `黄道${goods ? `，${goods}` : ''}` : `虽是黑道，但${goods || '有吉神照着'}`) + (hourBads(h, name) ? `；但${hourBads(h, name)}，所以差一点` : '');
      break;
    case '次吉':
      s = tianmen && bads ? `有贵人当值，本来很好，但${bads}，所以差一点` : h.huang ? `黄道${goods ? `，${goods}` : ''}，但${bads || '古书说法不一'}${bads ? '，所以差一点' : ''}` : `虽是黑道，但${goods || '有吉神照着'}${bads ? `；又${bads}，所以差一点` : ''}`;
      break;
    case '平':
      s = bads && goods ? `${goods}，又${bads}，好坏相抵` : bads ? `${dao}，但${bads}` : goods ? `${dao}，${goods}，但古书说法不一` : before ? '没有特别的吉凶' : '没有特别的吉凶，小事可以';
      break;
    case '凶':
      // 贵人登天门又冲月建（D-0021 第 3 点：冲月建优先）
      s = tianmen && bads ? `虽有贵人当值，但${bads}` : h.huang ? `虽是黄道，但${bads || '几部古书说不好'}` : bads ? `黑道，又${bads}` : goods ? '黑道，只有小吉，抵不过' /* fix16 B3-13（w4）：凶时辰不再把好处逐条说一遍，读着太绕 */ : '黑道，几部古书都说不好';
      break;
    default:
      s = h.huang ? `虽是黄道，但${bads || '古书都说不宜'}` : `黑道${bads ? `，又${bads}` : ''}`;
  }
  // 2026-12-17：交节前已标「交节前不用」，「单看时辰」就只说时辰本身，不再说「还没交节，按上个月算这天不宜」
  // 跨交节的时辰：结论说的是交节以后那段（「交节前不用；3:40 至 05:00 很不宜」），原因里不再说「还没交节」
  if (jieTag(h).startsWith('跨交节')) s = s.replace(/[；，、]又?还没交节，按上个月算这天不宜|还没交节，按上个月算这天不宜[；，、]?/g, '');
  // 司命黄道入夜不算黄道、按黑道定级（D-0021 第 18 点，C-10）：开头就说清，不说「黑道」免得读成两套
  // 第五轮 C-11、A-37：「司命只管白天」一般人不懂，说成「已入夜，晚上按黑道算」
  if (!h.huang && h.dao.startsWith('司命')) s = s.replace(/^(虽是)?黑道/, (_m, x: string | undefined) => `${x ? '虽' : ''}已入夜（这天的吉神「司命」只管白天，晚上按黑道算）`);
  // 好时辰只对某些事要留意的，补半句（大事冲太岁、走陆路截路、嫁娶上任修造逢旬空）
  if (['大吉', '吉', '次吉'].includes(h.verdict)) {
    const also = [
      farHour(h) && '坐车、开车出远门的避开', // 截路、旬空都算，和盘上「长途避」同一份
      h.notes.some((n) => n.startsWith('嫁娶、上任、修造注意')) && '嫁娶、上任、修造的避开',
    ].filter(Boolean);
    // 第六轮回归 C 新发现：相犯、相刑相破相害几条合成一句，「介意的可避开」只说一次
    const mind = mindOf(h, ppl, shop, s);
    // 前半句已说「相犯」的不再说一遍，紧接着说「介意的可避开」，免得接在别的事后面指代不清（第三轮 C-16，u4）
    if (h.notes.some((n) => n.startsWith('时刑注意')) && s.includes('稍有相犯')) s += '，介意的可避开';
    const parts = [...(also.length === 2 ? ['坐车、开车出远门和嫁娶、上任、修造的都避开'] : new Set(also as string[])), ...(mind.length ? [`${[...new Set(mind)].join('、')}，介意的可避开`] : [])];
    if (parts.length) s += `；只是${parts.join('，')}`;
    // 冲太岁只忌大事：结论先说「办小事」，这里说原因，不再「大吉……大事不用」（第三轮 C-16，n3）
    if (bigOnly(h)) s += '；和今年太岁相冲，婚嫁、搬家等大事不用';
  }
  // 第八轮 F20（D-0035 推荐 B）：交节前的时辰按上个月重判的好坏照写（等级已按上个月算），只是不进推荐
  return `${rec ? recMind(s) : s}。`;
}
/** 推荐里的时辰：「介意的可避开」换成「只作提醒，不影响推荐」（逐时说明、按你挑、日课单推荐栏同一说法）。 */
// fix16 B1-06a（x18）：推荐的时辰「只是和你（属虎）相刑」读着刺眼，说成「只是和你（属虎）有点不顺，古书叫相刑」（逐时说明、按你挑、备选同一句）
const XPH_MIND = /只是(和[^，；、]+?(?:相刑|相破|相害)(?:、和[^，；、]+?(?:相刑|相破|相害))*)，介意的可避开/g;
export const recMind = (s: string) =>
  s
    .replace(XPH_MIND, (_m, xs: string) => {
      const ms = [...xs.matchAll(/和([^，；、]+?)(相刑|相破|相害)/g)];
      return `只是和${ms.map((m) => m[1]).join('、')}有点不顺，古书叫${[...new Set(ms.map((m) => m[2]))].join('、')}（只作提醒，不影响推荐）`;
    })
    .replace(/，介意的可避开/g, '（只作提醒，不影响推荐）');
const bigOnly = (h: ZiliaoHour) => ['大吉', '吉', '次吉'].includes(h.verdict) && h.notes.some((n) => n.startsWith('大事注意'));

/** 一句结论：「早上 7–9 点还行」（第三轮 C-16，y1）。 */
export function hourLead(h: ZiliaoHour, off = false) {
  const tag = jieTag(h);
  if (tag === '交节前，按上月') return `交节前按上个月算${PLAIN[h.verdict] ?? h.verdict}`;
  const when = tag ? `交节前不用；${jieSpan(h)} ` : NOON[h.zhi] ? `${NOON[h.zhi]} ${h.range}` : `${h.zhi}时`; // 逐时表头已写「午时」，这里「中午 11–13 点」（第九轮 X4：不再 12 小时制）
  if (off) return `${when}不推荐`;
  return `${when}${bigOnly(h) ? '办小事' : ''}${PLAIN[h.verdict] ?? h.verdict}`;
}

/** 一个时辰一句话：结论 + 原因。今日页、选日子的「为什么」都用这一句。 */
export const hourSay = (h: ZiliaoHour, name?: XzName, ppl?: HourPeople, shop?: string, rec = false) => `${hourLead(h)}：${hourWhy(h, name, ppl, shop, rec)}`;

// ---------------------------------------------------------------- 推荐时辰：全站一套挑法（第四轮 C-01）

const RANK = ['大吉', '吉', '次吉', '平', '凶', '大凶'];
type H = Pick<ZiliaoHour, 'zhi' | 'verdict'> & Partial<Pick<ZiliaoHour, 'bad' | 'notes'>>;
/** 降等的原因（白话，时刑只提醒不算）；没有给空。 */
export const hourBads = (h: Pick<ZiliaoHour, 'bad'> & { zhi?: string }, name?: XzName) => guSuWhy(h, join2(phrases(h.bad, BAD, name).filter((p) => p !== '和这天稍有相犯')));
/** N40-8：时家孤辰、寡宿写明怎么算的、出自哪部书（按日排：开日那个时辰是孤辰，定日那个是寡宿）；选日子、日课单同一句。 */
const guSuWhy = (h: { zhi?: string; bad: string[] }, s: string) => {
  const m = h.bad.map((x) => /^(孤辰|寡宿)：婚嫁忌（((?:《[^》]+》)+)/.exec(x)).find(Boolean);
  if (!m || !h.zhi) return s;
  const day = ZHI[(ZHI.indexOf(h.zhi) + (m[1] === '孤辰' ? 2 : 8)) % 12];
  return s.replace('逢时家孤辰寡宿（按日排，婚嫁忌）', `逢${m[1]}（婚嫁忌：${day}日「${m[1] === '孤辰' ? '开' : '定'}」在${h.zhi}，${m[2].replace('《鳌头》', '《鳌头通书》').replace('《臞仙》', '《臞仙肘后神枢》')}）`);
};
/** 有降等原因（句子里会说「但……」的；时刑只提醒不算）。 */
export const hourFlawed = (h: H) => phrases(h.bad ?? [], BAD).some((p) => p !== '和这天稍有相犯');
const band = (z: string, win?: string) => (win ? (!win.includes(z) ? 2 : win.split('|')[0].includes(z) ? 0 : 1) : isDayHour(z) ? 0 : z === '卯' ? 1 : 2);
/** 全站一个排法：先 7–21 点，再清早卯时，最后夜间（亥子丑寅）；同一段里先等级，同级没毛病的在前，再按钟点。 */
/** win：这件事的时段（第六轮 C-21：出行 5–21 点，卯时的大吉不排在戌时的吉后面）。 */
export function orderHours<T extends H>(hours: T[], win?: string): T[] {
  return [...hours].sort((a, b) => band(a.zhi, win) - band(b.zhi, win) || RANK.indexOf(a.verdict) - RANK.indexOf(b.verdict) || Number(hourFlawed(a)) - Number(hourFlawed(b)) || Number(hourMind(a)) - Number(hourMind(b)));
}
/** 带「介意的可避开」提醒的时辰（和家里人、坐向相刑相破相害，或和这天相刑）。 */
export const hourMind = (h: H) => (h.notes ?? []).some((n) => n.startsWith('刑破害注意') || n.startsWith('时刑注意'));
/** 冲这几个生肖（地支）的时辰（第六轮 C-10、u5：订婚、婚嫁下拉选的新人生肖，冲哪一方的时辰都不进推荐）。 */
export const chongBan = (zhis: (string | undefined)[]) => new Set(zhis.filter((z): z is string => !!z && '子丑寅卯辰巳午未申酉戌亥'.includes(z)).map((z) => '子丑寅卯辰巳午未申酉戌亥'[('子丑寅卯辰巳午未申酉戌亥'.indexOf(z) + 6) % 12]));
/** 某天的「时辰勿取」（六十女、回头贡杀，只作提醒的）：推荐里不放这几个（第四轮 C-05：同页说不要选戌时，又推荐戌时）。 */
export const bannedHours = (cautions: string[] = []) => new Set(cautions.flatMap((c) => /时辰勿取(\S)时/.exec(c)?.[1] ?? []));

/**
 * 「这天还有没有能用的时辰」按这件事的时段看（1.27.0，D-0023 第 2 点）：与推荐同一时段；丧事（安葬、斩草破土、成服）上午优先、下午也算，看 5–19 点。
 * 服务器 server/almanac.ts hourCaution 用它定「最多算平」。shop（店里搬家按白天办）服务器不知道，按默认算。
 */
export const usableWindow = (ev?: string) => (ev === 'anzang' || ev === 'pochou' || ev === 'chengfu' || ev === 'chubin' ? '卯辰巳午未申酉' : ev === 'qiyue' ? '辰巳午未申酉' : ev === 'titai' || ev === 'titou' ? DEFAULT_WINDOW : hourWindow(ev));
/** 时段的钟点说法：「7–21 点」。 */
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const windowText = (win: string) => `${2 * ZHI.indexOf(win[0]) - 1}–${2 * ZHI.indexOf(win[win.length - 1]) + 1} 点`;
/** 交节前的时辰（不进推荐）。 */
const preJie = (h: H) => !!jieTag(h);
/** 这件事专门忌的时辰（《选择》择时断例：出行截路、嫁娶上任等旬空、婚嫁孤辰寡宿）：等级不改，只是不进推荐（第五轮 C-05：推荐里写着「对婚姻不利」）。 */
export const evFlawed = (h: H) => (h.bad ?? []).some((x) => /本事所忌|择时断例|^(孤辰|寡宿)：婚嫁忌/.test(x)); // 1.38.0 第 10 条：玉堂不利泥灶、勾陈起造安葬等择时断例点名的也不进推荐
/** 不进推荐的时辰：这件事专门忌的（evFlawed），以及婚嫁刑、破、害新人任一方的（第八轮 F19，D-0035 推荐 B：等级、能不能用都不变，只是不推荐）。 */
export const noRec = (h: H) => evFlawed(h) || (h.bad ?? []).some((x) => x.endsWith('：婚嫁不推荐'));
/**
 * 推荐时辰（按你家挑、最好的时辰、分享文字与图、分享链接、出日课排最前的，都是这几个）：本事时段（hourWindow）里的大吉、吉，最多三个；
 * 没有就给时段里的次吉，最多两个（fallback）。时段外的不进推荐，另列「夜里还有」；交节前的不进推荐。
 */
export function bestHours<T extends H>(hours: T[], ban: Set<string> = new Set(), win = DEFAULT_WINDOW): { hours: T[]; fallback: boolean } {
  if (win.includes('|')) { // 先白天；白天一个吉都没有才列傍晚夜里的
    const all = bestHours(hours, ban, win.replace('|', '')), day = bestHours(hours, ban, win.split('|')[0]);
    return day.hours.length ? { hours: day.hours, fallback: all.fallback } : all;
  }
  const day = orderHours(hours.filter((h) => win.includes(h.zhi) && !ban.has(h.zhi) && !preJie(h) && !noRec(h)), win);
  // 第六轮 C-15（D-0023 补记：推荐第一名又叫人避开属错误）：大吉、吉里没有「介意的可避开」的排在前面
  const good = day.filter((h) => h.verdict === '大吉' || h.verdict === '吉');
  // fix15 T23（w7）：大吉排在吉前面（原来带「只作提醒」的大吉排到两个吉后面）；同一等里没有提醒的在前（C-15）
  const rank = (h: T) => (h.verdict === '大吉' ? 0 : 2) + (hourMind(h) ? 1 : 0);
  const top = [...good].sort((a, b) => rank(a) - rank(b)).slice(0, 3);
  return top.length ? { hours: top, fallback: false } : { hours: day.filter((h) => h.verdict === '次吉').slice(0, 2), fallback: true };
}
/**
 * 交节当天一句话（第五轮 A-20、C-08：时辰盘标「大吉」，上面却说「没有好时辰」）：交节以前的几个时辰仍属上个月、不进推荐，
 * 时辰盘上它们按这个月标的吉不作数。不是交节当天给空。
 */
export function jieSay(hours: H[]): string {
  const pre = hours.filter(preJie);
  if (!pre.length) return '';
  const n = pre.flatMap((h) => h.notes ?? []).find((x) => x.startsWith('交节注意'));
  const m = n ? /在(.+?)交(\S+?)之前/.exec(n) : null;
  // 第六轮 F-14：跨交节的那个时辰（如亥时 21–23 点，22:10 交节），交节以后的后半段按这个月算，能用就说出来
  const half = pre.filter((h) => h.notes?.some((x) => x.startsWith('交节注意') && x.includes('有一部分')));
  const whole = pre.filter((h) => !half.includes(h));
  const halfOk = half.filter((h) => !evFlawed(h) && ['大吉', '吉', '次吉'].includes(h.verdict));
  // 第八轮 F20：交节前的时辰按上个月排出好坏（时辰盘照标），只是不推荐
  return `${m ? `这天${sameTimeNote(m[1]) /* 第八轮二 F49：港澳台注同一时间 */}交${m[2]}，` : ''}交节以前的${!whole.length ? '部分' : whole.length >= 6 ? '时辰' : `${whole.map((h) => h.zhi).join('、')}时`}仍属上个月，按上个月算的好坏见时辰盘，不推荐${halfOk.length && m ? `；${halfOk.map((h) => h.zhi).join('、')}时交节以后的那半段按这个月算是「${halfOk[0].verdict}」` /* 第十轮回归 g3：钟点前面已说，不说第二遍 */ : ''}`;
}
/**
 * 时段里没进推荐、但也能用的（第五轮 C-06：时段内的次吉既不推荐也不列避开，没说为什么）：有大吉、吉时没轮上的次吉，
 * 以及等级不低、但犯这件事专门忌讳（evFlawed）的。给页面另列一行说明，不进分享。
 */
export function dayOthers<T extends H>(hours: T[], ban: Set<string> = new Set(), win = DEFAULT_WINDOW): { more: T[]; second: T[]; flawed: T[] } {
  const { hours: best } = bestHours(hours, ban, win);
  const inWin = hours.filter((h) => win.includes(h.zhi) && !ban.has(h.zhi) && !preJie(h) && !best.includes(h));
  return {
    more: orderHours(inWin.filter((h) => /^(大吉|吉)$/.test(h.verdict) && !noRec(h)), win), // 推荐只列三个，多出来的大吉、吉也说一声（通读第 52 条）
    second: orderHours(inWin.filter((h) => h.verdict === '次吉' && !noRec(h)), win),
    flawed: orderHours(inWin.filter((h) => ['大吉', '吉', '次吉'].includes(h.verdict) && noRec(h)), win),
  };
}
/**
 * 时段里一个大吉、吉、次吉都没有时，还能用的（第六轮回归 C-06、C-08：页面「按你挑时辰」、复制文字、分享图同一份）：
 * 先给时段里不凶、也不犯这件事专门忌的；没有就给时段外的大吉、吉、次吉；交节当天跨交节、后段能用的另算（after）。
 */
export function usableWhenNone<T extends H & { range?: string }>(hours: T[], ban: Set<string> = new Set(), win = DEFAULT_WINDOW): { calm: T[]; out: T[]; after: T[] } {
  const ok = (h: T) => !ban.has(h.zhi) && !noRec(h); // 第八轮 R13-4（F19）：婚嫁刑破害新人的时辰不推荐，「不凶的有」也不列它（原来「不凶的有巳时」下面又「不推荐：巳时」）
  const calm = hours.filter((h) => win.includes(h.zhi) && ok(h) && !preJie(h) && !/凶/.test(h.verdict));
  const out = hours.filter((h) => !win.includes(h.zhi) && ok(h) && !preJie(h) && ['大吉', '吉', '次吉'].includes(h.verdict));
  const after = hours.filter((h) => ok(h) && jieTag(h).startsWith('跨交节') && ['大吉', '吉', '次吉'].includes(h.verdict));
  return { calm, out, after };
}
/** 出殡、安葬上午没有能用的，中午到傍晚还能用的：照实列，不说「时段外、另挑一天」（盲审七 y51m-4：上面说只有 11–13 点能用，下面叫人换日子）。别的事给空。 */
export const pmOut = <T extends { zhi: string }>(out: T[], win = DEFAULT_WINDOW): T[] => (win === '卯辰巳' ? [...'午未申酉'].flatMap((z) => out.filter((h) => h.zhi === z)) : []);
/** 出殡、安葬先挑上午（1.26.0）：上午没有吉时、午后有的照实说，不说「白天没有吉时」（盲审五 w51m-1）；日课单、选日子同一句。别的事给空。 */
export function noonSay(hours: (H & { range: string })[], ban: Set<string> = new Set(), win = DEFAULT_WINDOW): string {
  if (win !== '卯辰巳') return '';
  const good = hours.filter((h) => !ban.has(h.zhi) && !preJie(h) && !noRec(h) && /吉/.test(h.verdict)), has = (z: string) => good.some((h) => h.zhi === z);
  const pm = [...'午未申'].map((z) => (has(z) ? z : ' ')).join('').trim(), [one, two] = pm.split(/ +/);
  if (!pm || has('辰') || has('巳')) return '';
  const half = usableWhenNone(hours, ban, win).after.find((h) => '辰巳'.includes(h.zhi));
  // 11 点起的叫「中午」：不说「午后有 11–13 点」，和下面「11–13 点，中午」一个叫法（盲审六 x35m-2）
  return `上午${half ? `只有${afterLabel(half)}可以用` : ' 7–11 点没有吉时'}，${pm[0] === '午' ? (pm[1] === '未' ? '中午起' : '中午') : '午后'}有 ${windowText(one)}${two ? `，下午有 ${windowText(two)}` /* 15–17 点不叫中午（盲审七 y51m-8） */ : ''}`;
}
/**
 * 创始人 2026-12-18（D-0035 追加，R-YXJ-2D0-009）：婚嫁时段里能推荐的、不凶的都没有，只剩和新人相刑、相破、相害（F19 不推荐）的时辰时，
 * 日子不降等，时辰退一步列一个（等级最高、同级取时段里靠前的）；页面、分享、日课单同一句（xphSay）。时辰盘照常标「不推荐」。
 */
/** hard：书上点名「时辰勿取」的（bannedHours），退一步也不用；ban 里混着刑破害新人的时辰时（选日子页、分享）必须另传，不传就按 ban 算（只会少给，不会错给）。 */
export function xphFallback<T extends H & { range: string }>(hours: T[], ban: Set<string> = new Set(), win = DEFAULT_WINDOW, hard: Set<string> = ban): { h: T; kinds: string; all: string } | undefined {
  if (bestHours(hours, ban, win).hours.length || usableWhenNone(hours, ban, win).calm.length) return undefined;
  const R = ['大吉', '吉', '次吉', '平'];
  const isXph = (h: H) => (h.bad ?? []).some((x) => x.endsWith('：婚嫁不推荐'));
  const h = hours.filter((x) => win.includes(x.zhi) && isXph(x) && !hard.has(x.zhi) && !evFlawed(x) && !preJie(x) && R.includes(x.verdict)).sort((a, b) => R.indexOf(a.verdict) - R.indexOf(b.verdict) || win.indexOf(a.zhi) - win.indexOf(b.zhi))[0];
  if (!h) return undefined;
  // all：时段里这些不凶的时辰各是哪一种不合，都列上（N39g-4：里头的巳时是相刑、相害，原来只写相破）
  const kindsOf = (hs: H[]) => ['相刑', '相破', '相害'].filter((k) => hs.some((x) => (x.bad ?? []).some((b) => b.includes(`的生肖${k}`)))).join('、');
  return { h, kinds: kindsOf([h]), all: kindsOf(hours.filter((x) => win.includes(x.zhi) && isXph(x) && !preJie(x) && R.includes(x.verdict))) };
}
// 第九轮 X5（k19-B4、m3-B2、w10-B4）：刑破害不说成「相冲」；退一步的这个时辰页面「不推荐」那行不再列（PickView OtherHours skip），免得「可用卯时」紧接「不推荐：卯时」
export const xphSay = (x: { h: H & { range: string; notes?: string[] }; kinds: string; all?: string }, win = DEFAULT_WINDOW) => `${windowText(win)}的好时辰都和新人${x.all || x.kinds || '相刑、相破或相害'}，实在要用这天，可退一步用${hourLabel(x.h).replace(/）$/, `；也和新人${x.kinds || '不合'}）`) /* 第九轮回归 N4：不两个括号连着 */}，介意的另挑一天`;
/** 跨交节、后段能用的时辰：「亥时后段（22:10 以后，夜里）」（时段词同 server/almanac.ts named，第九轮 RF5）。 */
export function afterLabel(h: { zhi: string; notes?: string[] }) {
  const clock = jieClock(h);
  return `${h.zhi}时后段（${clock ? `${clock.at} 以后` : '交节以后'}，${hourTag(h.zhi)}）`;
}
/** 交节那天，荐的都在午后、上午交节以后那半截也好：说一声，上午去的人用得上（盲审七 y18m-8：清明 8:18 交节，扫墓多在上午）。没有给空。 */
export function halfMorning(hours: (H & { notes?: string[] })[], ban: Set<string> = new Set(), win = DEFAULT_WINDOW): string {
  const bs = bestHours(hours, ban, win).hours, am = (z: string) => '辰巳'.includes(z);
  const h = bs.length && !bs.some((b) => am(b.zhi)) ? hours.find((x) => am(x.zhi) && win.includes(x.zhi) && !ban.has(x.zhi) && !noRec(x) && jieTag(x).startsWith('跨交节') && ['大吉', '吉', '次吉'].includes(x.verdict)) : undefined, at = h && jieClock(h)?.at;
  return at ? `上午去的，${at}–${h!.zhi === '辰' ? 9 : 11} 点也能用` : '';
}
/** 时段外（夜里、清早）的大吉、吉：不进推荐，折起来另列「夜里还有」，不叫首选。 */
export const nightGood = <T extends H>(hours: T[], ban: Set<string> = new Set(), win = DEFAULT_WINDOW) => orderHours(hours.filter((h) => !win.includes(h.zhi) && !ban.has(h.zhi) && !preJie(h) && !noRec(h) && ['大吉', '吉', '次吉'].includes(h.verdict) /* 盘上「次吉」也是绿的，漏数了就和格子对不上（s30m-1） */));
