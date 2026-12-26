/**
 * 分享链接（第十轮 p33-8、p38-3）：日期原来在 # 后面，微信、iMessage 抓不到，卡片上只有通用标题。
 * 现在走 <App>/s/<事>/<日期>：服务器按现有判定出标题「2027年1月23日（周六）搬家：上吉」，再进 App 原来那一页（server/sharePage.ts）。
 */
import type { EventId } from './almanacShared';

/** 放在 ? 后面、服务器出标题要用的：分享时的等级、时差、新人生肖、是不是已经定了、是不是领证、日子是不是别人定的（go：m 面试、t 开庭、0 自己挑的）。其余（为谁办、长辈、时辰、签名……）照旧放 # 后面，服务器收不到。 */
export const TITLE_KEYS = ['v', 'off', 'b', 'g', 'fx', 'lz', 'go'];
const Z = '子丑寅卯辰巳午未申酉戌亥', L = 'abcdefghijkl', T = ['', '上吉', '次吉', '平', '凶', '大凶'];
/** 中文在网址里一个字占九个字符，二维码密到微信压过以后扫不出：等级、时辰、生肖写短代号。落地页换回来（full，和 server/sharePage.ts 里那段脚本同一套），签的仍是原来那一串，旧链接照样认。 */
export const short = (k: string, v: string) => (/^v0?$/.test(k) && T.indexOf(v) > 0 ? String(T.indexOf(v)) : /^(hs|b|g|w)$/.test(k) && /^[子丑寅卯辰巳午未申酉戌亥]+[2-9]?$/.test(v) ? v.replace(/[^2-9]/g, (c) => L[Z.indexOf(c)]) : v);
export const full = (k: string, v: string) => (/^v0?$/.test(k) && T[Number(v)] ? T[Number(v)] : /^(hs|b|g|w)$/.test(k) && /^[a-l]+[2-9]?$/.test(v) && v !== 'self' ? v.replace(/[a-l]/g, (c) => Z[L.indexOf(c)]) : v);
/**
 * base：shareBase() 的结果；kind：事项，或 today（今日页）、all（选日子的普通月历）。
 * params：原来 # 后面的参数（e、m、d 不用给，给了也不重复写）。hant：标题用繁体。
 */
export function shareHref(base: string, kind: EventId | 'today' | 'all', date: string, params: URLSearchParams = new URLSearchParams(), hant = false): string {
  const q = new URLSearchParams();
  const h = new URLSearchParams();
  for (const [k, v] of params) if (!['e', 'm', 'd'].includes(k)) (TITLE_KEYS.includes(k) ? q : h).set(k, short(k, v));
  if (hant) q.set('lang', 'zh-Hant');
  return `${base.replace(/[?#].*$/, '').replace(/[^/]*$/, '')}s/${kind}/${date}${q.size ? `?${q}` : ''}${h.size ? `#${h}` : ''}`;
}
