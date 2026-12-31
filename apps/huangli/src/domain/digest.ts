import type { TodayShare } from './todayShare';
import { memoEve } from './after';
import { evenDay, plainTip, type DayTip } from './dayTip';
import type { GoDay, PackedHours } from './goodHours';
import { folkLow, homeSay, homeTip, homeYi, notMyZao, shopDay, type Home } from './homeSay';
/** 每天一句的格式（server/digest.ts 出，小组件、提醒、日历订阅用）。d 日期、w 星期、l 农历、n 节日或节气、t 短题、s 一句话、h 好时辰、c 冲的干支、g 日干支、ym 年月干支、b 建除那个字；j 吉利的一天、e 节俗那句、p 当天能做的小事，t、s 由它们写出来；v 开车跑长途要避开的钟点（03-B）；own 这句说的是家里的事。yi 是大些的事，空的就用 p。h、v 由 z、jn 算（goodHours.ts），off 是冲主事的人的时辰（services/digest.ts 按我家写上）；cut 理发的好钟点只有清早的，「只有 7–9 点能用」（N36-A）。 */
export interface DigestDay extends PackedHours { /** 按我家看，几点走各落在哪一类（services/digest.ts mineHours） */ go?: GoDay; /** 月忌、杨公忌、诸事不宜：宜栏有事也照说大事 */ bad?: true; /** 大事里这天还能办的（签约），bigLeft 用 */ ok?: string[]; /** 大事多半不宜，有一两件还能办 */ md?: true; /** 吉日，可开业、签约这类大事有不宜的（ji 只留他查过的，这个不筛） */ sm?: true; /** 忌里没有大事时，首页忌栏头两件：小组件不写「无特别所忌」（r27e-1） */ no?: string[]; /** 搬家那天只有几点能用（r33c-3） */ mv?: string; /** 宜栏没写、合看是吉的那天：理发也提一句（N36-G：前几天说「理发最近 9日」，到了 9 日只叫看书） */ k?: true; cut?: string; off?: string[]; d: string; w: string; l: string; n?: string; /** 没有节日的日子写时令：二九第 4 天 */ u?: string; t: string; s: string; yi: string[]; ji: string[]; h?: string; c: string; g: string; ym?: string; b?: string; j?: true; e?: string; v?: string; own?: true | 'sang'; p: DayTip }

export const isJiDay = (t: Pick<TodayShare, 'summary'>) => /吉利的一天/.test(t.summary);
/**
 * 每天那句、标题、小组件里举的宜，只有这几样，叫法也只有这一种：平常人自己会挑日子办的（D-0044，第十四轮 N13-4：首页说「宴客开席、借出钱款」，提醒说「请客吃饭、装修」）。
 * 不举的宜栏照列：借钱给人的不劝；考试、上任、看病的日子不是自己挑的；上坟、祭祀清早不提（D-0042 第三条）；安床跟着婚礼、生孩子走；买房挑的是签约那天，动土是施工的事，头一回来的年轻人第一眼看到「今天宜买房」当场想关（L01-3）。常办的在前。
 */
const NICE: [RegExp, string][] = [[/^理发/, '理发'], [/^宴客/, '请客吃饭'], [/^出行/, '出远门'], [/^收账/, '收账'], [/^买车/, '买车'], [/^签约/, '签约'], [/^搬家/, '搬家'], [/^订婚/, '订婚'], [/^(结婚|嫁娶|婚嫁)/, '结婚'], [/^入学/, '报名上课'], [/^(室内)?装修/, '装修'], [/^开业/, '开业']];
export const nice = (xs: string[]) => NICE.filter(([re]) => xs.some((x) => re.test(x))).map(([, n]) => n);
/** 宜栏里的这几样，按 NICE 的次序。 */
export const commonYi = (xs: string[]) => NICE.flatMap(([re]) => xs.filter((x) => re.test(x)));
/** 忌里只举挪得动的大事：不叫人看病、考试、洗澡改天（L03-1、L02-6）。 */
const BIG_JI = /^(搬家|嫁娶|结婚|订婚|开业|签约|买房|装修|室内装修|破土|动土|安床|上任|出行|买车)/;
export const commonJi = (xs: string[]) => xs.filter((x) => BIG_JI.test(x));
/** 宜的头两件逢单日对调，连着两天宜一样的事，字也不一样（第十一轮 r01、r38）。 */
const turn = (yi: string[], d: string) => (evenDay(d) || yi.length < 2 ? yi : [yi[1], yi[0], ...yi.slice(2)]);
/** 短题：小组件大字、今日页「明天」一行、日历订阅同一句。吉日说宜什么；没有大事可办的写一件小事，不写「不吉」（D-0038 第五节）。 */
export const titleIn = ({ yi, j, p }: Pick<DigestDay, 'yi' | 'j' | 'p'>) => (!yi.length ? p.t
  // 只宜一件的，逢单日后面带上小事（两天都「宜理发」也不同句）
  : yi.length === 1 && !evenDay(p.d) && p.k !== yi[0] ? `宜${nice(yi)[0]}，${p.t}`
    : `${j ? '吉日，' : ''}宜${turn(nice(yi), p.d).slice(0, 2).join('、')}`);
/** 正文：先说能做什么，后说大事另挑。不报下个吉利的日子（L05-9：两周说了七次）。 */
export function bodyOf(x: Omit<DigestDay, 't' | 's'>): string {
  const say = x.yi.length
    ? `${x.j ? '吉利的一天，' : ''}宜${turn(nice(x.yi).slice(0, 3), x.d).join('、')}${x.ji.length ? `；${x.ji.join('、')}另挑日子` : ''}。${x.yi.length === 1 ? `${x.p.k && x.yi.includes(x.p.k) ? '' : `也${x.p.t}：`}${x.p.s}。` /* 后半句不重复前半句了，单放着看不懂，带上前半句（N36h-7） */ : ''}`
    : `${x.p.s}。${x.ok?.length ? '' : '大事另挑日子。'}`;
  return `${x.e ?? ''}${say}`;
}
/** 家里有白事的头一年，元旦只说放假（D-0047 第 155 条）；每天那句、首页那行同一处换。 */
export const festQuiet = (fest: string): string => fest.replace('跟家人朋友说声新年好', '放假歇一歇');
/** 大事里拿来举的四件：有吉的，就说「签约还能办」。 */
export const BIG4 = ['搬家入宅', '签约交易', '开业开张', '订婚定亲'];
/**
 * 这天的大事说到什么范围，只在这里定（N32-20：锁屏说「订婚、安床不赶明天，别的不受影响」，点开是「大事另挑日子」，忌的有四十二件）。
 * 首页第一句（todayLead.ts bigLine）、每晚每早那条、订阅日历（remind.ts bigSay）都问它。
 * 不给：有平常人会办的宜，不提大事；空的：大事另挑日子；有名字的：多半不宜，这几件还能办。
 */
export const bigLeft = (x: Pick<DigestDay, 'yi' | 'ok'> & { bad?: boolean }): string[] | undefined => (!x.bad && x.yi.length ? undefined : x.ok ?? []);
const plusOne = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
/** 每天那句都按当天写（「今天是入职的日子」「明天签约」），前一晚说、翻到别的日子看的，换成那天的叫法。 */
export const onDay = (s: string, day: string) => (day === '今天' ? s : (day === '明天' ? memoEve : String)(s.replace(/去年今天|今天|明天|今晚/g, (x) => (x === '今晚' ? (day === '明天' ? '明晚' /* 明天那句里的「今晚」是明天晚上：说后天钓鱼，东西明晚放车上（39i-2） */ : x) : x === '去年今天' ? '去年这天' /* 「去年明天在做什么」 */ : x === '今天' ? day : day === '明天' ? '后天' : '第二天'))));
/**
 * 填了「我家」的，把每天一句里按我家不算吉的事去掉（第十轮复测 p16-N1：今日页、选日子按我家是「平」，提醒、小组件不能还写宜搬家）；小事按我家是凶的，换成平常事。
 * tier：这天这件事（显示名）按我家合看的等级；没取到的给 undefined，照原样。
 * home：家里的情况（homeSay.ts）——忌日、定好的日子先说，怀孕、没满月、要开店、刚办完的换一件。
 */
export function mineDays(days: DigestDay[], tier: (d: string, l: string) => string | undefined, home?: Home): DigestDay[] {
  return days.map((x000) => {
    // 理发按我家算（通用的是平、按他算是吉的也提：首页写「理发可以」，锁屏只叫看本书，N36-G）；刚剪过或定了别天的、家里有事的，都不提
    const hair = tier(x000.d, '理发剃头') ?? tier(x000.d, '理发') ?? (x000.k ? '吉' : ''), k = (/吉/.test(hair) && !/^(清明|中元)/.test(x000.e ?? '') /* 上坟的日子不提理发（同 leafDay） */ && !x000.yi.some((v) => /^理发/.test(v)) && !home?.done?.('理发', x000.d) && !home?.sad?.(x000.d)) || undefined;
    const x00 = k === x000.k ? x000 : { ...x000, k };
    // 大事里哪几件还能办，也按我家、照家里的情况（签过的不再提）
    const can = nice(homeYi(home, x00.d, BIG4.filter((b) => /吉/.test(tier(x00.d, b) ?? (x00.ok?.includes(nice([b])[0]) ? '吉' : ''))))), ok = can.length ? can : undefined, all = x00.md || x00.ji[0] === '大事';
    // 点了名叫人另挑的，按我家得真是凶（A1），也得是他查过的（r03h-3）；有一两件大事还能办的，小组件的忌也写「多数大事」（r27-C7）
    const ji = all ? (ok ? [] : ['大事']) : x00.ji.filter((l) => home?.asks?.(l) && /凶/.test(tier(x00.d, l) ?? '凶'));
    const x0 = ji.join() === x00.ji.join() && `${ok}` === `${x00.ok}` ? x00 : ((v) => ({ ...v, s: bodyOf(v) }))({ ...x00, ji, ok, md: all && ok ? true as const : undefined });
    const x1 = x0.e && home?.year?.(x0.d) ? ((e) => (e === x0.e ? x0 : ((v) => ({ ...v, s: bodyOf(v) }))({ ...x0, e })))(festQuiet(x0.e)) : x0;
    const x = x0.e && (notMyZao(home, x0.l) || folkLow(home, x0.l)) ? ((v) => ({ ...v, s: bodyOf(v) }))({ ...x0, e: undefined }) : x1;
    // 每天那条、小组件：怀着的不拿出门说事（L05-G）
    const yi = homeYi(home, x.d, x.yi.filter((l) => /吉/.test(tier(x.d, l) ?? '吉') && !(home?.preg?.(x.d) && /出行/.test(l))));
    const p = homeTip(home, x.d, x.b ?? '', x.p.k && /凶/.test(tier(x.d, x.p.k) ?? '') ? plainTip(x.d, x.b ?? '') : x.p);
    const say = homeSay(home, x.d, '今天');
    if (say) return { ...x, yi, p, j: yi.length ? x.j : undefined, t: say.t, s: /？$/.test(say.s) ? say.s : `${say.s}。`, own: home!.days.some((v) => v.sang && (v.date === x.d || v.date === plusOne(x.d))) ? 'sang' : true };
    // 开店的隔天说一件店里的事，和今日页首句同一件（todayLead.ts，L06-C）
    if (shopDay(home, x.d)) return { ...x, yi, p, j: yi.length ? x.j : undefined, t: yi.length ? titleIn({ yi, j: x.j, p }) : p.t /* 「这一周」那行也写宜什么（r18d-1） */, s: `${p.s}。${yi.length ? `也宜${nice(yi).slice(0, 2).join('、')}。` : ''}` };
    if (yi.length === x.yi.length && p === x.p) return x;
    // 坐月子的不接「大事另挑」：本来就不办
    const y = { ...x, yi, p, j: yi.length ? x.j : undefined, ...(home?.yue?.(x.d) ? { ji: [] } : {}) };
    return { ...y, t: yi.length === x.yi.length && x.t !== titleIn(x) ? x.t : titleIn(y), s: home?.yue?.(x.d) ? `${x.e ?? ''}${p.s}。` : bodyOf(y) };
  });
}
