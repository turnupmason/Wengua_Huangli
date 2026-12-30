/**
 * 手机日历那条的网址自己带得上话（p05h、r24h-2、r12-N5）：没加到主屏幕的，Safari 七天没点过就清掉网页里存的，从日历点回来只能靠网址。
 * 都在 # 后面，不经过服务器：日历那条本来就写着的字（zi）；属相（sx 本人、b 新娘、g 新郎，D-0047 第 115 条）；按生日算出来的等级、钟点，服务器签过名（12i-1，services/calBits.ts toldBits）。生日不带（D-0042 第 113 行）。
 */
import { cutText } from './cutText';
import { full } from './shareLink';

const ZHI = /^[子丑寅卯辰巳午未申酉戌亥]$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** 最多带这么多字：日历的备注里看得到整条网址，太长像乱码；长的断在一句话的末尾。 */
const CAP = 60;

/** 一个汉字占不到 3 个字符（写成 %E5… 要 9 个），日历里那一串短得多。 */
export function pack(s: string): string {
  let t = s.trim();
  if (t.length > CAP) t = t.slice(0, CAP).replace(/[^。\n]*$/, '') || t.slice(0, CAP);
  let b = '';
  for (let i = 0; i < t.length; i++) { const n = t.charCodeAt(i); b += String.fromCharCode(n >> 8, n & 255); }
  return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/** 网址谁都能改：只当文字看，太长的、带网址和号码的不认。 */
export function unpack(z: string): string {
  try {
    const b = atob(z.replace(/-/g, '+').replace(/_/g, '/'));
    let s = '';
    for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode((b.charCodeAt(i) << 8) | b.charCodeAt(i + 1));
    s = s.replace(/[^\P{C}\n]/gu, '').trim();
    return s.length > CAP || /https?:|www\.|\d{7,}/i.test(s) ? '' : s;
  } catch { return ''; }
}
/** 往网址里补几样，已经有的不动；空的不写。插在 from=cal 前面：网址末尾总是字母，日历认链接时不会断掉半截。 */
export function calCarry(url: string, xs: Record<string, string | undefined>): string {
  if (!/#\/(today|pick)\?.*&from=cal/.test(url)) return url;
  const q = new URLSearchParams(url.split('?')[1]);
  const more = Object.entries(xs).filter(([k, v]) => v && !q.has(k)).map(([k, v]) => `&${k}=${encodeURIComponent(v!)}`).join('');
  return url.replace('&from=cal', () => `${more}&from=cal`);
}

/** 日历那条的标题、备注，照现在说：里头的「明天」「今天」是对响的那一刻说的，到了当天才点开的「明天」就是「今天」，隔远了点开的写几月几日。 */
export function calNow({ d, t, s }: CalBack, today: string): [string, string] {
  const all = `${t}\n${s}`, n = (Date.parse(d) - Date.parse(today)) / 864e5, eve = /明天/.test(all.replace(/小事放明天/g, '')); // 前一晚响的那种写的是「明天」；早上响的只有「小事放明天更顺」
  const x = n === (eve ? 1 : 0) ? all : eve && !n ? all.replace(/明天/g, '今天').replace(/后天/g, '明天') : all.replace(eve ? /明天/g : /今天/g, `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`);
  return x.split('\n') as [string, string];
}

export interface CalBack { /** 说的是哪天 */ d: string; /** 日历里的标题、备注，一字不差 */ t: string; s: string; /** 链接里的称呼：记一下的事叫什么；ta 是周末约人那几条，写的是 TA */ n: string; ta: boolean; /** 属相的地支；ren：是谁的，本人的不写 */ sx: string; ren: string; /** 两个人的事：新郎（丈夫）、新娘（妻子）的属相，缺一个的给空 */ two?: [string, string]; /** 签过名的那一串（domain/told.ts），核过才用；没带的给空 */ told: string }
/** 从手机日历哪条点回来的；不是给 null。早先放进去的那些没有字，t 是空的。 */
export function parseCal(hash: string): CalBack | null {
  const q = new URLSearchParams(hash.split('?')[1] ?? '');
  if (q.get('from') !== 'cal') return null;
  const [t, ...s] = unpack(q.get('zi') ?? '').split('\n'), d = q.get('d') ?? '', word = (k: string) => cutText((q.get(k) ?? '').replace(/(?!\u200d\p{Extended_Pictographic})[\p{C}<>]/gu, ''), 14);
  const zhi = (k: string) => (ZHI.test(q.get(k) ?? '') ? q.get(k)! : ''), two: [string, string] = [zhi('g'), zhi('b')];
  return { d: ISO.test(d) ? d : '', t, s: s.join(''), n: word('n'), ta: q.has('ta'), sx: zhi('sx'), ren: word('ren'), ...(two.join('') ? { two } : {}), told: signed(q) };
}
/** 只挑签名用得着的几样，换回原来的写法；日历里写着的字不跟着转给别人。属相只有婚礼、订婚是签在里面的，别的事带的那两个只说冲不冲。 */
function signed(q: URLSearchParams): string {
  if (!q.get('s') || !q.get('v')) return '';
  const two = /^(jiaqu|dinghun)$/.test(q.get('e') ?? '');
  return new URLSearchParams(['e', 'd', 'v', 'hs', 'w', ...(two ? ['b', 'g'] : []), 'wg', 'fm', 'off', 'bd', 'j', 'r', 'f', 'fx', 's'].flatMap((k) => (q.get(k) ? [[k, full(k, q.get(k)!)]] : []))).toString();
}
