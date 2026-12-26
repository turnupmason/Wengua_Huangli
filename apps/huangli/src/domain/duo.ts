/**
 * 今天和 TA（D-0043 第七节）：两人各自「今天对你」里和人、出门两件的词合成一句，不另造说法，不打分，不说谁克谁。
 */
import { dayNo } from './dayTip';
import { weekday, type ForMe, type Kind } from './forMe';
import { yearEnd } from './nearBest';

const wday = (d: string) => `周${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;
const word = (f: ForMe, k: Kind) => f.items.find((x) => x.kind === k)!.word;
/** 只记着的那位，只说这天见面那一格，和「今天对你」、约人那句同一个词（r35d-1：旁的格缓一缓也说成不顺，和取消勾以后的话相反）。 */
export const aloneSay = (f: ForMe, name: string, day: string): string => `${day}${name}那边${({ 顺: '挺顺', 缓一缓: '不算特别顺' } as Record<string, string>)[word(f, 'ren')] ?? '平平常常'}`;
const slow = (f: ForMe) => word(f, 'ren') === '缓一缓';
/** 两人出门都不缓的那天，才说出门、去哪吃（N23g-2：四格写「出门缓一缓」，底下叫和老公出门）。 */
const canGo = (me: ForMe, ta: ForMe) => word(me, 'men') !== '缓一缓' && word(ta, 'men') !== '缓一缓';
const FEST = new Set(['02-14', '05-20', '12-24', '12-25', '12-31', '01-01']);
/** 住一起的那位：不说「约」「见」，说一起做什么（N23f-4）。 */
export const atHome = (name: string) => /^(我)?(家)?(老公|老婆|爱人|媳妇|丈夫|妻子|太太|孩子他?[爸妈]|孩儿他?[爸妈]|娃他?[爸妈])/.test(name.trim());
/** 除夕到初三各回各家的多：不约出来，首页和提醒同一句（N11g-10）。 */
const nianSay = (name: string) => `过年这几天，给${name}拜个年`;
function homeSay(me: ForMe, ta: ForMe, name: string, day: string): string {
  const say = (xs: string[]) => xs[dayNo(me.date) % xs.length];
  if (slow(me) || slow(ta)) return say([`${day}和${name}照常过，要紧话隔天商量`, `${day}各忙各的也好，家里的大事先放一放`, `${day}说话软一点，花钱的事隔天再商量`, `${day}不翻旧账，家务分着做`, `${day}让${name}清静一会儿，你也歇歇`]);
  if (!canGo(me, ta)) return say(word(me, 'ren') !== '顺' && word(ta, 'ren') !== '顺' ? [`${day}和${name}照平常过`, `${day}和${name}在家做顿饭，吃口热的`, `${day}和${name}照常，一起把家里理一理`, `${day}和${name}照平常过，晚上一起追个剧`] : [`${day}和${name}有商有量，要紧的事可以谈`, `${day}和${name}在家吃顿好的，正合适`, `${day}和${name}商量家里的事，说得拢`, `${day}和${name}在家看部片子，合适`, `${day}和${name}一起做两个菜，正合适`]);
  if (word(me, 'ren') !== '顺' && word(ta, 'ren') !== '顺') return say([`${day}和${name}照平常过`, `${day}和${name}一起买个菜，做顿饭`, `${day}饭后和${name}下楼走走`, `${day}和${name}照常，一起把家里理一理`, `${day}和${name}照平常过，晚上一起追个剧`]);
  return say([`${day}和${name}有商有量，要紧的事可以谈`, `${day}和${name}做顿好的，正合适`, `${day}和${name}出门转转，合适`, `${day}和${name}商量家里的事，说得拢`, `${day}和${name}去吃顿好的，合适`, `${day}和${name}一起看场电影，合适`]);
}
/** ta：怎么叫 TA。me：自己写「你」。day：今天、明天。 */
export function duoSay(me: ForMe, ta: ForMe, name: string, day = '今天'): string {
  if (atHome(name)) return homeSay(me, ta, name, day);
  if (yearEnd('', me.date)) return nianSay(name);
  const a = word(me, 'ren'), b = word(ta, 'ren');
  // 九句轮着说，一个月里不重样（N09-5、r01e-2）
  const say = (xs: string[]) => xs[dayNo(me.date) % xs.length];
  // 过节不叫人别约（r22-C：圣诞那天写「先不约小雨」）
  if ((slow(me) || slow(ta)) && FEST.has(me.date.slice(5))) return `${day}过节，见面照常。话说软一点，别翻旧账`;
  if (slow(me) && slow(ta)) return say([`${day}都慢半拍，各忙各的，要紧话隔天说`, `${day}都宜歇着，发个消息就好`, `${day}先不约，想聊的先记着`, `${day}见面不急，往后挪一挪`, `${day}话少一点，早点各自休息`, `${day}各自清静一天，改天再聊`, `${day}见面容易累，歇一歇`, `${day}有话慢慢说，不急着定`, `${day}不约也好，想见的过两天`]);
  // 只说日子，不替 TA 说心里怎么想（N31-5）
  if (slow(ta)) return say([`${day}对${name}不算顺，发个消息就好，要紧话隔天说`, `${day}不急着约${name}，问候一句就够了`, `${day}先不约${name}，回得慢别催`, `${day}和${name}少说两句，约好了的照去`, `${day}不拉${name}出门，送份点心就好`, `${day}让${name}歇歇，发个表情就好`, `${day}约${name}的事，改成下回`, `${day}找${name}，先问一声有没有空`, `${day}和${name}聊几句就好，别聊太晚`]);
  if (slow(me)) return say([`你${day}先歇歇，${name}约你也不用赶，要紧话隔天说`, `${day}见面缓一缓，跟${name}说一声改天也行`, `${day}先顾好自己，${name}那边回个消息就好`, `${day}先歇一歇，提前跟${name}说一声`, `${day}不见面也行，和${name}通个电话就好`, `${day}在家歇歇，${name}那边晚点回也行`, `你${day}不用赶着见${name}，改天一样`, `${day}先忙完自己的，再找${name}`, `${day}和${name}线上聊聊就好`]);
  const go = word(me, 'men'), to = word(ta, 'men');
  const where = go === '缓一缓' ? '，就近见' /* 下面出门那格也是缓一缓才说（r04-32-3） */ : go === '顺' && to === '顺' ? '，走远点也行' : '';
  if (me.chong || ta.chong) return `${day}照平常来往${where}`; // 冲着哪一位的，不劝约（N31-5）
  // 合适的日子也五句轮着（r04-31-1）
  if (a === '顺' && b === '顺') return `${say([`两人${day}都合适见面`, `${day}和${name}吃顿饭正好`, `想见${name}，${day}就合适`, `${day}约${name}出来坐坐正好`, `${day}和${name}见一面，挺好`, `${day}约${name}看场电影，合适`, `${day}和${name}坐下来聊聊正好`, `${day}和${name}吃点好的，正合适`, `${day}叫上${name}，正合适`])}${where}`;
  if (a === '顺' || b === '顺') return `${say([`${day}合适约${name}见个面`, `${day}可以约${name}喝点东西`, `要约${name}，${day}可以`, `${day}和${name}碰个头，合适`, `${day}找${name}聊聊，可以`, `${day}见见${name}，可以`, `${day}和${name}喝杯东西，合适`, `${day}叫上${name}吃个便饭，可以`, `${day}和${name}散散步，可以`])}${where}`;
  return `${say([`${day}照平常来往`, `${day}和${name}照常，发个消息也好`, `${day}和${name}照平常过`, `${day}和${name}想见就见，不用挑`, `${day}和${name}照常来往`, `${day}和${name}随意，有空就见`, `${day}见不见${name}都行`, `${day}和${name}说说话也好`, `${day}和${name}老样子就好`])}${where}`;
}
/** 约 TA 合适的日子，全列：两人都不缓、至少一人顺；best 两人都顺。只看那一天，哪天打开都一样；首页、这一周、提醒都从这里取（N17-A）。除夕到初三不约；home：住一起的，过年照列；go：说的是一起出门，出门缓一缓的不列（N23g-2）。 */
export const duoDays = (me: ForMe[], ta: ForMe[], home = false, go = home): { d: string; best: boolean }[] => me.flatMap((m, i) => {
  const t = ta[i];
  if (t?.date !== m.date || slow(m) || slow(t) || m.chong || t.chong || (!home && yearEnd('', m.date)) || (go && !canGo(m, t))) return [];
  const n = Number(word(m, 'ren') === '顺') + Number(word(t, 'ren') === '顺');
  return n ? [{ d: m.date, best: n === 2 }] : [];
});
/** 不急着约的那几天：自己要缓（mine），还是 TA 要缓。和 duoSay「先忙完自己的，再找…」「先不约…」同一个判断（05h-3：首页叫先别找，这一周页说哪天都行）。 */
export const duoSlow = (me: ForMe[], ta?: ForMe[]): { d: string; mine: boolean }[] => me.filter((m, i) => !yearEnd('', m.date) && !FEST.has(m.date.slice(5)) && (slow(m) || (ta?.[i]?.date === m.date && slow(ta[i])))).map((m) => ({ d: m.date, mine: slow(m) }));
/** 「往后几天约，明天也行，周五更好」：合适的都列上，晚上再说「明天合适约」就不是另一个答案（漏一天，和「这一周」、提醒就对不上：r01-30-1、r04-30-2）。xs 从明天起；没有给空。 */
export function duoAhead(xs: { d: string; best: boolean }[], day: (d: string) => string, name = ''): string {
  if (atHome(name)) return duoAhead(xs, day).replace('往后几天约', '一起出门、商量事');
  const best = xs.filter((x) => x.best).map((x) => day(x.d)), ok = xs.filter((x) => !x.best).map((x) => day(x.d));
  if (!best.length || !ok.length) { const all = [...best, ...ok]; return !all.length ? '' : all.length === 1 ? `往后几天约，挑${all[0]}` : `往后几天约，${all.length > 5 ? '多半' : all.join('、')}都行`; }
  return `往后几天约，${best.length > 4 ? '多半天天都合适' : `${best.join('、')}${best.length > 1 ? '都' : '最'}好`}，${ok.length > 3 ? '别的也行' : `${ok.join('、')}也行`}`; // 好的在前（r14h）
}
/** 前一晚那条的下半句：标题已经说了合适，这里说做什么，不再说一遍合适（r01f-4）。标题四周一轮、去处另轮着，二十天里不重样。 */
const turn = <T,>(xs: readonly T[], d: string): T => xs[Math.floor(dayNo(d) / 7) % xs.length]; // 一周换一句：隔天重排也还是那一句
const EVE_SAY = ['想约的，今晚说一声', '吃顿饭、喝点东西都行', '一起走走，说说话', '发个消息，约个时间', '好久没去的那家店，去坐坐'];
const isWeekend = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0;
/** 「9–11、13–15 点」里见面用得上的头两段：上午 9 点到晚上 9 点。 */
export const meetHour = (h: string) => [...h.matchAll(/(\d+)–(\d+)/g)].filter((m) => Number(m[1]) >= 9 && Number(m[2]) <= 21).slice(0, 2).map((m) => m[0]).join('、');
/** 住一起的那位，周末那条不带称呼、不说「约」（N23f-4）：题目和那天首页同一句，这里只说今晚先备什么。 */
const EVE_OUT = ['想去哪儿，今晚先说好。', '要订位子、买票的，今晚先订好。', '几点出门，今晚先对一下。', '想买什么、想吃什么，今晚先想好。'];
/** 两人处得顺、出门却都缓一缓的那天：说在家做什么（N23g-2）。 */
const EVE_IN = ['要买的菜，今晚先想好。', '手上的事今晚收一收，那天慢慢来。', '想商量什么，今晚先理一理。', '家里的活今晚做掉一点，那天就松快。'];
const HOME_EASY: ((n: string) => [string, string])[] = [(n) => ['周末在家歇歇也好', `和${n}各忙各的，不赶时间就好。`], () => ['周末随意，照平常过', '家里的活分着做，做完歇一歇。'], (n) => ['这周末不用赶着出门', `和${n}在家追个剧，早点睡。`], (n) => ['周末慢慢过', `要紧话和${n}过两天再商量。`], (n) => ['周末睡个懒觉也好', `早饭晚点吃，和${n}慢慢来。`], (n) => ['这周末在家过就好', `和${n}做点家常的，早点歇。`], (n) => ['周末不用安排太满', `和${n}留半天歇着。`]];
/** 周末约 TA 做什么：一周换一样，十二周一轮。锁屏上只看得到标题，三周一字不差像坏了（05h-9）；一次放六个周末、五周后再放，前后都没有两条一样。 */
const DO = ['走一走', '逛逛街', '看电影', '喝杯东西', '去书店坐坐', '看个展', '吃点甜的', '尝家新店', '吃火锅', '拍几张照', '吃烤肉', '唱唱歌']; // 每三样里末一样要订位子、买票，和下面那句对得上
/** 日历那条标题里说了做什么的，发给 TA 的话照着它说。 */
export const doOf = (title: string): string => DO.find((x) => title.includes(x)) ?? '';
/**
 * 写好发给 TA 的一句（N17）：「周五 17 点到 19 点，出来吃个饭？」。day：哪天；good：那天的好时辰。
 * 上班的日子只挑傍晚、中午，早上、下午约不出来；没有合适的不写几点。
 * act：日历那条已经说了做什么的（doOf）。
 */
const PLANS: [RegExp, string][] = [[/看场电影/, '出去看场电影'], [/看部片子/, '在家看部片子'], [/做顿|两个菜/, '一起在家做顿好的'], [/吃顿|吃点好的/, '出去吃顿好的'], [/喝点东西|喝杯东西/, '出去喝点东西'], [/散散步/, '出去散散步'], [/商量|有商有量/, '一起商量下家里的事'], [/转转/, '出去转转']];
export function askOut(d: string, day: string, good: string[], name: string, act = '', said = ''): string {
  const zhi = [...(isWeekend(d) ? '酉午申未戌巳' : '酉戌午')].find((z) => good.includes(z)), n = '子丑寅卯辰巳午未申酉戌'.indexOf(zhi ?? '子') * 2, out = atHome(name) ? '出去' : '出来';
  // 上面说看电影，复制出去就写看电影（N23h-4：提醒、点进来、复制出去三个主意）；日历那条说了做什么的先照它
  const plan = act ? '' : PLANS.find(([re]) => re.test(said))?.[1];
  // 9 点到 11 点吃大餐说不通：不在饭点的，这段钟点说的是出门（r15i-3）
  if (plan && zhi && plan.startsWith('出去') && !'酉午'.includes(zhi)) return `${day} ${n - 1} 点到 ${n + 1} 点${out === '出去' ? '出门' : out}，${plan.slice(1)}？`;
  if (plan) return `${day}${zhi ? ` ${n - 1} 点到 ${n + 1} 点` : isWeekend(d) ? '' : '晚上'}${zhi ? '，' : '有空吗？'}${plan.replace(/^出[去来]/, out)}？`;
  const go = act && `${act.startsWith('去') ? '' : out}${act}`;
  return zhi ? `${day} ${n - 1} 点到 ${n + 1} 点，${go || `${out}${({ 酉: '吃个饭', 午: '吃个午饭', 戌: '走走' } as Record<string, string>)[zhi] ?? '喝点东西'}`}？` : go ? `${day}有空吗？${go}。` : isWeekend(d) ? `${day}有空吗？${out}坐坐。` : `${day}晚上有空吗？${out}吃个饭。`;
}
/** 每周四晚上说周末哪天见（D-0045，r04）：两天都不算合适也照说。d 是那个周四；date 周末里要去的那天，都不合适的给周六。hours：那天的好时辰。big：那天是在一起满 100 天、周年的叫法（r04f-2：三天前先说「不算特别顺」）。 */
const MARRY = /订婚|婚礼|结婚$|领证/;
/** 周末那条说了哪天见的（合适、可以）；没说的是照常。 */
const FIT = /(合适|可以)$/;
export function duoWeekends(me: ForMe[], ta: ForMe[], name: string, hours: (d: string) => string = () => '', big: (d: string) => string = () => ''): { d: string; date: string; title: string; body: string }[] {
  const at = new Map(me.map((m, i) => [m.date, i])), shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  return me.filter((m) => new Date(`${m.date}T00:00:00Z`).getUTCDay() === 4).flatMap(({ date: d }) => {
    const two = [shift(d, 2), shift(d, 3)], is = two.map((x) => at.get(x));
    if (is.some((i) => i === undefined || ta[i!]?.date !== me[i!].date)) return [];
    const fest = two.find((x) => big(x));
    if (fest) return [{ d, date: fest, title: `${wday(fest)}${big(fest)}`, body: MARRY.test(big(fest)) ? '要带的、要请的人，今晚再对一遍。' : `和${name}好好过，想怎么过，今晚就商量。` }];
    if (two.some((x) => yearEnd('', x))) return atHome(name) ? [] : [{ d, date: two[0], title: nianSay(name), body: '各回各家的，打个视频说说话；离得近的，过了初三再约。' }];
    const fri = at.get(shift(d, 1)), all = [...(fri !== undefined && ta[fri]?.date === me[fri].date ? [fri] : []) /* 周五在外面的没有这一天 */, ...is.map((i) => i!)];
    // 周五更好就把周五排前头，不先说「周五更好」、到了前一晚又变成「周五也行」（N17f-3）
    const home = atHome(name), ok = duoDays(all.map((i) => me[i]), all.map((i) => ta[i]), home, false), a = ok.find((x) => x.best) ?? ok.find((x) => isWeekend(x.d)) ?? ok[0];
    // 三个周四都是这句，一字不差的像坏了（N09f-1）
    if (home) { const i = a && at.get(a.d)!, [title, body] = a ? [homeSay(me[i!], ta[i!], name, wday(a.d)).replace(`和${name}`, '一起').replace('一起一起', '一起') /* 点进来看到的就是这句（N23h-4） */, ((h) => (h && canGo(me[i!], ta[i!]) ? `${h} 点动身正好。` : ''))(meetHour(hours(a.d))) + turn(canGo(me[i!], ta[i!]) ? EVE_OUT : EVE_IN, d)] : turn(HOME_EASY, d)(name); return [{ d, date: a?.d ?? two[0], title, body }]; }
    if (!a) { const n = Math.floor(dayNo(d) / 7); return [{ d, date: two[0], title: [`周末和${name}照常见`, `周末见${name}，随意就好`, `这周末不急着约${name}`, `周末和${name}碰个头也行`, `周末约不约${name}都行`, `这周末和${name}，怎么方便怎么来`][n % 6], body: ['这周末对你们俩不算特别顺，约好了的照去，不赶时间就好。', '约好了的照去，挑个近的地方，早点回。', '没约好的不急，发个消息问候一声也行。', '这两天平平常常，想聊的先记着，下周再说。'][n % 4] }]; }
    const h = meetHour(hours(a.d)), more = ok.filter((x) => x !== a).map((x) => wday(x.d)); // 日历里这条写在那天的格子里，不说「明天」（r04f-1）
    return [{ d, date: a.d, title: `${wday(a.d)}约${name}${turn(DO, d)}，${a.best ? '合适' : '可以' /* 首页同一天写「可以」，这里不说合适（N06g-4） */}`, body: `${h ? `${h} 点都好。` : ''}${more.length ? `${more.join('、')}也行。` : ''}${turn([`定好了，今晚就跟${name}说一声。`, `想去哪儿，今晚先和${name}商量。`, '要订位子、买票的，今晚先订好。'], d)}` }];
  });
}
/**
 * 一周（周一起）最多三回：周日晚上说下周哪几天，周三到周四里挑一天前一晚说「明天合适约小雅」（两人都顺的优先），周四晚上说周末。都不合适的那周不说（N17-5、N17g-13）。
 * d 是响的那天晚上。title 单独看得懂（和别的并成一条时只剩它）。
 */
export function duoNotes(me: ForMe[], ta: ForMe[], name: string, hours: (d: string) => string = () => '', big: (d: string) => string = () => ''): { d: string; /** 说的是哪一天：点开就看那天；说下周哪几天的没有 */ date?: string; title: string; body: string; /** 住一起的：点开看往后 7 天两个人并排 */ home?: true }[] {
  const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  // 住一起的一周只在周四说一回周末，标题不带称呼（N23f-4：十五天里锁屏响七回「约老公」）
  if (atHome(name)) return duoWeekends(me, ta, name, hours, big).map((x) => ({ ...x, home: true as const }));
  const weeks = new Map<string, { d: string; both: boolean; say: string }[]>(), at = new Set(me.map((x) => x.date)), fits = duoDays(me, ta);
  me.forEach((m, i) => {
    const t = ta[i];
    if (!i || t?.date !== m.date || big(m.date) /* 那件事自己会说 */ || !duoDays([m], [t]).length) return; // 头一天的前一晚已经过了；在外面那几天日期是空的，要先跳过再算星期（r35f-1）
    const mon = shift(m.date, -((new Date(`${m.date}T00:00:00Z`).getUTCDay() + 6) % 7));
    if ((isWeekend(m.date) || shift(mon, 4) === m.date) && shift(mon, 3) >= me[0].date && at.has(shift(mon, 6))) return; // 周五、周末的，周四晚上一起说
    weeks.set(mon, [...(weeks.get(mon) ?? []), { d: m.date, both: word(m, 'ren') === word(t, 'ren'), say: duoSay(m, t, name, '明天') }]);
  });
  const ends = duoWeekends(me, ta, name, hours, big);
  // 平常日子里一天都没有、周日合适的，周六晚上再说一声：周四说过一回，隔了两天，不是连着响
  const sat = ends.filter((x) => FIT.test(x.title) && x.date === shift(x.d, 3) && !weeks.has(shift(x.d, -3))).map((x) => ({ d: shift(x.date, -1), date: x.date, title: `明天约${name}，可以`, body: ((h) => (h ? `${h} 点都好。` : '就近见。'))(meetHour(hours(x.date))) }));
  // 周日晚上说下周：有合适的就说，合适的几天都写上，点进来首页列的也是这几天（N17f-1、N17g-13）
  const suns = me.filter((m) => m.date && new Date(`${m.date}T00:00:00Z`).getUTCDay() === 0 && at.has(shift(m.date, 7))).flatMap(({ date: d }) => {
    const wk = fits.filter((x) => x.d > d && x.d <= shift(d, 7)), good = wk.filter((x) => x.best);
    return wk.length ? [{ d, title: wk.length > 1 ? `下周约${name}：${wk.length > 4 ? '多半' : wk.map((x) => wday(x.d)).join('、')}都行` : `下周约${name}，挑${wday(wk[0].d)}`, body: good.length && good.length < wk.length ? `${good.map((x) => wday(x.d)).join('、')}更好。` : turn(['想约的，今晚先问一声。', '想去哪儿，今晚先想好。', '哪天有空，先跟 TA 对一下。'], d) }] : [];
  });
  const mids = [...weeks].flatMap(([mon, xs]) => {
    // 周一、周二的周日晚上刚说过，那周只再挑周三以后的一天，前一晚说
    const [a] = xs.filter((x) => x.d > shift(mon, 1)).sort((x, y) => Number(y.both) - Number(x.both) || (x.d < y.d ? -1 : 1));
    // 明天也行、后面几天有更好的，照首页那句说全（N17-A）
    const better = (x: { d: string; both: boolean }) => { const n = x.both ? undefined : fits.find((y) => y.best && y.d > x.d && dayNo(y.d) - dayNo(x.d) < 7); return n ? `不急的，${weekday(n.d, shift(x.d, -1)) /* 隔到下一周的写「下周五」，和首页同一个叫法（N17g-10） */}更好。` : ''; };
    return (a ? [a] : []).map((x) => ({ d: shift(x.d, -1), date: x.d, title: turn(x.both ? [`明天你和${name}都合适见面`, `明天约${name}正合适`, `明天见${name}，正合适`, `明天和${name}碰个面，正好`] : [`明天合适约${name}见个面`, `明天约${name}，可以`, `明天和${name}见一面，可以`, `明天找${name}坐坐，可以`], x.d), body: `${turn(x.say.endsWith('走远点也行') ? ['走远点也行', '想去远一点的地方，也行'] : x.say.endsWith('就近见') ? ['就近见', '挑个近的地方，早点回', '附近找个地方坐坐就好'] : EVE_SAY, x.d)}。${better(x)}` }));
  });
  // 随便哪七天都不超过三回（35h-3）：周日说下周、周四说周末的先占，再是平常日子前一晚的，周六晚上补的那声最后
  const all: { d: string; date?: string; title: string; body: string }[] = [];
  for (const x of [...ends, ...suns, ...mids, ...sat]) if (![0, 1, 2, 3, 4, 5, 6].some((n) => all.filter((y) => y.d >= shift(x.d, n - 6) && y.d <= shift(x.d, n)).length >= 3)) all.push(x);
  return all.sort((x, y) => (x.d < y.d ? -1 : 1));
}
/** 首页说「明天约小雅合适」、又没另外响一声的那几天，跟在每天那句后面带一句（N17f-2）；带上周几、轮着说，两个月里不重样。 */
export const duoFits = (me: ForMe[], ta: ForMe[], name: string): Record<string, string> => Object.fromEntries((atHome(name) ? [] : duoDays(me, ta)).map(({ d }) => [d, `${wday(d)}${[`约${name}`, `见${name}`, `和${name}吃顿饭`, `找${name}聊聊`, `和${name}走走`, `约${name}喝点东西`, `和${name}逛逛`, `和${name}碰个面`][dayNo(d) % 8]}`]));
