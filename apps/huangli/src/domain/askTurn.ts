/**
 * 说话绕来绕去的，先理成一句（第十四次盲测乙）：客套口头禅去掉；说错了改口的，照改过的；前头那天已经说了不行、后头另说一天的，照后头那天。
 * 时间（askSpan.ts）和是哪件事（eventSearch.ts）都先过这里，免得一边听改过的、一边听原来的。话里没说到时间的一概不动。
 */
import { scan, winDays, type Piece } from './askSpan';
import { pauses } from './plainTalk';

const WK = '(?:周|星期|礼拜)', SEP = '[，,。.…、\\s~～—]', OH = '(?:啊|哦|噢|喔|呃|额|诶|欸|哎呀?|嗯|唉)';
/** 改口的几种说法。「不是」「算了」平常话里也说，要自成一截才算 */
const TURN = new RegExp(`^(.*?)(?:${SEP}|吧|${OH})*(?:(?:${SEP}|吧)${OH}?${SEP}*(?:(?:我|刚才?|刚刚|前面|上面)*(?:[说记搞打写弄看]错|口误)了?|不对(?!劲|付|等|称)(?:${SEP}*不对)*|不是(?=${SEP})|不不+|不(?=${SEP})|等等(?=${SEP})|更正(?:一下)?|算了(?=${SEP}|还是|改|就|不|\\d|[一二三四五六七八九十]+[月号日]|[下这]))|${OH}(?:不对|不是|不(?=${SEP}|\\d|[一二三四五六七八九十下这周星礼初正腊明后])))了?${SEP}*(?:我?(?:想说|说)的?)?(?:应该|应当|还)?(?:是|改到|改成|改|换成|换到|就)*${SEP}*(.+)$`);
const FLUFF = /[，。…？?！!\s]|应该|还是|是|去|来|要|想|再|吧|呢|啊|哈|的|了|吗|好|行|可以|哪天|日子|那天?/g;
const own = (s: string, ps: Piece[]): string => cutOut(s, ps).replace(FLUFF, '');
const cutOut = (s: string, ps: Piece[]): string => [...ps].reverse().reduce((t, p) => t.slice(0, p.i) + t.slice(p.j), s);
/** 后说的没说全（几号、周几）的，照前头那个补上月份、下周 */
export const carry = (was: string, z: string): string => {
  const wk = new RegExp(`^(下下|下)个?(?=${WK})`).exec(was)?.[0] ?? '', mon = /^(?:(?:农历|阴历|旧历)的?)?(?:(?:这个?|本|下下个?|下个?)月|闰?(?:\d{1,2}|正|冬|腊|元|[一二三四五六七八九十]{1,2})月)/.exec(was)?.[0] ?? '';
  return new RegExp(`^${WK}[一二三四五六日天末]`).test(z) ? wk : !/月/.test(z) && /^[\d一二三四五六七八九十]+[日号]|^初|^廿/.test(z) ? mon : '';
};
const NOT = /不(?!是|管|知|错|过|还)|没(?:空|时间|法|办法)|来不及/;
const met = (a: string[], b: string[]): boolean => { const s = new Set(a); return b.some((d) => s.has(d)); };
/** 「26号搬，27号摆酒」：两件事各有各的日子，拆成两半；不是这样说的给 null */
export function halves(q0: string, today: string): [string, string] | null {
  const q = pauses(settle(q0, today)), ps = scan(q).filter((p) => /[DMP]/.test(p.k)), [a, b] = ps;
  if (ps.length !== 2 || own(q.slice(0, a!.i), []) || /还是|或|到|至|除|避/.test(q)) return null;
  const x = q.slice(0, b!.i), y = q.slice(b!.i);
  return own(q.slice(a!.j, b!.i), []) && own(q.slice(b!.j), []) ? [x, y] : null;
}
let last: [string, string, string] | undefined;
export function settle(q0: string, today: string): string {
  if (last?.[0] === q0 && last[1] === today) return last[2];
  const out = settle0(q0, today);
  last = [q0, today, out];
  return out;
}
function settle0(q0: string, today: string): string {
  q0 = q0.replace(/收(?:完)?麦子?(?:之|以)?前|麦收(?:之|以)?前/, '芒种前').replace(/成不成(?=$|[，,。？?！!\s])/, '行不行').replace(/大后年/, `${Number(today.slice(0, 4)) + 3}年`).replace(/^(?:大师|老师|师傅)(?=(?:您|你|帮|请问|麻烦))(?:您|你)?(?:给|帮)?(?:看看?|瞧瞧?)?/, ''); // 麦子芒种前后收
  if (q0.length > 60 || !scan(pauses(q0)).length) return q0;
  // 客套、口头禅
  let q = q0.trim().replace(/^(?:那个|那啥|嗯+|呃|额|诶|哎|哈喽|你好[呀啊]?|您好|大师|老师|师傅)(?=[，,。…!！\s])[，,。…!！\s]*/, '').replace(/^(?:我|就)?(?:想|要)?(?:请问|咨询|问)(?:一下|下|一问|个事)?(?:[哦啊哈呀呗]|您|你|大师|老师)*[，,：:\s]+/, '').replace(/^(?:我|就)?想?(?:请问|问)(?:一下|下)(?=下个?[月周星礼]|\S{2})/, '').replace(/[，,。！!\s]*(?:谢谢|谢了|多谢|感谢|拜托)(?:啦|了|您|你|大师|老师|哈|哦)*[。！!~～\s]*$/, '').replace(/(日子|可以|好|行)哈$/, '$1');
  if (q.length < 3) return q0;
  const t = TURN.exec(q);
  if (t && t[1]!.length > 1) {
    const L = pauses(t[1]!), a = scan(L), R = pauses(t[2]!).replace(/^(初[一二三四五六七八九十]|廿[一二三四五六七八九]?|[二三]?十[一二三四五六七八九]?|\d{1,2})(?![\d月日号点:：.个天万千百一二三四五六七八九十])/, (d) => (a.length && carry(a[a.length - 1]!.t, `${d}号`)) + d + (/[正冬腊]月|初|廿/.test(a[a.length - 1]?.t ?? '初') ? '' : '号')) /* 「正月十五，啊不对，十六开业」 */, b = scan(R);
    if (a.length && b.length) { const z = a[a.length - 1]!; q = `${L.slice(0, z.i)}${L.slice(z.j)}，${R.slice(0, b[0]!.i)}${carry(z.t, b[0]!.t)}${R.slice(b[0]!.i)}`.replace(/^，+/, ''); }
    else if (a.length && R.length < 7 && !/[吗么呢我你他她？?]/.test(R)) q = `${a.map((p) => p.t).join('')}${R}`; // 改的是事（「周六剪头，哦不对，染发」）
    else if (b.length && own(R, b).length > 1) q = R;
  }
  // 「老公说下周搬，这周行吗」：别人说的那天是由头，问的是后头那天
  const by = /^([^，]*(?:说|想|定|讲|本来|原来|原本)[^，]*)，([^，]*?)(?:行不行|行吗|行不|可以吗|可不可以|成不成|成吗|好不好|好吗|呢|怎么样|能不能|来得及吗)$/.exec(pauses(q).replace(/[？?！!。]+$/, ''));
  if (by && !/还是|或|不/.test(by[1]!)) { const a = scan(by[1]!), b = scan(by[2]!); if (a.length && b.length && !own(by[2]!, b) && !met(winDays(a.map((p) => p.t).join(''), today) ?? [], winDays(b.map((p) => p.t).join(''), today) ?? [])) q = `${cutOut(by[1]!, a.slice(0, 1))}，${by[2]!}`; }
  // 「这个月不搬了，下个月搬」：前头那天不算了。前头那天在后头那段里的（「初一不办，过年哪天办」），是要避开，不在这里动
  const m = /^([^，]+)，(.+)$/.exec(pauses(q).replace(/^([^，]*?不[^，]{1,8}?)(?:真的)?(?:吗|吧|啊)[，？?]*那(?:么|就)?(?=\S)/, '$1，'));
  if (m && NOT.test(m[1]!) && !/^(?:.*(?:呢|除外))$/.test(m[2]!) && !NOT.test(m[2]!.split('，')[0]!)) {
    const a = scan(m[1]!), b = scan(m[2]!), at = (ps: Piece[]) => (ps[0]?.k === 'Y' && ps[1]?.i === ps[0].j ? ps[0].t + ps[1].t : ps[0]?.t ?? ''), A = at(a).length === a.map((p) => p.t).join('').length ? winDays(at(a), today) : null, B = b.length ? winDays(at(b), today) : null;
    const moon = /[正冬腊]月|农历|阴历/.test(m[1]!) && new RegExp('^[一二三四五六七八九十]{1,2}月(?!.*[日号])').test(b[0]?.t ?? ''); // 「正月不能搬，那二月呢」说的都是农历
    if (moon) { q = `${m[1]!}，农历${m[2]!}`; return settle0(q, today); }
    const same = /不([^，]{1,6})了$/.exec(m[1]!)?.[1]; // 「周五不提车了，二月下旬提车」：同一件事，前头那天作罢
    if (A && B && ((same && m[2]!.includes(same)) || (!met(A, B) || (a[0]!.k !== 'W' && B.every((d) => A.includes(d)))) && !/避开|躲开|错开|除了|只[有能]|^(?:不要|不想|别)/.test(m[1]!) && !/^(?:避开|躲开|错开|除了)/.test(m[2]!) && !(/^(?:初|廿|[\d一二三四五六七八九十]+[日号])/.test(a[0]!.t) && B.length > 1) /* 「初一不要，腊月剪头发」 */)) q = own(m[2]!, b).length > 1 ? m[2]! : `${cutOut(m[1]!, a).replace(/(?:我们?|大家)?不(?:能|可以|想|去|行|成|好|得)*|(?:去|来)不(?:了|成)|没(?:空|时间|法|办法)|来不及/, '').replace(/了$|是吧$/, '')}，${m[2]}`.replace(/^，/, '');
  }
  return q;
}
