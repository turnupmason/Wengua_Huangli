/** 分享出去的网址。单独一份：推算各页只要这一句，不带整份 calendarShare.ts。 */
/** 品牌网址：分享图、分享文字都印这个，不印当前主机名（AI 用户 u2）。 */
export const BRAND_URL = 'wengualabs.com/huangli';
// 原生 WebView 的 capacitor://localhost 只能在应用内打开。
export function shareBase(loc: Pick<Location, 'protocol' | 'origin' | 'pathname'> = location) {
  return /^https?:$/.test(loc.protocol) ? loc.origin + loc.pathname : 'https://' + BRAND_URL + '/app/';
}
