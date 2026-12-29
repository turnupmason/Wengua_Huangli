/** 资料现在存在哪（D-0041）。页面上「只存在这台设备上」这类话都从这里出：没打开「存到账号」的照旧，打开了的说清账号里也有一份。 */
import type { Part } from '../domain/keepList';
import { hasNativeBridge } from './platform';

export const KEEP_KEY = 'huangli.keep.v1';
/** 这台设备上打开了「存到账号」的是哪几样。总开关没开时谁也打不开，所以不用另问服务器。 */
export function keptParts(): Part[] {
  try {
    const x = JSON.parse(localStorage.getItem(KEEP_KEY) ?? 'null') as { parts?: Partial<Record<Part, unknown>> } | null;
    return (['home', 'own'] as const).filter((p) => x?.parts?.[p]);
  } catch { return []; }
}
export const standalone = () => (navigator as { standalone?: boolean }).standalone === true || !!window.matchMedia?.('(display-mode: standalone)').matches;
/** iPad 的 Safari 自称 Macintosh，靠能不能触摸分（Mac 上是 0）。 */
export const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0);
/** iPhone、iPad 上用 Safari 开的网页（不是 App、不是主屏幕图标、不是微信和别的浏览器）：7 天没打开，存的东西会被系统清掉。 */
export const iosSafari = () => typeof navigator !== 'undefined' && !hasNativeBridge() && ios() && !standalone() && /Safari\//.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo|GSA\/|MicroMessenger|QQ|Weibo|baidu|UCBrowser/i.test(navigator.userAgent);
/** N40-3：电脑上的 Safari 也是 7 天没来就清（加到程序坞的不清）。怎么加到主屏幕只跟手机说，仍问 iosSafari。 */
export const safariWeb = () => iosSafari() || (typeof navigator !== 'undefined' && !hasNativeBridge() && !ios() && !standalone() && /Macintosh.*Version\/[\d.]+.*Safari\//.test(navigator.userAgent) && !/Chrom|Edg|OPR|Firefox|Ddg/.test(navigator.userAgent));
/** 会被清掉这件事全站只有这一种说法。 */
const CLEARS = '一周没来，Safari 会清掉';
/** what 接在前面（「生日」「生日和称呼」），句子不带句号。会被清掉的事不在这里说：一页好几张表各说一遍（深色 15、大屏 30），只在存下东西的那一行旁边说（KeepLine.tsx 的 KeepNote，带「加到主屏幕」）。 */
export const stays = (part: Part, what = '') => `${what}${keptParts().includes(part) ? '存在这台设备上，你的账号里也有一份' : '只存在这台设备上'}`;

/** 推算页「只在这台设备上算」那一句，全站这一种说法；和坐向、动工「推算时只发干支」不同，这几样什么也不发。kept：打开了「存到账号」的，账号里存着的是什么。 */
export const onlyHere = (what = '生日', kept = '「我家」里存的') => `${what}只在这台设备上计算${keptParts().includes('home') ? `。${kept}，你的账号里也有一份。` : '，不发给服务器。'}`;

/** 填过生日、定过日子、记过家里人的：这台设备上有没有自己的东西。 */
export const anyKept = () => ['jia.v2', 'picked.v1', 'family.v1'].some((k) => !!localStorage.getItem(`huangli.${k}`));
/**
 * 东西被 Safari 清掉了的（05i-1）：清掉的是本机存储，这个标签页自己的历史记录还在，离开时在上面记了「有过」（App.tsx）。只在这个标签页里，不进网址、不发给服务器；新开的标签页认不出来，就不说。
 */
const had = () => !!(history.state as { mine?: true } | null)?.mine;
const came = typeof history !== 'undefined' && had(); // 回来时停在别的页上，再点到「今日」也认得
export const wasWiped = () => !hasNativeBridge() && (came || had()) && !anyKept();

/** 「我的」和日课单列表同一句（N40-3）。 */
export const CLEARED = `${CLEARS}这些`;
