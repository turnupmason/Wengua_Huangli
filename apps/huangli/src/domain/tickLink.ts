/** 婚礼、订婚那张单子两个人看同一份：勾好的几样放在链接 # 后面发过去，点开能合到自己那边（r12i）。不经服务器，不带生日。 */
const code = (t: string): string => { let h = 0; for (const c of t) h = (h * 31 + c.codePointAt(0)!) >>> 0; return h.toString(36); };
export const PAIR = new Set<string>(['jiaqu', 'dinghun']);
type Side = '男' | '女';
/**
 * 一样是谁、哪天勾的，跟在那几个字后面存（「\t」后面）：「男2027-01-05」新郎，「女…」新娘，「?…」认不出是谁，光有日子的是这台设备上勾的、还不知道拿手机的是哪一位。
 * 不记「我」「对方」：7 天没来被清掉，再点开聊天里那张，就反过来了（r12k-1）。早先记成「对方」的当认不出。
 */
const parse = (by = ''): [Side | '?' | undefined, string | undefined] => { const m = /^([男女?])?(\d{4}-\d\d-\d\d)?$/.exec(by); return m?.[1] || m?.[2] ? [m[1] as Side, m[2]] : ['?', undefined]; };
export const tagOf = (side: Side | undefined, day: string): string => (side ?? '') + day;
const NAME = { 男: '新郎', 女: '新娘' };
/** 说得出是谁勾的（自己这台设备上勾的也算）。 */
export const known = (by?: string): boolean => !!by && parse(by)[0] !== '?';
/** 每样后面那几个小字：是自己才写「你」，认不出是谁的不写。 */
export function byWho(by: string | undefined, me: Side | undefined, say: (d: string) => string): string {
  const [w, d] = parse(by), who = !w || w === me ? '你' : w === '?' ? '' : NAME[w];
  return by && (who || d) ? `${who}${who && d ? ' ' : ''}${d ? say(d) : ''}勾的` : '';
}
/** 「新娘勾好了 1 样：客人名单」「勾好了 2 样。新郎：酒店；新娘：婚庆」：谁勾的各归各的，不说成一个人勾的（r12k-2）。my：自己那几样怎么叫（页上「你」，发出去「我」）。 */
export function whoDid(xs: string[], by: (t: string) => string | undefined, my: string, me?: Side): string {
  const g = new Map<string, string[]>();
  for (const t of xs) { const [w] = parse(by(t)), k = !w || w === me ? my : w === '?' ? '' : NAME[w]; g.set(k, [...(g.get(k) ?? []), t.split(/[，：]/)[0]]); }
  const one = g.size === 1 && [...g][0];
  return one ? `${one[0]}勾好了 ${xs.length} 样：${one[1].join('；')}` : `勾好了 ${xs.length} 样。${[...g].map(([k, v]) => `${k || '还有'}：${v.join('；')}`).join('。')}`;
}
const DAY = 864e5, B: Record<string, string> = { 男: 'g', 女: 'b', '?': 'x' };
const keep = (by: string, me: Side | undefined, date: string) => { const [w = me ?? '?', d] = parse(by), n = d ? (Date.parse(date) - Date.parse(d)) / DAY : -1; return w === '?' && n < 0 ? '' : B[w] + (n >= 0 ? n.toString(36) : ''); };
/** done：勾好的几样；by：各是谁、哪天勾的；me：发的人是哪一位。tw 和 tk 一样一样对着，哪天写成「婚礼前几天」，网址短些；早先发的只有 tk，照旧能开。 */
export const tickHash = (event: string, date: string, done: string[], by: (t: string) => string | undefined = () => undefined, me?: Side): string => { const w = done.map((t) => keep(by(t) ?? '对方', me, date)); return `#/pick?e=${event}&m=${date.slice(0, 7)}&d=${date}&fx=1&tk=${done.map(code).join('.')}${w.some(Boolean) ? `&tw=${w.join('.')}` : ''}`; };
let sent = { at: '', codes: [] as string[], by: [] as string[] };
/** 打开链接那一下记着：选日子接着会把地址改写掉。 */
export function keepSent(hash: string): void {
  const q = new URLSearchParams(hash.split('?')[1]), tk = q.get('tk'), d = q.get('d') ?? '', by = (q.get('tw') ?? '').split('.');
  if (tk) sent = { at: `${q.get('e')}|${d}`, codes: tk.split('.'), by: tk.split('.').map((_, i) => { const m = /^([gbx])([0-9a-z]{1,3})?$/.exec(by[i] ?? ''), w = m && Object.keys(B).find((k) => B[k] === m[1]); return m && Date.parse(d) ? w + (m[2] ? new Date(Date.parse(d) - parseInt(m[2], 36) * DAY).toISOString().slice(0, 10) : '') : '?'; }) };
}
export const sentOn = (event: string, date: string): boolean => sent.at === `${event}|${date}`;
/** 发来的单子上勾好、我这边单子上也有的几样；单子改过、认不出的不算。 */
export const sentTicks = (event: string | undefined, date: string, all: string[]): string[] => (event && sentOn(event, date) ? all.filter((t) => sent.codes.includes(code(t))) : []);
/** 发来的那张上，这一样是谁、哪天勾的。 */
export const sentBy = (t: string): string | undefined => sent.by[sent.codes.indexOf(code(t))];
