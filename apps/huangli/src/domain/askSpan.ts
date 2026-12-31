/**
 * 搜事项时话里带的时间：一句话先切成一截一截（月份、哪天、星期几、尾数、要避开的……），各算各的，再取交集（第十轮盲测：「3月每个周二周四」「雨水到惊蛰中间」「正月里头除了初一初二」）。
 * 只说了一样的，照 spanParts.ts 原来的认法。span 是哪几天，off 是在那几天里还要守的条件；两样都满足才算在他说的时间里。
 */
import { dayGz } from './ganzhi';
import { BORN, dueRef, fromRef, GONE, impliedDates, shiftOf, tidyDates } from './askRole';
import { askWho } from './askWho';
import { pastDay } from './deathDays';
import { carry, halves, settle } from './askTurn';
import { pauses } from './plainTalk';
import { yearDay } from './yearDay';
import { addDays, lunarMD, nextTerm, TERMS } from './searchDays';
import { both, fewDays, FEST, LUNAR, inSpan, NUM, mdShort, n, PART, spanIn, splitParts, tidyQ, UNMET, WD, wd, wkn, wkSay, type Off, type Span } from './spanParts';
export { askHour, bits, inSpan, type Hours, type Off, type Span } from './spanParts';

const C = '[一二三四五六七八九十]', WK = '(?:周|星期|礼拜)', CAL = '(?:(?:农历|阴历|旧历|公历)的?)?';
const LD = `(?:初${C}|廿[一二三四五六七八九]?|三十一?|[一二]?十[一二三四五六七八九]?)`, DN = '(?:\\d{1,2}|[二三]?十?[一二三四五六七八九]|[二三]?十)[日号]';
const MON = `(?:(?:这个?|本|下下个?|下个?)月|闰?(?:\\d{1,2}|正|冬|腊|元|${C}{1,2})月)(?!子|嫂|饼|供|经)`;
const YEAR = '(?:今年|明年|来年|后年|20\\d\\d(?:年|(?!\\d|年)))的?';
const STEP = `(?:(?:之|以)?[前后]的?(?:${NUM})(?:个?(?:天|${WK})|个月))`;
const TAIL = `(?:${STEP}|前后(?!${C}|\\d|两)|左右|附近|，?那几天|，?那(?:一|个)?(?:天|日|${WK}末?)|后面那?(?:一|个)?${WK}|当[天日]|过完|过了|(?:之|以)?前(?!面|台|后|女|男|夫|妻|任|公司|房东|老板|同事)|(?:之|以|过)后(?!面)|后(?!面|备|院|厨|门|妈|爸|事(?!情))|期间|这段时间|开始|起(?![来房新屋楼灵坟灶攒])|往后|里头|里面?|(?:考|结束)完)*`;
const re = (x: string) => new RegExp(x, 'y'), src = (xs: readonly (readonly [RegExp, ...unknown[]])[]) => xs.map(([r]) => r.source).join('|');
/** 只有历法书上才有准日子的几段，和每年不在同一天的西历节 */
const SPECIAL = '三伏天?|伏天|入伏|[头初中末]伏|出伏|梅雨(?:天|季节?)?|黄梅天?|入梅|出梅|数九|[一二三四五六七八九]九(?:天|寒天)|三九四九|感恩节|母亲节|父亲节|黑五|黑色星期五|复活节|万圣节|教师节|植树节|光棍节|护士节|春假|闰月';
type Kind = 'Y' | 'M' | 'D' | 'P' | 'W' | 'O';
/** 前面的先认，同一处取最长的 */
const KINDS: [Kind, RegExp][] = [
  ['D', re(`20\\d\\d[./-]\\d{1,2}[./-]\\d{1,2}[日号]?${TAIL}`)],
  ['D', re(`${CAL}${MON}的?(?:${DN}|${LD}(?![月天个多几])|\\d{1,2}(?=(?:到|至|-|~)\\d{1,2}(?:[日号]|(?![\\d月天个点]))))(?:(?:到|至|-|~)(?:${DN}|${LD}(?![月天个多几]|${C})|\\d{1,2}(?![\\d月天个点])))?${TAIL}`)],
  ['D', re(`(?:1[0-2]|0?[1-9])[./](?:3[01]|[12]\\d|0?[1-9])[日号]?(?:(?:到|至|-|~)(?:1[0-2]|0?[1-9])[./](?:3[01]|[12]\\d|0?[1-9])[日号]?)?(?![\\d.折万元亿米%倍岁块斤克寸]|小时|公里)${TAIL}`)],
  ['D', re(`${DN}(?!线|楼|院|店|门|公寓)(?:(?:到|至|-|~)${DN})?${TAIL}`)],
  ['D', re(`${CAL}(?:大?年|正月|过年)?(?:初${C}|廿[一二三四五六七八九]?)(?!中|次|恋|步|始|三的)(?:(?:到|至|-|~)${LD})?${TAIL}`)],
  ['D', re(`([二三五六七九])月\\1(?![日号月十])${TAIL}`)], ['D', re(`(?:八月十五|七月半|大?年三十)${TAIL}`)],
  ['D', re(`(?:${src(LUNAR)})(?:节|假期|放假)?${TAIL}`)], ['D', re(`(?:${src(FEST)})(?:节|假期|放假|长假)?${TAIL}`)], ['D', re(`(?:${TERMS.join('|')})节?(?:假期|小长假|长假|放假)?${TAIL}`)], ['D', re(`(?:${SPECIAL})${TAIL}`)],
  ['D', re('大后天|今明(?:两天)?|明后(?:两)?天|今[天晚日早]|明[天晚日早]|后天')],
  ['D', re(`(?:下下|下|这|本)个?${WK}(?:末|[一二三四五六日天](?:(?:到|至|-|和|跟|或)?(?:这|本|下)?${WK}?[二三四五六日天](?![月十]))?)(?:(?:之|以)?[前后](?!面))?`)],
  ['P', re(`(?:下下|下|这|本)个?${WK}(?![岁末${WD}]|年(?!终|会|夜|底|前))${TAIL}`)], ['P', re(`第?[一二三四1-4]季度`)], ['P', re(`(?:${src(PART)}|寒假|冬天|冬季|入冬|暑期)${TAIL}`)],
  ['P', re(`(?:过|新|春节)?年[前后](?!年[前后])|节[前后]|过[完了](?:大|这个)?年|年(?:都|就)?过[完了]`)],
  ['P', re(`(?:最近|未来|接下来|往后|这|近)的?(?:半|${NUM})个?(?:天|${WK}|月)(?!${WK})`)], ['P', re(`(?:半|${NUM})个?(?:天|日|周(?![岁年末])|星期|礼拜|月|年)(?:之|以)?(?:内|里|后)`)], ['P', re(`过[几两]天|[这近][几两]天`)],
  ['P', re(`(?:这个?月|本月|月)?月底(?:之|以)?前`)],
  ['M', re(`${CAL}${MON}(?!日)份?(?:的?(?:初(?!${C})|头(?!${C}|一|[痛疼])|中下旬|上中旬|[上中下]旬|中(?![间秋药医考式])|底|末|[上下]半月))?(?:(?:之|以)?[前后](?!面|后|事(?!情)|门)|[之以]内)?(?:里头|里面?|期间)?`)], ['M', re('月[初中底末]|[上中下]旬|[上下]半月')],
  ['O', re('(?:头一?|最后一?|第一)个月')], ['O', re(`(?:第[一二三四五1-5]|头一?|最后一?|倒数第?[一二])个?(?:${WK}[${WD}末]|工作日|上班日|(?:${WK}|周末|天)(?![上去来到给]))|最后[几两三]天|头[几两三]天`)],
  ['W', re(`(?:每个?|每逢|逢|只要|只能|只有)?(?:${WK}[${WD}](?:(?:到|至|-)${WK}?[${WD}])?(?:(?:、|和|跟|或者?|还是|，)*${WK}[${WD}](?!${C}?月))*|${WK}末|双休日?|工作日|上班日|平日)(?!${WK})`)],
  ['Y', re(YEAR)],
];
export interface Piece { k: Kind; i: number; j: number; t: string; /** 两截并成的，照 t 念，不照原话那一段 */ made?: true }
/** 认得、但不是在说日子的 */
const NOT = /圣诞(?:树|老人|帽|贺卡)|[神佛仙帝君爷娘母妃公婆萨祖官师音]的?圣诞(?!节)|三伏贴|一?百天(?=摆|办|宴|酒|请)|天后[宫庙]|妈祖|一?周[年岁]|满月|月子|年会|年货|年夜饭|头一?[回次遍]|第[一二三][次日]|日子|520(?=这[种样]|那[种样]|之类|什么的)|(?:19|20)\d\d年?(?:的?(?:出?生|属))|生日/y;
/** 「坟前」「店后」「前院」「在前头」的前后是地方，不是时候；「出门前」「上床后」「退房前」前头有动作的还是时候。换成一样长的记号，位置不变 */
const PLACE = /(^|[^出进开关上下过入装换安修盖买卖租退收看交拆建验封动搭拜请送迎接住扫立刻迁铺起盘守停移供分选订腾搬暖圆敬])((?:[坟墓碑门店屋神佛灵庙院楼窗床灶案堂台房桥村厂]|门口|牌位))([前后])(?!天|年|月|日)|(^|[^年节期学假班])([前后])(?=院(?!子)|厨|山|[边坡街巷屋排]|门(?![店诊])|台(?!风))|(在)([前后])(?=头)/g;
const placed = (s: string): string => s.replace(PLACE, (_, a?: string, b?: string, c?: string, d?: string, e?: string, f?: string, g?: string) => `${a ?? d ?? f ?? ''}${b ?? ''}${(c ?? e ?? g) === '前' ? '\ue000' : '\ue001'}`);
const unplaced = (s: string): string => s.replace(/\ue000/g, '前').replace(/\ue001/g, '后');
export function scan(s0: string): Piece[] {
  const s = placed(s0);
  const out: Piece[] = [];
  for (let i = 0; i < s.length;) {
    NOT.lastIndex = i;
    const no = NOT.exec(s);
    if (no) { i += no[0].length; continue; }
    let best: Piece | undefined;
    if (!/[一二两三四五六七八九十\d]/.test(s[i - 1] ?? '') || !/[一二两三四五六七八九十\d]/.test(s[i])) for (const [k, r] of KINDS) { r.lastIndex = i; const m = r.exec(s); if (m?.[0] && m[0].length > (best?.t.length ?? 0)) best = { k, i, j: i + m[0].length, t: m[0] }; }
    if (best) { out.push(best); i = best.j; } else i++;
  }
  return out;
}

type Win = { from: string; to: string; /** 「以后」这样后头没有边的 */ open?: true; days?: string[] };
const noon = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const nth = (y: number, m: number, dow: number, k: number) => { const a = noon(y, m, 1); return addDays(a, ((dow - wd(a) + 7) % 7) + (k - 1) * 7); };
const stem = (from: string, c: string, k: number) => { let d = from, left = k; for (;;) { if (dayGz(d).includes(c) && !--left) return d; d = addDays(d, 1); } };
/** 三伏：夏至后第三个庚日入伏，第四个庚日中伏，立秋后头一个庚日末伏；梅雨：芒种后头一个丙日入，小暑后头一个未日出；九九从冬至数起。 */
function special(w: string, y: number): [string, string] | null {
  if (/闰/.test(w)) { let d = `${y}-01-01`, a = ''; for (; d <= `${y + 3}-12-31`; d = addDays(d, 1)) { if (lunarMD(d)?.[2]) a ||= d; else if (a) return [a, addDays(d, -1)]; } return null; }
  const xz = nextTerm(`${y}-06-01`, '夏至'), f1 = stem(xz, '庚', 3), f2 = addDays(f1, 10), f3 = stem(nextTerm(`${y}-08-01`, '立秋'), '庚', 1), mei = [stem(nextTerm(`${y}-06-01`, '芒种'), '丙', 1), stem(nextTerm(`${y}-07-01`, '小暑'), '未', 1)] as const, dz = nextTerm(`${y - 1}-12-15`, '冬至');
  if (/^(?:三伏|伏天)/.test(w)) return [f1, addDays(f3, 9)];
  if (/^(?:入伏|[头初]伏)/.test(w)) return [f1, /入/.test(w) ? f1 : addDays(f2, -1)];
  if (/^中伏/.test(w)) return [f2, addDays(f3, -1)];
  if (/^末伏/.test(w)) return [f3, addDays(f3, 9)];
  if (/^出伏/.test(w)) return [addDays(f3, 10), addDays(f3, 10)];
  if (/^(?:梅雨|黄梅)/.test(w)) return [mei[0], mei[1]];
  if (/^入梅/.test(w)) return [mei[0], mei[0]];
  if (/^出梅/.test(w)) return [mei[1], mei[1]];
  if (/^三九四九/.test(w)) return [addDays(dz, 18), addDays(dz, 35)];
  if (/^数九/.test(w)) return [dz, addDays(dz, 80)];
  if (/九(?:天|寒天)/.test(w)) { const k = n(w[0]); return [addDays(dz, (k - 1) * 9), addDays(dz, k * 9 - 1)]; }
  const day = /感恩/.test(w) ? nth(y, 11, 3, 4) : /黑/.test(w) ? addDays(nth(y, 11, 3, 4), 1) : /母亲/.test(w) ? nth(y, 5, 6, 2) : /父亲/.test(w) ? nth(y, 6, 6, 3) : /万圣/.test(w) ? noon(y, 10, 31) : /教师/.test(w) ? noon(y, 9, 10) : /植树/.test(w) ? noon(y, 3, 12) : /光棍/.test(w) ? noon(y, 11, 11) : /护士/.test(w) ? noon(y, 5, 12) : '';
  return day ? [day, day] : null;
}
const yearOf = (t: string, y0: number) => (/(20\d\d)/.test(t) ? Number(/20\d\d/.exec(t)![0]) : /明年|来年/.test(t) ? y0 + 1 : /后年/.test(t) ? y0 + 2 : y0);
/** 一截算成哪几天。year 是话里另说的年份（「感恩节后入手新车，明年」）。 */
/** 「圣诞节之后」：圣诞刚过，说的就是现在，不是明年那个 */
/** 周日说「这周三」：说的是往后那个 */
const onward = (q: string, today: string): string => { const t = q.replace(new RegExp(`(?:这个?|本)(?=${WK}([${WD}]))`, 'g'), (x, c: string) => (wkn(c) < wd(today) ? '\0' : x)); return (t.includes('\0') ? t.replace(new RegExp(`(^|[^下])下个?(?=${WK}[${WD}])`, 'g'), '$1下下') /* 「这周六还是下周六」：这周的已经过了、算到下周，下周的跟着往后 */ : t).replace(/\0/g, '下'); };
/** 「二月上半月」是初一到十五号，不是整个月 */
const half = (t: string, today: string): Span | null => {
  const h = /的?([上下])半月/.exec(t);
  if (!h) return null;
  const w = t.replace(h[0], ''), s = spanIn(w, today) ?? (/月/.test(w) ? null : spanIn('这个月', today)), up = h[1] === '上';
  if (!s || s.days || /[旬初底末前后日号]/.test(s.say)) return null;
  const lunar = s.from.slice(0, 7) !== s.to.slice(0, 7), mid = lunar ? addDays(s.to, -15) : `${s.to.slice(0, 7)}-15`; // 农历跨两个公历月
  if (up ? mid < s.from : lunar && s.from <= today) return null;
  const from = up || s.from > mid ? s.from : addDays(mid, 1);
  return { from, to: up ? mid : s.to, say: `${s.say}${h[1]}半月` };
};
const spanNow = (t: string, today: string): Span | null => { const hf = half(t, today); if (hf) return hf; const s = spanIn(t, today), late = s && s.from > addDays(today, 200) && (/(?:之|以)后|过[完了]/.test(t) || /[^前年]后$/.test(s.say)) && !/明年|来年|20\d\d/.test(t) ? spanIn(t, addDays(today, -30)) : null; return late && late.from <= today && late.to >= today ? { ...late, from: today } : s; };
function winOf(t0: string, today: string, year = ''): Win | null {
  const y0 = Number(today.slice(0, 4)), t1 = t0.replace(/，/g, '').replace(/后面那?(?=.{1,3}$)/, '后那').replace(/(?:期间|里头|里面?|这段时间)+$/, ''), wkOf = new RegExp(`那(?:一|个)?${WK}末?$`).test(t1), oneDay = /^(?:今年|明年|20\d\d年?)?(?:元旦|春节|过年|五一|劳动节|国庆节?|十一)(?:那(?:一|个)?[天日]|当[天日])$/.test(t1), begin = /(?:开始|起|往后)$/.test(t1), t = t1.replace(/(?:开始|起|往后)$/, '').replace(new RegExp(`(?:那(?:一|个)?(?:天|日|${WK}末?)|当[天日])$`), '').replace(/过后/, '后').replace(/过完前$/, '过完');
  const sp = new RegExp(`^(?:${SPECIAL})`).exec(t);
  // 「下个月初八」「下下个月廿三」：那个月里头农历是这一天的
  const lm = new RegExp(`^((?:这个?|本|下下个?|下个?)月)的?(${LD})$`).exec(t), lw = lm && /^[初廿]/.test(lm[2]) ? spanIn(lm[1], today) : null;
  let w: Win | null = null;
  if (lw) { const k = n(lm![2].replace(/^初/, '').replace(/^廿/, '二十')), d = listOf(lw).find((x) => lunarMD(x)?.[1] === k); if (d && d >= today) return { from: d, to: d }; const z = `${lw.to.slice(0, 8)}${String(k).padStart(2, '0')}`; return z >= lw.from && z <= lw.to ? { from: z, to: z } : null; /* 「本月廿九」：这个月里头没有农历廿九，说的是 29 号 */ }
  if (sp) {
    const tail = t.slice(sp[0].length), first = year ? yearOf(year, y0) : y0;
    for (const y of year ? [first] : [first, first + 1]) {
      const r = special(sp[0], y);
      if (!r) return null;
      if (r[1] < today && !/后|过/.test(tail)) continue;
      const step = new RegExp(`([前后])的?(${NUM})个?(天|${WK}|月)`).exec(tail), k = step ? n(step[2]) * (step[3] === '天' ? 1 : step[3] === '月' ? 30 : 7) : 0;
      w = step ? (step[1] === '前' ? { from: addDays(r[0], -k), to: addDays(r[0], -1) } : { from: addDays(r[1], 1), to: addDays(r[1], k) }) : /前后|左右|附近|那几天/.test(tail) ? { from: addDays(r[0], -4), to: addDays(r[1], 4) } : /前/.test(tail) ? { from: today, to: addDays(r[0], -1) } : /后|过/.test(tail) ? { from: addDays(r[1], 1), to: addDays(r[1], 30), open: true } : { from: r[0], to: r[1] };
      if (w.to >= today) break;
    }
  } else {
    const s = year ? spanIn(year + t, today) : spanNow(t, today);
    if (s) w = { from: s.from, to: begin ? addDays(s.from, 60) : s.to, ...(begin || /(?:后|过完|过了)$/.test(t) && !/前后$|年后$/.test(t) || /过[完了]/.test(t) ? { open: true as const } : {}), ...(s.days ? { days: s.days } : {}) };
  }
  if (w && /[之以]内$|月[底末](?:之|以)?前$/.test(t0)) w = { from: today, to: w.to }; // 「三月以内」：从今天到三月底
  if (w && /清明(?:假期|小长假|长假|放假)/.test(t0)) w = { from: addDays(w.from, -1), to: addDays(w.to, 1) };
  if (w && oneDay) w = { from: w.from, to: w.from }; // 「元旦那天」是头一天，不是三天假
  if (w && wkOf && /末$/.test(t1) && !w.open) return ((a) => (addDays(a, 1) < today ? null : { from: a < today ? today : a, to: addDays(a, 1) }))(addDays(w.from, 5 - wd(w.from)));
  if (w && wkOf) w = w.open ? { from: w.from, to: addDays(w.from, 6) } : { from: addDays(w.from, -wd(w.from)), to: addDays(w.from, 6 - wd(w.from)) };
  if (!w || w.to < today) return null;
  return w.from < today ? { ...w, from: today } : w;
}
const listOf = (w: Win): string[] => w.days ?? Array.from({ length: Math.min(400, Math.round((Date.parse(w.to) - Date.parse(w.from)) / 864e5) + 1) }, (_, i) => addDays(w.from, i));
const pack = (ds: string[]): Win | null => { const xs = [...new Set(ds)].sort(); return !xs.length ? null : { from: xs[0], to: xs[xs.length - 1], ...(xs.length < (Date.parse(xs[xs.length - 1]) - Date.parse(xs[0])) / 864e5 + 1 ? { days: xs } : {}) }; };
const meet = (a: Win, b: Win): Win | null => {
  if (a.days || b.days) { const x = pack(listOf(a).filter((d) => inSpan({ ...b, say: '' }, d))); return x && x.from !== x.to ? { ...x, days: x.days ?? listOf(x) } : x; }
  const from = a.from > b.from ? a.from : b.from, to = a.open && !b.open ? b.to : b.open && !a.open ? a.to : a.to < b.to ? a.to : b.to;
  return from <= to ? { from, to, ...(a.open && b.open ? { open: true as const } : {}) } : null;
};
const TO = /^[^，]{0,8}?，?(?:一?直?到|至|-|~)$/, OR = /^(?:，|、|或者?|还是|和|跟|与|及|要不|\/|呢)*$/, SOLAR = /^(\d{1,2}|[一二三四五六七八九十]{1,2})月/, LUNAR_M = /^(?:农历|阴历|旧历)?的?(正|冬|腊|[一二三四五六七八九十]{1,2})月/;

interface Read { span: Span | null; off: Off | null; /** 去掉时间、去掉要避开的，剩下的话；原来是时间的地方留一个「，」 */ cut: string; rest: string; lost: string }
const DEAD = '(?:呢|行不行|行[吗么嘛]|怎么?样|咋样|如何|可以(?:吗|不|么)|好[吗么]|好不好|成[吗不]|合适[吗不])';
/** 「七月不能结婚是吧？那八月呢」「12号不行，13呢」：前头那个已经否了，问的是后一个；没说全的（几号、下周的、农历的）照前头那个补上。 */
function lastAsk(s0: string): string {
  const s = /[月日号]/.test(s0) ? s0.replace(/([^\d点:：.月])(\d{1,2}|[二三]?十[一二三四五六七八九]?)(?=呢)/, '$1$2号') : s0, ps = scan(s);
  let k = ps.length - 1;
  if (k < 1 || !new RegExp(`^份?[^，？?]{0,5}${DEAD}`).test(s.slice(ps[k].j))) return s0;
  while (k > 0 && OR.test(s.slice(ps[k - 1].j, ps[k].i)) && !/，/.test(s.slice(ps[k - 1].j, ps[k].i))) k--;
  if (!k) return s0;
  const z = ps[k], was = ps[k - 1], mid = s.slice(was.j, z.i), head = s.slice(0, z.i), that = /(?:那么?|换成?|改[成到]?|要是|如果是?)$/.test(mid);
  if (!that && !(/[，？?]|的话$/.test(mid) && /不|没|别|忌|凶|满了/.test(head.replace(/(.)[不没]\1/g, '')))) return s0;
  const yr = ps.slice(0, k).find((p) => p.k === 'Y')?.t ?? new RegExp(`^${YEAR}`).exec(was.t)?.[0] ?? '', more = carry(was.t, z.t), lunar = /农历|阴历|旧历|[正冬腊]月|初|廿/.test(was.t);
  const pre = `${/年/.test(z.t) ? '' : yr}${more || (lunar && new RegExp(`^${C}{1,2}月`).test(z.t) ? '农历' : '')}`;
  return `${ps.slice(0, k).reduceRight((t, p) => t.slice(0, p.i) + t.slice(p.j), head)}${pre}${s.slice(z.i)}`.replace(/^，/, '');
}
/** 一句两头说的并成一个日子：「月初剪胎发，四月」是四月初，「3月底移民，机票买30号还是31号」是 3 月 30、31，「过年去玩，5号还是6号走」挨着过年。 */
function join(ps: Piece[], s: string, today: string): Piece[] {
  if (/还是|或者?|要么/.test(s)) { const k = ps.filter((p) => p.k === 'M'); if (k.length > 1 && /还是|或|要么/.test(s.slice(k[0].j, k[1].i))) return ps; }
  const part = ps.filter((p) => /^(?:月[初中底末]|[上中下]旬|[上下]半月|月底(?:之|以)?前)$/.test(p.t)), full = ps.filter((p) => p.k === 'M' && /月份?$/.test(p.t));
  if (part.length === 1 && full.length === 1) { const [p, f] = [part[0], full[0]], t = f.t.replace(/份$/, '') + p.t.replace(/^月/, ''); ps = [...ps.filter((x) => x !== p && x !== f), { k: 'M' as const, i: p.i, j: p.j, t, made: true as const }].sort((a, b) => a.i - b.i); }
  const bare = (p: Piece) => p.k === 'D' && /^[\d一二三四五六七八九十]+[日号]/.test(p.t), days = ps.filter(bare), at = ps.filter((p) => (p.k === 'M' && !/[前后内]$/.test(p.t)) || (p.k === 'D' && !bare(p)));
  if (!days.length || at.length !== 1) return ps;
  const a = at[0], b0 = ps[ps.indexOf(a) + 1], fest = a.k === 'D' && new RegExp(`^(?:${src([...FEST, ...LUNAR])})(?:节|假期|放假)?$`).test(a.t);
  if ((a.k === 'D' && !fest) || /^(?:这个?|本)月/.test(a.t) || dueRef(s, a.i, a.j) || (b0 && OR.test(s.slice(a.j, b0.i)) && s.slice(a.j, b0.i))) return ps;
  const w = winOf(a.t, today), head = fest ? '' : new RegExp(`^${CAL}${MON}`).exec(a.t)?.[0] ?? '';
  if (!w) return ps;
  const to = days.map((p) => { const ms = fest ? [...new Set([addDays(w.from, -8), addDays(w.to, 8)].map((d) => `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月`))] : [head]; for (const m of ms) { const x = winOf(m + p.t, today); if (x && x.from >= addDays(w.from, fest ? -8 : 0) && x.to <= addDays(w.to, fest ? 8 : 0)) return { ...p, t: (fest ? m.slice(5) : m) + p.t, made: true as const }; } return p; });
  return to.every((p) => p.made) ? ps.filter((p) => p !== a).map((p) => to[days.indexOf(p)] ?? p) : ps;
}
/** 一截时间是哪几天；光说周几、周末的，看往后一个月 */
export const winDays = (t: string, today: string): string[] | null => {
  if (new RegExp(`^(?:每个?|每逢|逢)?${WK}[末${WD}]|^双休日?$`).test(t)) { const at = /末|双/.test(t) ? [5, 6] : [...t.matchAll(new RegExp(`[${WD}]`, 'g'))].map((x) => wkn(x[0])); return Array.from({ length: 400 }, (_, i) => addDays(today, i)).filter((d) => at.includes(wd(d))); }
  const w = winOf(t, today);
  return w && listOf(w);
};
const NAMES = `(?:${src([...FEST, ...LUNAR])}|${SPECIAL})`, AWAY = '(?:避开|避过|躲开|躲过|错开|绕开|除了|除开|不(?:要|想|选|挑|能)(?:在|是|选|挑|赶|撞)?|别(?:在|是|选|挑|赶|撞)?(?:上|到)?)', AWAY_R = '(?:那[天日]|当[天日])?(?:除外|以外|之外|不行(?!吗)|不要|不办|不算|不选|没空|别(?:领|搬|办|结|签|开业|去|选|挑|安排))';
/** 要避开的是哪个节、哪场考试的（「五月结婚，避开母亲节」「情人节除外」）：放假的大节 splitParts 自己拆，这里拆它不认的 */
function named(t: string, today: string): [string, Off | null] {
  const own = /春节|过年|清明|端午|中秋|国庆|五一|劳动|元旦|元宵|七夕|中元|圣诞|除夕/, m = new RegExp(`(?:但是?|不过|就是)?${AWAY}了?(${NAMES})节?(?:那[天日]|当[天日])?(?![前后])|(${NAMES})节?${AWAY_R}`).exec(t), name = m?.[1] ?? m?.[2], w = name && !own.test(name) ? winOf(name, today) : null;
  if (!m || !w) return [t, null];
  return [t.replace(m[0], '，').replace(/，{2,}/g, '，').replace(/^，|，$/g, '') || t, { ok: (d) => d < w.from || d > w.to, say: `避开${name}`, list: `${mdShort(w.from)}${w.to > w.from ? `到${mdShort(w.to)}` : ''}不推` }];
}
/** 「等高考完了再装修，七月」「过完母亲节去签，6月中旬」：那件事只是个参照，说的是它以后的那一段 */
const afterFest = (t: string): string => (scan(t).length < 2 || /[\d日号](?:高考|中考)/.test(t) /* 「6月18高考完」：写明了哪天 */ ? t : t.replace(new RegExp(`(?:等|到)?过[完了](${NAMES})节?(?:之|以)?后?`), '$1后').replace(new RegExp(`(?:等|到)?(${NAMES})节?(?:都|就)?(?:考完|结束|过|完)了?(?:之|以)?后?(?=再|就|去|来|，|[^前\\d一二三四五六七八九十第])`), '$1后'));
/** 「春天搬好还是夏天搬好」「2月14号还是3月初」：两头各算各的，都要答。照平常路子已经都答到了的不动。 */
function either(t: string, today: string, r: Read): Read {
  const m = /^(.{2,}?)[呢吗，]*(?:还是|或者?是?|要么|抑或|要不)(?!想|要|得|不|没|有|会|觉|很|蛮|挺|说|先|去)[，]?(.{2,})$/.exec(t);
  if (!m || !scan(m[1]!).length || !scan(m[2]!).length || scan(t).filter((p) => p.k !== 'Y').length !== 2 || scan(t).some((p) => p.i < m[1]!.length && p.j > m[1]!.length) /* 「下周入职，周一还是周三」是一截 */ || (!r.lost && (r.span?.days?.length ?? 0) > 1)) return r; // 三截以上的（「四月中领证，十五还是十六号」）照平常路子合
  const [a, b] = [m[1]!, m[2]!].map((x) => read1(x, today).span), has = (s: Span, x: Span) => { const d = addDays(x.from, Math.floor((Date.parse(x.to) - Date.parse(x.from)) / 1728e5)); return inSpan(s, d); };
  if (!a || !b || (r.span && !r.lost && has(r.span, a) && has(r.span, b))) return r;
  const w = pack([...listOf(a), ...listOf(b)])!;
  return { ...r, span: { ...w, say: `${a.say}还是${b.say}` }, lost: '' };
}
const withOff = (a: Off | null, b: Off): Off => (!a ? b : { ok: (d) => a.ok(d) && b.ok(d), say: `${a.say}、${b.say}`, list: both(a.list, b.list) });
let memo: { q: string; today: string; r: Read } | undefined;
/** 「查一下下个月」说的是下个月；没有 13 月、去年已经过了的，不悄悄换成别的日子；没写「号」的中文数字写明按公历算（盲审五 w27m-3、10、14、15，w49f-1） */
const BAD = /(?:^|[^\d])((?:1[3-9]|[2-9]\d)月(?:\d{1,2}[号日]?)?)(?!\d)|((?:去年|前年)(?:的?(?:\d{1,2}|正|冬|腊|[一二三四五六七八九十]{1,2})月(?:初[一二三四五六七八九十]|[\d一二三四五六七八九十廿]{1,3}[号日]?)?))|((?:1[89]\d\d|20\d\d)年(?:农历)?(?:\d{1,2}|正|冬|腊|[一二三四五六七八九十]{1,2})月(?:初[一二三四五六七八九十]|[\d一二三四五六七八九十廿]{1,3}[号日]?)?)/;
/** 「初一不要开业」「初一不搬家」「开业每月初一都避」：说的是避开那天，换成「开业不要初一」一种写法；每个月都有的写不写「每月」一样（盲审七 y27f-3、10） */
const ONE = '初[一二三四五六七八九十](?:[、和跟]?十五)?|十五|廿[一二三四五六七八九]?|(?:周|星期|礼拜)[一二三四五六日天末]|\\d{1,2}月\\d{1,2}[日号]|\\d{1,2}[日号]';
const LEAD_NOT = new RegExp(`^(${ONE})(?:那天|都|也)?(?:不要|不想|别|不(?![要想能可是行会好宜用知敢准])(?!合适|适合))([^，。？?\\s]{2,7})$`), TAIL_NOT = new RegExp(`^([^，。\\s]{2,8}?)[，\\s]*(${ONE})(?:都|全|也)?(?:避开?|躲开?|不行|不要|不办)$`);
export const flip = (s: string): string => { const t = s.replace(/每个?月的?(?=初[一二三四五六七八九十]|十五|廿)/g, ''); return /[吗么嘛呢？?]$/.test(t) ? t : t.replace(LEAD_NOT, '$2不要$1').replace(TAIL_NOT, '$1不要$2'); };
export function read(raw: string, today: string): Read {
  const q0 = flip(raw).replace(/一下[，,\s]*(?=下(?:下|个|礼拜|星期|周))/g, '，'), bad = BAD.exec(q0), past = bad?.[3];
  const no = bad && (!past || Number(past.slice(0, 4)) < Number(today.slice(0, 4)) || (Number(past.slice(0, 4)) === Number(today.slice(0, 4)) && !yearDay(past, noonOf(today))?.say.includes('点下面看') && !!yearDay(past, noonOf(today)))) && !BORN.test(q0) && !GONE.test(q0) ? bad[1] ?? bad[2] ?? past! : '';
  if (no) { const r = read0(q0.replace(no, ''), today); return { ...r, lost: r.lost || no }; }
  const r = read0(q0, today), s = r.span;
  return s && s.from === s.to && /^(?:[二三四五六七八九十]|十[一二]|一)月(?:二?十[一二三四五六七八九]?|[一二三四五六七八九])$/.test(s.say) && s.say.replace(/月.*/, '') !== s.say.replace(/.*月/, '') && s.say !== '八月十五' ? { ...r, span: { ...s, say: `${s.say}（按公历）` } } : r;
}
const noonOf = (d: string) => new Date(`${d}T12:00:00`);
function read0(q0: string, today: string): Read {
  if (memo?.q === q0 && memo.today === today) return memo.r;
  // 属相、哪年生的先拿出来（「96年的」不是哪一年办），剩下的再认时间
  const s0 = placed(settle(q0, today)), w = askWho(pauses(s0), today), q1 = w.off ? w.rest : s0, t1 = pauses(q1), [t3, away] = named(tidyDates(afterFest(t1), today), today), t2 = lastAsk(t3), r2 = either(t2, today, read1(t2 === t1 ? q1 : t2, today)), r1 = away ? { ...r2, off: withOff(r2.off, away) } : r2, r0 = !r1.span ? r1 : { ...r1, span: { ...r1.span, say: r1.span.say.replace(/^[个的了呢吧]+|[的呢吧]+$/g, '') || r1.span.say } } /* 念出来的不带半截字 */, r: Read = !w.off ? r0 : { ...r0, off: withOff(r0.off, w.off) };
  if (!r.span) { const two = halves(q0, today); if (two) { r.span = read1(placed(two[0]), today).span; r.lost ||= scan(two[1])[0]?.t ?? ''; } } // 「周六面试，周日结婚」：先照先说的那件
  // 「周四十五号」对不上的：照几号给，说一声周几没对上
  const wk = /(?:周|星期|礼拜)([一二三四五六日天])[，的]?[\d一二三四五六七八九十]+[日号](?!到|至|~|-|、|和|或|还)|(?:^|[^到至~、和或\d一二三四五六七八九十-])[\d一二三四五六七八九十]{1,3}[日号][，是]?(?:周|星期|礼拜)([一二三四五六日天])/.exec(t1), w1 = wk?.[1] ?? wk?.[2];
  if (w1 && !r.lost && r.span?.from === r.span?.to && r.span && wd(r.span.from) !== Math.min(6, '一二三四五六日天'.indexOf(w1))) r.lost = `${/周|星期|礼拜/.exec(wk![0])![0]}${w1}`;
  r.rest = unplaced(r.rest); r.lost = unplaced(r.lost);
  memo = { q: q0, today, r };
  return r;
}
function read1(q1: string, today: string): Read {
  const p1 = pauses(q1), on = onward(p1, today), q0 = on === p1 ? q1 : on;
  if (on === p1) return read2(q0, today);
  const r = read2(on, today); // 周日说「这周四」，照他的话写回「这周四」
  return r.span ? { ...r, span: { ...r.span, say: r.span.say.replace(new RegExp(`(下下?)个?(?=${WK}[${WD}])`, 'g'), (_, x: string) => (x === '下下' ? '下' : '这')) } } : r;
}
function read2(q0: string, today: string): Read {
  const parts = splitParts(q0, today), comma = pauses(q0), s = parts.off ? parts.rest : comma;
  const ps0 = scan(s), blank = (xs: { i: number; j: number }[]) => [...xs].reverse().reduce((t, p) => `${t.slice(0, p.i)}，${t.slice(p.j)}`, s).replace(/(?:等|到|趁|赶在|放在|就在|定在|安排在|之间|之内|中间|的时候|时候)*，(?:之间|中间|之内|的?时候|的?日子里?|的|里|这[几两]?天|都行|都可以|也行|左右)*/g, '，').replace(/，{2,}/g, '，').replace(/^，|，$/g, '');
  const simple = (): Read => {
    if (/(?:^|\D)0+[日号]/.test(s)) return { span: null, off: parts.off, cut: s, rest: parts.rest, lost: '' }; // 「0号」没有这一天，往下算会出错
    const like = /520(?=这[种样]|那[种样]|之类|什么的)|圣诞(?=树|老人|帽|贺卡)/, t = (parts.off ? parts.rest : tidyQ(q0)).replace(like, ''), one = fewDays(t, today) ?? spanNow(t, today);
    const left = one && !one.days && ps0.length > 1 ? ps0.find((p) => /[DMW]/.test(p.k) && !/每/.test(p.t) && !GONE.test(s.slice(p.j)) && !one.say.replace(/，/g, '').includes(p.t.replace(/，|[的份]$/g, ''))) : undefined; // 说了两样、只用上一样的
    const gone = one || parts.off ? undefined : ps0.find((p) => 'DM'.includes(p.k) && /[月号日廿]/.test(p.t) && !(/^\d+/.test(p.t) && parseInt(p.t) > 31) && !/[路街巷道弄栋幢座楼]$/.test(s.slice(0, p.i))); // 说了哪天、可那天已经过了的：也说一声
    return { span: one, off: parts.off, cut: blank(ps0), rest: parts.rest, lost: gone && !GONE.test(s.slice(gone.j)) ? gone.t : left?.t ?? '' };
  };
  const mv0 = shiftOf(s);
  if (!ps0.length && !(mv0 && /提[前早]|往[前后]|推|延|[早晚]/.test(mv0.say))) { const t = impliedDates(s); return t === s ? simple() : { ...read2(t, today), rest: parts.rest, ...(parts.off ? { off: parts.off } : {}) }; }
  // 「今年下半年到明年上半年」：两头各有各的年份
  if (ps0.filter((p) => p.k === 'Y').length > 1) for (let i = ps0.length - 2; i >= 0; i--) if (ps0[i].k === 'Y' && 'MDP'.includes(ps0[i + 1].k) && ps0[i + 1].i - ps0[i].j < 2) ps0.splice(i, 2, { ...ps0[i + 1], i: ps0[i].i, t: ps0[i].t.replace('的', '') + ps0[i + 1].t });

  // 「腊月二十以后不搬」：说的是二十以前
  const ps1 = ps0.filter((p) => !GONE.test(s.slice(p.j)) && !(/满月|百[日天]|抓周/.test(s) && BORN.test(s.slice(p.j))) /* 已经过去的事：不是要问的 */).map((p): Piece => (/(?:前|后)$/.test(p.t) && /^(?:就|都|是)*(?:不(?!行[吗么])(?:[行去办搬做来]|要(?!周|星期|礼拜|\d|[一二三四五六七八九十初])|能|可以|考虑|方便)|没空|没时间)/.test(s.slice(p.j)) ? { ...p, t: p.t.replace(/(?:之|以)?([前后])$/, (_, x) => (x === '前' ? '之后' : '之前')) } : { ...p })), ps = join(ps1, s, today), made = ps.some((p) => p.made), has = (k: Kind) => ps.some((p) => p.k === k), gap = (a: Piece, b: Piece) => s.slice(a.j, b.i);
  if (!ps.length && !mv0) return { span: null, off: parts.off, cut: blank(ps0), rest: parts.rest, lost: '' };
  // 「三月八号妇女节」「6月18高考完」：明写了日子的，挨着的节名只是说明
  for (let i = ps.length - 1; i > 0; i--) { const a = ps[i - 1], b = ps[i]; if (a.k === 'D' && b.k === 'D' && a.j === b.i && /\d|[一二三四五六七八九十]月/.test(a.t) && !/[\d月初廿周星礼天]/.test(b.t)) ps.splice(i - 1, 2, { ...a, j: a.j + b.t.replace(/完$|(?:之|以|过)?[前后]$/, '').length }); }
  // 错开几天的（「二月二排不上，前一天行吗」「本来是1月24，想提前两天」）：从说的那天数过去，就是那一天
  const mv = shiftOf(s), base = ps.filter((p) => p.k === 'D'), on0 = mv && base.length === 1 && !ps0.some((p) => p.k !== 'O' /* 「元宵节第二天」 */ && !(mv.end && /周|星期|礼拜/.test(p.t)) && mv.i < p.j && mv.j > p.i) ? winOf(base[0].t, today) : null;
  if (mv && on0 && (on0.from === on0.to || new RegExp(`^(?:${src([...FEST, ...LUNAR])})节?$`).test(base[0].t))) {
    const w0 = wd(on0.from), sat = mv.end ? addDays(on0.from, mv.from + (mv.from < 0 ? 5 - w0 : (w0 < 5 ? -2 : 5) - w0) + (/[天日]$/.test(mv.say) ? 1 : 0)) : ''; // 「提前一个周末」：正日子前头那个周六、周日
    const a = sat || addDays(on0.from, mv.from), b = sat ? addDays(sat, /末$/.test(mv.say) ? 1 : 0) : addDays(on0.from, mv.to);
    if (b >= today) return { span: { from: a < today ? today : a, to: b, say: `${base[0].t}${/^[前第隔转]/.test(mv.say) ? '的' : ''}${mv.say}` }, off: parts.off, cut: blank([...ps0.filter((p) => mv.i >= p.j || mv.j <= p.i), mv].sort((x, y) => x.i - y.i)), rest: parts.rest, lost: '' };
  }
  // 错开几天、可没说正日子是哪天的：算不出来，照实说
  const adrift = mv && !base.length && /提[前早]|往[前后]|推|延|生日|寿|[早晚]/.test(s.slice(Math.max(0, mv.i - 2), mv.i) + mv.say) && !/^(?:准备|通知|说|讲|[预续]?订|续|预约|打招呼|告诉|多久|也[行可好]|或)/.test(s.slice(mv.j)) && !(/几天/.test(mv.say) && !/[想要打准][算备]?$/.test(s.slice(0, mv.i))) ? `${/(?:生日|寿[宴辰]|大寿|婚期|预产期|满月|百天)$/.exec(s.slice(0, mv.i))?.[0] ?? ''}${mv.say}` : '';
  if (adrift) for (let i = ps.length - 1; i >= 0; i--) if (mv!.i < ps[i].j && mv!.j > ps[i].i) ps.splice(i, 1);
  if (!ps.length) return { span: null, off: parts.off, cut: blank(ps0), rest: parts.rest, lost: adrift };
  // 年份归到挨着的那一截；只说了年份的，就是那一整年
  const ys = ps.filter((p) => p.k === 'Y'), yr = ys[0]?.t.replace('的', '') ?? '', solid = ps.filter((p) => p.k !== 'Y' && p.k !== 'W' && p.k !== 'O');
  const single = ps.length === 1 || (ps.length === 2 && ys.length === 1 && solid.length === 1 && gap(ps[0], ps[1]).length < 2);
  const after = solid.length ? solid[solid.length - 1] : undefined, tailed = after && !/前$/.test(after.t) && /^[^，]{0,6}，?(?:之前|以前|前(?![面台后女男夫妻任天]))(?!的)/.exec(s.slice(after.j).replace(/^[^，前]{3,}前/, (x) => (after.k === 'D' ? x : '，')) /* 「八月中旬孩子上学前剪头」：前说的不是八月 */); // 「3月2号手术，之前想去拜拜」「5月22婚礼前染发」
  const later = after && !tailed && !/前$/.test(after.t) ? /^[^，]{0,6}，(?:之后|以后)(?!的)|^[^，]{1,6}(?:之后|以后)(?=，?(?:哪|几[号时]|什么|啥|想|打算|准备))|^[^，]{0,5}(?:完|结束)了?(?=，)|^(?:号|日)?(?:开始)?放(?:寒|暑)?假?(?=，)/.exec(s.slice(after.j)) : null; // 「3月2号手术，之后哪天能洗头」
  // 说的是另一件定好的事（「新床啥时候铺 婚礼是4月10号」「婴儿床啥时候装 二月底生」）：问的那件赶在它前头
  const since = after && !tailed && !later && !/[前后]$/.test(after.t) && fromRef(s, after.i, after.j) ? after : null;
  const refs = solid.filter((p) => !/[前后]$/.test(p.t) && !(p === after && (tailed || later)) && dueRef(s, p.i, p.j));
  const wide = /前后，?(两三|三四|[几两一二三四五])天/.exec(s) ?? (after?.k === 'D' && !/前后|左右/.test(after.t) ? /，(前后)(?=有|哪|的|几|行|也|都)/.exec(s) : null) /* 「五二零领证人太多，前后有没有别的好日子」 */, eve = !!after && !refs.length && after.k === 'D' && /(?:婚期|婚礼|喜事|正日子|预产期|手术|考试|开业|开庭)(?:日子|那天)?(?:是|在|定在|定了|就是|，)*$/.test(s.slice(0, after.i)) && /什么时候|哪[天日几]|几号|几时/.test(s.slice(0, after.i)); // 「婚床什么时候铺，婚期是5月22」
  const inMon = /^(?:这个?|本|下下个?|下个?)月的?[初廿]|月[之以]内$|^清明.*(?:假|放假)/;
  if (single && !made && !adrift && ps.length === ps0.length && !/[正冬腊]月[底末](?:之|以)?前/.test(s) && !refs.length && !later && !since && !inMon.test(ps[0].t) && !tailed && !eve && !wide && !new RegExp(SPECIAL).test(s) && !new RegExp(`那(?:一|个)?${WK}`).test(s) && !/(?:元旦|春节|过年|五一|劳动节|国庆节?)(?:那(?:一|个)?[天日](?!假)|当[天日])/.test(s) && !(has('W') && /每|逢/.test(ps[0].t))) return simple();

  if (ps.length > 1 && !made && ps.length === ps0.length && !refs.length && !later && !since && ps.every((p) => p.k === 'D') && !tailed && !eve && !wide && (fewDays(s, today)?.days?.length ?? 0) >= ps.length) return simple(); // 「下周四面试还是下周五面试」
  // 月份和后面单说的几号、初几并成一截
  for (let i = 1; i < ps.length; i++) {
    const a = ps[i - 1], b = ps[i];
    if (a.k !== 'M' || b.k !== 'D' || /[初中底末旬前后]/.test(a.t.replace(/^.*月/, '')) || gap(a, b).replace(/[，的里头]/g, '').length > 2) continue;
    if (/^初|^廿/.test(b.t) ? LUNAR_M.test(a.t) : /^\D{0,3}\d{0,2}[日号]/.test(b.t) && !/月/.test(b.t)) { ps.splice(i - 1, 2, { k: 'D', i: a.i, j: b.j, t: a.t.replace(/份|里头?|期间/g, '') + b.t }); i--; }
  }
  const wins: Win[] = [], used: Piece[] = [], ords = ps.filter((p) => p.k === 'O'), body = ps.filter((p) => 'MDP'.includes(p.k));
  let lost = adrift;
  const yFor = (p: Piece) => (yr && !/20\d\d|今年|明年|来年|后年/.test(p.t) ? yr : ''), win = (p: Piece, from = today) => winOf(p.t, from, yFor(p)) ?? (yFor(p) ? winOf(p.t, from) : null);
  for (let i = 0; i < body.length; i++) {
    const a = body[i], b = body[i + 1], g = b ? gap(a, b) : '';
    if (b && TO.test(g) && ps.indexOf(b) === ps.indexOf(a) + 1) { // 从 A 到 B：先定 B，再往回找离它最近的 A；B 没说月份的跟 A 同一个月
      const m = SOLAR.exec(a.t) ?? LUNAR_M.exec(a.t) ?? /^(?:这个?|本|下下个?|下个?)月/.exec(a.t), lun = /农历|阴历|旧历|初|廿|正月|冬月|腊月/.test(a.t), tb = m && /^月[底末]$/.test(b.t) ? m[0] + b.t[1] : lun && /月/.test(b.t) && !/[日号]|历/.test(b.t) ? `农历${b.t}` : !/月|年|节|周|星期|礼拜/.test(b.t) && m && /^[\d一二三四五六七八九十]+[日号]|^初|^廿/.test(b.t) ? m[0] + b.t : b.t, pa = (from: string) => winOf(a.t, from, yFor(a));
      const back = addDays(today, -45), z0 = winOf(tb, today, yFor(b)), near = pa(back), fwd = pa(today), x = z0 && near && near.from <= z0.to && near.from <= today && !/^[这本下]/.test(a.t) ? near : fwd, z = x && (z0 && z0.to >= x.from ? z0 : winOf(tb, x.from > today ? x.from : today));
      const end = z && (b.k === 'D' && !/假|[前后右近]$/.test(b.t) && new RegExp(`^(?:${src([...FEST, ...LUNAR])})`).test(b.t) ? z.from : z.to); // 「到过年」是到初一，不是到初七
      if (x && z && end! >= x.from) { wins.push({ from: x.from < today ? today : x.from, to: end! }); used.push({ ...a, j: b.j, t: s.slice(a.i, b.j) }); i++; continue; }
    }
    // 列了几个日子的，都算；尾巴带着「以后」「前后」的不并
    const run = [a];
    while (body[i + 1] && body[i + 1].k === a.k && (OR.test(gap(run[run.length - 1], body[i + 1])) || (a.k === 'D' && /^[^，]{0,8}，?(?:还是|或者|要么|抑或)[^，]{0,3}$/.test(gap(run[run.length - 1], body[i + 1]))) /* 「2月2号春运第一天走还是2月4号走」 */) && !/[前后完了近右]$/.test(run[run.length - 1].t + body[i + 1].t) && !ps.some((p) => p.k !== 'O' && p.i >= run[run.length - 1].j && p.j <= body[i + 1].i)) run.push(body[++i]);
    if (run.length > 1) {
      let mm = '';
      const ds = run.flatMap((p) => { const m = SOLAR.exec(p.t) ?? LUNAR_M.exec(p.t); if (m) mm = m[0]; const w = winOf(m && !/历/.test(p.t) && /^(?:农历|阴历|旧历)/.test(run[0].t) ? `农历${p.t}` : !m && mm && /^[\d一二三四五六七八九十]+[日号]|^初|^廿/.test(p.t) ? mm + p.t : p.t, today, yFor(p)); return !w ? [] : p.k === 'D' && /^[^\d初廿月周星礼第]+$/.test(p.t) && !/假|天$/.test(p.t) && run.some((x) => /[\d初廿]/.test(x.t)) ? [w.from] /* 「元旦还是1月2号」：元旦说的是那一天 */ : listOf(w); }), w0 = pack(ds), w = w0 && a.k === 'D' && new Set(ds).size > 1 && new Set(ds).size <= run.length ? { ...w0, days: [...new Set(ds)].sort() } /* 点了名的几天，挨着的也逐天答 */ : w0;
      const say = s.slice(run[0].i, run[run.length - 1].j);
      const few = run[0].k === 'D' && !run.some((p) => p.made) && !/月|年|节/.test(say) ? fewDays(say, today) : null; // 「初六或者十六」没说哪个月的，照原来看两个月
      if (few?.days) { wins.push({ from: few.from, to: few.to, days: few.days }); used.push({ ...run[0], j: run[run.length - 1].j, t: run.map((p) => p.t).join('、') }); } else if (w) { wins.push(w); used.push({ ...run[0], j: run[run.length - 1].j, t: run.map((p) => p.t).join('、') }); }
      continue;
    }
    let w = win(a);
    if (!w) { lost ||= a.t; continue; }
    if (a === after && (tailed || eve)) w = { from: today, to: addDays(w.from, -1) };
    if (a === after && later) w = { from: addDays(w.to, 1), to: addDays(w.to, 30), open: true };
    if (a === since) w = { from: w.from, to: addDays(w.to, 45), open: true };
    if (refs.includes(a)) {
      const end = addDays(w.from, -1), near = addDays(w.from, -30); // 婚床在婚礼前一个月里铺
      if (end < today) continue;
      wins.push({ from: /床|被/.test(s) && /婚|喜事/.test(s) && near > today ? near : today, to: end }); used.push({ ...a, t: `${a.t}之前` });
      continue;
    }
    if (a === after && wide) { const k = /两三|三/.test(wide[1]) ? 3 : /几|四|前/.test(wide[1]) ? 4 : n(wide[1]), mid = a.k === 'P' ? w.from : w.to; w = { from: addDays(w.from, -k) < today ? today : addDays(w.from, -k), to: addDays(mid, k) }; }
    wins.push(w); used.push(a);
  }
  if (!wins.length && yr) { const w = spanIn(yr, today); if (w) { wins.push(w); used.push(ys[0]); } }
  // 一截截取交集；凑不到一起的，留说得最细的那一截，另一截写明没按上
  let at: Win | null = null; const said: Piece[] = [];
  // 明写的那天压过季节、节日这类大概的话（「春季班2月22开学」「过年坐高铁 廿八走」）
  const fine = (p: Piece) => (new RegExp(`^(?:明年|今年)?(?:${src(PART)}|寒假|冬天|冬季|过年|春节|过几天|这[几两三四]天)(?:期间|的时候|里)?$`).test(p.t) ? 0 : p.k === 'P' ? 1 : p.k === 'M' ? 2 : 3);
  wins.forEach((w, i) => {
    const m = at ? meet(at, w) ?? ((x) => x && meet(at!, x))(/^(?:这个?月|本月|月)/.test(used[i].t) ? winOf(used[i].t, (at as Win).from) : null) : w; // 「下个月十五号之后，月底之前」：月底是下个月的月底
    if (m) { at = m; said.push(used[i]); return; }
    const was = Math.max(...said.map(fine)), now = fine(used[i]);
    if (now > was) { if (was) lost ||= said[0].t; at = w; said.splice(0, said.length, used[i]); } else if (now) lost ||= used[i].t;
  });
  // 「头一个星期天」「最后一个礼拜」：在说的那一段里数
  for (const o of ords) {
    if (used.some((u) => o.i >= u.i && o.j <= u.j)) continue; // 夹在「A 还是 B」中间的
    if (/天$/.test(o.t) && !body.some((p) => Math.min(Math.abs(o.i - p.j), Math.abs(p.i - o.j)) < 3)) continue; // 「上幼儿园第一天」不是在说那段时间的第一天
    const base: Win | null = at ?? null, w: Win | null = base ?? (/^第|^头/.test(o.t) ? null : winOf('这个月', today));
    if (!w) { lost ||= o.t; continue; }
    const m = new RegExp(`(?:周|星期|礼拜)([${WD}])`).exec(o.t), days = listOf(w), end = /最后|倒数/.test(o.t), mon = /月$/.test(o.t), whole = !m && !/末|天|日$/.test(o.t), k = /倒数第?二|第?二|第?2/.test(o.t) && !/星期二|周二|礼拜二/.test(o.t.slice(1, 3)) ? 2 : /^第([三四五3-5])/.test(o.t) ? n(o.t[1]) : 1;
    let ds: string[];
    if (mon) ds = end ? days.slice(-30) : days.slice(0, 30);
    else if (whole) ds = end ? days.slice(-7) : days.slice((k - 1) * 7, k * 7);
    else if (/天$/.test(o.t) && !m) { const c = /[几三]天/.test(o.t) ? 3 : /两天/.test(o.t) ? 2 : 1; ds = end ? days.slice(-c) : days.slice(k - 1, k - 1 + c); }
    else if (/日$/.test(o.t) && !m) { const hit = days.filter((d) => wd(d) < 5), d = end ? hit[hit.length - k] : hit[k - 1]; ds = d ? [d] : []; }
    else { const i = m ? wkn(m[1]) : 5, hit = days.filter((d) => wd(d) === i), d = end ? hit[hit.length - k] : hit[k - 1]; ds = d ? (m ? [d] : [d, addDays(d, 1)]) : []; }
    const p = pack(ds);
    if (p) { at = p; said.push(o); } else lost ||= o.t;
  }
  // 星期几：有月份、有那一段，或者说了「每」的，是在里头挑；光说「周六」的是往后头一个
  let off = parts.off;
  const ws = ps.filter((p) => p.k === 'W'), one = !!at && (at as Win).from === (at as Win).to;
  if (ws.length && !one) {
    if (!at && !ws.some((p) => /每|逢|日$|双休/.test(p.t))) return simple();
    const set = new Set<number>();
    for (const p of ws) {
      if (/末|双休/.test(p.t)) set.add(5).add(6);
      if (/工作日|上班日|平日/.test(p.t)) [0, 1, 2, 3, 4].forEach((i) => set.add(i));
      for (const m of p.t.matchAll(new RegExp(`${WK}([${WD}])(?:(?:到|至|-)${WK}?([${WD}]))?`, 'g'))) { const a = wkn(m[1]), b = m[2] ? wkn(m[2]) : a; for (let i = a; i <= b; i++) set.add(i); }
    }
    if (set.size && set.size < 7) { const o: Off = { ok: (d) => set.has(wd(d)), say: `只要${wkSay(set)}`, list: `下面只列${wkSay(set).replace(/^周末$/, '周六、周日')}` }; off = off ? { ok: ((a) => (d: string) => a.ok(d) && o.ok(d))(off), say: `${off.say}、${o.say}`, list: both(off.list, o.list) } : o; }
  }
  const w = at as Win | null;
  if (!w && !off) { const z = simple(); return z.span ? z : { ...z, lost }; }
  // 「过几天再住，这周四行吗」「农历二月搬，二月十几有没有」：说得更细的那截已经在里头的，不跟着念
  const main = said.filter((p) => !said.some((x) => x !== p && ((fine(p) < 1 && x.k === 'D') || (p.k === 'M' && x.k === 'D' && x.t.length > p.t.length && x.t.startsWith(p.t)))));
  const text = main.sort((a, b) => a.i - b.i), joined = !text.some((p) => p.made || p.t.includes('、') || refs.some((x) => x.i === p.i)) && text.every((p, i) => !i || /^[，的里头]*$/.test(s.slice(text[i - 1].j, p.i))) ? s.slice(text[0]?.i ?? 0, text[text.length - 1]?.j ?? 0).replace(/，/g, '') : text.map((p) => p.t).join('、');
  const say = `${yr && !joined.includes(yr) ? yr : ''}${joined}${tailed && !/前$/.test(joined) ? '之前' : ''}${eve ? '之前' : ''}${later ? '之后' : ''}${since ? '起' : ''}${!wide ? '' : wide[1] === '前后' ? '前后' : `前后${wide[1]}天`}`;
  return { span: w && { from: w.from, to: w.to, say, ...(w.days ? { days: w.days } : {}) }, off, cut: blank([...ps0, ...(wide ? [{ i: wide.index, j: wide.index + wide[0].length }] : [])].sort((a, b) => a.i - b.i)), rest: parts.rest, lost };
}
/** 要问的那几天：避开的、当参照的、最晚最早的都算进去了。pick 是他点了名、挑一个的，逐天答；cut 是后面还有。 */
export interface AskDays { days: string[]; say: string; cut?: true; pick?: true }
export function askDays(q: string, today: string, max = 14): AskDays | null {
  const { span, off } = read(q, today), days: string[] = [];
  if (!span && !off) return null;
  let d = span?.from ?? today;
  for (let i = 0; i < 400 && days.length <= max && (!span || d <= span.to); i++, d = addDays(d, 1)) if ((!span || inSpan(span, d)) && (!off || off.ok(d))) days.push(d);
  return !days.length ? null : { days: days.slice(0, max), say: [span?.say, off?.say].filter(Boolean).join('，'), ...(days.length > max ? { cut: true as const } : {}), ...(span?.days && span.days.length < 7 ? { pick: true as const } : {}) };
}
/** 话里说了孩子哪天满月、满百天的（「宝宝1月6号满百天」「满月是1月20号」）：那天，和倒推出来的生日；说的是哪天摆酒的不算。 */
export const kidFull = (q: string, today: string): { day: string; birth: string } | null => {
  const D = '((?:明年)?[\\d一二三四五六七八九十]{1,3}月[\\d一二三四五六七八九十廿初]{1,3}[号日]?|明天|后天|大后天|[这下]?(?:周|星期|礼拜)[一二三四五六日天])', K = '(满月|满?百[天日]|满?(?:一百|100)天)(?![酒宴席])';
  const a = new RegExp(`${D}(?:那天|就|才|正好|刚好|是|宝宝|孩子)*${K}`).exec(q), b = a ? null : new RegExp(`${K}(?:那天|的日子|正好|刚好|是|在)+${D}`).exec(q);
  const s = a || b ? askSpan(a ? a[1] : b![2], today) : null, d = s?.from === s?.to ? s?.from : undefined;
  const birth = d && new Date(Date.parse(d) - (/满月/.test(a ? a[2] : b![1]) ? 29 : 99) * 864e5).toISOString().slice(0, 10);
  if (birth && birth <= today) return { day: d!, birth };
  // 「12月5号生 哪天满月」：从生日数过去
  const g = /满月|满?(?:百|一百|100)[天日]/.exec(q), at = q.search(/(?:出生|剖|顺产?|生)(?:的|了|，|\s|$)/), born = g && at > 0 ? pastDay(q.slice(0, at), today) : '';
  return born ? { day: addDays(born, /满月/.test(g![0]) ? 29 : 99), birth: born } : null;
};
export const askSpan = (q: string, today: string): Span | null => read(q, today).span;
export const splitOff = (q: string, today: string): { rest: string; off: Off | null } => read(q, today);
export const askOff = (q: string, today: string): Off | null => read(q, today).off;
/** 「开学前」「放假前」「退租以前」「等拿到房产证再搬」：哪天开学、哪天拿到，这里不知道。问多久、几天的，前头那半句是问法，不算。 */
const VERB = '束|秧|麦|稻|庄稼|租|学|假|考|国|班(?!车)|房|伙|修|术|试|岗|职|证|款|货|工|冬|冷|热|走|来|到|回|完|好|婚礼|生产|竣工|入住', unsaid = (t: string): string => {
  if (/多久|几天(?!内)|多长时间|要不要等|目前|这之前/.test(t)) return '';
  const NOPE = '(?![面台院厨门备的排座果悔来男女任夫妻几一两后]|同事|老板)';
  const m = /(?:^|，|想|要|得|须|能|在|赶|等|趁)([^，？?。]{1,9}?(?:(?:之|以)[前后]|结束后|过后))(?![的就都住有没用面真也还借欠说答买])/.exec(t) ?? new RegExp(`(?:^|，|想|要|得|须|能|在|赶|等|趁)([^，？?。]{0,7}?(?:${VERB})[前后])${NOPE}`).exec(t) ?? /(?:^|，)等([^，？?。]{1,9}?(?:[了完好]|到了?|出院|毕业|开学|退休|放假|回来|涨价|降价|退房))(?=再|就|才|，)/.exec(t) ?? /(?:^|，|想|要)([^，？?。]{0,6}[发拿领出收办考放交过卖签][了完][^，？?。了]{2,5})(?=再(?!说|来|见))/.exec(t);
  const x = (m?.[1] ?? '').replace(/^.*了(?=[^了]{2,}[前后]$)/, '').replace(/^(?:我们?|想|要|得|必须|能不能|在|赶|趁着?|等|到|把)+/, '');
  return x.length < 3 || /^[下上]了?班(?:之|以)?[前后]$|^饭后$|(?:^|[^手])术[前后]$|^[头二三四五六七]七|[里说家我你他她奶爷爸妈姐哥弟妹](?:之|以)[前后]$|[不没点]|改天|下次|十五|[二三]十|[号日初廿]|[\d一二三四五六七八九十]月/.test(x) ? '' : x;
};
/** 说了、但这里按不上的条件：直说没按，不装作按了。 */
export const askMiss = (q0: string, today: string): string => { const { cut, lost, span } = read(q0, today), t = cut, one = !!span && span.from === span.to; return lost || (/会不?会?下|下不下|有没有/.test(t) ? '' /* 问天气的 */ : (span?.days && /便宜|打折|优惠/.test(t) ? '' /* 报了哪几天便宜的，就在那几天里挑 */ : UNMET.exec(t)?.[0]) || (one ? '' : unsaid(t)) || /(?:避开|避过|躲开|错开|绕开)[^，。\d]{1,6}/.exec(t)?.[0] || ''); };
