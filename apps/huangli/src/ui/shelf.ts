/**
 * 「回到刚才」「撤回」放在哪（ui/Feel.tsx）：底栏往上长出不透明的一条，钮只在那一条的右边，底下的字和按钮不和它叠在一起；
 * 那一条的上沿落在两行中间，不切半行字、半颗按钮（十来个人报过浮钮盖住要点的东西）。
 */
export interface Box { left: number; top: number; right: number; bottom: number }

/** 那一条的上沿：从 from 往上退到两行中间。退了 most 还落不进（碰上一大张图）是 NaN。 */
export function shelfTop(boxes: Box[], from: number, most = 64): number {
  let top = from;
  for (let cut; (cut = boxes.filter((b) => b.top < top - 1 && b.bottom > top + 1)).length;) top = Math.min(...cut.map((b) => b.top));
  return from - top > most ? NaN : top;
}

const TAP = 'button, a, summary, label, [role=button]', WHOLE = 'input, select, textarea, img, svg, canvas', MINE = '.feel-box, .app-tabbar, .app-skip, .sr, script, style';
/** 屏上 top 到 bottom 这一段里看得见的每行字、每颗按钮。没边没底色的、比两行还高的（整张卡能点的）另按里面的字算。 */
export function boxesIn(root: Element, top: number, bottom: number): Box[] {
  const out: Box[] = [], range = document.createRange();
  // 收进省略号、横着滑出去的字不算：只留裁剩看得见的
  const cut = (r: Box, c: Box): Box => ({ left: Math.max(r.left, c.left), top: Math.max(r.top, c.top), right: Math.min(r.right, c.right), bottom: Math.min(r.bottom, c.bottom) });
  const hit = (r: Box) => r.bottom > r.top && r.right - r.left > 1;
  const walk = (el: Element, clip: Box) => {
    const shut = el instanceof HTMLDetailsElement && !el.open;
    for (const n of el.childNodes) {
      if (n instanceof Text) { if (n.data.trim()) { range.selectNodeContents(n); out.push(...[...range.getClientRects?.() ?? []].map((r) => cut(r, clip)).filter(hit)); } continue; }
      if (!(n instanceof Element) || n.matches(MINE) || (shut && n.tagName !== 'SUMMARY')) continue;
      const at = n.getBoundingClientRect(), r = cut(at, clip);
      if (at.width && !hit(r)) continue;
      const s = getComputedStyle(n);
      if (s.visibility === 'hidden' || s.display === 'none' || (s.display !== 'contents' && !hit(r))) continue;
      const box = n.matches(WHOLE) || (n.matches(TAP) && at.height <= 64 && (s.borderBottomWidth !== '0px' || s.backgroundColor !== 'rgba(0, 0, 0, 0)'));
      if (box) out.push(r); else walk(n, s.overflow === 'visible' || s.display === 'contents' ? clip : r);
    }
  };
  walk(root, { left: 0, right: innerWidth, top, bottom });
  return out;
}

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
