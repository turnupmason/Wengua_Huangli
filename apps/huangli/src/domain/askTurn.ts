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
  const q = pauses(settle(q0, today)), ps = scan(q).filter((p) => /[DMPW]/.test(p.k)), [a, b] = ps;
  if (ps.length !== 2 || own(q.slice(0, a!.i), []) || /还是|或|到|至|除|避|只[有能]/.test(q)) return null;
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
  if (m && NOT.test(m[1]!.replace(/行不行|好不好|宜不宜|可不可以|能不能/g, '')) && !/^(?:.*(?:呢|除外))$/.test(m[2]!) && !NOT.test(m[2]!.split('，')[0]!)) {
    const a = scan(m[1]!), b = scan(m[2]!), at = (ps: Piece[]) => (ps[0]?.k === 'Y' && ps[1]?.i === ps[0].j ? ps[0].t + ps[1].t : ps[0]?.t ?? ''), A = at(a).length === a.map((p) => p.t).join('').length ? winDays(at(a), today) : null, B = b.length ? winDays(at(b), today) : null;
    const moon = /[正冬腊]月|农历|阴历/.test(m[1]!) && new RegExp('^[一二三四五六七八九十]{1,2}月(?!.*[日号])').test(b[0]?.t ?? ''); // 「正月不能搬，那二月呢」说的都是农历
    if (moon) { q = `${m[1]!}，农历${m[2]!}`; return settle0(q, today); }
    const same = /不([^，]{1,6})了$/.exec(m[1]!)?.[1]; // 「周五不提车了，二月下旬提车」：同一件事，前头那天作罢
    if (A && B && ((same && m[2]!.includes(same)) || (!met(A, B) || (a[0]!.k !== 'W' && B.every((d) => A.includes(d)))) && !/避开|躲开|错开|除了|只[有能]|^(?:不要|不想|别)/.test(m[1]!) && !/^(?:避开|躲开|错开|除了)/.test(m[2]!) && !(/^(?:初|廿|[\d一二三四五六七八九十]+[日号])/.test(a[0]!.t) && B.length > 1) /* 「初一不要，腊月剪头发」 */)) q = own(m[2]!, b).length > 1 ? m[2]! : `${cutOut(m[1]!, a).replace(/(?:我们?|大家)?不(?:能|可以|想|去|行|成|好|得)*|(?:去|来)不(?:了|成)|没(?:空|时间|法|办法)|来不及/, '').replace(/了$|是吧$/, '')}，${m[2]}`.replace(/^，/, '');
  }
  // 「正月初八搬家，十六开业」：后头那个也是正月的
  const lun = /^(.*?)((?:农历|阴历)?(?:[正冬腊]月|农历[一二三四五六七八九十]{1,2}月))(初|廿|[一二]?十)/.exec(pauses(q));
  const same = lun && pauses(q).replace(/([^\d一二三四五六七八九十月初廿第到至、和或是])(廿[一二三四五六七八九]?|二?十[一二三四五六七八九]?)(?=[搬开结订请签提去回办装安上祭拜动剪剃理染买卖入面领])/, (_, h: string, d: string) => `${h}${lun[2]}${d}`);
  if (same && same !== pauses(q)) q = same;
  return askedHalf(pauses(q)) ?? q;
}
/** 已经定好、只是说给人听的事 */
const SET = /毕业|生日|大寿|[高中]考|放(?:寒|暑)?假|开学|预产期|到期|退伍|出院|发工资|回[国来]|离职|辞职|退休|调走|出差/;
const Q = /[十初廿]几|(?:有没有|有什么|有)?(?:什么)?(?:好|合适|吉利)的?日子(?:吗|没有?)?|行(?:不行|吗|不|么)|[可适]?合适|可以吗|可不可以|吉利|宜不宜|好不好|好[吗么]|能不能|哪[天日几个]|几[号点时]|(?:什么|啥)时候|怎么?样|成吗|来得及|[吗么呢]$/, WISH = /想|打算|准备|计划|考虑/;
/** 「3号搬家，8号请客行吗」「女儿六月毕业，暑假去日本」：两件事各有各的日子，问的是哪件就只留哪件，日子没说全的照前头补上月份；分不出问哪件的给 null，照先说的 */
function askedHalf(q: string): string | null {
  if (/还是|或|不|别|除|避|躲|绕|错开|之间|最好|只|每|回来|返程|(?:到|至)(?=[正腊冬元圣春国清端中])|(?:到|至)[\d一二三四五六七八九十初廿下周星]/.test(q.replace(/行不行|好不好|宜不宜|可不可以|能不能|(?:合适|适合|吉利|可以|[行好成])不(?=，|$)/g, ''))) return null;
  const seg = q.split('，').flatMap((c) => { const p = scan(c).filter((x) => /[DMPW]/.test(x.k)); return p.length === 2 && /[^、和跟与及或班学期我们想要过，\s]/.test(own(c.slice(p[0]!.j, p[1]!.i), []).replace(new RegExp(Q, 'g'), '')) ? [c.slice(0, p[1]!.i), c.slice(p[1]!.i)] : [c]; });
  const day = seg.map((c) => scan(c).filter((x) => /[DMPW]/.test(x.k))), at = seg.flatMap((_, i) => (day[i]!.length ? [i] : []));
  // 「三月装修，五月搬进去，五月哪天好」：末了只问日子的那截，点的是同一个日子的那件
  const z = at[at.length - 1]!, on = at.length === 3 && !own(seg[z]!, day[z]!).replace(new RegExp(Q, 'g'), '') ? at.slice(0, 2).filter((i) => day[i]![0]!.t.replace('份', '') === day[z]![0]!.t.replace('份', '')) : [];
  if (on.length === 1) return `${seg[on[0]!]!}，${seg[z]!}`;
  if (at.length !== 2 || at.some((i) => (day[i]!.length > 1 && !SET.test(seg[i]!)) || (!cutOut(seg[i]!, scan(seg[i]!)).replace(new RegExp(Q, 'g'), '').replace(FLUFF, '') && !SET.test(seg[i]!)))) return null;
  const [ka, kb] = at.map((i) => day[i]![0]!), week = (p: Piece) => /^(?:周|星期|礼拜)/.test(p.t), rel = (p: Piece) => /周|星期|礼拜/.test(p.t);
  if ((week(ka!) && !rel(kb!)) || (week(kb!) && !rel(ka!)) || [ka, kb].some((p) => /[前后]$/.test(p!.t))) return null; // 「二月开张，周日最好」：周几是挑法，不是另一天
  if (at.some((i) => !SET.test(seg[i]!) && /^(?:再说|再看|以后|就)*$/.test(own(seg[i]!, scan(seg[i]!))))) return null;
  const [a, b] = at as [number, number], has = (r: RegExp) => [a, b].filter((i) => r.test(seg[i]!)), name = (i: number) => own(seg[i]!, scan(seg[i]!)).replace(new RegExp(Q, 'g'), '');
  const say = seg.filter((_, i) => !at.includes(i)), tie = [a, b].filter((i) => { const n = name(i); return say.some((c) => [...n].some((_, k) => k + 1 < n.length && c.includes(n.slice(k, k + 2)))); });
  const pick = [tie, has(Q), has(SET).length === 1 ? [has(SET)[0] === a ? b : a] : [], has(WISH)].find((x) => x.length === 1)?.[0];
  if (pick === undefined) return null;
  const d = day[pick]![0]!, was = day[a]![0]!.t, half = pick === b ? `${seg[b]!.slice(0, d.i)}${carry(was, d.t)}${seg[b]!.slice(d.i)}` : seg[a]!;
  return [half, ...say.filter((c) => Q.test(c) && !own(c.replace(new RegExp(Q, 'g'), ''), []))].join('，');
}
