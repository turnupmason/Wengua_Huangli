/** 定好的日子后面替他排的几件（回门、车险续保）：自己改过哪天、去掉的，记在这里（N02-13）。只存本机。键「叫法|原来那件的日期」，值是改成的日子，或 x。 */
export const FOLLOW_KEY = 'huangli.follow.v1';
export const FOLLOW_EVT = 'huangli:follow';
export type Follow = Record<string, string>;
export const isFollow = (x: unknown): x is Follow => !!x && typeof x === 'object' && !Array.isArray(x) && Object.entries(x).every(([k, v]) => k.length <= 40 && typeof v === 'string' && /^(x|\d{4}-\d{2}-\d{2})$/.test(v));
export const readFollow = (): Follow => { try { const x: unknown = JSON.parse(localStorage.getItem(FOLLOW_KEY) ?? '{}'); return isFollow(x) ? x : {}; } catch { return {}; } };
export function putFollow(k: string, v: string): boolean {
  try { localStorage.setItem(FOLLOW_KEY, JSON.stringify(Object.fromEntries([...Object.entries(readFollow()).filter(([x]) => x !== k), [k, v]].slice(-40)))); } catch { return false; }
  window.dispatchEvent(new Event(FOLLOW_EVT));
  return true;
}
