/** 「今天顺不顺」存在本机的那一份（D-0043）。不碰历法库；黄历那天怎么说由调用的页面给。 */
import { useEffect, useState } from 'react';
import { CHONG, dayGz } from '../domain/ganzhi';
import { bigBad, laoJi } from '../domain/plain';
import { cellCode, cleanShuns, type Shun, type Shuns } from '../domain/shun';
import { apiBase, fetchLeaf } from './api';
import { meBirth, loadStore } from './jia';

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
/** 记的时候那天黄历怎么说：是不是吉利的一天、冲哪个地支；填了生日的连同那天四格（N08-15）。断网先记着，不写吉不吉利，不耽误点。 */
export async function dayFacts(day: string): Promise<Pick<Shun, 'j' | 'c' | 'f' | 'b'>> {
  const c = CHONG(dayGz(day)[1]);
  const s = loadStore(), birth = meBirth(s.sets[s.cur] ?? {});
  const [b, j, f] = await Promise.all([
    badOn(day),
    fetch(`${apiBase()}/api/almanac/digest?on=${day}`).then(async (r) => (r.ok ? ((await r.json()) as { ji: string[] }).ji.includes(day) : undefined)).catch(() => undefined),
    birth ? import('./forMe').then((m) => m.forMeDays(birth, day, 1)).then((xs) => xs[0] && cellCode(xs[0].items)).catch(() => undefined) : undefined,
  ]);
  return { c, ...(j === undefined ? {} : { j }), ...(f ? { f } : {}), ...(b === undefined ? {} : { b }) };
}
/** 那天黄历说大事不宜的，照首页写；没有是空串，没取到是 undefined。 */
const badOn = (day: string) => fetchLeaf(day).then(({ ji }) => (laoJi(ji) ? `逢${laoJi(ji)}` : bigBad(ji) ? '大事都不宜' : ''), () => undefined);
/** 以前记的没存「不宜」那半：打开规律页时补上（N34g-4），取不到的下回再补。 */
export async function fillBad(): Promise<void> {
  for (const d of Object.entries(readShuns()).filter(([, x]) => x.b === undefined).map(([d]) => d).slice(-35)) {
    const b = await badOn(d), now = readShuns()[d];
    if (b === undefined) return;
    if (now) putShun(d, { ...now, b });
  }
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
