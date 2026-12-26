/** 婚礼、订婚那张单子两个人看同一份：勾好的几样放在链接 # 后面发过去，点开能合到自己那边（r12i）。不经服务器，不带生日。 */
const code = (t: string): string => { let h = 0; for (const c of t) h = (h * 31 + c.codePointAt(0)!) >>> 0; return h.toString(36); };
export const PAIR = new Set<string>(['jiaqu', 'dinghun']);
export const tickHash = (event: string, date: string, done: string[]): string => `#/pick?e=${event}&m=${date.slice(0, 7)}&d=${date}&fx=1&tk=${done.map(code).join('.')}`;
let sent = { at: '', codes: [] as string[] };
/** 打开链接那一下记着：选日子接着会把地址改写掉。 */
export function keepSent(hash: string): void {
  const q = new URLSearchParams(hash.split('?')[1]), tk = q.get('tk');
  if (tk) sent = { at: `${q.get('e')}|${q.get('d')}`, codes: tk.split('.') };
}
export const sentOn = (event: string, date: string): boolean => sent.at === `${event}|${date}`;
/** 对方勾好、我这边单子上也有的几样；单子改过、认不出的不算。 */
export const sentTicks = (event: string | undefined, date: string, all: string[]): string[] => (event && sentOn(event, date) ? all.filter((t) => sent.codes.includes(code(t))) : []);
