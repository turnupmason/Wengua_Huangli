/** 「今天和 TA」记着的那个人：称呼、生日，只存本机，不发给服务器。 */
import { useEffect, useState } from 'react';
import { fieldHelp } from '../domain/fieldHelp';
import { readFamily } from './family';
import { jiaNames, meBirth, type Jia } from './jia';

export const TA_KEY = 'huangli.ta.v1';
const EVT = 'huangli:ta';
/** quiet：只记着（前任、还说不准的，N31-3）：不劝约、不提醒，生日也不进「家里的日子」。 */
/** mate：恋爱里合婚存的，或问过「是你对象吗」点了是（N17g-11）。near：人在国外，这位长辈也在身边，照旧约（r08h-3）。 */
export interface Ta { name: string; birth: string; quiet?: true; mate?: true; near?: true; /** 每周几给这位长辈打电话，0 是周日（08i-2） */ wd?: number; /** 周日晚上答了「去了」的那几天（r15i） */ out?: string[] }
export const exName = (n: string) => /^前(任|男友|女友|夫|妻|对象)|^ex$|室友|舍友|同事|同学|老板|领导|上司|客户|邻居|房东/i.test(n.trim());
export const isTa = (x: unknown): x is Ta => { const v = x as Ta | null; return !!v && typeof v === 'object' && typeof v.name === 'string' && v.name.length > 0 && v.name.length <= 8 && /^\d{4}-\d{2}-\d{2}$/.test(v.birth) && !Number.isNaN(Date.parse(v.birth)); };
export const readTa = (): Ta | null => { try { const x: unknown = JSON.parse(localStorage.getItem(TA_KEY) ?? 'null'); return isTa(x) ? { name: fieldHelp(x.name, true) ? 'TA' : x.name, birth: x.birth, ...(x.quiet === true ? { quiet: true as const } : {}), ...(x.mate === true ? { mate: true as const } : {}), ...((x as Ta).near === true ? { near: true as const } : {}), ...([0, 1, 2, 3, 4, 5, 6].includes((x as Ta).wd!) ? { wd: (x as Ta).wd } : {}), ...(Array.isArray(x.out) ? { out: x.out.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-60) } : {}) } : null; } catch { return null; } };
/** 会劝约、会提醒的那位；只记着的不算。 */
export const closeTa = (): Ta | null => { const t = readTa(); return t?.quiet ? null : t; };
export function putTa(x: Ta | null): boolean {
  try { if (x) localStorage.setItem(TA_KEY, JSON.stringify(x)); else localStorage.removeItem(TA_KEY); } catch { return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}
/** 已经存过生日的别人：TA、另一半、孩子、「家里的日子」里知道哪年生的。要填对方生日的地方先给这几个选（N17-4）。 */
export function people(j: Jia, today: string): [string, string][] {
  const ta = readTa(), me = meBirth(j), [a, b] = jiaNames(j);
  const all: [string, string | undefined][] = [...(ta ? [[ta.name, ta.birth] as [string, string]] : []), [a, j.birth], ...(j.single ? [] : [[b, j.nvBirth] as [string, string | undefined]]), ...(j.kids ?? []).map((k): [string, string] => [k.name || '宝宝', k.birth]), ...readFamily().flatMap((x): [string, string][] => (x.kind === 'birth' && x.from ? [[x.name, x.from]] : []))];
  return all.filter((x, i): x is [string, string] => !!x[1] && x[1] !== me && x[1] <= today && all.findIndex((y) => y[1] === x[1]) === i);
}
export function useTa(): Ta | null {
  const [x, set] = useState(readTa);
  useEffect(() => { const on = () => set(readTa()); window.addEventListener(EVT, on); window.addEventListener('storage', on); return () => { window.removeEventListener(EVT, on); window.removeEventListener('storage', on); }; }, []);
  return x;
}
