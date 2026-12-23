import type { TodayShare } from './todayShare';
import { evenDay, plainTip, type DayTip } from './dayTip';
import type { PackedHours } from './goodHours';
import { homeSay, homeTip, homeYi, shopDay, type Home } from './homeSay';
/** 每天一句的格式（server/digest.ts 出，小组件、提醒、日历订阅用）。d 日期、w 星期、l 农历、n 节日或节气、t 短题、s 一句话、h 好时辰、c 冲的干支、g 日干支、b 建除那个字；j 吉利的一天、e 节俗那句、p 当天能做的小事，t、s 由它们写出来；v 开车跑长途要避开的钟点（03-B）；own 这句说的是家里的事。yi 是大些的事，空的就用 p。h、v 由 z、jn 算（goodHours.ts），off 是冲主事的人的时辰（services/digest.ts 按我家写上）。 */
export interface DigestDay extends PackedHours { off?: string[]; d: string; w: string; l: string; n?: string; t: string; s: string; yi: string[]; ji: string[]; h?: string; c: string; g: string; b?: string; j?: true; e?: string; v?: string; own?: true; p: DayTip }

export const isJiDay = (t: Pick<TodayShare, 'summary'>) => /吉利的一天/.test(t.summary);
/**
 * 一句只举两三件，只举如今真会办的；都是作厕、筑墙这类的日子，说当天能做的小事（完整的宜忌在今日页）。
 * 扫墓、祭祀、洗头不举（D-0042 第三条：清早头一句是上坟，晦气；清明有节俗那句，自家忌日有 homeSay.ts）。
 * 看病也不举：清早的通知、小组件头一句是看病，触霉头（N08-6）。
 * 买房（随手看的人第一眼不是自己的事，L01-3）、满月酒（判定和宴客同一条，举一件就够）也不举，宜栏照列。
 */
const COMMON = /^(搬家|嫁娶|结婚|订婚|开业|签约|装修|室内装修|破土|动土|宴客|安床|入学|考试|上任|出行|收账|理发|借出|打扫|买车|求职)/;
export const commonYi = (xs: string[]) => xs.filter((x) => COMMON.test(x));
/** 忌里只举挪得动的大事：不叫人看病、考试、洗澡改天（L03-1、L02-6）。 */
const BIG_JI = /^(搬家|嫁娶|结婚|订婚|开业|签约|买房|装修|室内装修|破土|动土|安床|上任|出行|买车)/;
export const commonJi = (xs: string[]) => xs.filter((x) => BIG_JI.test(x));
/** 宜的头两件逢单日对调，连着两天宜一样的事，字也不一样（第十一轮 r01、r38）。 */
const turn = (yi: string[], d: string) => (evenDay(d) || yi.length < 2 ? yi : [yi[1], yi[0], ...yi.slice(2)]);
/** 短题：小组件大字、今日页「明天」一行、日历订阅同一句。吉日说宜什么；没有大事可办的写一件小事，不写「不吉」（D-0038 第五节）。 */
const titleIn = ({ yi, j, p }: Pick<DigestDay, 'yi' | 'j' | 'p'>) => (!yi.length ? p.t
  // 只宜一件的，逢单日后面带上小事（两天都「宜理发」也不同句）
  : yi.length === 1 && !evenDay(p.d) && p.k !== yi[0] ? `宜${yi[0]}，${p.t}`
    : `${j ? '吉日，' : ''}宜${turn(yi, p.d).slice(0, 2).join('、')}`);
export const titleOf = (t: Pick<TodayShare, 'summary' | 'yi' | 'tip'>, festival?: string) => { const yi = commonYi(t.yi).slice(0, 3); return (!yi.length && t.yi.length && festival) || titleIn({ yi, j: isJiDay(t) || undefined, p: t.tip }); };
/** 正文：先说能做什么，后说大事另挑。不报下个吉利的日子（L05-9：两周说了七次）。 */
export function bodyOf(x: Omit<DigestDay, 't' | 's'>): string {
  const say = x.yi.length
    ? `${x.j ? '吉利的一天，' : ''}宜${turn(x.yi, x.d).join('、')}${x.ji.length ? `；${x.ji.join('、')}另挑日子` : ''}。${x.yi.length === 1 ? `${x.p.s}。` : ''}`
    : `${x.p.s}。${x.ji.length ? '大事另挑日子。' : ''}`;
  return `${x.e ?? ''}${say}`;
}
/**
 * 填了「我家」的，把每天一句里按我家不算吉的事去掉（第十轮复测 p16-N1：今日页、选日子按我家是「平」，提醒、小组件不能还写宜搬家）；小事按我家是凶的，换成平常事。
 * tier：这天这件事（显示名）按我家合看的等级；没取到的给 undefined，照原样。
 * home：家里的情况（homeSay.ts）——忌日、定好的日子先说，怀孕、没满月、要开店、刚办完的换一件。
 */
export function mineDays(days: DigestDay[], tier: (d: string, l: string) => string | undefined, home?: Home): DigestDay[] {
  return days.map((x) => {
    // 每天那条、小组件：怀着的不拿出门说事（L05-G）
    const yi = homeYi(home, x.d, x.yi.filter((l) => /吉/.test(tier(x.d, l) ?? '吉') && !(home?.preg?.(x.d) && /出行/.test(l))));
    const p = homeTip(home, x.d, x.b ?? '', x.p.k && /凶/.test(tier(x.d, x.p.k) ?? '') ? plainTip(x.d, x.b ?? '') : x.p);
    const say = homeSay(home, x.d);
    if (say) return { ...x, yi, p, j: yi.length ? x.j : undefined, t: say.t, s: `${say.s}。`, own: true };
    // 开店的隔天说一件店里的事，和今日页首句同一件（todayLead.ts，L06-C）
    if (shopDay(home, x.d)) return { ...x, yi, p, j: yi.length ? x.j : undefined, t: p.t, s: `${p.s}。${yi.length ? `也宜${yi.slice(0, 2).join('、')}。` : ''}` };
    if (yi.length === x.yi.length && p === x.p) return x;
    // 坐月子的不接「大事另挑」：本来就不办
    const y = { ...x, yi, p, j: yi.length ? x.j : undefined, ...(home?.yue?.(x.d) ? { ji: [] } : {}) };
    return { ...y, t: yi.length === x.yi.length && x.t !== titleIn(x) ? x.t : titleIn(y), s: bodyOf(y) };
  });
}
