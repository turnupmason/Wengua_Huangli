/** 「今天顺不顺」存在本机的那一份（D-0043）。不碰历法库；黄历那天怎么说由调用的页面给。 */
import { useEffect, useState } from 'react';
import { CHONG, dayGz } from '../domain/ganzhi';
import { bigBad, laoJi } from '../domain/laoJi';
import { fieldHelp } from '../domain/fieldHelp';
import { cellCode, cleanShuns, saidJi, type Shun, type Shuns } from '../domain/shun';
import { fetchLeaf } from './api';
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
/** 那几天首页头一句（services/talk.ts，带四格和历法，用到才加载）。 */
const saidOn = (from: string, n: number) => import('./talk').then((m) => m.saidOn(from, n)).catch((): Record<string, string> => ({}));
/** 记的时候那天黄历怎么说：首页头一句、说没说吉利、冲哪个地支；填了生日的连同那天四格（N08-15）。断网先记着，不写吉不吉利，不耽误点。 */
export async function dayFacts(day: string): Promise<Pick<Shun, 'j' | 'c' | 'f' | 'b' | 's'>> {
  const c = CHONG(dayGz(day)[1]);
  const s = loadStore(), birth = meBirth(s.sets[s.cur] ?? {});
  const [b, said, f] = await Promise.all([
    badOn(day),
    saidOn(day, 1).then((x) => x[day]),
    birth ? import('./talk').then((m) => m.keptCells(day)) /* 那天首页写的那四格，照存的（05h-5） */.then((had) => had ?? import('./forMe').then((m) => m.forMeDays(birth, day, 1)).then((xs) => xs[0] && cellCode(xs[0].items))).catch(() => undefined) : undefined,
  ]);
  return { c, ...(said ? { s: said, j: saidJi(said) } : {}), ...(f ? { f } : {}), ...(b === undefined ? {} : { b }) };
}
/** 那天黄历说大事不宜的，照首页写；没有是空串，没取到是 undefined。 */
const badOn = (day: string) => fetchLeaf(day).then(({ ji }) => (laoJi(ji) ? `逢${laoJi(ji)}` : bigBad(ji) ? '大事都不宜' : ''), () => undefined);
/** 以前记的没存那天那句、没存「不宜」那半：打开规律页时补上（N34g-4、r01h-3），只补最近五周，取不到的下回再补。 */
export async function fillSaid(today: string): Promise<void> {
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - 34 * 864e5).toISOString().slice(0, 10);
  const lack = Object.entries(readShuns()).filter(([d, x]) => d >= from && d <= today && (x.b === undefined || !x.s)).map(([d]) => d);
  if (!lack.length) return;
  const said = await saidOn(lack[0], (Date.parse(lack[lack.length - 1]) - Date.parse(lack[0])) / 864e5 + 1);
  for (const d of lack) {
    const b = await badOn(d), now = readShuns()[d];
    if (now) putShun(d, { ...now, ...(b === undefined ? {} : { b }), ...(said[d] ? { s: said[d], j: saidJi(said[d]) } : {}) });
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
/** 给页面看的：写过求助的话，不再翻出来（r28i-2、mang5b）；存着的那份不动。 */
const shown = (): Shuns => Object.fromEntries(Object.entries(readShuns()).map(([d, { n, ...x }]) => [d, n && !fieldHelp(n) ? { ...x, n } : x]));
export function useShuns(): Shuns {
  const [x, set] = useState(shown);
  useEffect(() => {
    const on = () => set(shown());
    window.addEventListener(SHUN_EVT, on);
    window.addEventListener('storage', on);
    return () => { window.removeEventListener(SHUN_EVT, on); window.removeEventListener('storage', on); };
  }, []);
  return x;
}
