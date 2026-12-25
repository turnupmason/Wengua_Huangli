/**
 * 第一屏先摆着的那张（scripts/build-first.ts 画的，scripts/first-hint.js 摆的）：真页面在底下画好、字对上了，再换过去；等的时候点过的，换过去补点一下。
 */
type First = { on?: boolean; off?: boolean; tap?: [string, number]; hash: string };
const boot = () => (globalThis as { __first?: First }).__first;
const HITS = 'a, button, summary';
const keyOf = (x: Element) => x.tagName + (x.getAttribute('aria-label') || x.textContent);

/** 脚本已经到了，那张还没摆上：不用摆了。 */
export const firstShown = () => { const f = boot(); if (f && !f.on) f.off = true; return !!f?.on; };

export function takeOver(root: HTMLElement) {
  const f = boot(), box = document.getElementById('first');
  if (!f || !box) return;
  const want = box.querySelector('main')!.textContent!, t0 = performance.now();
  const timer = setInterval(() => {
    const got = root.querySelector('main')?.textContent ?? '', drawn = got.length > 40 && !root.querySelector('.boot');
    // 对上了就换；点过的、换了页的，画出来就换。最多等 8 秒：取不到资料也得让人看见真页面写的那句
    if (!(got.startsWith(want) || (drawn && (f.tap || location.hash.split('?')[0] !== f.hash.split('?')[0] /* 选日子会自己把月份补进地址 */)) || performance.now() - t0 > 8000)) return;
    clearInterval(timer);
    const y = scrollY, bar = root.querySelector<HTMLElement>('.app-tabbar');
    if (bar) bar.style.transition = 'none'; // 底栏平时晚 0.4 秒才现身（收键盘时不闪），这里要马上在
    box.remove();
    delete document.documentElement.dataset.first;
    window.scrollTo(0, y);
    if (bar) { void bar.offsetTop; bar.style.transition = ''; }
    if (f.tap) { const [key, n] = f.tap; [...root.querySelectorAll<HTMLElement>(HITS)].filter((x) => keyOf(x) === key)[n]?.click(); }
  }, 30);
}
