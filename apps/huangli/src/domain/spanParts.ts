/**
 * 时间的一小截一小截怎么算成日子（「明年五一前后」「下周二和下周四」「避开周末」）。一句里说了好几样的，由 askSpan.ts 切开、各算各的、再取交集。
 * 只认时间，不管是什么事；认不出、说的那段已经过去，给 null。周从星期一算。
 */
import { pauses, plainTalk } from './plainTalk';
import { bits, inSpan, type Hours, type Off, type Span } from './spanBits';
export { bits, inSpan, type Hours, type Off, type Span };
import { addDays, lunarMD, nextLunarDay, nextTerm, TERMS } from './searchDays';

export const NUM = '[一二两三四五六七八九十]{1,3}|\\d{1,3}';
export const n = (s: string): number => { if (/^\d+$/.test(s)) return Number(s); const t = s.replace('两', '二'), [a, b] = t.includes('十') ? t.split('十') : ['', t]; return (t.includes('十') ? (a ? CN.indexOf(a) : 1) * 10 : 0) + (b ? CN.indexOf(b) : 0); };
const CN = '零一二三四五六七八九';
const p2 = (x: number) => String(x).padStart(2, '0');
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const wd = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7; // 周一是 0
/** 公历定日的节：[说法, 月, 日, 连几天] */
export const FEST: [RegExp, number, number, number][] = [
  [/元旦|新年第一天/, 1, 1, 3], [/情人节/, 2, 14, 1], [/妇女节|三八节?(?![号日])|女神节/, 3, 8, 1], [/白色情人节/, 3, 14, 1], [/愚人节/, 4, 1, 1], [/青年节/, 5, 4, 1], [/建党节/, 7, 1, 1], [/建军节/, 8, 1, 1], [/五一|劳动节/, 5, 1, 5], [/五二零|520/, 5, 20, 1], [/六一|儿童节/, 6, 1, 1], [/高考/, 6, 7, 3], [/国庆|十一(?![月点号岁个天])/, 10, 1, 7], [/双十一/, 11, 11, 1], [/双十二/, 12, 12, 1], [/平安夜/, 12, 24, 1], [/圣诞/, 12, 25, 1], [/跨年/, 12, 31, 1], [/高考/, 6, 7, 3],
];
/** 农历的节：[说法, 月, 日, 连几天] */
export const LUNAR: [RegExp, number, number, number][] = [[/小年/, 12, 23, 2], [/除夕|年三十|大年三十/, 12, 30, 1], [/春节|过年|大年初一/, 1, 1, 7], [/元宵/, 1, 15, 1], [/端午/, 5, 5, 1], [/七夕/, 7, 7, 1], [/中元|七月半/, 7, 15, 1], [/中秋/, 8, 15, 1], [/重阳/, 9, 9, 1], [/腊八/, 12, 8, 1], [/龙抬头/, 2, 2, 1], [/上巳节?/, 3, 3, 1], [/浴佛节|佛诞日?/, 4, 8, 1], [/寒衣节/, 10, 1, 1], [/下元节?/, 10, 15, 1]];
/** 一段：[说法, 头月, 头日, 末月, 末日（0 是月底）] */
export const PART: [RegExp, number, number, number, number][] = [
  [/开春|初春/, 2, 4, 3, 31], [/春天|春季|入春|来年春/, 3, 1, 5, 31], [/暑假/, 7, 1, 8, 31], [/夏天|夏季|入夏/, 6, 1, 8, 31], [/秋天|秋季|入秋/, 9, 1, 11, 30], [/年初|上半年头/, 1, 1, 1, 31], [/年中/, 6, 1, 7, 31], [/上半年/, 1, 1, 6, 30], [/下半年/, 7, 1, 12, 31], [/年底|年末/, 12, 1, 12, 31],
];

export const tidyQ = (q: string) => plainTalk(q).replace(/\s+/g, '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

/** 要让开的那几天：「避开周末」「除了星期天」「别在七月」「正月里不行」「周末没空」；或者只有那几天行：「只能周末」「工作日搬家」 */
const W1 = `(?:(?:农历|阴历|今年|明年|这个?|下个?|每个?)*(?:(?:正|冬|腊|[一二三四五六七八九十]{1,2})月(?:初[一二三四五六七八九十]|廿[一二三四五六七八九]?)|(?:周|星期|礼拜)[一二三四五六日天](?:[到至](?:周|星期|礼拜)?[一二三四五六日天]|[六日天]+)?|(?:周|星期|礼拜)末|双休日?|工作日|上班日|上班时间|平日|平时|法定(?:节)?假日|节假日|假期|长假|春节|过年|大年初[一二三四五六七]|初[一二三四五六七八九十](?!十五|中|次|始)(?:[到至-]初?[一二三四五六七八九十])?|除夕|清明|端午|中秋|国庆|五一|劳动节|元旦|元宵|七夕|中元|鬼月|圣诞|年底|年前|年初|寒暑假|暑假|寒假|今天|明天|后天|(?:这|本|下)个?(?:周|星期|礼拜)|春天|夏天|秋天|冬天|月初|月底|月中|初一十五|(?:正|冬|腊|\\d{1,2}|[一二三四五六七八九十]{1,2})月(?:份|初|底|(?:\\d{1,2}|[一二三四五六七八九十]{1,3})[日号]?(?:[到至-]\\d{1,2}[日号]?)?)?|(?:\\d{1,2}|[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])[日号](?:[到至-](?:\\d{1,2}|[二三]?十[一二三四五六七八九]?|[一二三四五六七八九])[日号])?)(?:节|假期?|期间|前后|当天|这天|那天|那几天|这几天|里头?|的时候|时候)*)`;
const WS = `${W1}(?:(?:和|跟|与|及|或者?|、|，(?!(?:今年|明年|后年|20\\d\\d年?|农历|阴历|正月|冬月|腊月|这个?月|本月|下个?月|年[前后底初]|月[初中底]|[春夏秋冬]天|(?:这|本|下)个?(?:周|星期|礼拜)|今天|明天|后天|[\\d一二三四五六七八九十]{1,2}月)))?${W1})*`;
/** 「避开我生理期 1月10到15号」：说的是后面那几天 */
const MINE = '(?:(?:我|她|他|老婆|女儿|孩子|爸妈?|妈妈?)?的?(?:生理期|大姨妈|姨妈期?|例假|经期|出差|考试|值班|婚假|旺季)(?:是|在|，)?)?';
const NO_PRE = new RegExp(`(^|.)((?:避开|避过|避免|躲开|躲过|绕开|绕过|错开|让开|跳过|排除|除了|除去|除开|抛开|撇开|不(?:要|想|能|打算|考虑|选|挑|赶|放|愿意?|可以|准备)|别|最好不|不是|非)(?:赶上|碰上|撞上|安排|在|是|选|挑|赶|放|排|定|到|撞|碰|要|想|用)*)${MINE}(${WS})(?:以外|之外|外)?(?:，?(?:都|也)?(?:不行|不可以|没空|不方便))?(?:的|，)?`);
/** 「避开我妈生日1月9号」「别撞上他出差 3月5号」：中间那几个字说的是为什么，要避开的是后面那天 */
const NO_WHY = new RegExp(`(^|.)((?:避开|避过|躲开|躲过|绕开|错开|让开|(?:别|不要|不想|不能)(?:跟|和)?(?:撞|碰|赶)(?:上|到|着)?)(?:跟|和)?)[^，。、\\d${'一二三四五六七八九十初廿周星礼'}]{2,8}?，?(?:是|在)?(${W1})(?!之?[前后])`);
/** 「1月9号是我妈生日，要避开」 */
const NO_LATE = new RegExp(`(${W1})[^，]{1,6}那天(?:不行|不方便|没空|不可以|去不了|走不开)|(${W1})(?:那天)?(?:是|有|要)[^，。\\d]{1,8}，?(?:要|得|想|最好|尽量)?(?:避开|错开|绕开|让开|躲开|别?不?(?:撞|碰|赶)(?:上|到)(?!时间))(?=$|，)`);
const NO_POST = new RegExp(`(${WS})(?:我们?|他们?|她们?|大家|家里|单位|都|也|就|老公|老婆|要|得|可能|实在|基本)*(?:(?:不行|除外|以外|之外|没空|没有?时间|不方便|走不开|抽不开身?|请不了假|不考虑|不合适|不放假|不营业|不开门|不开工|不办公|别(?:去|办|搬|来|选|安排|动|挑))(?:的话)?(?:的|，)?|(?:不要|不能|不可以|不想|不选|不办|不算|不搬|不在家|来不及|排不开|订不到|[^，\\d月日号周]{0,3}(?:不了[^，]{0,2}|不成|不上))了?(?:的话)?(?:，(?![前后早晚提])|$)|(?:上班|上课|上学|有课|补课|有事|带娃|带孩子|加班|很?忙|值班|出差(?:不在家?)?|不在(?:家|本地|国内)?|在外地)，)`);
const ONLY_PRE = new RegExp(`(?:只能|只有|只想|只要|只挑|只选|只看|必须|一定要|就)(?:在|是|挑|选|等|得|有)*(${WS})(?:有空|有时间|休息|放假|行|可以|能)?(?!(?:我|都|也|就)*(?:没|不|要上班|上班|很?忙))`);
const ONLY_POST = new RegExp(`(${WS})(?:我们?|大家|都|他们?|老公|老婆)*(?:才(?:有空|有时间|能|行|可以|放假|休息)|(?:有空|有时间|休息|放假)(?:，|$))`);
export const WD = '一二三四五六日天', wkn = (c: string) => Math.min(6, WD.indexOf(c));
/** 一串日子的说法，各算出是哪几天 */
const daysIn = (words: string, today: string): { hit: (d: string) => boolean; wk?: Set<number>; at?: Span; more: boolean } | null => {
  const hits: ((d: string) => boolean)[] = [], wk = new Set<number>();
  let at: Span | undefined, pre: string | undefined;
  for (const w of words.match(new RegExp(W1, 'g')) ?? []) {
    if (hits.length && /^(?:过年|春节)/.test(w) && /[\d一二三四五六七八九十][日号](?:过年|春节)/.test(words)) continue; // 「6号到12号过年不行」：就是 6 号到 12 号，不另加除夕
    const m = /(?:周|星期|礼拜)([一二三四五六日天])(?:([到至])(?:周|星期|礼拜)?([一二三四五六日天])|([六日天]+))?/.exec(w);
    const near = /^(?:(?:这个?|本|下个?)(?=周|星期|礼拜))/.exec(w)?.[0], day = m && (near ?? pre) ? spanIn(`${near ?? pre}${near ? w.slice(near.length) : w}`, today) : null;
    if (day) { pre = near ?? pre; hits.push((d) => d >= day.from && d <= day.to); at = { ...day, from: at?.from ?? day.from }; continue; } // 「下周三和周四」：就是那两天，不是每周
    if (m) { const a = wkn(m[1]), b = m[3] ? wkn(m[3]) : a; for (let i = a; i <= b; i++) wk.add(i); for (const c of m[4] ?? '') wk.add(wkn(c)); }
    else if (/[周期拜]末|双休|节假日|法定|^假期/.test(w)) { if (!/^假期/.test(w)) wk.add(5).add(6); if (/假日|假期/.test(w)) for (const f of ['元旦', '春节', '清明', '五一', '端午', '中秋', '国庆']) { const s = spanIn(f, today); if (s) hits.push((d) => d >= s.from && d <= s.to); } }
    else if (/工作日|上班|平[日时]/.test(w)) [0, 1, 2, 3, 4].forEach((i) => wk.add(i));
    else if (/寒暑假/.test(w)) for (const f of ['寒假', '暑假']) { const s = spanIn(f, today); if (s) hits.push((d) => d >= s.from && d <= s.to); }
    else if (/^(?:初一十五|初[一二三四五六七八九十])/.test(w)) { const rg = /^初(.)[到至-]初?(.)/.exec(w), ds = /十五/.test(w) ? [1, 15] : rg ? Array.from({ length: Math.max(1, n(rg[2]) - n(rg[1]) + 1) }, (_, i) => n(rg[1]) + i) : [n(w.slice(1, 2))]; hits.push((d) => ds.includes(lunarMD(d)?.[1] ?? 0)); }
    else if (/^[\d一二三四五六七八九十]{1,3}[日号]/.test(w)) { const [a, b = a] = w.match(/[\d一二三四五六七八九十]+(?=[日号])/g)!.map(n); hits.push((d) => { const k = Number(d.slice(8)); return a <= b ? k >= a && k <= b : k >= a || k <= b; }); } // 没说哪个月的，每个月那天都让开
    else { const s0 = spanIn(/^长假/.test(w) ? '国庆' : w.replace(/鬼月/, '农历七月').replace(/里头?|的?时候|期间/g, ''), today), s = s0 && /清明(?!前后)/.test(w) ? { ...s0, from: addDays(s0.from, -1), to: addDays(s0.to, 1) } /* 清明放三天 */ : s0 && /^(?:春节|过年)(?!前|后)/.test(w) ? { ...s0, from: addDays(s0.from, -1) } /* 除夕也在假期里 */ : s0; if (!s) continue; at ??= s; hits.push((d) => d >= s.from && d <= s.to); const t = spanIn(w, addDays(s.to, 200)); if (t) hits.push((d) => d >= t.from && d <= t.to); /* 明年那一回也让开 */ }
  }
  if (!wk.size && !hits.length) return null;
  return { hit: (d) => wk.has(wd(d)) || hits.some((f) => f(d)), wk: wk.size ? wk : undefined, at, more: hits.length > 0 };
};
export const mdShort = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export const wkSay = (s: Set<number>) => ((k) => k === '01234' ? '周一到周五' : k === '56' ? '周末' : k.length > 2 && '0123456'.includes(k) ? `周${WD[Number(k[0])]}到周${WD[Number(k[k.length - 1])]}` : [...k].map((c) => `周${WD[Number(c)]}`).join('、'))([...s].sort().join(''));
const isAsk = (q: string) => q.replace(/(要|能|是|可|该|好|会|行|想|选|放|宜)不\1/g, '呢呢呢'); // 「能不能春节开业」是问，不是不要；字数不变
/** 「尾数是 8 的日子」「双数日子」「带 6 的」：看几号，写了农历的看农历。 */
const byNumber = (q: string): { rest: string; off: Off } | null => {
  if (/快递|物流|车牌|限号|门牌|手机号|电话/.test(q)) return null;
  const D = '[\\d零一二三四五六七八九]', END = '(?:的)?(?:日子|日期|那天|那几天|号|天)?的?', dv = (c: string) => (/\d/.test(c) ? Number(c) : CN.indexOf(c));
  const at = new RegExp(`(农历|阴历)?(?:只|要|选|挑|想|是)*(?:(?:尾数|尾号)(?:是|为|带|要|有)*(${D})(?:(?:或者?|和|跟|、|，)?(?:是)?(${D}))?|(?:带|逢)(${D})(?=的?(?:日子|日期|号|天))|(双|单)(?:数|号|日)(?!休|线|元|价|程|量|目|独|十))${END}`).exec(q);
  if (!at) return null;
  if (at[5] && /[红菜账订清名传货保]/.test(q[at.index - 1] ?? '')) return null; // 红单日期、账单日
  // 「不要带4的日子」：说的是让开
  const not = /(?:不|别|避开|躲开|除了|不想|不要|不能)(?:有|选|挑|是|要)*$/.exec(q.slice(0, at.index));
  const no = (d: string) => (at[1] ? lunarMD(d)?.[1] ?? 0 : Number(d.slice(8))), tail = [at[2], at[3]].filter(Boolean).map(dv), has = at[4] ? dv(at[4]) : -1, odd = at[5] === '单', L = at[1] ? '农历' : '';
  const ok = tail.length ? (d: string) => tail.includes(no(d) % 10) : has >= 0 ? (d: string) => String(no(d)).includes(String(has)) : (d: string) => no(d) % 2 === Number(odd);
  const say = `${L}${tail.length ? `尾数是 ${tail.join('、')} 的` : has >= 0 ? `带 ${has} 的` : odd ? '单数' : '双数'}日子`;
  const all = Array.from({ length: L ? 30 : 31 }, (_, i) => i + 1).filter((n) => (tail.length ? tail.includes(n % 10) : String(n).includes(String(has))));
  if (not) { return { rest: `${q.slice(0, not.index)}${q.slice(at.index + at[0].length)}`.replace(/^[，、]|[，、]$/g, '') || q, off: { ok: (d) => !ok(d), say: `避开${say}`, list: at[5] ? `下面只列${L}${odd ? '双' : '单'}数日子` : `${L}每月 ${all.join('、')} 日不推` } }; }
  return { rest: `${q.slice(0, at.index)}${q.slice(at.index + at[0].length)}`.replace(/^[，、]|[，、]$/g, '') || q, off: { ok, say: `只要${say}`, list: at[5] ? `下面只列${say}` : `下面只列${L}每月 ${all.join('、')} 日` } };
};
/** 把「避开周末」这样的半句拆出来：rest 是剩下的话 */
function split1(q: string, today: string): { rest: string; off: Off | null } {
  const a = isAsk(q);
  const num = byNumber(q);
  if (num) return num;
  // 「正月不能剃头，那哪天剃」「清明不去，别的日子扫墓」
  const swap = new RegExp(`^(${WS})(?:不(?:能|可以|去|宜|让|好))([^，]{0,5})，(?:那|就|改|换)*(?:哪天|(?:别的|其他|其它|另外)的?(?:日子|时间|时候|几?天)?)?(.*)$`).exec(q), away = swap && daysIn(swap[1], today);
  if (away?.at) return { rest: swap![2] || swap![3], off: { ok: (d) => !away.hit(d), say: `避开${swap![1]}`, list: `${mdShort(away.at.from)}到${mdShort(away.at.to)}不推` } };
  let m = NO_PRE.exec(a) ?? ((x) => (x && /[号日]|初.|廿|周.|星期|礼拜/.test(x[3]) ? x : null))(NO_WHY.exec(a)), no = !!m, at = 0, len = 0, words = '';
  if (m && /别$/.test(m[2]) && /[特告分级区性道辨个]/.test(m[1])) m = null, no = false;
  if (m) at = m.index + m[1].length, len = m[0].length - m[1].length, words = m[3];
  else if ((m = NO_LATE.exec(a)) && /[号日]|初|周|星期|礼拜/.test(m[1] ?? m[2])) no = true, at = m.index, len = m[0].length, words = m[1] ?? m[2];
  else if ((m = ONLY_PRE.exec(a)) && /周|星期|礼拜|双休|日/.test(m[1])) at = m.index, len = m[0].length, words = m[1]; // 「平时要上班，只有周六能搬」：听后半句
  else if ((m = NO_POST.exec(a)) && !(/出差/.test(m[0]) && /哪[天日](?:走|去|出发|动身|启程|飞|上路)/.test(a)) /* 「8到12号出差，哪天走」：问的就是这几天 */ && !/[他她](?:们)?$/.test(a.slice(0, m.index)) /* 「他下周出差」说的是他 */ && !/[他她]/.test(m[0])) {
    // 「二月份，3号到7号不行」：不行的是后面那几天，前头是另一样
    const ps = m[1].split('，'), kind = (x: string): string => (/月.*[到至-].*月/.test(x) ? 'r' : /[\d一二三四五六七八九十][日号]|初[一二三四五六七八九十]/.test(x) ? 'd' : /周|星期|礼拜|工作日|平日/.test(x) ? 'w' : /月/.test(x) ? 'm' : 'f'), last = kind(ps[ps.length - 1]), cut = ps.map(kind).lastIndexOf(ps.map(kind).filter((k) => k !== last).pop() ?? '') + 1 || (ps.length > 1 && /[到至~-]$/.test(a.slice(0, m.index)) ? 1 : 0), skip = ps.slice(0, cut).join('，').length + (cut ? 1 : 0);
    no = true, at = m.index + skip, len = m[0].length - skip, words = m[1].slice(skip);
  }
  else if ((m = ONLY_PRE.exec(a) ?? ONLY_POST.exec(a) ?? (/(?:第.|头一?|最后一?)个?(?:工作日|上班日)/.test(a) ? null : /(工作日|上班日|平日)里?/.exec(a)) ?? /^((?:周|星期|礼拜)一[到至](?:周|星期|礼拜)?[三四五])/.exec(a) /* 「周一到周四安排搬家」：每周那几天 */)) at = m.index, len = m[0].length, words = m[1];
  if (!m) return { rest: q, off: null };
  let r = daysIn(words, today);
  if (no && r?.wk?.size === 7 && words.includes('，')) { const w1 = words.slice(0, words.lastIndexOf('，')); len -= words.length - w1.length; words = w1; r = daysIn(words, today); } // 「不要周末，工作日去办」
  // 「只能五一办」说的是哪一天，不是每周那几天：当时间认；头一句是「不想在周末上班」这类、后面没别的事的，不拆
  if (!r || (!no && !r.wk) || (r.wk && !no && r.at)) return { rest: no ? q : q.replace(/只能|只有/, ''), off: null };
  const rest = `${q.slice(0, at)}${q.slice(at + len)}`.replace(/^[，、]|[，、]$/g, '');
  const left = r.wk && !r.at ? new Set([0, 1, 2, 3, 4, 5, 6].filter((i) => r.wk!.has(i) !== no)) : null;
  if (left && !left.size) return { rest: q, off: null };
  const short = mdShort;
  const say = no ? `避开${words.replace(/里头?$|的?时候$/, '').replace(/，/g, '、')}` : `只要${wkSay(r.wk!)}`;
  return { rest: rest || q, off: { ok: (d) => r.hit(d) !== no, say, list: left && r.more && no ? `${say.slice(2)}都不推` : left ? (left.size > 4 && !/01234$/.test([...left].sort().join('')) ? `${wkSay(r.wk!)}不推` : `下面只列${no || left.size !== 2 ? wkSay(left) : wkSay(left).replace('周末', '周六、周日')}`) : r.at ? `${r.at.from === r.at.to ? short(r.at.from) : `${short(r.at.from)}到${short(r.at.to)}`}${r.wk ? `和${wkSay(r.wk)}` : ''}不推` : `${no ? say.slice(2) : '别的日子'}不推` } };
}
/** 「周五不推」和「每月 13 日不推」并成一句 */
export const both = (a: string, b: string): string => (/不推$/.test(a) && /不推$/.test(b) ? `${a.replace(/(?:都)?不推$/, '')}、${b.replace(/都?不推$/, '')}都不推` : /^下面只列/.test(a) && /^下面只列/.test(b) ? `${a}，还得是${b.slice(4)}` : `${a}；${b.replace(/^下面/, '')}`);
/** 一句里能说好几样（「2月不要，3月也不要」「周末不行，避开春节」），一样样拆，都要守。空格也当停顿。 */
export function splitParts(q0: string, today: string): { rest: string; off: Off | null } {
  const q = tidyQ(q0), spaced = pauses(q0);
  let r = split1(spaced, today);
  if (!r.off) r = split1(q, today);
  if (!r.off) return r;
  let { rest, off } = r;
  const some = Array.from({ length: 400 }, (_, i) => addDays(today, i)), more = (x: Off, y: Off) => some.every((d) => !x.ok(d) || y.ok(d)); // 「周末不行，工作日哪天能搬」说的是一样东西
  for (let i = 0; i < 3; i++) { const m = split1(rest, today); if (!m.off || m.rest === rest) break; const [a, b]: [Off, Off] = [off!, m.off]; off = more(a, b) ? a : more(b, a) ? b : { ok: (d) => a.ok(d) && b.ok(d), say: `${a.say}、${a.say.slice(0, 2) === b.say.slice(0, 2) ? b.say.slice(2) : b.say}`, list: both(a.list, b.list) }; rest = m.rest; }
  rest = rest.replace(/^(?:，|别的|其他|其它|另外)(?:的?(?:日子|时间|时候|几?天))(?:都行|都可以)?/, '') || rest;
  return { rest: q.includes('，') ? rest : rest.replace(/，/g, '') || q, off };
}
/** 几点那段才行：「下午」「晚上」「三点以后」「下班后」。a、b 是钟点；时辰整个落在里头才算。半夜、凌晨不认（多半不是在挑钟点）。 */
const PARTS: [RegExp, number, number][] = [[/(?:清早|一早|早上|早晨)(?!班|餐|饭)/, 5, 11], [/上午/, 7, 11], [/中午/, 11, 13], [/傍晚/, 17, 21], [/下午(?!茶)/, 13, 19], [/晚上(?!线|班)|[今明]晚|下了?班(?:之|以)?后/, 17, 23]];
export function askHour(q0: string): Hours | null {
  const q = tidyQ(q0), hn = '(\\d{1,2}|[一二两三四五六七八九十]{1,3})', pm = '(早上|上午|中午|下午|傍晚|晚上|今晚|明晚)?';
  const to24 = (w: string | undefined, h: number, m?: string) => (h < 12 && (/下午|傍晚|晚/.test(w ?? '') || (/中午/.test(w ?? '') && h < 5) || (!w && h < 7)) ? h + 12 : h) + (m ? 0.5 : 0);
  let m = new RegExp(`${pm}${hn}点(?:钟)?(半)?(?:到|至|-|~)${pm}${hn}点(?:钟)?(半)?`).exec(q);
  if (m) { const a = to24(m[1], n(m[2]), m[3]), b = to24(m[4] ?? m[1], n(m[5]), m[6]); if (b > a) return { a, b, say: m[0] }; }
  if ((m = new RegExp(`${pm}${hn}点(?:钟)?(半)?(?:之|以|过)?(前|后)`).exec(q))) { const h = to24(m[1], n(m[2]), m[3]); return h > 24 ? null : m[4] === '后' ? { a: h, b: 23, say: m[0] } : { a: 5, b: h, say: m[0] }; }
  if ((m = new RegExp(`${pm}${hn}点(?:钟)?(半)?(?!多|几|好|儿)`).exec(q))) { const h = to24(m[1], n(m[2]), m[3]), a = Math.floor((h + 1) / 2) * 2 - 1; if (h > 4 && h < 23) return { a, b: a + 2, say: m[0] }; } // 说了钟点的，那个时辰能用才算
  for (const [re, a, b] of PARTS) if ((m = re.exec(q))) return { a, b, say: m[0] };
  return null;
}
/** 说了、但这里按不上的条件：直说没按，不装作按了。 */
export const UNMET = /(?:不|别|避开)?下[雨雪]|天气好?|晴天|天晴|暖和|凉快|不[冷热]|人少|人不多|不堵车?|便宜|打折|优惠|(?:过完|过了)(?:生日|周年|纪念日)|(?:生日|周年|纪念日|生理期|大姨妈|姨妈期?|例假|经期|发工资|出月子|拿到年终奖|发年终奖)(?:前后|前[一二两三]天|(?:之|以)?[前后]|那天|当天|期间|走了|完)|(?:别|不|避开)(?:要)?冲(?:着|到)?[^，。的]{1,4}|(?:我们?|他|她|老公|老婆|爸妈?|妈妈?|孩子|大家|全家|客人|亲戚)都?(?:有空|有时间|放假|休息|在家)(?:的?(?:时候|那天|日子)|(?:之|以)?[前后](?!面|天))?/;
/** 分开的几天：「9 号或者 19 号」「初六或者十六」「下周二和下周四」「一月或者三月」。中间说「到」的是一段，不归这里。 */
export function fewDays(q: string, today: string): Span | null {
  const y0 = Number(today.slice(0, 4)), m0 = Number(today.slice(5, 7)), ym = /(20\d\d)年|(明年|来年)|(后年)/.exec(q), base = ym ? (ym[1] ? Number(ym[1]) : y0 + (ym[2] ? 1 : 2)) : y0;
  const LD = '初[一二三四五六七八九十]|廿[一二三四五六七八九]?|三十|[一二]?十[一二三四五六七八九]?', SEP = '(?:，|、|或者?|还是|和|跟|与|及|要不)*';
  const solar = '(?:(下下个?|下个?|这个?|本)月(?:的)?|(\\d{1,2}|[一二三四五六七八九十]{1,2})月(?:的)?)?(\\d{1,2}|[二三]?十?[一二三四五六七八九]|[二三]?十)[日号]', lunar = `(?:农历|阴历)?(?:(正|冬|腊|[一二三四五六七八九十]{1,2})月)?(${LD})(?![月日号天个])`, week = '(?:(下下|下|这|本)个?)?(?:周|星期|礼拜)([一二三四五六日天])(?![岁年])', word = '(今天|明天|大后天|后天)';
  const list = (one: string, many = one) => new RegExp(`(?:${one})(?:${SEP}(?:${many}))+`).exec(q);
  const say = (m: RegExpExecArray) => (ym && !m[0].includes(ym[0]) && q.startsWith(ym[0]) ? ym[0] : '') + m[0];
  const pack = (m: RegExpExecArray, ds: string[]): Span | null => { const days = [...new Set(ds)].filter((d) => d >= today).sort(); return days.length > 1 && m[0].length > 2 ? { from: days[0], to: days[days.length - 1], say: say(m), days } : null; };
  if (/[日号期周一二三四五六七八九十\d初](?:到|至|~|-)(?:下?周|星期|礼拜|初|廿)?[\d一二三四五六七八九十]/.test(q) || /每个?(?:周|星期|礼拜|月)/.test(q)) return null;
  const twice = /([^，。\d]{2,4})(还是|或者?|和)([^，。]{2,8})\1/.exec(q); // 「下周四面试还是下周五面试」
  if (twice) return fewDays(`${q.slice(0, twice.index)}${twice[2]}${twice[3]}${twice[1]}${q.slice(twice.index + twice[0].length)}`, today);
  let m = list(solar);
  if (m) {
    let mo = 0, yy = base;
    const ds = [...m[0].matchAll(new RegExp(solar, 'g'))].map(([, rel, mm, dd]) => {
      const d = n(dd);
      if (rel) { const k = m0 - 1 + (/下下/.test(rel) ? 2 : /下/.test(rel) ? 1 : 0); mo = (k % 12) + 1; yy = y0 + Math.floor(k / 12); } else if (mm) { mo = n(mm); yy = base > y0 || `${y0}-${p2(mo)}-${p2(d)}` >= today ? base : y0 + 1; }
      if (mo) return d <= lastDay(yy, mo) ? `${yy}-${p2(mo)}-${p2(d)}` : '';
      const k = d < Number(today.slice(8)) ? m0 : m0 - 1; // 没说哪个月的，各取往后头一个
      return d && d <= 31 && d <= lastDay(y0 + Math.floor(k / 12), (k % 12) + 1) ? `${y0 + Math.floor(k / 12)}-${p2((k % 12) + 1)}-${p2(d)}` : '';
    });
    return pack(m, ds);
  }
  if (/初|廿|农历|阴历|[正冬腊]月/.test(q) && (m = list(`(?:农历|阴历)?(?:(?:正|冬|腊|[一二三四五六七八九十]{1,2})月)?(?:${LD})(?![月日号天个])`)) && /初|廿|农历|阴历|[正冬腊]月/.test(m[0])) {
    let mo = 0;
    const from = new Date(`${base > y0 ? `${base}-01-10` : today}T12:00:00`);
    return pack(m, [...m[0].matchAll(new RegExp(lunar, 'g'))].flatMap(([, mm, dd]) => {
      const d = n(dd.replace('初', '').replace(/^廿$/, '二十').replace(/^廿/, '二十'));
      if (mm) mo = ({ 正: 1, 冬: 11, 腊: 12 } as Record<string, number>)[mm] ?? n(mm);
      return mo ? [nextLunarDay(from, mo, d)] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((x) => nextLunarDay(from, x, d)).filter(Boolean).sort().slice(0, 2) /* 没说哪个月的，看往后两个月 */;
    }));
  }
  if ((m = list(week))) {
    let rel: string | undefined;
    const mon = addDays(today, -wd(today));
    return pack(m, [...m[0].matchAll(new RegExp(week, 'g'))].map(([, r, c]) => { rel = r ?? rel; const d = addDays(mon, (rel === '下下' ? 14 : rel === '下' ? 7 : 0) + wkn(c)); return !rel && d < today ? addDays(d, 7) : d; }));
  }
  if ((m = list(word))) return pack(m, [...m[0].matchAll(new RegExp(word, 'g'))].map(([w]) => addDays(today, ['今天', '明天', '后天', '大后天'].indexOf(w))));
  // 一月或者三月：中间那个月不算；挨着的两个月照一段算
  if ((m = new RegExp(`(\\d{1,2}|[一二三四五六七八九十]{1,2})月?份?(?:，|、|或者?|还是|和|跟)+(\\d{1,2}|[一二三四五六七八九十]{1,2})月(?!\\d|[一二三四五六七八九十初廿])`).exec(q)) && !/农历|阴历/.test(q)) {
    const [a, b] = [n(m[1]), n(m[2])], ds = (mo: number) => { const yy = base > y0 || mo >= m0 ? base : y0 + 1; return Array.from({ length: lastDay(yy, mo) }, (_, i) => `${yy}-${p2(mo)}-${p2(i + 1)}`); };
    if (a >= 1 && b <= 12 && b >= 1 && a <= 12 && b - a > 1) return pack(m, [...ds(a), ...ds(b)]);
  }
  return null;
}

export function spanIn(q: string, today: string): Span | null {
  const y0 = Number(today.slice(0, 4)), noon = (d: string) => new Date(`${d}T12:00:00`);
  const ym = /(20\d\d)年?|(今年)|(明年|来年)|(后年)/.exec(q), y = ym ? (ym[1] ? Number(ym[1]) : y0 + (ym[2] ? 0 : ym[3] ? 1 : 2)) : undefined;
  const pre = ym?.[0] ?? '';
  const out = (from: string, to: string, say: string): Span | null => (!from || !to || to < today || to < from ? null : { from: from < today ? today : from, to, say: say.startsWith(pre) ? say : pre + say });
  /** 公历这一段，没说哪年的取往后头一回 */
  const at = (m1: number, d1: number, m2: number, d2: number, say: string) => {
    if (!(m1 >= 1 && m1 <= 12 && d1 >= 1 && d1 <= 31 && m2 >= 1 && m2 <= 12 && d2 >= 0)) return null; // 「三五号」这种换不成数的，当没说
    if (m1 === m2 && d1 === d2 && d1 > lastDay(y ?? (`${y0}-${p2(m1)}-${p2(d1)}` < today ? y0 + 1 : y0), m1)) return null; // 「4月31号」「2027 年 2月29号」没有这一天，不悄悄换成月底
    const mk = (yy: number): [string, string] => { const y2 = m2 < m1 ? yy + 1 : yy; return [`${yy}-${p2(m1)}-${p2(Math.min(d1, lastDay(yy, m1)))}`, `${y2}-${p2(m2)}-${p2(d2 ? Math.min(d2, lastDay(y2, m2)) : lastDay(y2, m2))}`]; };
    const [a0, b0] = mk(y0), gone = b0 < today || (m2 > m1 && a0 < addDays(today, -25) && b0 < addDays(today, 10)); // 年底说「9月到12月」，说的是明年
    const [a, b] = y !== undefined ? mk(y) : gone ? mk(y0 + 1) : [a0, b0];
    return out(a, b, say);
  };
  /** 一个日子（或节）带的「前后、之前、以后」 */
  const TAIL = '(前后|左右|附近|那几天|(?:之|以)?前(?!面)|(?:之|以|过)?后(?!面(?!试))|过完|过了|(?:考|结束)?完(?![工成婚]))?';
  const round = (d: string, len: number, tail: string | undefined, say: string) => {
    const end = addDays(d, len - 1), t = tail ?? '';
    return /前后|左右|附近|那几天/.test(t) ? out(addDays(d, -4), addDays(end, 4), say) : /前/.test(t) ? out(before(d), addDays(d, -1), say) : /后|过|完/.test(t) ? out(addDays(d, len), addDays(end, 30), say) : out(d, end, say);
  };

  /** 「夏至前」：从今天起到那天，都算 */
  const before = (_d: string) => today;
  let m: RegExpExecArray | null;
  // 春节前一周、中秋前一天、国庆后三天
  if ((m = new RegExp(`(.{2,8}?)(?:之|以)?(前|后)的?(${NUM})个?(天|周|星期|礼拜)`).exec(q)) && !/^\\d+[个]?$|最$/.test(m[1])) {
    const s = spanIn(m[1], today), at = s && m[1].endsWith(s.say) ? s.say : m.index ? '' : m[1] /* 「从广州回湖南 除夕前两天」只取除夕 */, w = `${at}${m[0].slice(m[1].length)}`, k = n(m[3]) * (m[4] === '天' ? 1 : 7);
    const was = m[2] === '后' && at ? spanIn(m[1], addDays(today, -k)) : null, still = was && out(addDays(was.to, 1), addDays(was.to, k), w); // 今天就在「圣诞后一周」里
    if (still) return still;
    if (s && at) return m[2] === '前' ? out(addDays(s.from, -k), addDays(s.from, -1), w) : out(addDays(s.to, 1), addDays(s.to, k), w);
  }
  // 过完年、过了中秋：从那以后找
  if ((m = /过[完了](?:大|这个)?年|年(?:都|就)?过[完了]/.exec(q)) && !/明年|后年|20\d\d/.test(m[0])) { const s = spanIn(`${pre}年后`, today); return s && { ...s, say: m[0].replace(/再|就|，/g, '') }; }
  if ((m = /过[完了](?:正月|大年)?十五/.exec(q))) return spanIn('正月十五以后', today) && { ...spanIn('正月十五以后', today)!, say: m[0] };
  if ((m = /[过等](?:过)?[完了](.{2,5})/.exec(q))) { const s = spanIn(m[1], today); if (s) return out(addDays(s.to, 1), addDays(s.to, 30), `过完${s.say}`); }
  // 农历：农历二月、三月初八、腊月二十八、八月十五、大年初六；写了月却没写日的是那一整个月
  m = new RegExp(`(?:农历|阴历|旧历)的?闰?(正|冬|腊|元|${NUM})月(初[一二三四五六七八九十]|廿[一二三四五六七八九]?|三十|[一二]?十[一二三四五六七八九]?|\\d{1,2})?[日号]?${TAIL}`).exec(q) ?? /([二三五六七九])月(?=\1)([二三五六七九])(?![日号月十])()/.exec(q) /* 三月三、六月六说的是农历 */
    ?? new RegExp(`(正|冬|腊)月(初[一二三四五六七八九十]|廿[一二三四五六七八九]?|三十|[一二]?十[一二三四五六七八九]?|\\d{1,2})[日号]?${TAIL}`).exec(q)
    ?? new RegExp(`([一二三四五六七八九十]{1,2})月(初[一二三四五六七八九十]|廿[一二三四五六七八九]?)${TAIL}`).exec(q)
    ?? (/(?:大|过)?年(?:廿|二十)[三四五六七八九]/.test(q) ? /(腊?)(?:大|过)?年((?:廿|二十)[三四五六七八九])()/.exec(q.replace(/(大|过)?年(?=廿|二十)/, '腊年')) : null) ?? new RegExp(`(八)月(十五)(?![日号])${TAIL}`).exec(q) ?? new RegExp(`()(?:大?年|正月|过年)(初[一二三四五六七八九十]|十[一二三四五六](?!月))${TAIL}`).exec(q)
    ?? (/月初|年初/.test(q) ? null : new RegExp(`()(?:^|[^月年])(初[一二三四五六七八九十])(?!中|次|恋|步|始)${TAIL}`).exec(q));
  if (m) {
    const near = !m[1] && !/年|正/.test(m[0]) && addDays(today, 75) < nextLunarDay(noon(today), 1, 1) ? undefined : 1; // 只说「初八」：年前这两个月说的是正月，别的时候是下一个初八
    const mo = m[1] ? ({ 正: 1, 元: 1, 冬: 11, 腊: 12 } as Record<string, number>)[m[1]] ?? n(m[1]) : near, d = m[2] ? n(m[2].replace(/初/, '').replace(/^廿$/, '二十').replace(/^廿/, '二十')) : 0;
    const base = noon(y !== undefined && y > y0 ? (mo ?? 0) > 10 ? `${y}-03-01` : `${y}-01-10` : today);
    if (mo === undefined) return round([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((x) => nextLunarDay(noon(today), x, d)).filter(Boolean).sort()[0], 1, m[3], m[2]);
    if (mo > 12 || d > 30) return null;
    const say = m[0].replace('腊年', '年').replace(/^[^农阴旧正冬腊一二三四五六七八九十大年过初]/, '');
    // 初一到十五、初八初九：后面还有一个日子的，算到那天
    const two = m[3] ? null : /^(?:到|至|-|~)(?:正月|农历)?(初[一二三四五六七八九十]|廿[一二三四五六七八九]?|三十|[一二]?十[一二三四五六七八九]?)(?!月|[天个])/.exec(q.slice(m.index + m[0].length)), d2 = two ? n(two[1].replace('初', '').replace(/^廿/, '二十')) : 0;
    if (d && d2 > d) { const a = nextLunarDay(base, mo, d); return out(a, addDays(a, d2 - d), say + two![0]); }
    if (d) return round(nextLunarDay(base, mo, d), 1, m[3], say);
    const b0 = nextLunarDay(base, mo, 30), a = nextLunarDay(base, mo, 1), more = m[3] ? null : new RegExp(`^(?:和|跟|、|到|至|或者?)(?:农历|阴历)?(正|冬|腊|${NUM})月(?![初廿十\\d])`).exec(q.slice(m.index + m[0].length)); // 「农历二月和三月」
    const b = more && a ? nextLunarDay(noon(a), ({ 正: 1, 冬: 11, 腊: 12 } as Record<string, number>)[more[1]] ?? n(more[1]), 30) : b0;
    return m[3] ? round(a > b ? today : a, 29, m[3], say) : out(a > b ? today : a, b, say + (more?.[0] ?? ''));
  }
  if ((m = new RegExp(`(20\\d\\d)[./-](\\d{1,2})[./-](\\d{1,2})[日号]?${TAIL}`).exec(q))) { const d = `${m[1]}-${p2(n(m[2]))}-${p2(n(m[3]))}`; return Number.isNaN(Date.parse(d)) ? null : round(d, 1, m[4], m[0]); }
  // 下个月三号、本月30号；10号到15号、1号和3号
  if ((m = new RegExp(`(这个?|本|下下个?|下个?)月(\\d{1,2}|[二三]?十?[一二三四五六七八九]|[二三]?十)[日号]?(?:(?:到|至|-|~)(\\d{1,2}|[二三]?十?[一二三四五六七八九]|[二三]?十))?[日号]${TAIL}`).exec(q))) { const k = /下下/.test(m[1]) ? 2 : /下/.test(m[1]) ? 1 : 0, mo = Number(today.slice(5, 7)) - 1 + k, a = `${y0 + Math.floor(mo / 12)}-${p2((mo % 12) + 1)}-01`, last = lastDay(Number(a.slice(0, 4)), (mo % 12) + 1); if (m[3] && n(m[3]) > n(m[2]) && n(m[2]) <= last) return out(addDays(a, n(m[2]) - 1), addDays(a, Math.min(n(m[3]), last) - 1), m[0]); /* 「下个月8号-12号」 */ return n(m[2]) > lastDay(Number(a.slice(0, 4)), (mo % 12) + 1) ? null : round(addDays(a, n(m[2]) - 1), 1, m[4], m[0]); }
  if ((m = new RegExp(`(?:^|[^\\d月./一二两三四五六七八九十-])(${NUM})[日号](?:到|至|-|~)(${NUM})[日号]`).exec(q)) && n(m[2]) > n(m[1])) { const mo = Number(today.slice(5, 7)) + (n(m[2]) < Number(today.slice(8)) ? 1 : 0), a = `${mo > 12 ? y0 + 1 : y0}-${p2(mo > 12 ? 1 : mo)}-`; return n(m[2]) < 32 ? out(a + p2(n(m[1])), a + p2(n(m[2])), m[0].replace(/^[^\d一二三四五六七八九十]/, '')) : null; }
  if ((m = /(?:^|[^\d.])(\d{1,2})[./](\d{1,2})[日号]?(?:到|至|-|—|~)(\d{1,2})[./](\d{1,2})(?![\d.])/.exec(q))) return at(n(m[1]), n(m[2]), n(m[3]), n(m[4]), m[0].replace(/^[^\d]/, ''));
  if ((m = /(今年|这个?月|本月|月)最后[几两三]天/.exec(q))) { const e = m[1] === '今年' ? `${y0}-12-31` : `${today.slice(0, 8)}${lastDay(y0, Number(today.slice(5, 7)))}`; return out(addDays(e, -6), e, m[0]); }
  if ((m = /第?([一二三四1-4])季度/.exec(q))) { const k = n(m[1]) * 3; return at(k - 2, 1, k, 0, m[0]); }
  // 5月1日到7日、1月10号左右；只说几号的
  m = new RegExp(`(${NUM})月(${NUM})[日号]?(?:到|至|-|—|~)(?:(${NUM})月)?(${NUM})[日号]?`).exec(q);
  if (m && !/农历|阴历/.test(q)) return at(n(m[1]), n(m[2]), n(m[3] ?? m[1]), n(m[4]), m[0]);
  m = new RegExp(`(\\d{1,2}|[一二三四五六七八九十]{1,2})月(\\d{1,2}|[一二三四五六七八九十]{1,3})[日号]?(?!月)${TAIL}`).exec(q) ?? new RegExp(`()(?:^|[^\\d./-])(\\d{1,2})[日号]${TAIL}`).exec(q) ?? new RegExp(`()(?:^|[^月农一二三四五六七八九十])((?:[二三]?十)?[一二三四五六七八九]|[二三]?十)[号](?!线|楼|院|店|门)${TAIL}`).exec(q);
  if (!m && (m = new RegExp(`(?:^|[^\\d.])(\\d{1,2})[./](\\d{1,2})(?![\\d.折万元亿米%倍岁块斤克寸]|小时|公里)${TAIL}`).exec(q)) && (n(m[1]) > 12 || n(m[2]) > 31 || !n(m[2]))) m = null; // 3.18
  if (m && !/农历|阴历|初/.test(m[0] + q.slice(0, m.index))) {
    const d = n(m[2]), mo = m[1] ? n(m[1]) : Number(today.slice(5, 7)) + (d < Number(today.slice(8)) ? 1 : 0), yy = mo > 12 ? y0 + 1 : undefined, one = yy ? out(`${yy}-01-${p2(d)}`, `${yy}-01-${p2(d)}`, m[0]) : at(mo, d, mo, d, m[0]);
    return one && d <= 31 ? round(one.from, 1, m[3], m[0].replace(/^[^\d一二三四五六七八九十]/, '')) : null;
  }
  // 「4月以后」说的是四月起，「4个月以后」才是过四个月
  if ((m = /(?:^|[^\d.])(1[0-2]|[1-9]|十[一二]?|[一二三四五六七八九])月份?(?:之|以)?后/.exec(q)) && !/农历|阴历/.test(q)) { const k = n(m[1]); return at(k, 1, (k + 1) % 12 + 1, 0, m[0].replace(/^[^\d一二三四五六七八九十]/, '')); }
  // 几天内、半个月内、三天后
  m = new RegExp(`(半|${NUM})个?(天|日|周(?![岁年末])|星期|礼拜|月|年)(?:之|以)?(内|里|后)`).exec(q);
  if (m && !(m[2] === '月' && m[3] !== '后' && !/个|半|两|几/.test(m[0])) /* 「五月里」是五月 */) { const len = (m[1] === '半' ? 0.5 : n(m[1])) * (/天|日/.test(m[2]) ? 1 : m[2] === '月' ? 30 : m[2] === '年' ? 365 : 7); return m[3] === '后' ? /月/.test(m[2]) && !/[之以]后/.test(m[0]) ? out(addDays(today, Math.round(len) - (len < 30 ? 2 : 5)), addDays(today, Math.round(len) + (len < 30 ? 5 : 10)), m[0]) /* 「半个月后」说的是那前后几天，不是往后一个月 */ : out(addDays(today, len), addDays(today, len + (/年/.test(m[2]) || /[之以]后/.test(m[0]) ? 30 : 7)), m[0]) : out(today, addDays(today, len), m[0]); }
  m = new RegExp(`(?:最近|未来|接下来|往后|这|近)的?(半|${NUM})个?(天|周|星期|礼拜|月)`).exec(q);
  if (m) return out(today, addDays(today, (m[1] === '半' ? 0.5 : n(m[1])) * (m[2] === '天' ? 1 : m[2] === '月' ? 30 : 7)), m[0]);
  // 周
  m = /第[一二三四最]个?(?:周|星期|礼拜)/.test(q) ? null : /(?:(下下|下|这|本)个?)?(?:周|星期|礼拜)(末|[一二三四五六日天])(?![岁年])(?:(?:还是|或者?|和|跟|、|到|至|-)?(?:这|本|下)?(?:周|星期|礼拜)?([二三四五六日天])(?![月十]))?((?:之|以)?[前后](?!面(?!试)))?/.exec(q) ?? /(下下|下|这|本)个?(?:周|星期|礼拜)(?![岁年])()/.exec(q);
  if (m) {
    const mon = addDays(today, -wd(today) + (m[1] === '下下' ? 14 : m[1] === '下' || (!m[1] && m[2] === '末' && wd(today) === 6) /* 周日说「周末」，说的是下一个 */ ? 7 : 0));
    if (!m[2]) return out(mon, addDays(mon, 6), m[0]);
    const i = m[2] === '末' ? 5 : '一二三四五六日天'.indexOf(m[2]) % 7 + (m[2] === '天' ? 6 : 0), a = addDays(mon, i), b = m[2] === '末' ? addDays(a, 1) : m[3] ? addDays(a, Math.max(0, wkn(m[3]) - i)) : a;
    if (m[4]) { const a1 = !m[1] && b < today ? addDays(a, 7) : a, b1 = !m[1] && b < today ? addDays(b, 7) : b; return (/前/.test(m[4]) ? out(today, addDays(a1, -1), m[0]) : out(addDays(b1, 1), addDays(b1, 14), m[0])) ?? out(a1, b1, m[0]); }
    return !m[1] && b < today ? out(addDays(a, 7), addDays(b, 7), m[0]) : out(a, b, m[0]);
  }
  // 这几天
  if ((m = /(今天|明天|后天)(?:或者?|还是|和|跟|、)(明天|大?后天)/.exec(q))) { const k = ['今天', '明天', '后天', '大后天']; return out(addDays(today, k.indexOf(m[1])), addDays(today, k.indexOf(m[2])), m[0]); }
  m = /大后天|今明(?:两天)?|明后(?:两)?天|今[天晚日早]|明[天晚日早]|后天|[这近]两天|[这近]几天|过几天|过两天/.exec(q);
  if (m) { const k = m[0]; if (/今明|明后/.test(k)) return out(addDays(today, /今/.test(k) ? 0 : 1), addDays(today, /今/.test(k) ? 1 : 2), k); const i = /大后天/.test(k) ? 3 : /^后天/.test(k) ? 2 : /^明/.test(k) ? 1 : 0; return /[两几]天/.test(k) ? out(addDays(today, /过/.test(k) ? 2 : 0), addDays(today, /过/.test(k) ? 7 : /两/.test(k) ? 2 : 5), k) : out(addDays(today, i), addDays(today, i), k); }
  // 年前、年后；农历整月
  const spring = (yy?: number) => nextLunarDay(noon(yy === undefined ? today : `${yy}-01-10`), 1, 1);
  if ((m = /(?:过|春节|新)?年前(?!后)|(?:过|新)?年后|(?:春|过)?节前(?!后)|(?:春|过)?节后/.exec(q)) && !/国庆|五一|劳动|中秋|端午|元旦|元宵|情人|妇女|儿童|圣诞|重阳|七夕|清明|小年|明年后|后年/.test(q)) { const s = spring(y); return /后/.test(m[0]) ? out(addDays(s, 5), addDays(s, 34), m[0]) : out(before(s), addDays(s, -1), m[0]); }
  // 大写的双十一先认，免得当成十一
  for (const [re, mo, d, len] of [...FEST].sort((a, b) => Number(/双/.test(b[0].source)) - Number(/双/.test(a[0].source)))) if ((m = new RegExp(`(?:${re.source})(?:节|假期|放假)?${TAIL}`).exec(q)) && !/[二三]十一/.test(q)) { const one = at(mo, d, addDays(`2027-${p2(mo)}-${p2(d)}`, len - 1).slice(5, 7) === p2(mo) ? mo : mo + 1, d + len - 1, m[0]); return one && round(one.from <= today && one.to > one.from && one.from === today ? addDays(one.to, 1 - len) : one.from, len, m[1], m[0]); }
  for (const [re, mo, d, len] of LUNAR) if ((m = new RegExp(`(?:${re.source})(?:节|假期|放假)?${TAIL}`).exec(q))) return round(nextLunarDay(noon(y !== undefined && y > y0 ? (mo === 12 ? `${y}-01-01` : `${y}-01-10`) : today), mo, d), len, /放假那几天/.test(m[0]) ? '' : m[1], m[0]);
  m = new RegExp(`(?:农历|阴历)?(正|冬|腊)月${'(初|底)?'}`).exec(q);
  if (m) { const mo = { 正: 1, 冬: 11, 腊: 12 }[m[1] as '正']!, a = nextLunarDay(noon(y !== undefined && y > y0 ? `${y}-${mo > 10 ? '03' : '01'}-01` /* 明年腊月，是明年末尾那个 */ : today), mo, 1), b = nextLunarDay(noon(y !== undefined && y > y0 ? `${y}-${mo > 10 ? '03' : '01'}-01` : today), mo, 30); return a > b ? out(today, b, m[0]) : out(a, b, m[0]); }
  m = new RegExp(`(${TERMS.join('|')})节?${TAIL}`).exec(q);
  if (m) return round(nextTerm(y !== undefined && y > y0 ? `${y}-01-01` : today, m[1]), 1, m[2], m[0]);
  // 月
  const third = (yy: number, mo: number, part: string | undefined, say: string) => { const a = `${yy}-${p2(mo)}-`; const [s, e] = !part ? [1, 0] : /中下/.test(part) ? [11, 0] : /上中/.test(part) ? [1, 20] : /初|上旬/.test(part) ? [1, 10] : /中/.test(part) ? [11, 20] : [21, 0]; return out(a + p2(s), a + p2(e || lastDay(yy, mo)), say); };
  const PARTS = '(初|中下旬|上中旬|上旬|中旬?|底|末|下旬)?';
  // 四月底五月初；这个月最后一天、下个月第一天
  m = new RegExp(`(?:(${NUM})|(这个|本|下个?))?月(?:底|末)(?:到|至|或者?|、|，)?(?:(${NUM})|(下个?))?月初`).exec(q);
  if (m) { const a = m[1] ? n(m[1]) : (Number(today.slice(5, 7)) - 1 + (/下/.test(m[2] ?? '') ? 1 : 0)) % 12 + 1; return at(a, 21, m[3] ? n(m[3]) : a % 12 + 1, 10, m[0]); }
  m = new RegExp(`(?:(${NUM})|(这个|本|下个?))月(?:的|份)*(?:(最后)|第)[一1](天|个?(?:周|星期|礼拜))`).exec(q);
  if (m) { const mo = m[1] ? n(m[1]) : (Number(today.slice(5, 7)) - 1 + (/下/.test(m[2] ?? '') ? 1 : 0)) % 12 + 1, whole = at(mo, 1, mo, 0, m[0]), l = m[4] === '天' ? 0 : 6; return whole && (m[3] ? out(addDays(whole.to, -l), whole.to, m[0]) : at(mo, 1, mo, 1 + l, m[0])); }
  m = new RegExp(`(这个?|本|下下个?|下个?)月${PARTS}`).exec(q) ?? /()月(初|中|底|末)/.exec(q) ?? /()(上旬|中旬|下旬)/.exec(q);
  if (m && !/\d月|[一二三四五六七八九十]月/.test(q)) {
    const k = /下下/.test(m[1]) ? 2 : /下/.test(m[1]) ? 1 : 0, mo0 = Number(today.slice(5, 7)) - 1 + k, r = third(y0 + Math.floor(mo0 / 12), (mo0 % 12) + 1, m[2], m[0]);
    if (r || m[1]) return /[底末旬](?:之|以)?前/.test(q) && r ? { ...r, from: today, say: `${r.say}前` } : r;
    return third(y0 + Math.floor((mo0 + 1) / 12), ((mo0 + 1) % 12) + 1, m[2], m[0]); // 这个月的月初已经过了，说的是下个月的
  }
  m = new RegExp(`(${NUM})月?(?:份)?(?:到|至|或者?|还是|和|跟|、|-|~)(${NUM})月`).exec(q);
  if (m) return at(n(m[1]), 1, n(m[2]), 0, m[0]);
  if ((m = /([一二三四五六七八九])([二三四五六七八九十])月份?/.exec(q)) && n(m[2]) === n(m[1]) + 1) return at(n(m[1]), 1, n(m[2]), 0, m[0]); // 三四月份
  m = new RegExp(`(\\d{1,2}|[一二三四五六七八九十]{1,2}|元)月份?${PARTS}((?:之|以)?[前后])?`).exec(q);
  if (m) {
    const mo = m[1] === '元' ? 1 : n(m[1]), one = at(mo, 1, mo, 0, m[0]);
    if (!one) return null;
    const yy = Number(one.to.slice(0, 4));
    if (m[3]) return /前/.test(m[3]) ? out(today, m[2] ? one.to : addDays(`${yy}-${p2(mo)}-01`, -1), m[0]) : out(m[2] ? addDays(one.to, 1) : one.from, addDays(one.to, 31), m[0]);
    return third(yy, mo, m[2], m[0]) ?? (y === undefined ? third(yy + 1, mo, m[2], m[0]) : null);
  }
  for (const [re, m1, d1, m2, d2] of PART) if ((m = new RegExp(`(?:${re.source})${TAIL}`).exec(q))) {
    const s0 = at(m1, d1, m2, d2, m[0]), s = s0 && y === undefined && !/年底|年末/.test(m[0]) && Date.parse(s0.to) - Date.parse(today) < 14 * 864e5 ? { ...s0, from: `${y0 + 1}${addDays(`2027-${p2(m1)}-${p2(d1)}`, 0).slice(4)}`, to: `${y0 + (m2 < m1 ? 2 : 1)}-${p2(m2)}-${p2(d2)}` } : s0; // 十二月底说「下半年」，说的是明年的
    if (!s || !m[1]) return s;
    return /年[底末]/.test(m[0]) && /前(?!后)/.test(m[1]) ? out(today, s.to, m[0]) : /前(?!后)/.test(m[1]) ? out(before(s.from), addDays(s.from, -1), m[0]) : /后(?!面)/.test(m[1]) && !/前后/.test(m[1]) ? /^[入开]/.test(m[0]) ? { ...s, say: m[0] } /* 入秋以后：从入秋算 */ : out(addDays(s.to, 1), addDays(s.to, 31), m[0]) : s;
  }
  if ((m = /寒假(?:之|以)?前/.exec(q))) return spanIn('1月15号前', today) && { ...spanIn('1月15号前', today)!, say: m[0] };
  if ((m = /冬天|冬季|入冬|寒假/.exec(q))) return /寒假/.test(m[0]) ? at(1, 15, 2, 20, m[0]) : at(12, 1, 2, 0, m[0]);
  return y !== undefined && !/本命/.test(q) ? out(`${y}-01-01`, `${y}-12-31`, pre) : null;
}
