/**
 * 最吉、最凶的日子与理由（创始人 2026-12-06：「人们肯定选一个最吉的日子，相同逻辑做凶」「要所有古籍综合来看」）。
 * 排法就是综合评级（规则集 1.13.0 起，docs/decisions/0008-zonghe.md；1.14.0 起六票合看，0010-zonghe-liujia.md）：
 * 先比等级，同级再逐项比较排序键。这里只挑出排第一和排最后的日子，并说清理由与「为什么不是其他日子」。
 */
import { kzRow, type BookJudged } from './booksSay';
import { shyDay } from './familyDays';
import { nowClock, BOOKS_N, nianSay, LATE_RE, TIERS, chongWang, sujiDay, sujiNames, compareTier, compareZonghe, isGood, jumpBand, jumpDay, nearFirst, shuBackOf, sujiAltOf, noHourDay, tierOf, type AlmanacJudgedData } from './almanacShared';
import { zhengOf } from './leafExplain';
import { kzNo, guijiSay, hunPlain, MINNAN_ONLY, MINNAN_TAIL, minnanJi, noDownFix, oneNoDown, plainCaution, plainLead, plainXz, plainYxj, plainZonghe, slotBook, tierTrace, tierWhy } from './plain';

/** 第八轮 X5-3（z5）：说到的书只有一部（下面「每部书怎么说」写「1 部说可以」）时，不说「古书都说可以」，说「只有《某书》说到，说可以」（同日课单）。 */
export const oneBook = (z: Pick<AlmanacJudgedData['zonghe'] & object, 'yes' | 'no' | 'slot'> | undefined, t: string, j?: Pick<BookJudged, 'cautions' | 'zonghe'>) => kzToo(z && z.yes.length === 1 && !z.no.length ? t.replace(/古书都说可以/, `只有${slotBook(z, z.yes[0])}说到，说可以`) : t, j);
/** 《剋择讲义》列为嫁娶忌、俗忌的（只算提醒）：和上面绿卡 bookTally 一个说法，不接着说「都说可以」（盲审四 v23m-M1）。 */
const kzToo = (t: string, j?: Pick<BookJudged, 'cautions' | 'zonghe'>) => {
  const w = j ? kzRow(j).what : '';
  return /^列为/.test(w) ? t.replace(/说到的 (\d+) 部古书都说可以(；小讲究见下面)?/, `$1 部书说可以，《剋择讲义》${w}`).replace(/只有(《[^》]+》)说到，说可以(；小讲究见下面)?/, `$1说可以，《剋择讲义》${w}`).replace(/古书都说可以/, '多数古书说可以') : t;
};
/** 综合排序键各项的白话（与 server/zonghe.ts 的 key 同序）。 */
// 1.25.0（D-0021 第 7、8 点）：排序键前面加了两项——月忌、往亡、归忌排后；说到的书都赞成排前
// 1.26.0（D-0022 第 1、8、9 点）：第一项再加交节以后才能用、俗忌（节令喜事、鬼月、闽台通书忌等）
const KEY_LOSS = ['这天要留意的事多，同级排在后面', '有古书不赞成（那一天说到的书都说可以）', '与出生年、门的朝向（房子或店门）配合较差', '宜票减去忌票后的得分较低', '碰上的凶神按《协纪辨方书》算更重', '少了天赦、天德、月德这类能化解不吉的日子', '《协纪辨方书》记的好处少、坏处多', '《臞仙肘后神枢》的等级较低', '不是黄道日', '值日星宿古书说不吉', '《玉匣记》不是上吉'];

/** 1.34.0 起服务器在排序键第二位插了「旧书小讲究说吉减说忌」（server/zonghe.ts stackTips），键比两张说法表多一项：把下标换回表里的位置，-1 是插进来的那项。 */
const keyAt = (k: number[], i: number) => (k.length > KEY_WIN.length ? (i === 1 ? -1 : i > 1 ? i - 1 : i) : i);
/** 这一项比的是说好的减去说不好的：最好的那天也可能是负的，那就只能说「少一些」（盲审五 w53m-3）。 */
const tipWin = (n: number) => (n > 0 ? '旧书里的小讲究说好的多' : '旧书里的小讲究说不好的少一些');
const TIP_LOSS = '旧书里的小讲究，说这天不好的多一些';
/** 同级时这一天赢在哪一项（与 KEY_LOSS 同序；第六轮 F-17：最吉卡上一句说清书少的为什么排前）。 */
const KEY_WIN = ['要留意的事更少', '说到的古书都说可以', '和出生年、门的朝向配合更好', '宜票减去忌票后的得分较高', '碰上的凶神更轻', '有天赦、天德、月德这类能化解不吉的日子', '《协纪辨方书》记的好处更多', '《臞仙肘后神枢》的等级更高', '是黄道日', '值日星宿古书说吉', '《玉匣记》说上吉'];
/** 最好的一天和同级排第二的比，赢在哪一项：「同为上吉的还有 3 天，这天排前：和出生年配合更好」；没有同级的给空。 */
/** 往亡、气往亡、归忌几句（第六轮回归 A-08：同一天逢两样只降一等，不各写「已降一等」）。 */
export function wgSay(cs: string[]): string[] {
  const ps = cs.map(plainCaution);
  if (ps.length < 2) return ps;
  const names = cs.slice(1).map((c) => /^(往亡|气往亡|归忌)日/.exec(c)?.[1] ?? '');
  // fix15 T5（k22）：结尾留「，已降一等」，这天已是凶、没再降的由 noDownFix 换成「不再往下降」（原来写死「合起来只降一等」，和分享「已是凶，不再往下降」打架）
  // 第八轮第二轮 share#6（T3.5）：不说「同一天两样只算一次」「已降一等」这类算法话；末尾「，降一等」显示层说成「所以差一些」，已是凶的 noDownFix 照旧去掉
  return [`${ps[0].replace(/，已降一等$/, '')}；这天又是${names.join('、')}日，降一等`];
}
/** who：这件事按谁的出生年（fix16 B1-01：正冲到另一位的日子只说「和出生年配合更好」，读着像对冲到的那位也好）。 */
export function leadWhy(best: AlmanacJudgedData, sorted: AlmanacJudgedData[], who?: string, first?: Prefer, owners?: Record<string, string>): string {
  const peers = sorted.filter((d) => d !== best && tierOf(d) === tierOf(best) && jumpWith(first)(d) === jumpWith(first)(best)); // D-0037：跨档排后的不算同级
  if (!peers.length || !best.zonghe || !peers[0].zonghe) return '';
  const [ka, kb] = [best.zonghe.key, peers[0].zonghe.key];
  // 第九轮 X7（z7-B1、z15-B4）：同级排后的几项（冲夫妻、俗忌、胎神……）和「要留意的事」合在第一项比，赢在这里的说清另几天逢了什么，不笼统说「要留意的事更少」
  const merged = !!first?.pen && penHead(best, first) !== penHead(peers[0], first);
  const byFirst = !!first && !first.pen && first.of(peers[0]) < first.of(best) ? lossOf(first, peers[0]).replace(/（[^）]*）/g, '').replace(/，同级排在后面$/, '').replace(/^这天/, '') : ''; // 赢在页面另加的那一项（杨公忌、冲合伙人）：照它说，不说成「配合更好」
  const i0 = merged ? 0 : ka.findIndex((x, j) => x !== kb[j] && !(j === 0 && first?.pen));
  const i = i0 < 0 ? i0 : keyAt(ka, i0);
  // 第六轮回归 A-03（第五轮）：不看朝向的事（室内装修等）只说出生年
  const xzAll = [best, peers[0]].flatMap((d) => [...(d.zonghe?.xz?.good ?? []), ...(d.zonghe?.xz?.minor ?? []), ...(d.zonghe?.xz?.veto ?? [])]).join('；');
  const back0 = i === 0 ? [backWhy(peers[0], owners, best), first?.pen?.(peers[0]) ? lossOf(first, peers[0]).replace(/（.*$/, '') : ''].filter(Boolean).join('；') : '';
  const win = i === -1 ? tipWin(ka[1]) : i === 2 && !/坐向|房子|坟|山/.test(xzAll) ? `和${who && who !== '你' ? `${who}的` : ''}出生年配合更好` : i === 1 && kzNo(best.zonghe) ? '除了《剋择讲义》，说到的古书都说可以' /* 同一张卡上写着这本说有忌（第七轮 y35f-2） */ : KEY_WIN[i];
  // 2026-12-18：说成一句话，不报「先比这一项，再比……」的排序过程
  // D-0035 F40（a）：写出另外几天是哪几天、排前的是哪一天，不说指不清的「这天」
  const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
  const others = peers.slice(0, 3).map((d) => md(d.date)).join('、') + (peers.length > 3 ? '等' : '');
  // 同等级却跨档排到后面的（正逢赤狗日、除夕……）也点出来，不然列表里数出来多一天（s23m-M4）
  const outWhy = (d: AlmanacJudgedData) => (jumpName(d) && !jumpName(best) ? `正逢${jumpName(d)}` : first && preferJump(first, d) > preferJump(first, best) && !/胎神/.test(lossOf(first, d)) ? lossOf(first, d).replace(/（.*$/, '').replace(/^这天/, '') : ''); // 页面另外让开的（冲家里人、逢放假）也数进来（盲审七 y04m-3）
  const jumped = sorted.filter((d) => tierOf(d) === tierOf(best) && !!outWhy(d)), tail = jumped.length ? `；${jumped.slice(0, 2).map((d) => `${md(d.date)}也是${tierOf(best)}，但${outWhy(d)}`).join('，')}，放到后面` : '';
  if (byFirst) return `另有 ${peers.length} 天也是${tierOf(best)}（${others}），${md(peers[0].date)}${byFirst}，同级排后，所以${md(best.date)}排在前面${tail}`;
  if (i0 >= 0 && back0) return `另有 ${peers.length} 天也是${tierOf(best)}（${others}），${md(peers[0].date)}${back0.replace(/^这天/, '')}，同级排后，所以${md(best.date)}排在前面${tail}`;
  // 第十一轮 r31-1：同级里有说不宜的书更少、却排在后面的，说清输在哪（不然看着像排反了）
  const n = best.zonghe.no.length;
  const less = n ? peers.find((d) => d.zonghe && d.zonghe.no.length < n && !(first?.of && first.of(d) !== first.of(best))) : undefined;
  const li = less ? ka.findIndex((x, j) => x !== less.zonghe!.key[j]) : -1;
  const lost = less && li >= 0 ? ((k) => (k === -1 ? '老规矩里的小忌讳多' : k === 0 ? '另外要留意的事多' : k === 1 || k === 2 ? '别的条件差一些' : ''))(keyAt(ka, li)) : '';
  return i0 < 0 ? '' : `另有 ${peers.length} 天也是${tierOf(best)}（${others}），${md(best.date)}${win}，排在前面${lost ? `；${md(less!.date)}说不宜的书虽然少，但${lost}，所以排在后面` : ''}${tail}`;
}

const same = (a: AlmanacJudgedData, b: AlmanacJudgedData) => compareZonghe(a, b) === 0;

/** 为什么是这一天：一句几部书怎么说，再只列有利的几条（最吉日不列凶话，AI 用户 u4、n1、n2）。 */
/** 第四轮 F-55：第一句说人话（能不能办、有没有书不赞成），书名、部数放「几部书怎么说」；F-39：靠「我家」升了一等的写出来，等级才推得出来。 */
/** 第五轮 F-91：升一等、降一等都写；F-112：相合那一句不再套几层括号（「三合是什么」留在详情里）。 */
export function bestWhy(d: AlmanacJudgedData, opts: { owners?: Record<string, string>; single?: boolean; jiaWord?: string } = {}): string {
  if (!d.zonghe) return `${d.level}；${d.reasons.map(plainYxj).join('；') || `${d.jianchu}日`}`;
  const p = plainZonghe(d.zonghe);
  // 整年那一条（年运克、婚凶年等）页顶已说、「要留意」也会说，这里不再说
  // fix16 C2-15：羊刃和年克山家合成一步降一等的，只去掉整年那半句，羊刃照说（原来整步去掉，卡头只说升了一等）
  const yearRe = /整年|婚凶年|太岁冲/;
  const noYear = (x: string) => {
    if (!yearRe.test(x)) return x;
    const m = /^(和.+?的配合：)(.+)(，降一等成「.+?」)$/.exec(x);
    const keep = m ? m[2].split('；').filter((p) => !yearRe.test(p)) : [];
    return m && keep.length ? `${m[1]}${keep.join('；')}${m[3]}` : '';
  };
  const steps = tierTrace(d, opts).steps.filter((x) => /，(升|降)一等成「/.test(x)).map(noYear).filter(Boolean).map((x) =>
    x
      .replace(/（(三个生肖相配成一组|十二生肖里最相配的一对|主有福气、财禄|主有人相助|一种凶煞|小有不利)）/g, '')
      .replace(/^和(.+?)很合：这天和(.+?)的生肖(三合|六合)(?:，(?:最好|好))?(?=，)/, '和$2$3，很合')
      .replace(/，(升|降)一等成「.+?」$/, '，所以$1了一等'),
  );
  // 卡上给不懂黄历的人看：好处只留「黄道日」这种一看就懂的；值日宿、吉神名和几条旧讲究的名目（傍四废、日游神、周堂……）点进这天再看
  const plainGood = p.good.filter((x) => /^这天是黄道日$/.test(x));
  const plainSteps0 = steps.map((x) => x.replace(/(旧书讲究说这天不宜)（[^（）]*(?:（[^（）]*）[^（）]*)*）/, '$1'));
  const mixed = plainSteps0.some((x) => /，所以升了一等$/.test(x)) && plainSteps0.some((x) => /，所以降了一等$/.test(x));
  // 第十轮 z7-N1、z7-T3：有升有降的只说一句结论（抵不抵得过），逐条加减放在这天的「为什么是」里
  if (mixed) {
    const of = (w: string) => plainSteps0.filter((x) => x.endsWith(`，所以${w}了一等`)).map((x) => x.replace(/，所以[升降]了一等$/, '').replace(/^这天(?=和|是)/, ''));
    const [up, dn] = [of('升'), of('降')];
    const base = tierTrace(d, opts).base;
    const held = !base || TIERS.indexOf(tierOf(d)) <= TIERS.indexOf(base as (typeof TIERS)[number]);
    return `「${d.zonghe.tier}」：${[oneBook(d.zonghe, plainLead(d.zonghe, d.zonghe.tier), d), ...plainGood, held ? `好在${up[0]}，抵得过${((n) => (n ? `「${n}」这点小不利` : '这天的小不利'))(/「([^」]{1,6})」/.exec(dn[0] ?? '')?.[1])}` : `虽然${up[0]}，但${dn.map((x) => x.replace(/^和[^；：。]{1,12}的配合：/, '') /* 不然后面又冒出一个「不过」（s09m-7） */).join('；')}`].join('；')}。`;
  }
  return `「${d.zonghe.tier}」：${[oneBook(d.zonghe, plainLead(d.zonghe, d.zonghe.tier), d), ...plainGood, ...plainSteps0].join('；')}。`;
}
/** 交节当天能用的时辰只剩交节以后一两个、或一个都没有（server/almanac.ts jieCaution）：给那一句的开头，如「这天没有能用的时辰」；没有给空（第五轮 F-01）。 */
/** 第八轮第二轮 pick#17（X3-2）：不是交节日、时段里能用的时辰只剩一两个（服务器 few），列表、最吉卡注一句。 */
// 第九轮 X5（x18-T4）：时段外另有吉时（「另外还有 4 个吉时在清早或夜里」），这里说「白天」
// 补做2（x6-B3）：「＃」开头的是整句（婚嫁只剩和新人刑破害的时辰，和推荐时辰、核对单同一句），不再冠「白天能用的时辰只有」
// 回归 rg2 N4：列到晚上的（戌时 19–21 点）不叫「白天」
export const fewTag = (d: { few?: string }) => (!d.few ? '' : d.few.startsWith('＃') ? d.few.slice(1) : `${/晚上|夜/.test(d.few) ? '' : '白天'}能用的时辰只有${d.few}`);
/**
 * 第十轮复测 p24-N2：婚嫁日子好、好时辰却都和新人不合的，先说日子好，再说时辰介意的看哪一天（离得最近、时辰没这毛病的好日子）；次序、等级不动。
 * 候选列表、全年列表、当天详情都从这里拿；没有别的日子可指时照旧说「介意的另挑一天」。
 */
const isXph = (d: { few?: string }) => !!d.few?.startsWith('＃') && /介意的另挑一天/.test(d.few);
export function hourAltDay<T extends AlmanacJudgedData & { few?: string }>(d: T, pool: T[]): T | undefined {
  const far = (x: T) => Math.abs(Date.parse(x.date) - Date.parse(d.date));
  const ok = pool.filter((x) => x.date !== d.date && isGood(x) && tierOf(x) !== '平' && !x.few?.startsWith('＃')).sort((a, b) => far(a) - far(b));
  return ok.find((x) => !sujiDay(x.cautions)); // 只剩碰上俗忌的就不指过去：那天自己又写「介意的另挑」，两头绕
}
export const hourAltSay = (t: string, x: AlmanacJudgedData | undefined, md: (d: string) => string) => (x ? t.replace('介意的另挑一天', `时辰介意的看${md(x.date).replace(/）$/, `，${tierOf(x)}）`)}`) : t);
export function fewSay<T extends AlmanacJudgedData & { few?: string }>(d: T, pool: T[], md: (d: string) => string, ev?: string): string {
  if (!isXph(d)) return dayOnly(onlyHours({ few: d.few }, ev)) || fewTag(d); // 和卡上、详情一个写法：「白天只有 11–13 点能用」（盲审六 x24m-14、x26m-12）
  const x = hourAltDay(d, pool), far = (y: T) => Math.abs(Date.parse(y.date) - Date.parse(d.date));
  // 单子上明明有更近的好日子却跳过去，说一声为什么（盲审三 t03m-5）
  const skip = x && pool.filter((y) => y.date > d.date && far(y) < far(x) && isGood(y) && tierOf(y) !== '平' && !y.few?.startsWith('＃') && sujiDay(y.cautions)).sort((a, b) => far(a) - far(b))[0];
  return `${isGood(d) && tierOf(d) !== '平' ? '日子好，只是' : ''}${hourAltSay(fewTag(d), x, md)}${skip ? `；${md(skip.date).replace(/（[^）]*）$/, '')}更近、钟点也好，只是另有老讲究` : ''}`;
}
/** 出门逢「平」、白天一个能用的时辰都没有的（多半赶上交节）：到处都说「照常走，几点上路都行」（eventSay roadHour），不再接「只有夜里能用」「没有能用的时辰」「交节前不推荐」（盲审二 s28m-1、s22m-1、s19m-3）。 */
/** 上面那种日子，交节以后有能用的：「讲究时辰的，只有北京时间 22:10 以后能挑」；列表、全年、时辰盘同一句（盲审四 v24m-1、v30f-2）。没有给空。 */
export const roadLate = (cautions: string[]) => ((t) => (/以后能用$/.test(t) ? `讲究时辰的，${t.replace(/(\d)以后/, '$1 以后').replace(/能用$/, '能挑')}` : ''))(lateHead(cautions));
export const roadFlat = (d: { cautions?: string[]; zonghe?: { tier: string } }, ev?: string) => ev === 'chuxing' && d.zonghe?.tier === '平' && noHourDay({ cautions: d.cautions ?? [] });
/**
 * 第十一轮 r20-6：好日子一天只有一两个时辰能用时的短话「只有 13–15 点能用」，和等级写在一起（各页、分享、按月网页都用这一句）。
 * 只认服务器已算好的那两处（交节或平常的 cautions、few），不另算；时段里一个都没有的（noHourDay）另有说法，给空。开席不择时、看病听医院的不说。
 */
export function onlyHours(d: { cautions?: string[]; few?: string }, ev?: string): string {
  if (ev && ['yanke', 'manyue', 'bairi', 'qiuyi'].includes(ev)) return '';
  const late = d.cautions?.find((c) => LATE_RE.test(c)) ?? '';
  const src = late ? (late.includes('没有能用的时辰') ? '' : (/能用的只有(.+)$/.exec(late) ?? /^只有([^：]+)能用：/.exec(late))?.[1] ?? '') : d.few?.startsWith('＃') ? '' : d.few ?? '';
  const spans: [string, string][] = [];
  for (const [, z, from, a, b] of src.matchAll(/(\S)时(?:后段)?（(?:(\d+:\d\d) 以后|(\d+)–(\d+) 点)/g)) {
    const [s, e] = [from ?? a, b ?? String(2 * '子丑寅卯辰巳午未申酉戌亥'.indexOf(z) + 1)];
    const last = spans[spans.length - 1];
    if (last?.[1] === s) last[1] = e;
    else spans.push([s, e]);
  }
  return spans.length ? `${ev === 'jiaqu' ? '接亲' : ''}只有 ${spans.map((x) => `${x.join('–')} 点`).join('、')}能用` : '';
}
export const lateHead = (cautions: string[]) => onlyHours({ cautions }) || (LATE_RE.exec(cautions.find((c) => LATE_RE.test(c)) ?? '')?.[1] ?? '');
/** 「只有 X 点能用」说的是平常办事的钟点，清早夜里另有好的在时辰格里照标：白天的写「白天只有」，到晚上九点的写「7–21 点里只有」（盲审二 s05m-3、s30m-1）；出门从清早 5 点算起的写「5–21 点里只有」，和夜里那段「大吉」不打架（盲审三 t25f-3）。 */
export const dayOnly = (only: string): string => { const xs = /^只有 [\d–、 点]+能用/.test(only) ? [...only.split('能用')[0].matchAll(/(\d+)–(\d+)/g)] : [], early = xs.some(([, a]) => +a < 7); return !xs.length || xs.some(([, a, b]) => +a < 5 || +b > 21) ? only : `${early || xs.some(([, , b]) => +b > 19) ? `${early ? 5 : 7}–21 点里` : '白天'}${only}`; };
/** 最好的一天「只有几点能用」那一句：免费预告（App）、官网按月页同一份。 */
/** 「只有 15–19 点能用」里最好的一段（「15–17 点」）：在那几段里面、又不是整段本身才给（N09f-5）。 */
export const bestIn = (only: string, hour?: string): string | undefined => {
  const [, a, b] = /^(\d+)–(\d+) 点$/.exec(hour ?? '') ?? [];
  return a && /^只有 .+点能用$/.test(only) && only !== `只有 ${hour}能用` && [...only.matchAll(/(\d+)–(\d+)/g)].some(([, lo, hi]) => +lo <= +a && +b <= +hi) ? hour : undefined;
};
/** 两样都说的地方同一个写法：「只有 15–19 点能用，15–17 点最好」；只说一个钟点的地方都说最好的那段。 */
export const onlyBest = (only: string, hour?: string, date?: string): string => {
  const h = date && date === nowClock().day ? nowClock().h : 0, end = (s: string) => Number(/–(\d+)/.exec(s)?.[1] ?? 24);
  // 看的是今天：过了的钟点不再说（上午十一点还写「7–9 点最好」）；都过了的另有一句「好钟点过了」
  const xs = /^((?:接亲)?)只有 (.+点)能用$/.exec(only), left = h && xs ? xs[2].split('、').filter((s) => end(s) > h) : [];
  const say = xs && left.length && left.length < xs[2].split('、').length ? `${xs[1]}今天只剩 ${left.join('、')}能用` : only;
  return bestIn(only, hour) && !(h && end(hour!) <= h) && (say === only || left.length > 1) ? `${say}，${hour}最好` : say;
};
/** 这个月能办的日子都逢俗忌时页顶那句；只有闽台通书才避的，别处的人不用被它拦住（14g-D，排的先后不动）。say：「5月3日、5月24日逢披麻日（闽台通书列为嫁娶忌）」，几样用「；」隔开。 */
export const sujiLead = (say: string): string => (say.split('；').every((x) => /闽台/.test(x)) ? `这个月能办的日子：${say.replace(/（闽台[^）]*）/g, '').replace(/：按闽台通书，(属.的新娘)这天/g, '$1')}。${MINNAN_ONLY}。` /* 先说哪几天、逢什么，再说谁才避（原来「能办的日子，只有…讲究避开」读着像能办的日子要避开） */ : `这个月能办的日子都碰上俗忌：${say}。`);
export const lateSay = (j: { cautions: string[]; few?: string; zonghe?: { tier: string } }, ev: string) => roadFlat(j, ev) ? '' : lateHead(j.cautions) || onlyHours(j, ev);
/**
 * 列表、最吉卡上一眼要看到的小标（第五轮 F-04、F-06）：鬼月、中元、正月初一这类民俗（只提醒）；归忌、往亡（回家、出行、搬家最忌）。
 */
export function dayTags(d: Pick<AlmanacJudgedData, 'cautions'>): string[] {
  const c = d.cautions;
  return [
    c.some((x) => x.startsWith('民间习俗：七月十五是中元节')) ? '中元节，民间不办喜事' : c.some((x) => x.startsWith('民间习俗：农历七月俗称鬼月')) ? '农历七月（鬼月），民间多不办喜事' : '',
    c.some((x) => x.startsWith('民间习俗：正月初一')) ? '正月初一，一般不办喜事' : '',
    c.some((x) => x.startsWith('民间习俗：正月初三')) ? '正月初三（赤狗日）' : '',
    c.some((x) => x.startsWith('民间习俗：正月十五元宵')) ? '元宵' : '',
    c.some((x) => x.startsWith('民间习俗：清明')) ? '清明，民间少办喜事' : '',
    c.some((x) => x.startsWith('民间习俗：除夕在家')) ? '除夕，一般不办喜事' : '',
    // fix14 K2（x20）：丧事的俗忌也标出来
    c.some((x) => x.startsWith('寅日：彭祖百忌')) ? '寅日（老口诀说这天不宜祭拜）' : '', // 第八轮 X3-5（w6）：和日课单、sujiNames 同一句白话
    c.some((x) => x.startsWith('民间习俗：彭祖百忌「辰不哭泣」')) ? '辰日（老口诀说这天不宜哭丧）' : '',
    c.some((x) => /^民间习俗：(除夕|大年初一)一般不出殡/.test(x)) ? '年关，一般不办丧事' : '',
    // 第六轮 F-57：按这件事写，降不降等写明（1.27.0 搬家逢归忌、嫁娶逢往亡降一等；婚嫁逢归忌不降；看病逢往亡只提醒）
    ...(['归忌', '往亡', '气往亡'] as const).map((n) => {
      const x = c.find((y) => y.startsWith(`${n}日：`));
      if (!x) return '';
      // 第八轮第二轮 share#6（T3.7、z8）：月表小标说人话——不说「婚嫁不降级」「看病只提醒」「已降一等」
      const what = /远回|远行/.test(x) ? (n === '归忌' ? '回程另挑' : '忌出行') : /入宅/.test(x) ? '忌搬家' : /《剋择讲义》列为嫁娶忌/.test(x) ? '婚嫁照常' : /忌嫁娶/.test(x) ? '忌嫁娶' : /求医/.test(x) ? '看病照常' : '';
      // 第七轮 x2、x18：等级里已算进去的写明（「忌出行」又列在候选里）；说「所以差一些」，不说「已降一等」。出行逢归忌只关回程，说「回程另挑」就够
      const down = /合看降一等/.test(x) && what !== '回程另挑' ? '，所以差一些' : '';
      // 第六轮 L-11：归忌说白话；「忌搬家的日子（归忌）：忌搬家」不重复
      return n === '归忌' ? `${guijiSay(x)}${what && !what.startsWith('忌') ? `：${what}` : ''}${down}` : `${n}：${what}${down}`;
    }),
  ].filter(Boolean)
    // 往亡、气往亡同一天说法相同的并成一条，「已降一等」只说一次（两样合起来只降一等）
    .reduce<string[]>((a, t) => {
      const m = /^气往亡：(.*)$/.exec(t);
      const i = m ? a.findIndex((y) => y === `往亡：${m[1]}`) : -1;
      if (i >= 0) a[i] = `往亡、气往亡：${m![1]}`;
      else a.push(t);
      return a;
    }, []);
}
/**
 * 最吉卡的「要留意」（第三轮 A-12，D-0020）：只写最重的一条不利，用白话、说清是几部书的说法；没有就不写。
 * 轻重次序：有书说不宜 → 和你家、新人不合而降等 → 《协纪》凶神等不利 → 闽台通书另列的嫁娶忌（只提醒）。分享图、客户单不用它。
 */
/** said：卡上第一句已说的（bestWhy）；里面已说过的降等原因不再在「要留意」里说一遍（第二次回归 F 新 1）。 */
export function bestCaution(d: AlmanacJudgedData, opts: { owners?: Record<string, string>; single?: boolean; said?: string } = {}): string {
  // 第五轮 F-01：交节以后才能用（或没有能用的时辰）最要紧，放最前
  const late = d.cautions.find((c) => LATE_RE.test(c));
  // 第四轮 F-08：往亡（往而不返）、归忌（忌回家）对搬家、出行最要紧，放在第一句
  // 回归 F-01、新发现 1：降了一等的，卡上第一句已说，这里只留「回老家、回程的另挑日子」这类办法
  const wgDown = !!d.zonghe?.why.some((w) => /^(往亡|气往亡|归忌)\S*日（/.test(w));
  const wg = d.cautions.filter((c) => /^(往亡|气往亡|归忌)日：/.test(c) && !/《剋择讲义》列为嫁娶忌/.test(c)).map(plainCaution).map((t) => (wgDown && /已降一等/.test(t) ? t.replace(/^[^；]*已降一等；?/, '') : t)).filter(Boolean);
  // 第五轮 F-04：鬼月、中元、正月初一不办喜事（只提醒）
  // fix14 K2（x20）：丧事逢寅日、辰日、年关这类俗忌也写（修坟改葬 12/18 上吉卡原来一个字没提）
  const folk = d.cautions.filter((c) => /^民间习俗：|^寅日：彭祖百忌/.test(c)).map((c) => nianSay(c).replace(/^民间习俗：/, '').replace(/^寅日：/, '这天是寅日，').replace(/（只提醒，等级不变）$/, '（只提醒）'));
  const rest = bestCaution0(d, opts);
  // fix16 B3-20（x3）：最好的一天逢杨公忌（小事不降等）也提一句，免得看了黄历以为选错（求医 12/29）
  const ygj = d.zonghe ? plainZonghe(d.zonghe).lines.find((l) => l.startsWith('这天逢杨公忌：')) : undefined;
  // 第六轮 F-20：伏断日最吉卡也提一句（不算进等级）；第十轮 p37-5：前面有别的要留意时也说，免得翻到下面才看到
  const fu = d.zonghe?.why.some((w) => /（伏断）$/.test(w)) && !d.reasons.some((r) => r.includes('伏断')) ? '这天是伏断日，有的书说诸事难成，不影响等级，只提醒' : '';
  return [late, d.few?.startsWith('＃') ? fewTag(d) : '' /* 只剩一两个时辰的，卡头 onlyHours 已说 */, ...wg, ...folk, rest, fu, ygj].filter((x) => x && !saidIn(x, opts.said)).join('；');
}
/** 卡上第一句已说过这一条（去掉「这天」「已降一等」比，第一句写的是「所以降了一等」）。 */
// 第七轮 x10：「要留意」里的「……，降一等」（没有「已」字）也算已说过（婚嫁 1/23「对新郎不利」卡上说了两遍）
// fix16 C2-15：卡头的降等句已去掉「（小有不利）」，比的时候也去掉；B1-18：妨夫月的注只是补充，比的时候也去掉
// 2026-12-16：叠加降等那句卡头不带括号里的条目名，比的时候也去掉（本月最好卡上原来说两遍）
// 第十轮 z7-N1：卡头写了「抵得过「羊刃」这点小不利」的，也算说过
const saidIn = (x: string, said = '') => !!said && (((m) => !!m && x.includes(`「${m[1]}」`))(/抵得过「([^」]+)」/.exec(said)) || said.includes(x.replace(/，已?降一等$/, '').replace(/^(另有 ?\d+ ?条旧书讲究说这天不宜)（[^）]*）/, '$1').replace(/（老说法）/, '').replace(/（小有不利）/, '').replace(/（按新娘的生肖查行嫁月表，叫「妨夫月」）/, '').replace(/^这天/, '')));
/** fix16 C2-19：取第一个「：」「；」前的半句，括号里的不算（「天转日（乙卯；……）」原来截成半个括号）。 */
const headOf = (t: string) => { let k = 0; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (ch === '（') k++; else if (ch === '）') k--; else if (k <= 0 && (ch === '：' || ch === '；')) return t.slice(0, i); } return t; };
function bestCaution0(d: AlmanacJudgedData, opts: { owners?: Record<string, string>; single?: boolean; said?: string }): string {
  const z = d.zonghe;
  if (!z) return '';
  if (z.no.length) {
    // 「几部说可以」上面已说，这里说清说不宜的那部书为什么不宜（如「只有《玉匣记》说不宜：这天有凶星「禾刀」」）
    const j0 = z.no.some((b) => b.includes('玉匣记')) ? d.ji.find((j) => !j.includes('不在《')) ?? d.ji[0] : undefined;
    const star = j0 && /^九星值(\S{2})/.exec(j0);
    // 说不宜的不是《协纪》时，不借《协纪》的凶神来说（第四轮 A-13：「只有《臞仙》说不宜：……按《协纪》算较重」两本书混在一起）
    const xjNo = z.no.some((b) => b.includes('协纪'));
    // 第五轮 E-27：借《协纪》凶神轻重来说时，去掉「不算说不宜」那半句（前面正说它说不宜，读着打架）
    const what = star ? `这天有凶星「${star[1]}」` : j0?.includes('不在《') ? '这天不在它列的吉日里' : j0 ? headOf(plainYxj(j0)) : xjNo ? (plainZonghe(z).bad.find((b) => b.includes('协纪')) ?? '').replace(/^排序参考：/, '').replace(/，只管同样等级的日子里谁先谁后.*$/, '') : '';
    // 2026-12-17：卡头已说几部说可以、几部不赞成，这里不再报数，只说是哪几部、为什么
    // 第十一轮 r40-7、r10-2：好日子卡上写「说不宜」，要接一句合起来怎样
    const fin = isGood(d) && z.yes.length ? `；另 ${z.yes.length} 部说可以，合起来${tierOf(d) === '平' ? '可以考虑' : '可以办'}` : '';
    if (z.no.length === 1) return `只有${slotBook(z, z.no[0])}说不宜${what ? `：${what}` : ''}${fin}`;
    return `${[...new Set(z.no.map((b) => slotBook(z, b)))].join('')}说不宜${what ? `（${j0 ? '《玉匣记》：' : ''}${what}）` : ''}${fin}`;
  }
  const xz = [...(z.xz?.veto ?? []), ...(z.xz?.minor ?? [])].map((x) => plainXz(x, opts.single, z.xz?.cls === '葬事', opts.owners));
  // 第六轮 F-01：往亡、归忌已在上面（wg）说过，不再说一遍
  const down0 = z.why.slice(1).filter((w) => /，降一等$/.test(w) && !/^(往亡|气往亡|归忌)\S*日（/.test(w)).map((w) => (w.startsWith('杨公忌') ? '这天逢杨公忌（老说法），已降一等' : hunPlain(w).replace(/，降一等$/, '，已降一等')));
  // 第三次回归后：卡上第一句已说过的降等原因先去掉，再看剩几条（婚嫁最吉卡「对新娘的父母不利、与新郎相害」说了两遍）
  const down = down0.filter((x) => !saidIn(x, opts.said));
  // 第五轮 F-81：两条都降了一等的（婚凶年、这个月对新娘不利）都写
  if (down.length > 1) return `${down.map((x) => x.replace(/，已降一等$/, '').replace(/：降一等$/, '')).join('；')}；各降一等`;
  // 第六轮 F-03：只影响排序的轻凶神不当「要留意」
  const pz = plainZonghe(z);
  // 2026-12-18：黑道日对这件事不碍事的，日期下面已说，最吉卡不再「要留意」
  const suSaid = (x: string) => { const m = /^值日的(\S)宿，老说法不吉$/.exec(x); return !!m && (!!opts.said?.includes(`${m[1]}宿值日`) || d.cautions.some((c) => c.includes(`${m[1]}宿值日`))); }; // 第八轮 X4-3、X4-4（z9）：卡头或「留意」已说这天某宿值日的专门那句
  const first = [...down, ...xz, ...pz.lines.filter((b) => pz.bad.includes(b) && !/^这天是黑道日/.test(b) && !b.startsWith('排序参考'))].filter((x) => !saidIn(x, opts.said) && !suSaid(x))[0];
  // 第四轮 A-07：最好的一天贴「黑道日（不太吉利）」要说清为什么仍是这一等
  // 第六轮 A-09：最吉卡排第一，不说「只让它在同样等级的日子里排后一点」
  if (first?.startsWith('排序参考：')) return first.replace(/^排序参考：/, '').replace(/，只管同样等级的日子里谁先谁后.*$/, '，只影响同等级里的先后，这天仍是最好的一天');
  if (first) return first;
  return minnanJi(d.cautions) ? '闽台通书（《剋择讲义》）另把这天列为嫁娶忌；' + MINNAN_TAIL : '';
}

/** 专门名单出自哪部书：没有《玉匣记》专篇的事（除白蚁灭鼠出《选择求真》等）不冠《玉匣记》。 */
const listBookOf = (d: AlmanacJudgedData) => {
  for (const r of [...d.ji, ...d.reasons, ...(d.cautions ?? [])]) { const m = /（《([^》]+)》）》之列|本条出\S*?《([^》]+)》/.exec(r); if (m) return `《${m[1] ?? m[2]}》`; }
  return '《玉匣记》';
};
/** 为什么最凶：一句几部书怎么说，只列不利的几条，以及《玉匣记》所犯之忌（最凶日不夹好话，AI 用户 u4）。 */
export function worstWhy(d: AlmanacJudgedData): string {
  const p = d.zonghe ? plainZonghe(d.zonghe) : null;
  // 第六轮回归 F-03：最该避开的一天不接「排序参考……照常可以办」
  // 第二次回归 F 新 2：已是凶、大凶，降不下去的不说「降一等」
  const head = p ? `「${d.zonghe!.tier}」：${[p.summary, ...oneNoDown(p.bad.filter((x) => !x.startsWith('排序参考')).map(noDownFix(d)))].join('；')}。` : d.level;
  // 只说《玉匣记》最主要的一条；和上面重复的（月破、破日）不再说一遍（第三轮 F-18、F-19）；月忌、杨公忌对这件事不算的不说（回归 A-03）
  const ji = d.ji.filter((j) => !j.includes('不在《') && !d.zonghe?.why.some((w) => w.startsWith(`${j}：`))).map(plainYxj).filter((x) => !(/破日|月破|「破」日/.test(x) && /破日|月破|「破」日|诸事不宜/.test(head)) && !(/杨公忌|月忌/.test(x) && head.includes(/杨公忌|月忌/.exec(x)![0])) /* 上面说过逢杨公忌（盲审四 v24m-9） */);
  return `${head}${!ji.length ? '' : ji[0].includes('《') ? `${ji[0]}。` /* 已写明哪部书（没有《玉匣记》专篇的看《鳌头》等），不再冠「《玉匣记》说」 */ : `${listBookOf(d)}说不宜：${ji[0]}。`}`;
}

/** 排在后面的几天各输在哪一条。 */
/** 第四轮 F-17：同级时写清比哪一天差、差在哪（m3：「配合较差」其实只是不如那天三合；y2：说可以的书 3 对 2）。 */
function behindOf(sorted: AlmanacJudgedData[], best: AlmanacJudgedData[], shan: boolean, first?: Prefer, opts: { owners?: Record<string, string>; single?: boolean; jiaWord?: string; grave?: string } = {}): { date: string; why: string }[] {
  if (!best.length) return [];
  const b = best[0];
  const bd = `${Number(b.date.slice(5, 7))}月${Number(b.date.slice(8))}日`;
  const loss = (i: number, d: AlmanacJudgedData) =>
    i === -1 ? TIP_LOSS : i === 0 ? `${backWhy(d, opts.owners, b) || '这天逢月忌'}，${(b.zonghe?.key?.[0] ?? 0) < 0 ? `比${bd}要避开的更多，` /* D-0036 第 10 条：两天都排后时说清为什么那天在前 */ : ''}同级排在后面` : i === 1 ? `有古书不赞成（${bd}说到的书都说可以）` : i === 2 ? `和${shan && opts.grave ? opts.grave : `出生年${shan ? '、门的朝向' : ''}`}的配合不如 ${bd}` : KEY_LOSS[i];
  return sorted
    .filter((d) => !best.includes(d))
    .slice(0, 3)
    .map((d) => {
      // 说清差在哪一条（第三轮 A-05：「综合等级只是平」等于没说）
      // 第五轮 B-22：靠「我家」升上来的不说「只算」（读反了）
      if (jumpWith(first)(d) > jumpWith(first)(b)) return /* 回归 rg2 v7-B1：第一张是胎神月（1）时，日胎神跨下来的（2）也说清 */ { date: d.date, why: `「${tierOf(d)}」，但${jumpWhy(d, first).replace(/安(床|灶)(同级)?排后/, '不当最吉')}，有别的日子就先选别的` };
      if (tierOf(d) !== tierOf(b)) { const w = tierWhy(d, { ...opts, grave: opts.grave ? true : undefined }).replace(/^为什么是「.+?」：/, '').replace(/（它有专门[^）]*）/, '').replace(/。$/, ''); return { date: d.date, why: `${/升一等/.test(w) ? '是' : '只算'}「${tierOf(d)}」：${w}` }; }
      if (first && (first.pen ? first.pen(d) > first.pen(b) && penHead(d, first) < penHead(b, first) : first.of(d) !== first.of(b))) return { date: d.date, why: `同为${tierOf(d)}，但${lossOf(first, d)}` };
      const [ka, kb] = [d.zonghe?.key ?? [], b.zonghe?.key ?? []];
      const i = first?.pen && penHead(d, first) === penHead(b, first) ? ka.findIndex((x, j) => j > 0 && x !== kb[j]) : ka.findIndex((x, j) => x !== kb[j]);
      return { date: d.date, why: i >= 0 ? `同为${tierOf(d)}，但${loss(keyAt(ka, i), d) ?? '排序靠后'}` : '排序靠后' };
    });
}

/**
 * 同级排后的原因（排序键第一项；server/zonghe.ts、almanac.ts zongOf）：月忌、搬家逢归忌（1.25.0）；
 * 交节以后才能用、俗忌（节令办喜事、鬼月中元、正月初一初三元宵、闽台通书嫁娶忌、寅日丧事，1.26.0）。
 */
/** top：排在最前的那天。两天能用的钟点一样时，排后只因为它交节，不拿钟点当理由（N40-4）。 */
export const sameHours = (d: AlmanacJudgedData, top?: AlmanacJudgedData) => !!top && !!onlyHours(d) && onlyHours(d) === onlyHours(top);
export function backWhy(d: AlmanacJudgedData, owners?: Record<string, string>, top?: AlmanacJudgedData): string {
  const c = d.cautions;
  const late = c.some((x) => LATE_RE.test(x)) && (sameHours(d, top) || (!!top && !!onlyHours(top)) /* 排第一的自己也只有一段能用，不拿钟点说事（盲审 s09） */) /* 不交节的两天也会只有同一段钟点能用 */ ? '交节' : lateHead(c);
  const xs = [
    d.ji.some((x) => x.startsWith('月忌')) && !d.zonghe?.why.some((w) => /^月忌日：.*不算忌/.test(w)) /* 宴客、理发这几件，书上说月忌日照办（盲审七 y04m-4） */ && '月忌',
    c.some((x) => x.startsWith('归忌日')) && !d.zonghe?.why.some((w) => /归忌日（/.test(w)) && guijiSay(c.find((x) => x.startsWith('归忌日'))),
    ...dayTags(d).filter((t) => !/^(忌回家的日子|忌搬家的日子|往亡|气往亡)/.test(t)).map((t) => t.replace(/，.*$/, '')),
    minnanJiR(c) && '闽台通书另列的嫁娶忌',
    // 回归 rg2 N12：出行、签约这类事的除夕、正月初一（F06 B 同级排后）也说出来，不笼统说「要留意的事更少」
    ...c.map((x) => /^民间习俗：(除夕|正月初一（春节）)多数人放假/.exec(x)?.[1]).filter(Boolean).map((n) => (n === '除夕' ? '除夕' : '大年初一')),
    // 1.40.0（D-0035 F30、F08）：冲主事人、本命日、安床冲夫妻另一位，同级排后（server/almanac.ts xzBack 给出原因）；冲谁另说（见下）
    ...(d.zonghe?.back ?? []).filter((x) => !x.startsWith('冲')),
  ].filter(Boolean);
  const chong = (d.zonghe?.back ?? []).filter((x) => x.startsWith('冲')).map((x) => (x === '冲夫妻里另一位的生肖' ? otherChong(d, owners) || x : x));
  return [late && `这天${late !== '交节' && c.some((x) => LATE_RE.test(x) && /交[^，；]{2}[，；]|交节/.test(x)) ? '交节，' : ''}${late.replace(/^这天/, '')}` /* 第十轮：两天都只有上午能用，得说清差在这天交节 */, xs.length && `这天逢${xs.join('、')}`, ...chong.map((x) => `这天${x}`)].filter(Boolean).join('；');
}
/**
 * reg9 N2：安床「冲夫妻里另一位」是按女命（安床看女主人）说的另一位，「我家」里常常正是主事的丈夫——直接说冲谁（「冲丈夫（属马）」）。
 * 谁从服务器原句「只提醒：日支午冲事主本命子」的地支对上「我家」称呼（owners）；对不上的按事主＝丈夫、女主人＝妻子。
 */
function otherChong(d: AlmanacJudgedData, owners?: Record<string, string>): string {
  const m = (d.zonghe?.xz?.notes ?? []).map((x) => /^只提醒：日支\S冲(事主|女主人)本命(\S)/.exec(x)).find(Boolean);
  if (!m) return '';
  const who = owners?.[m[2]] && owners[m[2]] !== '你们俩' ? owners[m[2]] : m[1] === '事主' ? '丈夫' : '妻子';
  return `冲${who}（属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(m[2])]}）`;
}
const minnanJiR = (c: string[]) => c.some((x) => /《剋择讲义》列为(大忌|嫁娶忌)/.test(x) || /女逢\S日凶——.*闽台通书口径/.test(x));

/** 同一等级里先比的一项（越大越前；如出日课安葬《永吉》本山本月列入的排前，1.23.0 G-28）与输在这一项时的说法。 */
/** notTop：这一项是 0 的，有别的好日子时也不当第一张（D-0023 第 10 点：家有孕妇，胎神在床月份的安床「同级排后、不当最吉」；第七轮 C12，k1）。 */
/** loss 可按天说（1.28.0：日胎神在床只排后、月胎神不当最吉，说法不同；src/domain/taishen.ts taishenPrefer）。 */
/** pen：同级排后的条数（第九轮 X7：家有孕妇日胎神在床与冲夫妻、俗忌同在排序键第一项里一起数，D-0024 第 7 条、F08 B；不再先比胎神再比别的）。 */
/** jump：跨档排后（D-0037 Q2 B：家有孕妇日胎神正在床、灶的 2＝按低一档排；胎神月 1＝同上但不拿「平」顶；almanacShared sortTier）。 */
/** 看病、手术推哪天，先挑没有一部书说忌的（D-0042 r10-3）：0 没有、1 有。只管推荐先后，等级不变。 */
export const booksAgainst = (d: Pick<AlmanacJudgedData, 'zonghe'>) => Number(!!d.zonghe?.no.length);
export type Prefer = { of: (d: AlmanacJudgedData) => number; loss: string | ((d: AlmanacJudgedData) => string); notTop?: boolean; pen?: (d: AlmanacJudgedData) => number; jump?: (d: AlmanacJudgedData) => number };
/** 会员的看病：和免费预告同一个先后，有书说忌的排后（D-0042 r10-3）。 */
export const againstPrefer: Prefer = { of: (d) => 1 - booksAgainst(d), jump: (d) => 2 * booksAgainst(d), loss: '有书说这天忌看病' };
/** Prefer 的跨档：有 jump 用 jump；只有 notTop 的（D-0023 第 10 点那种）＝ of ≤ 0 的不当最好、不拿「平」顶（1）。 */
export const preferJump = (first: Prefer | undefined, d: AlmanacJudgedData) => (first?.jump ? first.jump(d) : first?.notTop && first.of(d) <= 0 ? 1 : 0);
/** 这一天跨不跨档（服务器给的喜事俗忌，加上页面另算的胎神）。 */
export const jumpWith = (first?: Prefer) => (d: AlmanacJudgedData) => Math.max(jumpDay(d), preferJump(first, d));
/** 喜事俗忌的叫法（卡上说）：大年初一、正月初三赤狗日、元宵、除夕。 */
export const jumpName = (d: Pick<AlmanacJudgedData, 'zonghe'>) => (d.zonghe?.jump ?? []).map((n) => n.replace('正月初一（春节）', '大年初一').replace('正月初三（赤狗日）', '正月初三赤狗日')).join('、');
/** 跨档排后的原因（卡上说）：喜事逢初一、赤狗、元宵、除夕；家有孕妇胎神在床、在灶。 */
export function jumpWhy(d: AlmanacJudgedData, first?: Prefer): string {
  if (d.zonghe?.jump?.length) return `正逢${jumpName(d)}，民间一般不办喜事`;
  return first && preferJump(first, d) ? lossOf(first, d).replace(/（家有孕妇，[^）]*）/, '（家有孕妇）') : '';
}
/** 排序键第一项（同级排后的几项）连同 pen。 */
const penHead = (d: AlmanacJudgedData, first?: Prefer) => (d.zonghe?.key[0] ?? 0) - (first?.pen?.(d) ?? 0);
/**
 * 合伙人勾了「也避开」（第八轮 F10，D-0035 推荐 B）：正冲合伙人（天克地冲）的日子同级排后（等级不变）。合伙人只存本机，所以排序在页面这边做，
 * 选日子开业、签约把它当 rankMonth 的 first 传进来。gz：合伙人出生年干支。
 */
export const partnerPrefer = (name: string, gz: string, zheng = true): Prefer => ({ of: (d) => (zhengOf(d.ganzhi).includes(gz) ? 0 : 1), loss: `这天${zheng ? '正' : ''}冲${!name ? '合伙人' : name.startsWith('合伙人') ? name : `合伙人${name}`}（属${'鼠牛虎兔龙蛇马羊猴鸡狗猪'['子丑寅卯辰巳午未申酉戌亥'.indexOf(gz[1])]}），同级排在后面` });
/** 逢杨公忌这类老说法大事都避开的，同级排后（等级不变）：和顶上那张卡不先推它是同一个 avoid（pickCard.ts cardBase），一页不推两个日子。 */
export const avoidPrefer = (first: Prefer | undefined, avoid?: (d: string) => boolean): Prefer | undefined => (!avoid ? first : {
  ...first, of: (d) => (first?.of(d) ?? 1) - (avoid(d.date) ? 0.5 : 0), ...(first?.pen ? { pen: (d: AlmanacJudgedData) => first.pen!(d) + Number(avoid(d.date)) } : {}),
  loss: (d) => (avoid(d.date) ? `这天逢${shyDay(d.date).slice(0, 3).replace('（', '')}（老说法大事都避开），同级排在后面` : first ? lossOf(first, d) : ''),
});
const lossOf = (p: Prefer, d: AlmanacJudgedData) => (typeof p.loss === 'string' ? p.loss : p.loss(d));
/** 先比等级，同级先比 first，再逐项比较排序键。 */
export const compareWith = (first?: Prefer) => (a: AlmanacJudgedData, b: AlmanacJudgedData) =>
  compareTier(a, b, preferJump(first, a), preferJump(first, b)) || (first?.pen ? penHead(b, first) - penHead(a, first) || compareZonghe({ ...a, zonghe: a.zonghe && { ...a.zonghe, key: a.zonghe.key.slice(1) } }, { ...b, zonghe: b.zonghe && { ...b.zonghe, key: b.zonghe.key.slice(1) } }) : (first ? first.of(b) - first.of(a) : 0) || compareZonghe(a, b));

/** shan：这件事看不看门的朝向；不看时（入学、剃胎头……）排序理由不提朝向（第三轮 B-08）。 */
/** opts：「和你家很合」写明是谁（第五轮 F-28）。 */
/** byDate：丧事不能等（1.26.0，D-0022 第 12 点；almanacShared URGENT_SANG）——按离今天最近的可用日子排，最前的一天就是「最近能用」，等级照标。 */
/** 某天往后数 n 天（公历）。 */
const plusDays = (d: string, n: number) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** 宝宝的事最多看到起点后几天（1.27.0，D-0023 第 15 点）。 */
export const KID_SPAN = 30;
/**
 * 宝宝的事（1.27.0，D-0023 第 15 点）：满月酒、剃胎头从满月那天起，百日从第 100 天起，最多看 30 天；
 * 好日子（上吉、次吉）按离那天近的排前，「平」排在好日子后面（也按远近）。选日子与出日课宝宝日课共用。
 */
export function kidOrder<T extends AlmanacJudgedData>(days: T[], from: string, span = KID_SPAN): T[] {
  const until = plusDays(from, span);
  // 第九轮 X7（n2-B1，D-0035 F06 B）：除夕、初一这类俗忌日有别的日子时排后（同日课单 ProView lateOne），不当「最近能用」第一张
  // D-0037 Q1 B：满月酒、百日（同宴客）逢初一、赤狗、元宵、除夕，有低一档的日子时排到那一档后面；Q3 B：赤口、破家日同档排后
  const band = (d: T) => Number(tierOf(d) === '平');
  const sorted = days.filter((d) => d.date >= from && d.date <= until && isGood(d) && !noHourDay(d)).sort((a, b) => band(a) - band(b) || Number(sujiDay(a.cautions)) - Number(sujiDay(b.cautions)) || Number(shuBackOf(a).length > 0) - Number(shuBackOf(b).length > 0) || (a.date < b.date ? -1 : 1));
  return jumpBand(sorted, band, jumpDay, 1);
}
/** kidFrom：宝宝的事从满月（百日）那天起按远近排（kidOrder）。 */
export function rankMonth(days: AlmanacJudgedData[], shan = true, first?: Prefer, opts: { owners?: Record<string, string>; single?: boolean; jiaWord?: string; byDate?: boolean; kidFrom?: string; kidLabel?: string; today?: string; sang?: boolean; /** 坟上的事：「过世的人的出生年、坟的朝向」，不说「门的朝向」（盲审三 t11m-7） */ grave?: string } = {}): { best: AlmanacJudgedData[]; worst: AlmanacJudgedData[]; behind: { date: string; why: string }[]; byDate?: boolean; lead?: string; skipped?: string } {
  const cmp = compareWith(first);
  const eq = (a: AlmanacJudgedData, b: AlmanacJudgedData) => same(a, b) && (!first || first.of(a) === first.of(b));
  // 1.26.0（D-0022 第 1 点）：交节当天没有能用的时辰的，不当最吉、本月最好
  const good = days.filter((d) => isGood(d) && !noHourDay(d)).sort(cmp);
  const bad = days.filter((d) => !isGood(d)).sort(cmp);
  if (opts.kidFrom) {
    const near = kidOrder(good, opts.kidFrom);
    const last = bad[bad.length - 1];
    const md0 = near[0] ? `${Number(near[0].date.slice(5, 7))}月${Number(near[0].date.slice(8))}日` : '';
    return { best: near.slice(0, 1), worst: last ? bad.filter((d) => eq(d, last)) : [], behind: near.slice(1, 4).map((d) => ({ date: d.date, why: `「${tierOf(d)}」，${tierOf(d) === '平' && tierOf(near[0]) !== '平' ? '排在上吉、次吉之后' : d.date < near[0].date ? `比${md0}早，但这天逢${sujiNames(d.cautions)[0] ?? '俗忌'}，不排第一` : `比${md0}离${opts.kidLabel ?? '满月'}远`}` })), byDate: true };
  }
  if (opts.byDate) {
    // 1.27.0（D-0023 第 6、11 点）：冲过世的人、逢俗忌（除夕初一、辰日、寅日）的，有别的日子时不当第一张
    const near = nearFirst(good, opts.today, opts.sang ?? true);
    const last = bad[bad.length - 1];
    const md0 = near[0] ? `${Number(near[0].date.slice(5, 7))}月${Number(near[0].date.slice(8))}日` : '';
    const why = (d: AlmanacJudgedData) =>
      d.date < near[0].date
        ? `「${tierOf(d)}」，比${md0}早，但${chongWang(d) ? '这天冲过世的人的生肖（已降一等）' : `这天逢俗忌（${backWhy(d, opts.owners).replace(/^这天逢/, '') || '民间习俗'}）`}，不排第一`
        : `「${tierOf(d)}」，比${md0}晚${tierOf(d) !== tierOf(near[0]) && TIERS.indexOf(tierOf(d)) < TIERS.indexOf(tierOf(near[0])) ? '（等级更好，时间来得及的可以等这天）' : ''}`;
    // D-0037 Q4 C：第一张逢俗忌（后面没有一样好、又不逢俗忌的）照排第一，卡上说介意的用哪天
    const alt = opts.sang ?? true ? sujiAltOf(near) : undefined;
    const sn = alt ? sujiNames(near[0].cautions)[0] ?? '' : '';
    const lead = alt ? `${sn.startsWith('寅日') ? '这天是寅日，老口诀说寅日不祭' : `这天逢${sn.replace(/（.*$/, '') || '民间俗忌'}`}，介意的用${Number(alt.date.slice(5, 7))}月${Number(alt.date.slice(8))}日（${tierOf(alt)}）` : '';
    return { best: near.slice(0, 1), worst: last ? bad.filter((d) => eq(d, last)) : [], behind: near.slice(1, 4).map((d) => ({ date: d.date, why: why(d) })), byDate: true, ...(lead ? { lead } : {}) };
  }
  // 第七轮 C12（k1）：胎神在床月份的安床有别的好日子（上吉、次吉）时不当第一张、不拿「平」顶；D-0037 Q1、Q2：喜事俗忌、日胎神跨档排后——都在 compareWith（sortTier）里排好，第一个就是
  const jw = jumpWith(first);
  const top = good[0];
  const best = top ? good.filter((d) => eq(d, top) && jw(d) === jw(top)) : [];
  const last = bad[bad.length - 1];
  const worst = last ? bad.filter((d) => eq(d, last)) : [];
  // fix16 C2-13：更好的等级因 notTop 让开了的，最吉卡要说「上吉的都在胎神月」，不说「没有上吉」
  // 第九轮 X9（z7-T3、y2-T2）：一句一层——不再「都碰上这个月胎神在床，这天胎神也正在床（…）」（「这天」指的不是卡上这天）
  // D-0037 Q1、Q2：等级更好、跨档排后了的，卡上说为什么
  const hi = top ? good.filter((d) => jw(d) > jw(top) && TIERS.indexOf(tierOf(d)) < TIERS.indexOf(tierOf(top))) : []; // 回归 rg2 v7-B1：第一张本身是胎神月（1）时，跨下来的日胎神日（2）也要说
  const hiWhy = [...new Set(hi.map((d) => (d.zonghe?.jump?.length ? `正逢${jumpName(d)}（民间一般不办喜事）` : first && preferJump(first, d) && !/胎神/.test(lossOf(first, d)) ? lossOf(first, d).replace(/^这天/, hi.length > 1 ? '这天' : '') /* 逢过年、冲家里人让开的照实说，不当成胎神（盲审七 y31m-1） */ : first && preferJump(first, d) ? `${/这天胎神/.test(lossOf(first, d)) ? '当天胎神就在' : '碰上胎神在'}${/灶/.test(lossOf(first, d)) ? '灶' : '床'}（家有孕妇）` /* 第十轮复测 z7-N1：和「这个月在床」分开说 */ : '')).filter(Boolean))];
  // 第十轮 z7-T3：一读就懂，只说哪天没排第一、为什么
  const skipped = hi.length ? `${hi.length > 1 ? `另有几天虽是「${tierOf(hi[0])}」，但都` : `${Number(hi[0].date.slice(5, 7))}月${Number(hi[0].date.slice(8))}日虽是「${tierOf(hi[0])}」，但`}${hiWhy.join('、')}，所以不排第一` : undefined;
  // 第九轮 X7（v7-T4，Q2 推荐 A 的说法）：整月都在胎神月、没有可避的日子，卡上直说
  const allTs = !!first?.notTop && good.length > 0 && good.every((d) => first.of(d) <= 0);
  const lead0 = best.length === 1 && top ? leadWhy(top, good, opts.single ? undefined : opts.owners?.事主, first, opts.owners).replace('和出生年、门的朝向', `和${opts.grave ?? '出生年、门的朝向'}`) : '';
  const lead = [allTs && `这段日子胎神都在${/灶/.test(lossOf(first!, good[0])) ? '灶' : '床'}，没有可避开的日子；能等的可提前或延后`, lead0].filter(Boolean).join('；');
  return { best, worst, behind: behindOf(good, best, shan, first, opts), ...(lead ? { lead } : {}), ...(skipped ? { skipped } : {}) };
}

export const RANK_RULE = [
  // 第十二轮回归 j2-3：1.29.0 起《剋择讲义》的大忌、俗忌也升降等级，共八部
  `综合${BOOKS_N}古书来看，定出上吉、次吉、平、凶、大凶，不是哪一本书的原话；《剋择讲义》说这天不能用的，再好也只算「凶」；它按坐山另列的专忌（「坐向专忌」）只提醒，不改等级。`,
  // 原来逐项列出比较次序（开发说明，AI 用户 n4）；次序见 rankMonth 与 compareZonghe
  // 第五轮 F-07：写全同级的先后，免得以为书多的就排前
  // 第六轮回归 F-31（规则组）：按 1.27.0 写——搬家逢归忌、嫁娶逢往亡已直接降一等，不在排后里；L-11（杂项组）：术语先说白话，括号里留原名
  // 第二次回归新发现 3：按 1.27.0 第 2、8、10、14 条写——不限交节当天，「平」日时段里没有能用时辰的也排后；俗忌扩到除夕、辰日丧事；胎神在床的月份安床排后
  // 走查 2026-12-20：原来一句 200 字；拆成「排后」「排前」两句，和这件事无关的俗忌在 rankRuleFor 里按事去掉
  '同一等级里排在后面的：逢月忌日（每月初五、十四、廿三；理发、洗浴、看病、祭祀、宴会不算）；这件事一般办的时段里没有能用的时辰（交节当天时段里只剩交节以后一两个能用的也算）；逢俗忌（节令办喜事，鬼月、中元、除夕，正月初一、初三、元宵，闽台通书另列的嫁娶忌，丧事逢辰日、寅日）；家有孕妇的，这个月胎神在床的安床。同一等级里排在前面的：先比旧书里的小讲究，说好的多、说不好的少的在前；再看说到的古书是不是都说可以（《剋择讲义》说的忌算在等级和小讲究里，不算在这一步）；再看和我家出生年（看朝向的事还有门的朝向）配合得好不好；然后才比宜票与忌票的差值、凶神轻重、有没有天德月德、是不是黄道日、值日星宿吉不吉。出行、搬家碰上古书说忌出远门、忌搬家的日子（往亡、气往亡）或忌远行回家、搬家的日子（归忌），嫁娶碰上往亡、气往亡的，已直接降一等。',
  // 盲审七 y59f-3、7：同一部书两件事算法不同，说清为什么
  '各部书怎么算：给这件事专门列了吉日名单的，名单里没有的那天按不宜算；没有名单的，书里这天没提到就不算。《臞仙肘后神枢》只论日子好坏，说好、说坏都算一部，「中吉」不算；《董公选择日要览》写明诸事不宜的算一部，只笼统说这天好坏、没点名这件事的不算。',
  '长短星（每月固定的几天）：《剋择讲义》列进开业的忌日，碰上了开业最好只到「凶」；签约只有《玉匣记》说忌，算一部书说不宜。',
  '这件事一般办的时段里一个能用的时辰都没有的（不限交节当天），最多算「平」，不当最好的一天，也不列进「可考虑」。',
  '丧事（安葬、斩草破土、成服戴孝）不能等，按离今天最近的可用日子排先后，等级照标；冲过世的人的生肖的，有别的日子时不排第一；逢俗忌（寅日、辰日、除夕初一）的，后面有一样好或更好、又不逢俗忌的日子才让给它。',
  // D-0037 Q1、Q2、Q3
  '婚嫁、订婚、入宅、开业、宴客逢大年初一、正月初三赤狗日、元宵、除夕的，有低一档但不逢这些的日子时，排到那一档后面（等级不变）；家有孕妇，这天胎神正在床、在灶的安床、安灶也是这样。宴客碰上赤口，或有的书说不宜请客；碰上伏断、横天伏断，书上又点名忌这件事：这几种同级里排在后面。',
];
