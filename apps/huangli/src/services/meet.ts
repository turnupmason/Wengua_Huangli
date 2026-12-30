/**
 * 约人挑哪天：首页「往后几天」、「这一周」、搜「约会」都从这里取。
 * 存了 TA 的说约 TA，和「今天和 TA」同一天（N17-6）；没存的照自己那格「和人」。
 */
import { inChina } from '../domain/almanacShared';
import { memoOf } from '../domain/after';
import { eveHome, talkAt } from '../domain/callHome';
import { dayNo } from '../domain/dayTip';
import { atHome, duoDays, duoSlow } from '../domain/duo';
import { lunarMd, occurrences, plus, weekOf, zuoqiAhead } from '../domain/familyDays';
import { openDays, type ForMe } from '../domain/forMe';
import { awayDays, LITTLE } from '../domain/homeSay';
import { isSecret } from '../domain/secret';
import { yearEnd } from '../domain/nearBest';
import { elderly, mournYear, readFamily } from './family';
import { readDrive } from './drive';
import { answerOf } from './homeLine';
import { comingDates } from './picked';
import { forMeDays } from './forMe';
import { loadStore, meBirth, type Jia } from './jia';
import { closeTa, readTa, type Ta } from './ta';

/** 订婚、婚礼、领证这天本来就和 TA 在一起；别人（闺蜜、妈妈）不算。 */
const PAIR = /对象|男友|女友|男朋友|女朋友|宝贝|亲爱|新郎|新娘|老公|老婆|爱人|未婚|丈夫|妻子/;
/** 不用再问「是你对象吗」：叫法看得出、存的时候就是对象、「我家」里的另一半（N25g-3、N17g-11）。 */
export function isMate(name: string): boolean {
  const t = readTa(), s = loadStore(), j: Jia = s.sets[s.cur] ?? {};
  return PAIR.test(name) || (t?.name === name && (!!t.mate || (!j.single && t.birth !== meBirth(j) && [j.birth, j.nvBirth].includes(t.birth))));
}
/** 就是去见 TA 的（表白、约会，名字里写着 TA）：不算「另有定好的事」（05h-4）。 */
const ofTa = (name: string) => { const n = closeTa()?.name; return !!n && (/表白|约会|见面|看电影/.test(name) || name.includes(n)); };
/** 自己那天定好的大事（签约、搬家、面试、手术、订婚、朋友婚礼……）、第二天要考试的，办完的不算；理发、约饭、穿耳洞是小事，发工资这类只是记着，出门另算。 */
const ownBig = (d: string) => { const xs = comingDates('').filter((x) => !answerOf(x) && (x.event ? !LITTLE.has(x.event) && x.event !== 'chuaner' && x.event !== 'chuxing' : !x.sang && !memoOf(x) && !ofTa(x.name) && !/在一起|周年|纪念/.test(x.name))); return xs.find((x) => x.date === d) ?? xs.find((x) => x.event === 'kaoshi' && x.date === plus(d, 1)); };
/** 自己有大事、又不是和 TA 一起的那天，先忙的是什么（N17g-2）；不想让人看见的不写名字；婚事、丧事、没有的给空。 */
export const ownOn = (d: string): string => { const b = ownBig(d); return !b || b.sang || bigDay(d) || /^(dinghun|jiaqu)$/.test(b.event ?? '') ? '' : isSecret(b.name, b.event) ? '你记下的那件事' : b.name; };
/** 忌日、做七、安葬那天：上香的上香、回去的回去，不劝约人。 */
export const sangOn = (d: string): boolean => comingDates('').some((x) => x.sang && !x.guest && x.date === d) || readFamily().some((x) => x.kind === 'ji' && [...zuoqiAhead(x, d), ...occurrences(x, d)].some((o) => o.date === d));
/** 不劝约人的那天：自己有大事（N25f-4、N17g-2）、家里有丧事忌日、人在外面（连去、回两天，r25d-1；没记返程的，走的那天起四天，35h-3，天天跑车的不算）。首页、这一周、提醒都问它。 */
export const outOn = (d: string): boolean => {
  const own = comingDates(''), b = ownBig(d), go = own.filter((x) => x.event === 'chuxing');
  return !!(b && !bigDay(d)) || sangOn(d) || go.some((x) => x.date === d) || awayDays(own).some(([a, b]) => d >= a && d <= b)
    || (!readDrive().on && go.some((x) => x.name !== '返程' && d > x.date && d <= plus(x.date, 3) && !go.some((y) => y.date > x.date && y.date <= d)));
};
/** 两人自己记的在一起、结婚、领证；写着谁的（「爸妈结婚周年」）不算。 */
const ours = () => readFamily().filter((x) => (x.kind === 'other' ? /^(我们)?(在一起|恋爱)/.test(x.name) : (x.kind === 'wed' || x.kind === 'cert') && !x.name));
/** 和 TA 哪天在一起的（记过、TA 就是对象的才有）；没有给空。 */
export const together = (name: string): string => (isMate(name) && ours().find((x) => x.kind === 'other')?.from) || '';
/** 这天是在一起满 100 天、在一起或结婚的周年，给叫法；不是给空。 */
export const bigDay = (d: string): string => comingDates('').find((x) => x.date === d && /在一起|周年|纪念/.test(x.name))?.name
  ?? ((b) => (b && /^(dinghun|jiaqu)$/.test(b.event ?? '') && isMate(closeTa()?.name ?? '') ? b.name : undefined))(ownBig(d))
  ?? ours().flatMap((x) => occurrences(x, d)).find((o) => o.date === d && o.n)?.title ?? '';
/** 那天从哪天算起，写在发给 TA 的图上（N17g-14）；说不上来的给空。 */
export const bigSince = (d: string): string => (/在一起满 100 天/.test(bigDay(d)) ? plus(d, -99) : ours().find((x) => occurrences(x, d)[0]?.date === d)?.from ?? '');
/** 人在国外，写的是国内的长辈：约不出来，说打电话（r08h-3：人在伦敦，首页叫他约妈妈出来坐坐）。回到国内的那几天手机时区变回来，照旧说约。 */
export const farElder = (t: Ta): boolean => !inChina() && elderly(t.name) && !atHome(t.name) && !t.near;
/** 会劝约的那位；国内的长辈不算：挑约人的日子、排提醒，都当没存。 */
export const meetTa = (): Ta | null => { const t = closeTa(); return t && farElder(t) ? null : t; };
/** 从 from 起（含当天）头一个周几。 */
export const nextWd = (from: string, wd: number): string => plus(from, ((wd - dayNo(from) - 4) % 7 + 7) % 7);
/** 说好每周几打的，别的日子不提；除夕到初三照说（08i-2）。 */
export const notCallDay = (t: Ta, day: string): boolean => t.wd !== undefined && farElder(t) && nextWd(day, t.wd) !== day && !yearEnd('', day);
/** 人回家住着的那些周几：人就在跟前，不打电话（r08j-2）。去、回那两天也算。 */
export const homeWeeks = (today: string, wd: number): string[] => [...new Set(awayDays(comingDates('').filter((x) => answerOf(x) !== 'moved'), true).flatMap(([a, b]) => { const out: string[] = []; for (let d = nextWd(a, wd); d <= b; d = plus(d, 7)) if (d >= today) out.push(d); return out; }))].sort();
const ASK_HOME = ['问问晚饭吃了什么', '问问最近忙什么，也说说你的', '问问家里天气怎么样', '问问这几天睡得好不好', '问问家里有什么新鲜事', '问问这周吃了什么好的', '问问有什么要你帮着办的'];
/** 给国内那位打电话：say 哪天、两边几点；more 打通了说什么；words 发过去约钟点的一句，写国内的钟点。slow：那天和人缓一缓。after：那天这边已经过了几点，还没到的给 -1。 */
export function callElder(name: string, day: string, when: string, slow: boolean, after = -1): { say: string; more: string; words: string } {
  const now = talkAt(day, after - 0.01) /* 正在约好的那个钟头里也算，不叫人再等一个钟头（r08j-1） */, at = now ?? (after >= 0 ? talkAt(plus(day, 1)) : undefined);
  const next = lunarMd(plus(day, 1)), eve = next.m === 1 && next.d === 1, you = /[爸妈爹娘]/.test(name) ? '你' : '您', ask = ASK_HOME[(dayNo(day) + Math.floor(dayNo(day) / 7)) % ASK_HOME.length] /* 每周同一天打的，也一周换一句（r08j-4） */;
  const on = !!now && Math.floor(now.at) === after, hour = on ? now.say.replace(/^[^，]*/, now.there === '晚上 9 点' ? '现在打还来得及' : '现在打正好') : now?.say;
  return {
    say: eve && eveHome(day) ? `${when}除夕，给${name}打电话：${eveHome(day)}` : now ? `${when}给${name}打电话${yearEnd('', day) ? '' : `，${ask}` /* 天天一字不差，看三天就当没看见（08i-2） */}：${hour}` : at ? `${after >= 21 ? '今天不早了' : '那边已经晚了'}，明天给${name}打：${at.say}` : `${when}给${name}打个电话，说说话`,
    more: yearEnd('', day) ? mournYear(day) ? '问问家里都好不好' : '拜个年，问问年夜饭吃了什么' : [now ? '' : ask, slow && '话说软一点，要紧事隔天再商量'].filter(Boolean).join('。'),
    words: eve ? `除夕给${you}打电话，家里几点开饭？` : `${weekOf(at?.date ?? day)}${at?.there ?? '晚上'}有空吗？给${you}打个电话。`,
  };
}
/** me：本人从今天起 8 天的四格。days 里有今天的，今天就合适；best 两人都顺的那几天，没存 TA 的没有；slow 不劝约的那几天，是自己要缓还是 TA 要缓。 */
export async function meetOf(all: ForMe[]): Promise<{ name: string; days: string[]; best: string[]; slow: { d: string; mine: boolean }[] }> {
  const ta = meetTa(), me = all.filter((x) => !outOn(x.date) && !(ta && bigDay(x.date)) /* 纪念日本来就在一起，和「今天和 TA」一样不列 */);
  if (!ta || !me.length) return { name: '约人', days: openDays(me, 'ren'), best: [], slow: duoSlow(me) };
  const b = (await forMeDays(ta.birth, all[0].date, all.length, {}) /* TA 不套我家的生肖、坐向 */).filter((x) => me.some((m) => m.date === x.date)); // 中间去掉了几天，两边要对着同一天
  const xs = duoDays(me, b, atHome(ta.name) /* 出门缓一缓的那天，不叫和老公出门（N23g-2） */);
  return { name: atHome(ta.name) ? `和${ta.name}出门` : `约${ta.name}`, days: xs.map((x) => x.d), best: xs.filter((x) => x.best).map((x) => x.d), slow: atHome(ta.name) ? [] : duoSlow(me, b) };
}
