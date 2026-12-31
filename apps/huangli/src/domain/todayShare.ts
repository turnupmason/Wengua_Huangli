/** 今日页特有的时辰、提醒与分享。仅在打开今日或生成分享图时加载。 */
import { nianOf } from './nian';
import { showLabel, type AlmanacLeafData, type EventId, type ZiliaoHour } from './almanacShared';
import { follow } from './lang';
import { type SmallOpt, isQuiet, isSang, bigMost, bigOkLabels, LEAF_EVENT, goodYi, laoJi, BIG_LABELS, leafSummary, yiTop, exampleOf, festLead, folkLead, festNoTravelDup, smallOff, PLAIN_DAY, jiLead, smallMissing, taishenPlain, jiShown } from './plain';
import { sayLite } from './say';
import { goodHours, jieAfterSpan, spanSay } from './goodHours';
import { hourLabel, hourTag, isDayHour, jieTag } from './hourSay';
import { zhengOf } from './leafExplain';
import { taishenOff, pregOff } from './taishen';
import { dayTip, type DayTip } from './dayTip';
import { commonYi } from './digest';
import { dateLabel, BRAND_URL, XI_SHI, whoseClock } from './calendarShare';

/** 时差说成「比北京晚 13 小时」（不写 UTC−5:00，2026-12-16 创始人「不要用英文」）。off：当地比格林尼治快多少分钟。 */
export function utcLabel(off: number) {
  const d = 480 - off;
  if (!d) return '和北京同一时间';
  const a = Math.abs(d);
  return `比北京${d > 0 ? '晚' : '早'} ${Math.floor(a / 60)} 小时${a % 60 ? ` ${a % 60} 分` : ''}`;
}

/**
 * 今日页「分享这一天」的内容（第二轮试用 n1、n2）：日期、农历、总评一句、宜几项、好时辰两个。只用撕页与时辰盘已有的结论。
 * 宜项按总评的挑法（常用事在前，丧葬不进，除非只剩丧葬）。
 */
export interface TodayShare {
  date: string;
  week: string;
  lunar: string;
  summary: string;
  good: boolean;
  /** 宜的几项（已挑好、去掉丧葬），空则不列。 */
  yi: string[];
  /** 宜的全部，yi 是头六项：每天一句那份料要看全（leafDay.ts）。 */
  all: string[];
  /** 宜栏有事但按各件事合看都不算吉时，那几件（fix16 A15）。 */
  more: boolean;
  /** 忌的几项（不含「诸事不宜」，总评已说），空则不列（第三轮 E-03：分享图太素，没有忌）。 */
  ji: string[];
  jiMore: boolean;
  /** 忌栏里不是「事」的神煞名（月破、月忌日……），另说一句（第五轮 E-15：和事项混在一行看不懂）。 */
  jiNote: string;
  /** 「忌」字后面写的大事：「搬家、签约、开业等大事」，不写「忌 大事都不宜」（字面反了，盲审七 y48f-8）；举不出的不给。 */
  big?: string;
  /** 大事里还有能办的（签约）：说「多半不宜」，和页面忌栏一样（L03-7）。 */
  okBig: boolean;
  /** 节俗、交节时刻（第五轮 E-39：冬至分享没写做冬、几点交节）。 */
  jiesu: string;
  jieTime: string;
  /** 冲煞一句，如「冲马（庚午），煞南」。 */
  chongsha: string;
  /** 胎神占方，家有孕妇看。 */
  taishen: string;
  hours?: string;
  /** 宜忌按「我家」调过时说一句，转给亲戚对方不会以为看错（第三轮 H-04，m1：对方看到的不一样）。 */
  mine: string;
  /** 喜神、财神方位（第四轮 E-33）。 */
  fang: string;
  /** 出远门的讲究（归忌、往亡），单独一行（第九轮 S4 x19-B1：原来接在冲谁后面）。 */
  far: string;
  /** 公历的节（圣诞、母亲节……），历书里没有的。 */
  west?: string;
  /** 这天能做的一件小事（第十一轮）：没有大事可办的日子，短题、每天一句用它（digest.ts）。 */
  tip: DayTip;
}
export const MINE_NOTE = '这里的宜忌按我家的出生年、房子朝向调过，和别人手机上看到的可能不一样';
/** 没填房子朝向（不看房子）时（fix16 A23）。 */
export const MINE_NOTE_YEAR = '这里的宜忌按我家的出生年调过，和别人手机上看到的可能不一样';
/** 第九轮 S4（k9-T1）：一个人用时说「按我的出生年」，不说「我家」。 */
const mineNote = (noHouse?: boolean, single?: boolean) => (single ? (noHouse ? MINE_NOTE_YEAR : MINE_NOTE).replace('我家的', '我的') : noHouse ? MINE_NOTE_YEAR : MINE_NOTE);
/** 没有宜办的大事那天，不发「宜 没有特别宜办的大事」（第十一轮 r38-4：没人会发一张「今天啥也不行」）：写平常能照做的。字、图同一份。2026-12-24：头一句换成节日的（圣诞）、只提了理发看病的那几天原来漏了，一律这么写。 */
export const calmDay = (x: Pick<TodayShare, 'yi'>) => (x.yi.length ? null : ['上班、上学', '平常出门']);
/** 分享文字、分享图「宜」那一行（fix16 A15：同一句）。 */
export const yiBody = (t: Pick<TodayShare, 'yi' | 'more'>) => (t.yi.length ? `${t.yi.join('、')}${t.more ? '等' : ''}` : calmDay(t)!.join('、'));
/** 「巳时（9:10–11 点，上午，交节以后）」：今日页首屏与分享同一句（D-0037 追加：时辰在前、带时段词）。 */
export const jieAfterLabel = (jh: ZiliaoHour) => `${jh.zhi}时（${jieAfterSpan(jh)}，${hourTag(jh.zhi)}，交节以后）`;
/** 分享的好时辰一行（长写法），和今日页首屏同一组（goodHours.ts）。只看那一天，不看现在几点：晚上 9 点以后发的是明天那张（N25g-1），今天的图不用再去掉过了的。 */
export function todayHoursLine(hours: ZiliaoHour[] = []): string | undefined {
  const { good, level, jh } = goodHours(hours);
  if (jh) return `好时辰：${jieAfterLabel(jh)}`;
  // 只有一个时说「这个」；夜里另有大吉的，说「白天没有大吉的」
  const nightBig = hours.some((x) => x.verdict === '大吉' && !jieTag(x) && !isDayHour(x.zhi));
  return good.length ? `好时辰${level === '大吉' ? '' : `（${nightBig ? '白天' : '这天'}没有大吉的，${good.length > 1 ? '这几个' : '这个'}是${level}）`}：${good.map(hourLabel).join('、')}` : undefined;
}
/** 首屏一行的短写法：「辰时、巳时、未时（7–11、13–15 点，大吉）」；时辰在前（D-0037 追加），放不下时段词。 */
export const hoursShort = (good: ZiliaoHour[], level: string) => `${good.map((h) => `${h.zhi}时`).join('、')}（${spanSay(good.map((h) => h.zhi))}，${level}）`;
/** 今日页、分享的好时辰不分事情；搬家、结婚这些另有不合用的钟点（第十轮复测 p30-N3、v5-N6：照今日页约了早上 7 点搬家，搬家页说那个钟点不推荐）。 */
export const HOURS_OTHER = '搬家、结婚、开业、理发的钟点不一样，点那件事看';
/** taishen：今日页「胎神」那一行（ziliao 的 taishen.now）；冲煞取自撕页（第三轮 E-05：分享缺胎神、冲煞）。 */
/** more：节俗一句、交节那句（jiaojie.ts）、这一天的链接（第五轮 E-22：亲戚点开看到的是分享的那天）。 */
/** night：理发、洗澡、看病、考试里这天时段没有能用时辰的（交节当天，和今日页总评同一份，第七轮 J3）。 */
/** chong：按我家这天冲到谁那一句（今日页顶上同一句，第七轮 k9：页面说冲属龙，分享没提）。 */
/** wg：这天出行逢往亡、归忌（常看「出行」同一份，fix15 T5：宜栏有出行远行、页面「出远门」一行说归忌，分享原来不提）。 */
/** me：冲到主事的人时他的称呼（第八轮 F22：和今日页总评同一句）。 */
/** own：按我家才不宜的小事、按谁的出生年（第八轮二 today#6，和今日页总评同一份 plain.ts smallOwn）。 */
/** single：「我家」是一个人（第九轮 S4 k9-T1）。 */
/**
 * 图上、字里只写日期，不写「今天」「明天」，也不看现在几点：同一天中午发和晚上发一字不差，收的人第二天早上看也对（N25g-1）。
 * 凶神的名字不发出去（SmallOpt.pub，N13g-1）；宜忌里老条目、农事照首页收着的那份不列（isQuiet，N13f-5）。
 */
/** 分享图不放丧葬、扫墓、打官司、求子（r38-3 元旦图上印「忌 安葬」，r31-30-9 孤零零一个「宜 扫墓祭墓」），也不放首页收着的（祭灶、作厕、栽种……）；清明的扫墓、小年的祭灶照放。 */
const shy = (x: string, leaf: { jieqi?: string; lunarLabel: string }) => (leaf.jieqi === '清明' && (isSang(x) || x === '扫墓祭墓') ? false : x === '祭灶' && /^腊月廿[三四]$/.test(leaf.lunarLabel) ? false : isQuiet(x) || /诉讼|扫墓|求子/.test(x));
const WEST_SAY: Record<string, string> = { 情人节: '情人节，约喜欢的人吃顿饭。', 母亲节: '母亲节，祝天下妈妈节日快乐。', 父亲节: '父亲节，祝天下爸爸节日快乐。', 圣诞节: '圣诞节，和家里人、朋友聚一聚。' };
/** 公历的几个节，历书里没有；页面和图同一张表，页面上只标名（D-0022 第 36 点），那句话只写进发出去的图和字。母亲节五月第二个周日，父亲节六月第三个周日。 */
export const westOf = (date: string): string => {
  const [, m, d] = date.split('-').map(Number), md = date.slice(5);
  return md === '02-14' ? '情人节' : md === '12-25' ? '圣诞节' : (new Date(`${date}T00:00:00Z`).getUTCDay() ? '' : m === 5 && Math.ceil(d / 7) === 2 ? '母亲节' : m === 6 && Math.ceil(d / 7) === 3 ? '父亲节' : '');
};
/** 过节那天首页提一句「今天的圣诞图 ›」，写哪个节；没有的给空（38i-4：图好看，不滑到底不知道有）。 */
export const festPic = (leaf: { date: string; festival?: string }): string => {
  const w = westOf(leaf.date), n = westSay(w, leaf.date) ? w : /^(元旦|除夕|春节|元宵|端午|七夕|中秋|重阳)/.exec(leaf.festival ?? '')?.[1] ?? '';
  return n.replace('圣诞节', '圣诞');
};
/** 接在节日名后面那句话。家里记着妈妈（爸爸）忌日的，或一年里送走过人的（排过做七、忌日写了哪年），母亲节、父亲节只留节日名，不写祝福（D-0047 第 156 条）。直接看本机那份，免得服务器也用的这个文件带进页面的代码。 */
export function westSay(west: string, date: string): string {
  const who = ({ 母亲节: /[妈母娘]/, 父亲节: /[爸父爹]/ } as Record<string, RegExp>)[west];
  if (who) try {
    const ji = (JSON.parse(localStorage.getItem('huangli.family.v1') ?? '[]') as { kind?: string; name?: string; from?: string }[]).filter((x) => x.kind === 'ji'), days = [...ji.map((x) => x.from), JSON.parse(localStorage.getItem('huangli.zuoqi') ?? 'null') as string | null];
    if (ji.some((x) => who.test(x.name ?? '')) || days.some((d) => { const n = d ? Date.parse(date) - Date.parse(d) : -1; return n >= 0 && n < 366 * 864e5; })) return '';
  } catch { /* 服务器上没有、存的读不出：照常 */ }
  return WEST_SAY[west] ?? '';
}
/** 除夕到初三和今日页、提醒同一句（talk.ts），别的节日照节俗那句。 */
const festSay = (leaf: Partial<Pick<AlmanacLeafData, 'festival' | 'jieqi'>> & Pick<AlmanacLeafData, 'lunarLabel' | 'ji'>) => { const nian = nianOf({ n: leaf.festival, l: leaf.lunarLabel }); return nian ? `${nian[1]}。` : festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) || folkLead(leaf.lunarLabel); };
/** 过节那天发出去的头一句；平常日子给空。收的人点开，顶上那条灰的也写这一句（38h-1）。 */
export const festOpen = (leaf: Partial<Pick<AlmanacLeafData, 'festival' | 'jieqi'>> & Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'ji'>, west = westOf(leaf.date)): string => festSay(leaf) || westSay(west, leaf.date);
export type TodayMore = { /** 当天放假的公历节，历书里没有的：国庆节、劳动节（盲审七 y48f-6） */ hol?: string; /** 除夕在国外的：两边各几点（abroad.ts eveShare），换掉节日那句 */ two?: string; /** 圣诞节、情人节：历书里没有的，写进日期那行（r38-4） */ west?: string; okTail?: string; jiesu?: string; jiaojie?: string; url?: string; night?: EventId[]; chong?: string; wg?: string; noHouse?: boolean; me?: string; own?: SmallOpt['own']; single?: boolean; /** 那天那句话（services/talk.ts shareSay） */ say?: string };
export function todayShare(leaf: Pick<AlmanacLeafData, 'date' | 'lunarLabel' | 'ganzhi' | 'huangHei' | 'yi' | 'ji'> & Partial<Pick<AlmanacLeafData, 'chong' | 'chongGanzhi' | 'sha' | 'festival' | 'jieqi' | 'jianchu' | 'tiers' | 'smallWhy' | 'xiao'>>, hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string, more: TodayMore = {}): TodayShare {
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(leaf.date))!;
  // 第九轮 S4（x18-B2）：分享人口吻，「按你的出生年」写「按我的」
  const o = { pub: true as const, okTail: more.okTail, night: more.night, me: more.me, own: more.own && { ...more.own, who: more.own.who === '你' ? '我' : more.own.who }, smallWhy: leaf.smallWhy };
  // 第七轮 J10：「宜」只列按这件事合看也吉的（页面宜栏旁标了「按这件事合看：凶」的不当宜发出去）
  // 第八轮 S4①（w7、x8）：赤狗日（正月初三）页面在喜事旁注「闽台俗忌办喜事」，同图节俗栏又写「不办喜事」——分享的宜里不列喜事，免得自相矛盾
  const chigou = leaf.lunarLabel === '正月初三';
  const tsOff = taishen ? taishenOff(leaf.ganzhi, leaf.yi) : []; // 同页面宜栏：胎神正在那儿的不举（L05-A）
  const notYi = [...tsOff, ...(chigou ? leaf.yi.filter((x) => XI_SHI.has(x)) : []), ...(taishen ? pregOff(leaf) : [])];
  // 第八轮二 share#5（S4-1）：总评第一句也不举喜事（原「宜理发剃头、祭祀拜神、订婚定亲等」）
  const s = leafSummary(leaf.huangHei, leaf.yi, leaf.ji, '这天', leaf.tiers, notYi, o);
  // 第九轮 S4（z8-B1）：诸事不宜、月忌那天按各件事合看仍吉的大事（签约……），页面宜栏列了，分享同一份（common.tsx yiList）
  const bigAdd = leaf.ji.includes('诸事不宜') || laoJi(leaf.ji) ? bigOkLabels(leaf.tiers).filter((l) => !leaf.yi.includes(l)) : [];
  const shown = (x: string) => !shy(x, leaf);
  const yiAll = [...goodYi(leaf.yi, leaf.tiers), ...bigAdd].filter((x) => !tsOff.includes(x) && !(chigou && XI_SHI.has(x))), top = yiTop(yiAll).filter(shown).map(showLabel);
  // 节日、节气当天写上名字（第四轮 E-34：冬至当天分享图没写冬至）
  const westName = more.west ?? westOf(leaf.date), jie = [leaf.festival === '龙头' ? '龙抬头' : leaf.festival, westName, more.hol, leaf.jieqi].filter(Boolean).join(' · ');
  const marks = leaf.ji.filter((x) => !LEAF_EVENT.has(x) && x !== '诸事不宜');
  // 第十轮复测 p27-3：前面已说「大事都不宜」的，「另忌」不再列搬家、签约这些大事
  const allBad = marks.length > 0 || leaf.ji.includes('诸事不宜');
  const jiAll = [...(allBad ? [] : smallMissing(leaf.ji, leaf.tiers)) /* 理发这种书上没单列、页面忌栏头一个就是的，发出去也写（盲审七 y48f-2） */, ...jiShown(leaf)].filter((x) => LEAF_EVENT.has(x) && !(allBad && BIG_LABELS.has(x))), jiEv = jiAll.filter(shown).map(showLabel);
  // 第二次回归 A-07、新发现 3、4（分享同一口径）：黑道日「今天宜……」只举按这件事合看也吉的；宜栏空又有小事不宜的，不说「宜平常干活、出门、买卖」，照总评说
  const goodRaw = yiTop(goodYi(leaf.yi, leaf.tiers).filter((x) => !notYi.includes(x)));
  const good = goodRaw.map(showLabel);
  // 第七轮 k9：页面总评是「不算吉日，但宜……」的，分享照页面这一句（不另写「今天宜……」）；黑道日的「今天宜」只替「不太吉利」那一种（D-0022 第 34 点）
  // 第八轮二 today#2（D8-1／F22）：冲到主事人那天（「今天冲Kelly，没有特别宜Kelly办的事」）和页面同一句，不改成「今天宜满月酒、百日宴」
  const black = !PLAIN_DAY.test(s.text) && !(more.me && s.text.includes(`没有特别宜${more.me}办的事`)) && leaf.huangHei === '黑道' && !leaf.ji.includes('诸事不宜') && !laoJi(leaf.ji) && (good.length > 0 || (!leaf.yi.length && !smallOff(leaf.tiers, o).length));
  // fix16 A13、A14：节日页面第一句（春节「出远门最好改天」、冬至「做冬、拜祖先」）分享文字、分享图也带上，和页面同一句
  const fl = festSay(leaf);
  // 开头和今日页首句是同一句（talk.ts，不带他自己那四格），原因照旧接在后面
  const west = fl ? '' : westSay(westName, leaf.date);
  const lead = fl || west || more.me ? '' : more.say ?? '';
  const out: TodayShare = {
    date: day,
    week,
    lunar: `农历${leaf.lunarLabel} · ${leaf.ganzhi}日${jie ? ` · ${jie}` : ''}`,
    // 分享里没有「下面」的时辰表；「不太吉利」的大字没人愿意发，说成能做什么（第四轮 E-31）
    // D-0022 第 34 点（H-39）：黑道日的今日图用「今天宜……」开头
    // 第七轮 J4（k4）：节日先说了节俗的，「吉利的一天」后面不再接「宜认亲结拜、学手艺」，和今日页同一句（common.tsx 节日缩写）
    summary: lead + (lead ? (t: string) => t.replace(/^这天(适合[^；]*；)?/, '').replace(!lead.includes('：') /* 开头说的是宜哪几件，不是那件小事 */ ? /^(吉利的一天，)?宜[^；。]*[；。]/ : /$^/, '') /* 「宜请客、装修。宜宴客开席、室内装修等；」不说两遍 */ : (t: string) => t)(festNoTravelDup(fl, !black && s.good && festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) && s.text.startsWith('总的来说：吉利的一天') ? s.text.replace(/^总的来说：/, '').replace(/，宜[^；。]*/, '') : !black && festLead([leaf.festival ?? '', leaf.jieqi ?? ''], leaf.ji) && /，只宜/.test(s.text) ? s.text.replace(/^总的来说：/, '').replace(/，只宜[^；。]*/, '') : black ? blackDay(exampleOf(goodRaw).map(showLabel), leaf.ji.includes('出行远行'), goodRaw.length > exampleOf(goodRaw).length) : s.text.replace(/^总的来说：/, '').replace('挑下面的好时辰', '挑好时辰').replace('；日子不太吉利，大事最好另挑日子。', '；大事最好另挑日子。') /* 小事那句前面说过了，不说两遍（N13f-2） */)),
    good: s.good && !black,
    yi: top.slice(0, 6),
    all: top,
    more: top.length > 6 || top.length < yiAll.length, // 收着没列的（安葬、打官司）也算，写「等」
    ji: jiEv.slice(0, 4),
    jiMore: jiEv.length > 4 || jiEv.length < jiAll.length,
    big: ((xs) => (xs ? `${xs.split('、').slice(0, 3).join('、')}等大事` : undefined))(/^(.+?)等大事/.exec(jiLead(leaf.tiers))?.[1]),
    // 第六轮 E-03：「月破（破日）」不再套括号
    // 2026-12-17：诸事不宜而没有别的名目（七夕那种）原来空着，忌栏只剩一两件事，像是大事都能办
    jiNote: marks.length ? `逢${marks.map((x) => x.replace(/（.*?）$/, '').replace('月破', '破日')).join('、')}` : leaf.ji.includes('诸事不宜') ? jiLead(leaf.tiers) /* 第十轮 p31-7：和页面忌栏同一句 */ : '',
    okBig: bigMost(leaf.tiers).includes('多半'), // 和页面忌栏同一句（r18-30-5）
    jiesu: more.jiesu?.replace(/[。；，\s]+$/, '').replace(/^[^：。]{1,4}：/, '') ?? '', // 日期一行已写节日名，不再「节俗：冬至：」
    jieTime: more.jiaojie?.split('：')[0] ?? '',
    // 宜里有搬家、开业这类的，写明上面的钟点只管平常办事（p30-N3）
    hours: ((h) => (h && /时（/.test(h) && top.some((x) => /^(搬家|婚嫁|开业)/.test(x)) ? `${h}；${HOURS_OTHER.replace('，点那件事看', '，另看')}` : h))(todayHoursLine(hours)),
    // fix16 A18（x18）：页面冲煞栏写的是这天天克地冲的那几个生年（乙丑、癸丑都是正冲），分享同一份，不只写冲的那一个干支
    chongsha: leaf.chong ? `冲${leaf.chong}（${zhengOf(leaf.ganzhi).join('、') || leaf.chongGanzhi}正冲），煞${leaf.sha}` : '',
    // 胎神只留占方一句，句末带句号（第四轮 E-31、E-32：「家里没有孕妇不用管」多余又少句号）
    taishen: taishen ? `${taishenPlain(taishen, '这天')}（家有孕妇留意）。` : '',
    // 第九轮 S4（k6-T1）：「这天冲我（属兔）：我办的大事这天不太合适」→「这天冲我（属兔），我的大事另挑」
    mine: [more.chong?.replace(/：我办的大事(?:这天不太合适|另挑日子)/g, '，我的大事另挑'), mine ? mineNote(more.noHouse, more.single) : ''].filter(Boolean).join('；'),
    // 第九轮 S4（x19-B1）：出远门的讲究单独一行；归忌、往亡的名字不写
    far: more.wg && leaf.yi.includes('出行远行') ? (more.wg.includes('归忌') ? '这天出门可以，回家、回程的另挑一天' /* 第八轮 D9（x16）：同图宜栏有出行，不读成别出门 */ : '老说法这天不利远行，能改就改') : '',
    tip: dayTip(leaf),
    ...(west ? { west: westName } : {}),
    fang: fang ? `${fang.replace(/，贵神.*$/, '').replace(/[。；，\s]+$/, '')}。` : '',
  };
  // 圣诞、情人节发出去的，头一句说节日，不说冲我、不列冷门的宜（38d-2）；后面照旧接这天怎样，和除夕、春节同一个写法
  if (west) Object.assign(out, { yi: commonYi(out.yi), more: out.more || commonYi(out.yi).length < out.yi.length, mine: '' });
  // 第十轮 p33-11：没点名看病的，分享里不接「真有病照常看医生」（冬至祝福后面接这句扫兴）；点了名的照留
  if (!/看病|求医/.test(out.summary)) out.summary = out.summary.replace(/；真有病照常看医生/g, '');
  const first = fl || west;
  return first ? { ...out, summary: `${more.two || first}${out.summary.startsWith(first) ? out.summary.slice(first.length) : out.summary}` } : out;
}
/**
 * 黑道日的分享总评（D-0022 第 34 点，H-39：「不太吉利」的图不会发）：先说宜什么。宜栏有事说那几件，没有就说平常的事；
 * 大事另挑那一句放后面。逢诸事不宜、月忌的另有说法（leafSummary），不走这里。
 */
/** more：yi 只是举例（第七轮 J10：和今日页总评同一个举例次序 exampleOf，常见的事先举），后面还有。 */
export function blackDay(yi: string[], far = false, more?: boolean): string {
  const big = `${far ? '出远门和' : ''}大事最好另挑日子。`;
  return yi.length ? `这天宜${yi.slice(0, 3).join('、')}${more ?? yi.length > 3 ? '等' : ''}；别的大事最好另挑日子。` : `这天宜平常干活、${far ? '' : '出门、'}买卖；${big}`;
}
/** 忌栏头一句：还有能办的大事就说「多半」，文字、图、页面一样（L03-7）。 */
export const bigNo = (t: { okBig?: boolean }) => `大事${t.okBig ? '多半' : '都'}不宜`;
/** 「忌」那一栏里大事怎么写：图、字同一句。 */
export const jiBig = (t: Partial<Pick<TodayShare, 'okBig' | 'yi' | 'big'>>) => t.big ?? (t.yi && calmDay({ yi: t.yi }) ? '大事另挑日子' : bigNo(t));
/**
 * 忌一栏的话（第六轮 E-03：诸事不宜那天先说大结论，书上单列的事放后面，免得长辈以为只忌祈福）：
 * 「大事都不宜（逢月破）；另忌祈福还愿」；没有神煞名的照列事项。
 */
export const jiBody = (t: Pick<TodayShare, 'ji' | 'jiMore' | 'jiNote'> & Partial<Pick<TodayShare, 'okBig' | 'yi' | 'big'>>) => {
  // 平常日子图上写「大事另挑日子」，复制的字也写这一句，不一个说「另挑」一个说「都不宜」
  const big = jiBig(t);
  const ev = `${t.ji.join('、')}${t.jiMore ? '等' : ''}`;
  // 第九轮 S4（v6-T2）：只逢「诸事不宜」的，直说诸事不宜，不再「大事都不宜（诸事不宜）；另忌祈福还愿」
  return t.jiNote === '诸事不宜' ? '诸事不宜' : t.jiNote ? `${/不宜$/.test(t.jiNote) ? t.jiNote : `${big}（${t.jiNote}）`}${ev ? `；另忌${ev}` : ''}` : ev;
};
export function todayShareText(leaf: Parameters<typeof todayShare>[0], hours?: ZiliaoHour[], taishen?: string, mine = false, fang?: string, more: TodayMore = {}): string {
  const t = todayShare(leaf, hours, taishen, mine, fang, more);
  return follow([
    `${t.date}（${t.week}） ${t.lunar.split(' · ').join('，')}`,
    t.jieTime,
    t.summary,
    `宜：${yiBody(t)}`,
    jiBody(t) ? `忌：${jiBody(t)}` : '',
    t.mine ? `注：${t.mine}。` : '', // 第十轮回归 g1（n1）：里面常带「冲我（属狗）」，外面不再套括号；和分享图「注」一行同
    t.far ? `出远门：${t.far}。` : '',
    t.hours ?? '',
    t.chongsha,
    t.fang ? `方位：${t.fang}` : '',
    t.taishen ? `胎神：${t.taishen}` : '',
    t.jiesu ? `节俗：${t.jiesu}` : '',
    `（问卦•黄历；${t.hours ? `${whoseClock(leaf.date, '')}；` : ''}传统民俗参考）`, // 第四轮 O-10；fix16 B2-07 写明哪里的钟点
    more.url ?? BRAND_URL,
  ].filter(Boolean).map((l) => sayLite(l).replace(/，但不是最重的正冲，当天留意就行/g, '：不是正冲，当天留意即可') /* 第九轮 S4（x7-T3）：和今日页同一句 */).join('\n'));
}
