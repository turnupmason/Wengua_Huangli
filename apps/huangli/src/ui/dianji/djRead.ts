/** 典籍读到哪了：只记行号和百分比，存在本机。 */
/** 只在本机记最后一篇的行号，不保存正文和检索词。跳转仍经过 Reader 的权限检查。 */
export const POSITION = 'dj-reading-v1';
export interface Position { path: string; line: number; percent: number; x?: number; readRow?: number; readCol?: number }
/** 第三十批：每篇各记读到哪（只记行号和百分比，最近 30 篇）。原来只记最后一篇，换一本书回来就找不到上次读到哪了。 */
const READ_DOCS = 'dj-read-docs-v1';
const READ_DOCS_MAX = 30;
export function readAt(path: string): { line: number; percent: number } | null {
  try {
    const p = JSON.parse(localStorage.getItem(READ_DOCS) ?? '{}')?.[path];
    return Number.isSafeInteger(p?.[0]) && p[0] > 0 && Number.isInteger(p[1]) && p[1] >= 0 && p[1] <= 100 ? { line: p[0], percent: p[1] } : null;
  } catch { return null; }
}
export function keepReadAt(path: string, line: number, percent: number) {
  let all: Record<string, [number, number]> = {}; try { all = { ...JSON.parse(localStorage.getItem(READ_DOCS) ?? '{}') }; } catch { /* 存坏了：重新记 */ }
  delete all[path]; // 重新放到最后：最久没读的排在最前，满了先去掉
  all[path] = [line, percent];
  const keys = Object.keys(all);
  for (const k of keys.slice(0, Math.max(0, keys.length - READ_DOCS_MAX))) delete all[k];
  localStorage.setItem(READ_DOCS, JSON.stringify(all));
}
export function readingPosition(): Position | null {
  try {
    const p = JSON.parse(localStorage.getItem(POSITION) ?? 'null');
    return typeof p?.path === 'string' && Number.isSafeInteger(p.line) && p.line > 0 &&
      Number.isInteger(p.percent) && p.percent >= 0 && p.percent <= 100 &&
      (p.readRow === undefined || (Number.isSafeInteger(p.readRow) && p.readRow >= 0)) &&
      (p.readCol === undefined || (Number.isSafeInteger(p.readCol) && p.readCol >= 0)) &&
      (p.x === undefined || (Number.isFinite(p.x) && p.x >= 0 && p.x <= 1)) ? p : null;
  } catch { return null; }
}

/** 标题里的「——」只在显示时换（章节定位仍按原标题）：前面已有冒号的，后半句放括号里；否则换冒号（2026-12-21 清套话）。 */
export const headShow = (s: string) => { const i = s.indexOf('——'); if (i < 0) return s; const rest = s.slice(i + 2).replace(/——/g, '，'); return /[：:]/.test(s.slice(0, i)) ? `${s.slice(0, i)}（${rest}）` : `${s.slice(0, i)}：${rest}`; };
