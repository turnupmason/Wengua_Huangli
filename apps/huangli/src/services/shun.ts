/** 「今天顺不顺」存在本机的那一份（D-0043）。不碰历法库；黄历那天怎么说由调用的页面给。 */
import { useEffect, useState } from 'react';
import { CHONG, dayGz } from '../domain/ganzhi';
import { cleanShuns, type Shun, type Shuns } from '../domain/shun';
import { apiBase } from './api';

export const SHUN_KEY = 'huangli.shun.v1';
export const SHUN_EVT = 'huangli:shun';
export const readShuns = (): Shuns => { try { return cleanShuns(JSON.parse(localStorage.getItem(SHUN_KEY) ?? '{}')); } catch { return {}; } };
/** 记一天；null 是去掉。存不进去返回 false。 */
export function putShun(day: string, x: Shun | null): boolean {
  const { [day]: _, ...rest } = readShuns();
  try { localStorage.setItem(SHUN_KEY, JSON.stringify(cleanShuns(x ? { ...rest, [day]: x } : rest))); } catch { return false; }
  window.dispatchEvent(new Event(SHUN_EVT));
  return true;
}
/** 记的时候那天黄历怎么说：是不是吉利的一天、冲哪个地支。断网先记着，不写吉不吉利，不耽误点。 */
export async function dayFacts(day: string): Promise<Pick<Shun, 'j' | 'c'>> {
  const c = CHONG(dayGz(day)[1]);
  try {
    const r = await fetch(`${apiBase()}/api/almanac/digest?on=${day}`);
    return r.ok ? { c, j: ((await r.json()) as { ji: string[] }).ji.includes(day) } : { c };
  } catch { return { c }; }
}
/** 第一天上午不问昨天（昨天还没装，N08-7）：头一回打开的那天记在本机，记过的不看。 */
export function askYesterday(today: string): boolean {
  if (Object.keys(readShuns()).length) return true;
  try {
    const from = localStorage.getItem('huangli.shun.from');
    if (!from) localStorage.setItem('huangli.shun.from', today);
    return !!from && from < today;
  } catch { return true; }
}
export function useShuns(): Shuns {
  const [x, set] = useState(readShuns);
  useEffect(() => {
    const on = () => set(readShuns());
    window.addEventListener(SHUN_EVT, on);
    window.addEventListener('storage', on);
    return () => { window.removeEventListener(SHUN_EVT, on); window.removeEventListener('storage', on); };
  }, []);
  return x;
}
