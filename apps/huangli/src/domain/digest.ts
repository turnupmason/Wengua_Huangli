import type { TodayShare } from './todayShare';
import { evenDay, plainTip, type DayTip } from './dayTip';
/** 每天一句的格式（server/digest.ts 出，小组件、提醒、日历订阅用）。d 日期、w 星期、l 农历、n 节日或节气、t 短题、s 一句话、h 好时辰、c 冲的干支、g 日干支；j 吉利的一天、e 节俗那句、p 当天能做的小事，t、s 由它们写出来。 */
export interface DigestDay { d: string; w: string; l: string; n?: string; t: string; s: string; yi: string[]; ji: string[]; h?: string; c: string; g: string; j?: true; e?: string; p: DayTip }

export const isJiDay = (t: Pick<TodayShare, 'summary'>) => /吉利的一天/.test(t.summary);
/** 一句只举两三件，只举如今真会办的；都是作厕、筑墙这类的日子，说当天能做的小事（完整的宜忌在今日页）。洗头沐浴太小，放最后。 */
const COMMON = /^(搬家|嫁娶|结婚|订婚|开业|签约|买房|装修|室内装修|破土|动土|祭祀|宴客|祈福|安床|入学|考试|上任|出行|收账|扫墓|理发|看病|求医|借出|打扫|买车|满月|求职|求子)/;
export const commonYi = (xs: string[]) => [...xs.filter((x) => COMMON.test(x)), ...xs.filter((x) => /^洗头/.test(x))];
/** 宜的头两件逢单日对调，连着两天宜一样的事，字也不一样（第十一轮 r01、r38）。 */
const turn = (yi: string[], d: string) => (evenDay(d) || yi.length < 2 ? yi : [yi[1], yi[0], ...yi.slice(2)]);
/** 短题：小组件大字、今日页「明天」一行、日历订阅同一句。吉日说宜什么；没有大事可办的写一件小事，不写「不吉」（D-0038 第五节）。 */
const titleIn = ({ yi, j, p }: Pick<DigestDay, 'yi' | 'j' | 'p'>) => (!yi.length ? p.t
  // 只宜一件的，逢单日后面带上小事（两天都「宜理发」也不同句）
  : yi.length === 1 && !evenDay(p.d) && p.k !== yi[0] ? `宜${yi[0]}，${p.t}`
    : `${j ? '吉日，' : ''}宜${turn(yi, p.d).slice(0, 2).join('、')}`);
export const titleOf = (t: Pick<TodayShare, 'summary' | 'yi' | 'tip'>, festival?: string) => { const yi = commonYi(t.yi).slice(0, 3); return (!yi.length && t.yi.length && festival) || titleIn({ yi, j: isJiDay(t) || undefined, p: t.tip }); };
/** 正文：先说能做什么，后说大事另挑、下个吉利的日子。next：后面第一个吉利的日子。 */
export function bodyOf(x: Omit<DigestDay, 't' | 's'>, next?: Pick<DigestDay, 'd' | 'w' | 'yi'>): string {
  const say = x.yi.length
    ? `${x.j ? '吉利的一天，' : ''}宜${turn(x.yi, x.d).join('、')}${x.ji.length ? `；${x.ji.join('、')}另挑日子` : ''}。${x.yi.length === 1 ? `${x.p.s}。` : ''}`
    : `${x.p.s}。${[x.ji.length ? '大事另挑' : '', next ? `下个吉利的日子是${Number(next.d.slice(5, 7))}月${Number(next.d.slice(8))}日（${next.w}），宜${next.yi.slice(0, 2).join('、')}` : ''].filter(Boolean).map((v, i, a) => v + (i < a.length - 1 ? '，' : '。')).join('')}`;
  return `${x.e ?? ''}${say}`;
}
/**
 * 填了「我家」的，把每天一句里按我家不算吉的事去掉（第十轮复测 p16-N1：今日页、选日子按我家是「平」，提醒、小组件不能还写宜搬家）；小事按我家是凶的，换成钟点、属相那句。
 * tier：这天这件事（显示名）按我家合看的等级；没取到的给 undefined，照原样。
 */
export function mineDays(days: DigestDay[], tier: (d: string, l: string) => string | undefined): DigestDay[] {
  const out = days.map((x) => {
    const yi = x.yi.filter((l) => /吉/.test(tier(x.d, l) ?? '吉'));
    const p = x.p.k && /凶/.test(tier(x.d, x.p.k) ?? '') ? plainTip(x.d, x.c, x.h) : x.p;
    if (yi.length === x.yi.length && p === x.p) return x;
    const y = { ...x, yi, p, j: yi.length ? x.j : undefined };
    return { ...y, t: yi.length === x.yi.length && x.t !== titleIn(x) ? x.t : titleIn(y) };
  });
  return out.map((x, i) => ({ ...x, s: bodyOf(x, out.slice(i + 1).find((y) => y.j)) }));
}
