/**
 * 一句里有几个日子的，先分清各是什么身份，再去算哪几天（第十二次外人盲测）：
 * 要问的（可以有好几个）、要避开的（spanParts.ts 拆）、当参照的（婚礼是 4 月 10 号、二月底生）、错开几天的（提前两天、前一天）、已经过去的（12 月 25 号走的）。
 * 这里只管认身份、把写法变体换成一种写法；算日子在 askSpan.ts。
 */
import { addDays, lunarMD, nextLunarDay } from './searchDays';
import { n } from './spanParts';

const C = '[一二三四五六七八九十]', DAY = '(?:3[01]|[12]\\d|0?[1-9]|三十一?|二?十[一二三四五六七八九]?|[一二三四五六七八九])';
const MON = `(?:(?:农历|阴历|旧历)?(?:\\d{1,2}|正|冬|腊|${C}{1,2})月|(?:这个?|本|下下个?|下个?)月)`, LD = `(?:初${C}|廿[一二三四五六七八九]?)`;
const DATE = `(?:${MON}(?:${LD}|${DAY}[日号]?)|${LD}|${DAY}[日号]|(?:这个?|本|下个?)?(?:周|星期|礼拜)[一二三四五六日天]|今天|明天|后天|大后天|元旦|除夕|年三十|情人节)`;
const OR = '(?:还是|或者?|要不|抑或|定系?)';
/** 离过年不到两个半月，或者正在过正月 */
const nearYear = (today: string): boolean => { const d = nextLunarDay(new Date(`${today}T12:00:00`), 1, 1), l = lunarMD(today); return l?.[0] === 1 || (Date.parse(d) - Date.parse(today)) / 864e5 < 75; };
/** 同一个日子的几种写法换成一种：「1月14、15、18」「廿八走还是廿九走」「初七定初八」「初几」「二月十几」；话里说到过年的，廿八是腊月廿八、初七是正月初七。 */
export function tidyDates(s0: string, today: string): string {
  let s = s0.replace(/((?:之|以)?后|过完年|过了年|过完)的?那个(?=周末|(?:周|星期|礼拜)[一二三四五六日天末])/, '$1第一个').replace(/(\d{1,2}|[两一二三四五六七八九十]{1,3})天[之以]?后(?=[^，]{0,4}(?:面试|考试|笔试|开庭|答辩|入职|报到|上岗))/, (_, k: string) => ((d) => `${+d.slice(5, 7)}月${+d.slice(8)}日`)(addDays(today, n(k)))) /* 别人定好的日子，说的就是那一天 */.replace(new RegExp(`((?:\\d{1,2}|${C}{1,2})月)(${DAY})[日号]?((?:(?:、|，|/|和|跟|${OR})+${DAY}[日号]?)+)(?![\\d月点:：.个天岁折万元%块楼层路栋单人次张件]|${C}(?![个天]))`, 'g'), (x, m: string, a: string, more: string) => {
    const ds = [a, ...more.match(new RegExp(`${DAY}(?=[日号]?(?:、|，|/|和|跟|${OR}|$))`, 'g'))!];
    return ds.length < 2 ? x : `${m}${a}日${more.replace(new RegExp(`(${DAY})[日号]?(?=、|，|/|和|跟|${OR}|$)`, 'g'), '$1日').replace(/[，/、]+/g, '、')}`;
  });
  s = s.replace(new RegExp(`(${DATE})([^，\\d初廿${C.slice(1, -1)}]{1,4}?)，?(${OR})，?(${DATE})\\2`, 'g'), '$1$3$4$2').replace(new RegExp(`(${DATE})(?:定系?|抑或)(?=${DATE})`, 'g'), '$1还是');
  s = s.replace(/破五(?!行)/g, '正月初五').replace(/(^|，)人日(?!子)/g, '$1正月初七').replace(/(^|[^每都只到逢])((?:周|星期|礼拜))([一二三四五六日天])(?:到|至|-)(?:周|星期|礼拜)?([一二三四五六日天])(?=[^，]{0,3}哪)/g, (x, h: string, w: string, a: string, b: string) => { const D = '一二三四五六日', i = D.indexOf(a.replace('天', '日')), j = D.indexOf(b.replace('天', '日')); return j > i && j - i < 4 ? `${h}${[...D.slice(i, j + 1)].map((d) => w + d).join('、')}` : x; });
  const near = nearYear(today), old = (i: number) => /农历|阴历|旧历/.test(s.slice(0, i));
  s = s.replace(new RegExp(`(${MON})?(大?年|正月|过年)?初几(?![号日])`, 'g'), (_, m?: string, y?: string) => (m ? `${m}初一到初十` : y || near ? '正月初一到初十' : `农历${lunarMD(nextLunarDay(new Date(`${today}T12:00:00`), 0, 1))?.[0] ?? 1}月初一到初十`));
  s = s.replace(new RegExp(`(农历|阴历|旧历)?(\\d{1,2}|正|冬|腊|${C}{1,2})月(十|二十|廿)几(?![天个])[号日]?`, 'g'), (_, l: string | undefined, m: string, t: string, i: number) => { const [a, b] = t === '十' ? ['十一', '十九'] : ['二十一', '二十九']; return l || /[正冬腊]/.test(m) || t === '廿' || old(i) ? `农历${m}月${a}到${b}` : `${m}月${a}日到${b}日`; });
  // 「腊月底」「农历二月下旬」：农历月也分三旬，不是一整个月
  s = s.replace(new RegExp(`((?:农历|阴历|旧历)(?:正|冬|腊|${C}{1,2})月|[正冬腊]月)的?(上旬|中旬|下旬|初(?!${C})|底|末)(?!(?:之|以)?[前后]|[前后])`, 'g'), (_, m: string, x: string) => {
    const k = '正二三四五六七八九十冬腊'.indexOf(m.replace(/.历|月/g, '').replace(/^一$/, '正').replace('十一', '冬').replace('十二', '腊')) + 1, first = nextLunarDay(new Date(`${today}T12:00:00`), k, 1);
    return `${m}${/[上初]/.test(x) ? '初一到初十' : x === '中旬' ? '十一到二十' : `廿一到${lunarMD(addDays(first, 29))?.[0] === k ? '三十' : '廿九'}`}`;
  });
  if (near && !/[正腊]月/.test(s) && /过年|春节|年前|年后|回老?家|年货|开工|复工|开门|开市|开张|开年|返工|拜年|财神|走亲戚|对联|福字|灶/.test(s)) s = s.replace(new RegExp(`(^|[^月年初正到至~\\d${C.slice(1, -1)}-])(初${C}|廿[一二三四五六七八九]?)(?![中次恋步始号日]|十五)`, 'g'), (_, a: string, d: string) => `${a}${d[0] === '廿' ? '腊月' : '正月'}${d}`);
  return s;
}
/** 没说哪天、可事情自己就定了日子的：年夜饭是除夕，拜年在正月，「天暖和了」是春天。 */
export const impliedDates = (s: string): string => (/哪[天日几]|几[号时]|(?:什么|啥)时候|日子|合适|再/.test(s) ? s.replace(/年夜饭|团年饭/, '除夕，$&').replace(/拜(?:个|大)?年(?!底|级)/, '正月初一到初十，$&').replace(/天气?(?:变|转|回|都)*(?:暖和?|热)(?:起来)?了?(?:的时候|以后|之后|再)*/, '春天，') : s);

/** 日子前后说的是另一件定好了的事：问的那件得赶在它前头 */
const DUE = '婚期|婚礼|婚宴|喜事|正日子|大喜|预产期|手术|考试|开业|开张|开市|开庭|开学|入职|到期|出国|出分|交房|验收';
const DUE_L = new RegExp(`(?:${DUE})(?:的?日子|那天|时间)?(?:是|在|定在|定了|定的?|就是|说|大概|左右)*$`), DUE_R = new RegExp(`^(?:号|日|左右|前后|那天|就|才|要|会|是|正式|我们?|的)*(?:${DUE}|生(?![日肖意病活])|预产|办婚礼|结婚|办喜事|办酒|搬走)`);
/** 问法去掉以后没剩下别的事的（「帮忙挑个日子」），问的就是那件本身 */
const ASKING = /哪[天日几]?|几[号时]|(?:什么|啥)时候|何时|日子|帮忙?|我们?|你|请|麻烦|看看?|[挑选拣找定办][个一]?|合适|适合|比较|最?好|行|吉利|[吗呢啊呀吧的得了个下想要就]/g;
const ASK = /哪[天日几]|几[号时]|(?:什么|啥)时候|何时|(?:挑|选|看|找|定)(?:一?个)?好?日子|提前|事先/;
/** 这个日子是不是只拿来当参照：它那半句说的是另一件定好的事，问哪天的是别的半句。 */
export function dueRef(s: string, i: number, j: number): boolean {
  const a = s.lastIndexOf('，', i - 1) + 1, z = s.indexOf('，', j) < 0 ? s.length : s.indexOf('，', j), L = s.slice(a, i), R = s.slice(j, z), left = L || (a ? s.slice(s.lastIndexOf('，', a - 2) + 1, a - 1) : '');
  const byL = DUE_L.test(left);
  if (ASK.test(L + R) || !(byL || DUE_R.test(R)) || (/开学/.test(L + R) && /报名|报到/.test(s)) /* 开学报名就在那几天 */) return false;
  return `${s.slice(0, L || !byL ? a : Math.max(0, a - left.length - 1))}，${s.slice(z)}`.split('，').some((c) => ASK.test(c) && c.replace(ASKING, '').length > 0);
}
/** 已经过去的事说的日子：「12月25号走的」「上个月8号生的」 */
export const BORN = /^(?:那天|就|才|刚|已经)*(?:出生|(?:剖|顺产?)?生)(?=，|$|的|了)/;
export const GONE = /^(?:那天|就|才|刚|已经)*(?:(?:走|没|不在)(?:了|的)|去世|过世|离世|逝世|病逝|往生|仙逝)|^(?:那天|就|才|刚|已经)*(?:出生|(?:剖|顺产?)?生)(?:的|了)(?!日)/;
/** 错开几天：「提前两天」「前一天」「晚三天」。说月的左右放宽一天。 */
export function shiftOf(s: string): { i: number; j: number; from: number; to: number; say: string } | null {
  const m = /(提前|提早|早|往前(?:挪|推|调)?|前|推迟|延后|晚|往后(?:挪|推|调)?|延)个?(几|半|\d{1,2}|[一二两三四五六七八九十]{1,2})(天|个?(?:周|星期|礼拜)|个?月)(?!后|内|里)|头一天|后一[天日]|第二天|隔天|转天/.exec(s);
  if (!m) return null;
  const at = { i: m.index, j: m.index + m[0].length, say: m[0] };
  if (!m[1]) return { ...at, ...(/头/.test(m[0]) ? { from: -1, to: -1 } : { from: 1, to: 1 }) };
  if (m[1] === '前' && !/^[一1]$/.test(m[2])) return null; // 「春节前三天」是一段，spanParts.ts 算
  const sign = /前|早/.test(m[1]) ? -1 : 1, CN = '零一二三四五六七八九十', k = m[2] === '半' ? 0.5 : /\d/.test(m[2]) ? Number(m[2]) : CN.indexOf(m[2].replace('两', '二'));
  if (m[2] === '几') return m[3] === '天' ? { ...at, from: sign < 0 ? -5 : 2, to: sign < 0 ? -2 : 5 } : null;
  if (k <= 0) return null;
  if (m[3] === '天' && k % 1) return null;
  const mon = /月/.test(m[3]), d = Math.round(k * (mon ? 30 : m[3] === '天' ? 1 : 7)) * sign;
  return { ...at, from: d - +mon, to: d + +mon };
}
