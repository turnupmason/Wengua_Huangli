/**
 * 第三十批 7 组第三轮 4：横排单只比整页多出一点的（多出来的那页只有几行加落款），收一点行距和段间距就少印一页。
 * 屏幕上量不出打印的高矮（打印另有一套字号、行距），就在一个看不见的框里照打印样式把单子排一遍：
 * 平常的、收紧的各量一次，收紧以后页数会少才收（挂 ps-tight，规则只写在打印样式里，屏幕预览不变）。量不了就不收，和原来一样。
 */
const PAGE_W = 186, PAGE_H = 273; // A4 减四边各 12mm（@page 的页边），单位 mm

/** 高 h 页的横排单大约印几页：第一页是整页，往后每页让重印的表头、不拆的段落占掉约 7%（和 e2e/pro-pdf.cjs 出的 36 张 PDF 的实际页数对过）。 */
export const pagesOf = (h: number): number => Math.max(1, Math.ceil((h - 0.07) / 0.93 - 1e-6));
/** 收紧以后页数会少才收；量不出来的（0）不收。 */
export const shouldTighten = (normal: number, tight: number): boolean => normal > 0 && tight > 0 && pagesOf(tight) < pagesOf(normal);
/** 客户单（第三十三批 4）排满一页：一页按美国信纸的高算（比 A4 矮 18mm），两种纸都不多出一页。放得下照平常的；放不下收紧；收紧还放不下的不撑满，照常分页。 */
export const clientFit = (normal: number, tight: number): 'asis' | 'tight' | 'long' => (normal <= LETTER ? 'asis' : tight <= 1 ? 'tight' : 'long');
const LETTER = 0.935;

/** 样式表里的媒体条件改成「正在打印」的样子：带 print 的一律生效，只给屏幕的一律不生效，按宽度的不动（框就是版心那么宽）。 */
export function asPrint(rules: CSSRuleList): void {
  for (const r of Array.from(rules) as (CSSRule & { media?: MediaList; cssRules?: CSSRuleList; conditionText?: string })[]) {
    if (r.media && r.conditionText !== undefined) {
      const t = r.media.mediaText;
      if (/(^|,)\s*(only\s+)?print\b/.test(t)) r.media.mediaText = 'all';
      else if (/\bscreen\b/.test(t)) r.media.mediaText = 'not all';
    }
    if (r.cssRules) asPrint(r.cssRules);
  }
}

const wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/** 只办一件的客户单，日子那一框放大几成：从大到小，头一个一页放得下的（盲审七 y09m-14）。 */
export const ONE_K = [1.3, 1.2, 1.1, 1, 0.92, 0.85];

/** 这张单子照打印样式排出来有几页高：[平常的, 收紧的, 只办一件的放大几成]。 */
export async function measurePrint(sheet: HTMLElement): Promise<[number, number, number]> {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  f.tabIndex = -1;
  f.style.cssText = `position:fixed;left:-400mm;top:0;width:${PAGE_W}mm;height:${PAGE_H}mm;border:0;visibility:hidden;pointer-events:none`;
  f.srcdoc = '<!doctype html><html><head></head><body></body></html>'; // 要标准模式：空框是怪异模式，表格不跟外面的字号，栏宽就不对了
  const loaded = new Promise<void>((ok) => f.addEventListener('load', () => ok(), { once: true }));
  document.body.appendChild(f);
  try {
    await Promise.race([loaded, wait(3000)]);
    const d = f.contentDocument;
    if (!d || d.compatMode !== 'CSS1Compat') return [0, 0, 1];
    // html、body 上样式要认的属性照搬（字号档等）
    for (const [from, to] of [[document.documentElement, d.documentElement], [document.body, d.body]] as const) for (const a of Array.from(from.attributes)) to.setAttribute(a.name, a.value);
    d.body.style.margin = '0';
    d.documentElement.style.minWidth = '0'; // iPhone 打印时撑宽的那一档（pro.css）不算进来，这里已经是纸的大小
    const css = Array.from(document.querySelectorAll<HTMLLinkElement | HTMLStyleElement>('link[rel~="stylesheet"], style')).map((n) => d.head.appendChild(d.importNode(n, true)));
    await Promise.race([wait(3000), Promise.all(css.map((n) => (n.sheet ? null : new Promise<void>((ok) => { n.addEventListener('load', () => ok()); n.addEventListener('error', () => ok()); }))))]);
    for (const s of Array.from(d.styleSheets)) try { asPrint(s.cssRules); } catch { /* 读不了的样式表（别的站点的）跳过 */ }
    // 外面几层只搬壳子（选择器要认 .app、.pro-print 这些），单子整张搬
    const chain: Element[] = [];
    for (let e = sheet.parentElement; e && e !== document.body; e = e.parentElement) chain.unshift(e);
    let host: Element = d.body;
    for (const e of chain) host = host.appendChild(d.importNode(e, false));
    const copy = host.appendChild(d.importNode(sheet, true));
    copy.classList.remove('ps-tight', 'ps-long');
    copy.style.minHeight = '0'; // 客户单平常撑满一页，这里要量它自己有多高
    void copy.offsetHeight; // 先排一遍，字体才开始取
    await Promise.race([wait(1500), d.fonts?.ready]);
    const page = f.getBoundingClientRect().height;
    const high = () => copy.getBoundingClientRect().height / page;
    const k = copy.classList.contains('ps-one') ? ONE_K.find((x) => { copy.style.setProperty('--ps-k', String(x)); return high() <= LETTER; }) ?? ONE_K[ONE_K.length - 1] : 1;
    const normal = high();
    copy.classList.add('ps-tight');
    copy.classList.remove('ps-big', 'ps-one'); // 一两件的放大排法放不下，收紧时按三件那样排
    return [normal, high(), k];
  } finally {
    f.remove();
  }
}
