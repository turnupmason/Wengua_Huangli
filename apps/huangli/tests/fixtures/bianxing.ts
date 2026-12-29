/**
 * 变形（第十四次盲测乙后）：认得准的一件事配一段时间，自动套几十种说法，要求事和日子不变。
 * 「今天」是 2026-12-28（周一）。want：哪几天（从~到，几天的用空格隔开）；no：不许荐到的那天；id：哪件事。
 */
export interface Case { how: string; q: string; want: string; no?: string; id: string }
const EV: [string, string, string?][] = [['搬家', 'banjia', '般家'], ['结婚', 'jiaqu', '结昏'], ['理发', 'titou', '理法'], ['签合同', 'qiyue', '签合约'], ['开业', 'kaiye', '开叶'], ['装修', 'zhuangxiu', '装休'], ['提车', 'qiyue'], ['请客', 'yanke'], ['安床', 'anchuang'], ['动土', 'dongtu'], ['订婚', 'dinghun', '定婚'], ['扫墓', 'saomu']];
const T: [string, string][] = [['后天', '2026-12-30'], ['周五', '2027-01-01'], ['这周六', '2027-01-02'], ['下周三', '2027-01-06'], ['下周末', '2027-01-09~2027-01-10'], ['20号', '2027-01-20'], ['下个月8号', '2027-01-08'], ['2月14号', '2027-02-14'], ['三月二十一号', '2027-03-21'], ['正月十六', '2027-02-21'], ['腊月二十', '2027-01-27'], ['月底', '2026-12-28~2026-12-31'], ['下个月', '2027-01-01~2027-01-31'], ['二月下旬', '2027-02-21~2027-02-28'], ['3月初', '2027-03-01~2027-03-10'], ['4月', '2027-04-01~2027-04-30'], ['明年十月', '2027-10-01~2027-10-31'], ['国庆', '2027-10-01~2027-10-07'], ['春天', '2027-03-01~2027-05-31'], ['下半年', '2027-07-01~2027-12-31']];
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
type Two = { e: string; t: string; u: string };
/** 光说「周五」「20号」的，前头那天说了下周、几月，会照着接：换成不带的 */
const before = (t: string, u: string) => (/^(?:周五|20号)$/.test(t) && /下周|月(?!底)/.test(u) ? '月底' : u);
/** 时间只有 t 算数的 */
const ONE: Record<string, (x: Two) => string> = {
  时间在前: ({ e, t }) => `${t}${e}`, 时间在后: ({ e, t }) => `${e}${t}`, 时间在中: ({ e, t }) => `想${t}去${e}行不行`, 逗号在后: ({ e, t }) => `我想${e}，${t}`, 空格在后: ({ e, t }) => `准备${e} ${t}`, 逗号在前: ({ e, t }) => `${t}，我们家要${e}`, 句号: ({ e, t }) => `要${e}了。${t}可以吗`,
  口头禅: ({ e, t }) => `那个 我想问下 ${t}${e} 有没有好日子哈`, 客气: ({ e, t }) => `请问一下哦，${t}${e}可以吗谢谢`, 求人: ({ e, t }) => `大师帮我瞅瞅呗，${t}${e}咋样`, 语气: ({ e, t }) => `嗯…就是…${t}嘛，想${e}`, 着急: ({ e, t }) => `急！！${e}，${t}行吗？？`,
  改口啊不是: ({ e, t, u }) => `${u}，啊不是，${t}${e}`, 改口哦不对: ({ e, t, u }) => `${u}${e}，哦不对，${t}`, 改口省略号: ({ e, t, u }) => `${u}…不对不对，是${t}${e}`, 改口说错: ({ e, t, u }) => `${e} ${u} 说错了 是${t}`, 改口算了: ({ e, t, u }) => `${u}${e}吧，算了，还是${t}`, 改口记错: ({ e, t, u }) => `${u}去${e}，我记错了，应该是${t}`,
  先否后说: ({ e, t, u }) => `${u}不行，${t}${e}`, 没空改天: ({ e, t, u }) => `${u}没空，${t}再${e}`, 不去再去: ({ e, t, u }) => `${u}不${e}了，${t}${e}`, 那后问呢: ({ e, t, u }) => `${u}不能${e}是吧，那${t}呢`,
};
/** t、u 都要答 */
const BOTH: Record<string, (x: Two) => string> = {
  还是: ({ e, t, u }) => `${t}还是${u}${e}`, 事在前: ({ e, t, u }) => `${e} ${t}还是${u}`, 说两遍: ({ e, t, u }) => `${t}${e}还是${u}${e}`, 好还是好: ({ e, t, u }) => `${t}${e}好还是${u}好`, 或者: ({ e, t, u }) => `想${t}或者${u}${e}`,
};
/** 公历一天的几种写法 */
const WRITE: ((m: number, d: number) => string)[] = [(m, d) => `${m}月${d}`, (m, d) => `${m}月${d}日`, (m, d) => `${m}/${d}`, (m, d) => `${m}.${d}`, (m, d) => `${m}-${d}`, (m, d) => `${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`, (m, d) => `${cn(m)}月${cn(d)}号`, (m, d) => `${m}月${cn(d)}号`, (m, d) => `${cn(m)}月${d}号`, (m, d) => `2027年${m}月${d}号`, (m, d) => `${m}月 ${d}号`, (m, d) => `27年${m}月${d}日`];
const cn = (n: number) => { const c = '零一二三四五六七八九'; return n < 10 ? c[n]! : `${n < 20 ? '' : c[Math.floor(n / 10)]}十${n % 10 ? c[n % 10] : ''}`; };
/** 参照的节日：赶在它前头、过了它、避开它 */
const FEST: [string, string, string][] = [['元宵节', '2027-02-20', '2027-02-20'], ['清明', '2027-04-05', '2027-04-05'], ['五一', '2027-05-01', '2027-05-05'], ['端午', '2027-06-09', '2027-06-09'], ['中秋', '2027-09-15', '2027-09-15'], ['国庆', '2027-10-01', '2027-10-07'], ['母亲节', '2027-05-09', '2027-05-09'], ['高考', '2027-06-07', '2027-06-09'], ['情人节', '2027-02-14', '2027-02-14'], ['春节', '2027-02-06', '2027-02-12']];
const mon = (d: string) => `${Number(d.slice(5, 7))}月`, monthOf = (d: string) => `${d.slice(0, 7)}-01~${plus(`${d.slice(0, 5)}${String(Number(d.slice(5, 7)) + 1).padStart(2, '0')}-01`, -1)}`;

export function cases(): Case[] {
  const out: Case[] = [];
  let k = 0;
  const ev = () => EV[k++ % EV.length]!;
  T.forEach(([t, w], i) => {
    // 改口、否定的那一段换着来：离得近的、离得远的都有
    for (const [how, f] of Object.entries(ONE)) for (const j of [3, 8]) { const [e, id] = ev(), u = before(t, T[(i + j) % T.length]![0]); out.push({ how, q: f({ e, t, u }), want: w, id }); if (!f.toString().includes('u }')) break; }
    for (const [how, f] of Object.entries(BOTH)) { const [e, id] = ev(), [u, v] = T[(i + 7) % T.length]!; out.push({ how: `两选一${how}`, q: f({ e, t, u }), want: `${w} ${v}`, id }); }
  });
  for (const [m, d] of [[1, 9], [2, 14], [3, 20], [5, 11], [10, 18]] as const) WRITE.forEach((f, i) => { const [e, id] = ev(), x = f(m, d); out.push({ how: `写法${i}`, q: i % 2 ? `${x}${e}` : `${e} ${x}`, want: `2027-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, id }); });
  for (const [a, b] of [[[2, 14], [3, 14]], [[1, 18], [1, 25]], [[4, 8], [4, 20]]] as const) WRITE.forEach((f, i) => { const [e, id] = ev(), day = ([m, d]: readonly [number, number]) => `2027-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; out.push({ how: `两个写法${i}`, q: `${e} ${f(a[0], a[1])}还是${f(b[0], b[1])}`, want: `${day(a)} ${day(b)}`, id }); });
  // 光报几个数，叫人挑一个
  for (const [s, w] of [['5、6、7', '2027-01-05~2027-01-07'], ['12、15、18', '2027-01-12 2027-01-15 2027-01-18'], ['11 13 16', '2027-01-11 2027-01-13 2027-01-16'], ['二十、二十一、二十二', '2027-01-20~2027-01-22']] as const) for (const f of [(e: string) => `${s}挑一天${e}`, (e: string) => `${e} ${s} 哪天好`, (e: string) => `人家说${s}有空，${e}挑一个`, (e: string) => `${s}三天里选一天${e}`]) { const [e, id] = ev(); out.push({ how: '几个数挑一个', q: f(e), want: w, id }); }
  for (const [n, a, b] of FEST) {
    for (const f of [(e: string) => `赶在${n}前${e}`, (e: string) => `${n}之前${e}`, (e: string) => `${e}要赶${n}以前`, (e: string) => `最好在${n}前头把${e}的事办了`]) { const [e, id] = ev(); out.push({ how: '赶在前', q: f(e), want: `2026-12-28~${plus(a, -1)}`, no: a, id }); }
    if (a.slice(5) >= '03') { const next = plus(`${b.slice(0, 7)}-28`, 5).slice(0, 7), t2 = `${mon(`${next}-01`)}中旬`; for (const f of [(e: string) => `等${n}过了${e}，${t2}`, (e: string) => `${n}以后${e} ${t2}`, (e: string) => `过完${n}去${e}，${t2}`]) { const [e, id] = ev(); out.push({ how: '参照事加时段', q: f(e), want: `${next}-11~${next}-20`, id }); } }
    for (const f of [(e: string) => `${mon(a)}${e}，避开${n}`, (e: string) => `${mon(a)}${e}，但不要${n}那天`, (e: string) => `${mon(a)}${e}，${n}除外`, (e: string) => `${mon(a)}${e}，别挑${n}`, (e: string) => `除了${n}，${mon(a)}哪天能${e}`]) { const [e, id] = ev(); out.push({ how: '避开', q: f(e), want: monthOf(a), no: a, id }); }
  }
  for (const [, id, bad] of EV) if (bad) for (const [t, w] of [T[3]!, T[8]!, T[13]!]) out.push({ how: '错一个字', q: `${t}${bad}`, want: w, id });
  for (const [a, b, w] of [['春天', '夏天', '2027-03-01~2027-08-31'], ['夏天', '秋天', '2027-06-01~2027-11-30'], ['秋天', '冬天', '2026-12-28~2027-02-28 2027-09-01~2027-11-30'], ['上半年', '下半年', '2027-01-01~2027-12-31'], ['月初', '月中', '2027-01-01~2027-01-20'], ['年前', '年后', '2026-12-28~2027-03-12'], ['上旬', '中旬', '2027-01-01~2027-01-20'], ['三月', '五月', '2027-03-01~2027-03-31 2027-05-01~2027-05-31']]) for (const f of Object.values(BOTH)) { const [e, id] = ev(); out.push({ how: '两段选一', q: f({ e, t: a!, u: b! }), want: w!, id }); }
  for (const [t, w] of [['明年十一二月', '2027-11-01~2027-12-31'], ['明年三四月', '2027-03-01~2027-04-30'], ['明年十月十一月', '2027-10-01~2027-11-30'], ['今年底明年初', '2026-12-28~2027-01-31'], ['七八月份', '2027-07-01~2027-08-31'], ['明年10、11月', '2027-10-01~2027-11-30']]) for (const h of ['时间在前', '逗号在后', '口头禅', '空格在后']) { const [e, id] = ev(); out.push({ how: '两个月连说', q: ONE[h]!({ e, t: t!, u: '' }), want: w!, id }); }
  return out;
}
/** 时间对不对：好几天的一段，两头差两天以内算对（各家说「月底」「春节后」本来就不一） */
export function sameDays(s: { from: string; to: string; days?: string[] } | null, want: string): boolean {
  if (!s) return false;
  const n = (d: string) => Date.parse(d) / 864e5, ps = want.split(' ').map((p) => { const [a, b = a] = p.split('~'); return [a!, b!] as const; }), has = (d: string) => (s.days ? s.days.includes(d) : d >= s.from && d <= s.to);
  if (ps.length === 1) { const [[a, b]] = ps as [readonly [string, string]], tol = n(b) - n(a) > 4 ? 2 : 0; return Math.abs(n(s.from) - n(a)) <= tol && Math.abs(n(s.to) - n(b)) <= tol; }
  const lo = ps.map((p) => p[0]).sort()[0]!, hi = ps.map((p) => p[1]).sort().at(-1)!;
  return Math.abs(n(s.from) - n(lo)) <= 2 && Math.abs(n(s.to) - n(hi)) <= 2 && ps.every(([a, b]) => has(plus(a, Math.floor((n(b) - n(a)) / 2)))) && (!ps.every(([a, b]) => a === b) || (s.days ? s.days.length === ps.length : n(s.to) - n(s.from) === ps.length - 1));
}
