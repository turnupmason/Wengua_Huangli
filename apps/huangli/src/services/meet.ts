/**
 * 约人挑哪天：首页「往后几天」、「这一周」、搜「约会」都从这里取。
 * 存了 TA 的说约 TA，和「今天和 TA」同一天（N17-6）；没存的照自己那格「和人」。
 */
import { atHome, duoDays } from '../domain/duo';
import { occurrences, plus, zuoqiAhead } from '../domain/familyDays';
import { openDays, type ForMe } from '../domain/forMe';
import { awayDays, LITTLE } from '../domain/homeSay';
import { isSecret } from '../domain/secret';
import { readFamily } from './family';
import { answerOf } from './homeLine';
import { comingDates } from './picked';
import { forMeDays } from './forMe';
import { loadStore, meBirth, type Jia } from './jia';
import { closeTa, readTa } from './ta';

/** 出门在外的那几天（连去、回两天）不劝约人（r25d-1）。 */
/** 订婚、婚礼、领证这天本来就和 TA 在一起；别人（闺蜜、妈妈）不算。 */
const PAIR = /对象|男友|女友|男朋友|女朋友|宝贝|亲爱|新郎|新娘|老公|老婆|爱人|未婚|丈夫|妻子/;
/** 不用再问「是你对象吗」：叫法看得出、存的时候就是对象、「我家」里的另一半（N25g-3、N17g-11）。 */
export function isMate(name: string): boolean {
  const t = readTa(), s = loadStore(), j: Jia = s.sets[s.cur] ?? {};
  return PAIR.test(name) || (t?.name === name && (!!t.mate || (!j.single && t.birth !== meBirth(j) && [j.birth, j.nvBirth].includes(t.birth))));
}
/** 自己那天定好的大事（签约、搬家、面试、手术、订婚……），办完的不算；理发、约饭是小事，出门另算。 */
const ownBig = (d: string) => comingDates('').find((x) => x.date === d && !!x.event && !LITTLE.has(x.event) && x.event !== 'chuxing' && !answerOf(x));
/** 自己有大事、又不是和 TA 一起的那天，先忙的是什么（N17g-2）；不想让人看见的不写名字；婚事、丧事、没有的给空。 */
export const ownOn = (d: string): string => { const b = ownBig(d); return !b || b.sang || bigDay(d) || /^(dinghun|jiaqu)$/.test(b.event!) ? '' : isSecret(b.name, b.event) ? '你记下的那件事' : b.name; };
/** 忌日、做七、安葬那天：上香的上香、回去的回去，不劝约人。 */
export const sangOn = (d: string): boolean => comingDates('').some((x) => x.sang && x.date === d) || readFamily().some((x) => x.kind === 'ji' && [...zuoqiAhead(x, d), ...occurrences(x, d)].some((o) => o.date === d));
export const outOn = (d: string): boolean => { const own = comingDates(''), b = ownBig(d); if ((b && !bigDay(d)) || sangOn(d)) return true; /* 自己有大事那天不劝约人（N25f-4、N17g-2） */ return own.some((x) => x.event === 'chuxing' && x.date === d) || awayDays(own).some(([a, b]) => d >= a && d <= b); };
/** 两人自己记的在一起、结婚、领证；写着谁的（「爸妈结婚周年」）不算。 */
const ours = () => readFamily().filter((x) => (x.kind === 'other' ? /^(我们)?(在一起|恋爱)/.test(x.name) : (x.kind === 'wed' || x.kind === 'cert') && !x.name));
/** 和 TA 哪天在一起的（记过、TA 就是对象的才有）；没有给空。 */
export const together = (name: string): string => (isMate(name) && ours().find((x) => x.kind === 'other')?.from) || '';
/** 这天是在一起满 100 天、在一起或结婚的周年，给叫法；不是给空。 */
export const bigDay = (d: string): string => comingDates('').find((x) => x.date === d && /在一起|周年|纪念/.test(x.name))?.name
  ?? ((b) => (b && /^(dinghun|jiaqu)$/.test(b.event!) && isMate(closeTa()?.name ?? '') ? b.name : undefined))(ownBig(d))
  ?? ours().flatMap((x) => occurrences(x, d)).find((o) => o.date === d && o.n)?.title ?? '';
/** 那天从哪天算起，写在发给 TA 的图上（N17g-14）；说不上来的给空。 */
export const bigSince = (d: string): string => (/在一起满 100 天/.test(bigDay(d)) ? plus(d, -99) : ours().find((x) => occurrences(x, d)[0]?.date === d)?.from ?? '');
/** me：本人从今天起 8 天的四格。days 里有今天的，今天就合适；best 两人都顺的那几天，没存 TA 的没有。 */
export async function meetOf(all: ForMe[]): Promise<{ name: string; days: string[]; best: string[] }> {
  const ta = closeTa(), me = all.filter((x) => !outOn(x.date) && !(ta && bigDay(x.date)) /* 纪念日本来就在一起，和「今天和 TA」一样不列 */);
  if (!ta || !me.length) return { name: '约人', days: openDays(me, 'ren'), best: [] };
  const b = (await forMeDays(ta.birth, all[0].date, all.length, {}) /* TA 不套我家的生肖、坐向 */).filter((x) => me.some((m) => m.date === x.date)); // 中间去掉了几天，两边要对着同一天
  const xs = duoDays(me, b, atHome(ta.name) /* 出门缓一缓的那天，不叫和老公出门（N23g-2） */);
  return { name: atHome(ta.name) ? `和${ta.name}出门` : `约${ta.name}`, days: xs.map((x) => x.d), best: xs.filter((x) => x.best).map((x) => x.d) };
}
