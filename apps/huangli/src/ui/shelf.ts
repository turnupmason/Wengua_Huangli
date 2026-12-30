/** 底栏上面冒出来的那一句（ui/Feel.tsx）放在哪、现在能不能出。 */
const MINE = '.feel-box, .keep-tip, .app-tabbar, .app-skip, .sr, script, style';
/** 贴着屏幕底的几条：保存、完成、没能存下来、一周没来。在的时候不给「回到刚才」。 */
const BARS = '.alm-jia[open] .alm-jia-bar, .alm-pick-done, .today-often-bar, .pro-toast, .keep-tip';

/** 一颗颗的钮和字、要填的格子、月历和时辰的格子；整行的单子两边还点得到，不算。 */
const solid = (e: Element, x: number, y: number) => {
  const t = e.closest('button, a, summary, label, [role=button], input, select, textarea, .is-tap > li');
  if (!t || t.closest(MINE)) return false;
  const k = t.getBoundingClientRect(), s = getComputedStyle(t);
  if (k.left > x || k.right < x || k.top > y || k.bottom < y) return false; // 整行都点得到的，框不在这儿
  return k.width < innerWidth * 0.6 || t.matches('input, select, textarea') || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || (s.borderTopWidth !== '0px' && s.borderBottomWidth !== '0px');
};
/** 这一块底下没有要点的。 */
/** 横着每 40 点看一处：一颗钮最窄 44 点，只看五处会从中间漏过去（「去掉」那一列）。 */
const steps = (w: number) => { const n = Math.max(4, Math.ceil(w / 40)); return Array.from({ length: n + 1 }, (_, i) => i / n); };
export const bare = (r: DOMRect) => !steps(r.width).some((w) => [0, 0.5, 1].some((h) => { const x = r.left + r.width * w, y = r.top + r.height * h; return document.elementsFromPoint?.(x, y).some((e) => solid(e, x, y)); }));
/** 底下有字：盖住哪怕半行也不出（App 实拍 129-1、134-1：垫着渐隐，把卡里的钟点盖没了）。一行小字高 18 点上下、一个词宽 30 点上下，看得比钮密，不然从中间漏过去（盲审四收尾：盖住「二十八宿值日」）。 */
const words = (r: DOMRect) => steps(r.width * 2).some((w) => [0, 0.25, 0.5, 0.75, 1].some((h) => document.elementsFromPoint?.(r.left + r.width * w, r.top + r.height * h).some((e) => !e.closest(MINE) && [...e.childNodes].some((n) => {
  if (n.nodeType !== 3 || !n.nodeValue!.trim()) return false;
  const t = document.createRange(); t.selectNodeContents(n);
  return [...t.getClientRects()].some((k) => k.left < r.right && k.right > r.left && k.top < r.bottom && k.bottom > r.top);
}))));
/** 这颗底下空着：没有要点的、没有字，也没有别的条。 */
export const clear = (r: DOMRect) => !document.querySelector(BARS) && bare(r) && !words(r);

/** 这一点上最近的一层浮条、弹层：贴着屏幕底的（fixed，或带 bottom 的 sticky）都算，不列名字。 */
const barAt = (x: number, y: number): Element | undefined => {
  for (const e of document.elementsFromPoint?.(x, y) ?? []) for (let p: Element | null = e.closest(MINE) ? null : e; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.position === 'fixed' || (s.position === 'sticky' && s.bottom !== 'auto')) return p; }
};
/** 底栏上沿；上面还贴着别的浮条的，是最上面那条的上沿（other）。弹层铺满屏的，上沿就到了屏幕上头。 */
export function floor(): { y: number; base: number; other: boolean } {
  const tab = document.querySelector('.app-tabbar')?.getBoundingClientRect(), base = tab?.height ? tab.bottom : innerHeight;
  let y = tab?.height ? tab.top : base, other = false;
  for (let bar, n = 0; n++ < 4 && (bar = [12, 32, 52].flatMap((d) => [0.5, 0.2, 0.85].map((x) => barAt(innerWidth * x, y - d))).find((b) => b && b.getBoundingClientRect().top < y));) { y = bar.getBoundingClientRect().top; other = true; }
  return { y, base, other };
}
