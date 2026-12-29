/** 求助、先问一声那屏是哪句话打出来的：返回再前进还在（mang4）。浏览记录里只记第几句，话在内存里，关掉就没有。 */
const shown: string[] = [];
export function keepShown(q: string): void {
  if (q && !shown.includes(q)) shown.push(q);
  const sos = q ? shown.indexOf(q) + 1 : undefined;
  if (history.state?.sos !== sos) try { history.replaceState({ ...(history.state ?? {}), sos }, '', location.href); } catch { /* 记不了：返回时再打一次 */ }
}
export const keptShown = (): string => shown[(history.state?.sos ?? 0) - 1] ?? '';
