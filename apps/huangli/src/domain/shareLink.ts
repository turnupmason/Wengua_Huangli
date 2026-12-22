/**
 * 分享链接（第十轮 p33-8、p38-3）：日期原来在 # 后面，微信、iMessage 抓不到，卡片上只有通用标题。
 * 现在走 <App>/s/<事>/<日期>：服务器按现有判定出标题「2027年1月23日（周六）搬家：上吉」，再进 App 原来那一页（server/sharePage.ts）。
 */
import type { EventId } from './almanacShared';

/** 放在 ? 后面、服务器出标题要用的：分享时的等级、时差、新人生肖。其余（为谁办、长辈、时辰、签名……）照旧放 # 后面，服务器收不到。 */
export const TITLE_KEYS = ['v', 'off', 'b', 'g'];
/**
 * base：shareBase() 的结果；kind：事项，或 today（今日页）、all（选日子的普通月历）。
 * params：原来 # 后面的参数（e、m、d 不用给，给了也不重复写）。hant：标题用繁体。
 */
export function shareHref(base: string, kind: EventId | 'today' | 'all', date: string, params: URLSearchParams = new URLSearchParams(), hant = false): string {
  const q = new URLSearchParams();
  const h = new URLSearchParams();
  for (const [k, v] of params) if (!['e', 'm', 'd'].includes(k)) (TITLE_KEYS.includes(k) ? q : h).set(k, v);
  if (hant) q.set('lang', 'zh-Hant');
  return `${base.replace(/[?#].*$/, '').replace(/[^/]*$/, '')}s/${kind}/${date}${q.size ? `?${q}` : ''}${h.size ? `#${h}` : ''}`;
}
