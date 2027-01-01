/**
 * 「今天顺不顺」（D-0043 第三节）：一天点一下，攒起来看黄历说的和自己过的对不对得上。
 * 只数数、照实说，不说「因为」，不改吉凶。记的时候把那天黄历怎么说一起存下，以后不重算。
 */
import { cutSaid, fieldHelp } from './fieldHelp';

/** v 顺 1、平常 0、不顺 -1；j 黄历那天是不是吉利的一天；c 那天冲的地支；f 那天四格的词（和人、办事、花钱、出门，2 顺 1 照常 0 缓）；b 那天黄历说不宜的（大事都不宜、逢杨公忌），看过没有是空串；s 那天首页头一句，收短了（saidShort）；n 自己写的一句。 */
export interface Shun { v: 1 | 0 | -1; j?: boolean; c?: string; f?: string; b?: string; s?: string; n?: string }
export const cellCode = (items: { word: string }[]) => items.map((x) => (x.word === '顺' ? 2 : x.word === '缓一缓' ? 0 : 1)).join('');
export type Shuns = Record<string, Shun>;
export const SHUN_WORD = { 1: '顺', 0: '平常', [-1]: '不顺' } as Record<number, string>;
/** 满几天先给一句、给对照、说准不准（D-0042 第八节）；写一句最多几个字；最多留几天（两年多）；SIDE：两类各满几天才说准不准（N08-15）。 */
export const FIRST = 3, HALF = 7, ENOUGH = 14, SIDE = 5, NOTE_MAX = 40, SAID_MAX = 60, KEEP_DAYS = 800;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** 以前写的这一句能不能主动翻出来给他看：说得很重的不翻（「写过的」里还在）。 */
export const again = (n?: string): boolean => !!n && !fieldHelp(n);
/** 存下来的、别处拿回来的，逐条核过才认。 */
export function cleanShuns(x: unknown): Shuns {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const ok = Object.entries(x as Record<string, unknown>).flatMap(([d, s]): [string, Shun][] => {
    const { v, j, c, f, b, s: said, n } = (s ?? {}) as Record<string, unknown>;
    if (!DAY.test(d) || (v !== 1 && v !== 0 && v !== -1)) return [];
    return [[d, { v, ...(typeof j === 'boolean' ? { j } : {}), ...(typeof c === 'string' && /^[子丑寅卯辰巳午未申酉戌亥]$/.test(c) ? { c } : {}), ...(typeof f === 'string' && /^[012]{4}$/.test(f) ? { f } : {}), ...(typeof b === 'string' && /^[\u4e00-\u9fa5]{0,8}$/.test(b) ? { b } : {}), ...(typeof said === 'string' && said.trim() ? { s: said.trim().slice(0, SAID_MAX) } : {}), ...(typeof n === 'string' && n.trim() ? { n: cutSaid(n.trim(), NOTE_MAX) } : {}) }]];
  });
  return Object.fromEntries(ok.sort(([a], [b]) => a.localeCompare(b)).slice(-KEEP_DAYS));
}
/**
 * 「黄历说」就是那天首页头一句，收短了记下（r01h-3：首页说「大事另挑日子」，这里写「日子吉利」）：去掉「今天」、怎么做那半句和末尾的「也适合…」，大事怎样留着。
 * left：那天大事说到什么范围（digest.ts bigLeft），和首页同一处算。
 */
export function saidShort(t: { say: string; mute?: true }, left?: string[]): string {
  const xs = t.say.replace(/(去年)?今天/g, (x, y) => (y ? x : '那天')).match(/[^。？！]+/g) ?? [];
  const main = (t.mute ? xs.slice(0, 1) : xs.filter((x, i) => !i || !/^也?适合/.test(x)).map((x) => x.split('：')[0])).map((x) => x.replace(/^(那天|也)/, '')).join('；');
  const big = t.mute || !left || /大事|另挑|换一天|往后放/.test(main) ? '' : left.length ? `${left.slice(0, 2).join('、')}可以，别的大事另挑日子` : '大事另挑日子';
  return [main, big].filter(Boolean).join('；').slice(0, SAID_MAX);
}
/** 存下的那句说没说「吉利」（talk.ts JI_HEAD、JI_SMALL 的开头）：对不对得上只照说过的数。 */
export const saidJi = (s: string) => /日子吉利|好日子|日子好|平常事(吉利|好办)|平常小事好|今天办(平常的事|点小事)不错/.test(s);
/** 那天黄历叫大事另挑日子：照存下的那句认，和下面一行行列出来的对得上数；以前记的没有那句，看 b。 */
const saidNo = (x: Shun) => (x.s ? !!x.b?.startsWith('逢') || (/(大事|要紧的事)[^；]*(另挑|换一天|别排|往后放|不赶|再办)/.test(x.s) && !/还能办|可以，别的大事/.test(x.s)) : !!x.b);
/** 问哪天：下午五点以前问昨天，以后问今天。23 点以后还是问今天（按日历日，不按子时换日）。 */
export const askDay = (today: string, hour: number) => (hour >= 17 ? today : new Date(Date.parse(`${today}T00:00:00Z`) - 864e5).toISOString().slice(0, 10));

const count = (xs: Shun[], v: number) => xs.filter((x) => x.v === v).length;
/** 分成两边比：说了话的那几天（顺，或缓）和别的日子。good：说的是好话。 */
interface Side { name: string; good: boolean; on: Rec[]; off: Rec[] }
type Rec = Shun & { d: string };
const recs = (all: Shuns): Rec[] => Object.entries(all).map(([d, x]) => ({ ...x, d }));
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const CELL = ['见面', '办事', '花钱', '出门'];
/**
 * 拿他每天看的比（N08-15）：填了生日的比「今天对你」四格，哪一格两边的天数最匀比哪一格；没填的比黄历说没说吉利。
 * 冲本人的日子那天写的是「冲你，大事另挑」，不算说了吉利（L02-H）。
 */
function sideOf(xs: Rec[], zhi: string): Side | undefined {
  const cells = xs.filter((x) => x.f);
  const cut = (from: Rec[], name: string, good: boolean, is: (x: Rec) => boolean): Side => ({ name, good, on: from.filter(is), off: from.filter((x) => !is(x)) });
  const side = (all: Side[]) => all.filter((s) => s.on.length).sort((a, b) => least(b) - least(a))[0];
  const least = (s: Side) => Math.min(s.on.length, s.off.length);
  // 四格都写照常的，退回去比黄历说没说吉利（L02-L：记满 7 天，一句对账都没有）
  const four = () => side(CELL.flatMap((n, i) => [cut(cells, `说${n}顺的`, true, (x) => x.f![i] === '2'), cut(cells, `说${n}缓一缓的`, false, (x) => x.f![i] === '0')]));
  const day = () => side([cut(xs.filter((x) => x.j !== undefined), '黄历说吉利的', true, (x) => !!x.j && !(zhi && x.c === zhi))]);
  // 头三天里有一天还没填生日，也拿有四格的那两天说（L02g-1：说「没说哪天特别好」，紧接着列两天见面顺）
  return cells.length >= Math.min(xs.length, FIRST) ? four() ?? day() : day() ?? four();
}
/** 「说见面顺的」前面补上是谁说的（N31-6）。 */
const full = (name: string) => (name.startsWith('黄历') ? name : `黄历${name}`);
/** 点进去看什么：标题跟着里头那句走（L02-L）。 */
export function shunTitle(all: Shuns, zhi = ''): string {
  const xs = recs(all), s = sideOf(xs, zhi);
  if (xs.length < FIRST) return `满 ${FIRST} 天就能先看一眼`; // 三天就有得看，不叫人等七天（39j-4）
  if (!s) return '看你的规律';
  return xs.length >= ENOUGH && Math.min(s.on.length, s.off.length) >= SIDE ? '看黄历说的准不准' : `${full(s.name)}那几天，你过得怎样`;
}
const tally = (xs: Shun[]) => [1, 0, -1].filter((v) => count(xs, v)).map((v) => `${SHUN_WORD[v]} ${count(xs, v)} 天`).join('，');
/** 那几天各过得怎样：一天、两三天的逐天说，多的报数（L01h-3：问了一句，点进去没有答句；一天没顺的也照实答）。 */
const dayByDay = ({ name, on }: Side) => (on.length === 1 ? `${full(name)}只有${md(on[0].d)}，那天你过得${SHUN_WORD[on[0].v]}。`
  : on.every((x) => x.v === on[0].v) ? `${full(name)}有 ${on.length} 天，你都过得${SHUN_WORD[on[0].v]}。`
  : `${full(name)}有 ${on.length} 天：${on.length < 4 ? on.map((x) => `${md(x.d)}${SHUN_WORD[x.v]}`).join('，') : tally(on)}。`);
const got = (xs: Shun[]) => (count(xs, 1) ? `你顺了 ${count(xs, 1)} 天` : '你一天也没顺');
/** 自己的规律，一句一条，头一句就是首页问的那句（shunTitle）的答话。zhi：本人属相的地支，不知道就不说冲。 */
export function shunSays(all: Shuns, zhi = ''): string[] {
  const xs = recs(all), n = xs.length;
  if (!n) return [];
  const gap = (s: Side) => (count(s.on, 1) / s.on.length - count(s.off, 1) / s.off.length) * (s.good ? 1 : -1);
  const more = n < FIRST ? `再点 ${FIRST - n} 天就能先看一眼。` /* 还没得看时只说这一个数（026-1、39j-4） */ : n < HALF ? `再记 ${HALF - n} 天，和黄历说的对一对。` : n < ENOUGH ? '天数还少，准不准先不下结论，接着记。' : '';
  if (n < FIRST) return [`记了 ${n} 天。${more}`];
  const out: string[] = [];
  const s = sideOf(xs, zhi);
  const lack = SIDE - Math.min(s?.on.length ?? 0, s?.off.length ?? 0);
  const bad = xs.filter(saidNo);
  const sum = `记了 ${n} 天：${tally(xs)}。`;
  if (!s) out.push(sum, n >= HALF ? bad.length ? '这些天里没有黄历特别说好的，先看它叫人留心的那几天。' : '这些天黄历没说哪天特别好，看不出说得准不准。' : '这几天黄历没说哪天特别好。'); // 头条先用自己记的数说话（026-1：记满 45 天，头一句是「看不出准不准」）
  else if (n < HALF) out.push(dayByDay(s));
  else out.push(`${n < ENOUGH && s.on.length > 1 && s.off.length > 1 ? ((d) => (d >= 0.3 ? '目前看，对得上一些：' : d > -0.3 ? '目前还看不出差别：' : '目前看，和说的不太一样：'))(gap(s)) : '' /* 先给一句话（L02f-2） */}${full(s.name)} ${s.on.length} 天，${got(s.on)}${s.off.length ? `；别的日子 ${s.off.length} 天，${got(s.off)}` : ''}。`);
  if (n >= ENOUGH && s) {
    if (lack > 0) out.push(`天数还少，再记几天：${s.off.length < s.on.length ? '别的日子' : s.name.replace(/的$/, '的日子')}还差 ${lack} 天。`);
    else {
      // 相差一成半以内才叫差不多（1/3 对 9/16 差两成多，不叫差不多）。问的是准不准，先答准不准
      const d = gap(s);
      out.unshift(d >= 0.3 ? '对得上，对你说得挺准。' : d >= 0.15 ? '大致对得上。' : d > -0.15 ? '两边差不多，说不上准不准。' : '正好说反了，对你不准。');
    }
  }
  if (s) out.push(sum);
  const bads = bad.length < 5 ? bad.map((x, i) => md(x.d).slice(i && x.d.slice(0, 7) === bad[i - 1].d.slice(0, 7) ? md(x.d).indexOf('月') + 1 : 0)).join('、') : '', off = count(bad, -1); // 哪几天也写出来（35h-7）
  if (bad.length) out.push(`黄历叫大事另挑日子的有 ${bad.length} 天${off ? `${bads && `：${bads}`}${bads ? '；' : '，'}其中 ${off} 天你不顺` : `，没有不顺${bads && `：${bads}`}`}。`); // 也是黄历说过的（N34g-4）；没有不顺的，哪几天写在末了，不把这四个字挤到单独一行（05i-5）
  const lost = n - (s ? s.on.length + s.off.length : n);
  if (n >= HALF && s && lost > 0) out.push(`另有 ${lost} 天是没填生日时记的，没算进来。`);
  const chong = zhi ? xs.filter((x) => x.c === zhi) : [];
  if (chong.length >= 3) out.push(`冲你属相的 ${chong.length} 天里，${count(chong, -1) ? `不顺的有 ${count(chong, -1)} 天` : '没有不顺'}。`);
  const week = [0, 1, 2, 3, 4, 5, 6].map((w) => ({ w, xs: Object.entries(all).filter(([d]) => new Date(`${d}T00:00:00Z`).getUTCDay() === w).map(([, x]) => x) })).filter((x) => x.xs.length >= 4);
  const best = [...week].sort((a, b) => count(b.xs, 1) / b.xs.length - count(a.xs, 1) / a.xs.length)[0];
  if (week.length === 7 && best && count(best.xs, 1) / best.xs.length >= 0.7) out.push(`周${'日一二三四五六'[best.w]}最顺，${best.xs.length} 天里顺 ${count(best.xs, 1)} 天。`);
  if (more && !(n >= HALF && !s)) out.push(more);
  return out;
}
/** 最近几天，一天一行：黄历那天怎么说（首页头一句，后面补上四格里没说到的）、你过得怎样（N36-H：等了三天只把自己点的数了一遍）。以前记的没存那句，照老法子写。 */
export function shunRows(all: Shuns, zhi = '', n = 7): { d: string; huang: string; me: string }[] {
  return Object.entries(all).slice(-n).reverse().map(([d, x]) => {
    const f = x.f ? CELL.flatMap((c, i) => (x.f![i] === '1' ? [] : [`${c}${x.f![i] === '2' ? '顺' : '缓一缓'}`])) : [];
    const old = [zhi && x.c === zhi ? '冲你' : x.j ? '日子吉利' : '', x.b, ...f].filter(Boolean).join('，') || (x.j === undefined && !x.f ? '' /* 没取到：整页说一次，不逐行写（ShunView） */ : '平平常常');
    return { d, huang: x.s ? [`${x.s}${x.b?.startsWith('逢') && !x.s.includes(x.b) ? `（${x.b}）` : ''}`, ...f.filter((v) => !x.s!.includes(v))].join('；') : old, me: SHUN_WORD[x.v] };
  });
}
/** 存成一张图的那个月（r35h）：这个月记满 10 天就是这个月，没满的看上个月；都没满不给。话里说「我」，发出去的是自己。 */
export interface ShunMonth { month: string; days: Shuns; say: string }
export function shunMonth(all: Shuns, today: string, zhi = ''): ShunMonth | undefined {
  const last = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7);
  for (const month of [today.slice(0, 7), last]) {
    const days = Object.fromEntries(Object.entries(all).filter(([d]) => d.startsWith(month))), xs = recs(days);
    if (xs.length < 10) continue;
    const s = sideOf(xs, zhi);
    return { month, days, say: s ? `${full(s.name)} ${s.on.length} 天，我顺了 ${count(s.on, 1)} 天` : '' };
  }
}
/** 写的那句去掉「昨晚又」「梦见」这些，剩下说的是什么；dream 说的是不是梦。写成 梦[见到]：App 包里核「梦见」两个字（scripts/check-calendar-only.ts）。 */
const gist = (n: string) => ({ dream: /梦[见到]|做梦|做了?个?梦/.test(n), s: n.replace(/昨天?[晚夜]上?|昨天|今天|今[早晚]|半夜|又|还是|再次|梦[见到]了?|做了?个?梦|[我了的]|一[只条个位头]|[\s，。、,.!！?？…~～：:；;「」“”]/g, '') });
const EMPTY_WORD = /^(自己|他们|她们|我们|大家|有人|别人|东西|一直|突然|然后|后来|觉得|感觉|好像|没有|不是|起来|回来|出来|过来|时候|地方|里面|外面|在|被|把|和|跟|给|到|去|来|是|有|没|不|很|好|人|上|下|里|着|过|得|就|都|也|还|说|要|会|能|多|大|小|个|只|条)$/;
function thingsOf(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: object) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  return Seg ? [...new Set([...new Seg('zh', { granularity: 'word' }).segment(s)].map((x) => x.segment.replace(/^([他她])[^们]$/, '$1') /* 分词把「他在」当一个词 */))].filter((w) => /\p{L}/u.test(w) && !EMPTY_WORD.test(w)) : []; // 老手机没有分词：只认一样的、整段包着的
}
/**
 * 前面写过说同一样东西的，最近一回是哪天（D-0047 第 172 条）；没有给空。只比字，不解释：去掉虚的一字不差、一句整个包在另一句里，
 * 都是梦的有一样东西相同，都是平常事的有两样相同。解梦那边另有 dreamPlain.ts lastSame（要用解梦的词库，App 不带，不能共用）。
 */
export function sameNote(all: Shuns, day: string): string | undefined {
  const me = gist(all[day]?.n ?? ''), mine = thingsOf(me.s);
  if (!me.s || EMPTY_WORD.test(me.s)) return undefined;
  const like = (n: string) => {
    const x = gist(n), [a, b] = [me.s, x.s].sort((p, q) => p.length - q.length);
    if (!x.s || x.dream !== me.dream || EMPTY_WORD.test(x.s)) return false;
    return a === b || (a.length > 1 && b.includes(a)) || thingsOf(x.s).filter((w) => mine.includes(w)).length >= (me.dream ? 1 : 2);
  };
  return Object.keys(all).filter((d) => d < day && again(all[d].n) && like(all[d].n!)).sort().pop();
}
/** 写过的里头说同一样东西、记过两回以上的，归到一起（r21i：想知道他来过几回、隔了多久）：头一个是最近一回写的，只数数，不解释。 */
export function sameNotes(all: Shuns, n = 60): { say: string; days: string }[] {
  const some = Object.fromEntries(Object.entries(all).filter(([, x]) => x.n).slice(-n)), sets: string[][] = [];
  for (const d of Object.keys(some)) {
    const was = sameNote(some, d), g = was && sets.find((x) => x.includes(was));
    if (g) g.push(d); else sets.push([d]);
  }
  const gap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  return sets.filter((x) => x.length > 1).sort((a, b) => b.at(-1)!.localeCompare(a.at(-1)!)).map((x) => ({
    say: some[x.at(-1)!].n!,
    days: `记过 ${x.length} 回：${x.length > 6 ? '最近是' : ''}${x.slice(-6).map(md).join('、')}。最近两回隔了 ${gap(x.at(-2)!, x.at(-1)!)} 天。`,
  }));
}
/** 写一句那格的提示字：App 问的那天（早上是昨天、晚上是今天），说梦也能记；网页另有「昨晚做了梦？记一句」去解梦，不两处问（D-0047 第 172 条）。 */
export const noteHint = (dream: boolean) => (dream ? '昨晚梦见什么，也能记' : '写一句，明年今天给你看');
/** 「上回记「梦见他」是 1月5日，那天顺」：长的只引前十二个字，隔年的带上年份。 */
export const sameSay = (all: Shuns, d: string, day: string): string => {
  const n = [...all[d].n!], [y, m, dd] = d.split('-').map(Number);
  return `上回记「${n.slice(0, 12).join('')}${n.length > 12 ? '…' : ''}」是${y === Number(day.slice(0, 4)) ? '' : `${y}年`}${m}月${dd}日，那天${SHUN_WORD[all[d].v]}`;
};
/** 往年同一天写过的那一句。 */
export function yearsAgo(all: Shuns, today: string): { n: number; note: string } | undefined {
  const x = Object.keys(all).filter((d) => d.slice(5) === today.slice(5) && d < today && again(all[d].n)).pop();
  return x ? { n: Number(today.slice(0, 4)) - Number(x.slice(0, 4)), note: all[x].n! } : undefined;
}
