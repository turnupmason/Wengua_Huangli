/**
 * 现在是简体还是繁体：头一眼只要这几行。繁体的字表和转换（fanti.ts）用繁体的才取，开页前就取好（App.tsx prepareFirstPage），不闪。
 */
export type Lang = 'jian' | 'fan';
const KEY = 'huangli.zt';
/** 用户选过就按选的；没选过看浏览器语言：zh-HK、zh-TW、zh-MO、zh-Hant 默认繁体。 */
export function initialLang(nav: { language?: string } | undefined = typeof navigator === 'undefined' ? undefined : navigator): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'jian' || v === 'fan') return v;
  } catch {
    /* 私密窗口：按浏览器语言 */
  }
  return /^zh-(hk|tw|mo|hant)\b/i.test(nav?.language ?? '') ? 'fan' : 'jian';
}
let cur: Lang = 'jian';
export const currentLang = () => cur;
/** fanti.ts 一到就接上：page 把整页转过去（或转回来），say 转一句。 */
let fan: { page: () => void; say: (s: string) => string } | undefined;
export const plugFan = (f: NonNullable<typeof fan>) => { fan = f; if (cur === 'fan') f.page(); };
/** 没取到（断网）的，连上了再取一回。 */
export const loadFan = (): Promise<unknown> => import('./fanti').catch(() => window.addEventListener('online', () => void loadFan(), { once: true }));
/** 分享文字、分享图等不经过页面的文字：跟随当前设置。 */
export const follow = (s: string) => (cur === 'fan' && fan ? fan.say(s) : s);
/** 设定并立刻作用到整页（save=false：开机按默认，不写进本机记录）。 */
export function setLang(l: Lang, save = true) {
  cur = l;
  if (save) {
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* 私密窗口：只在本页生效 */
    }
  }
  window.dispatchEvent(new Event('huangli:lang')); // 小组件、提醒的字形跟着换（remind.ts）
  document.documentElement.lang = l === 'fan' ? 'zh-Hant' : 'zh-Hans';
  if (fan) fan.page();
  else if (l === 'fan') void loadFan();
}
