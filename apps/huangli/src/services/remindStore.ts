/** 提醒开关存在哪、怎么读写。单独一份：只看开没开的地方，不带排提醒那一整套（remind.ts）。 */
import { useEffect, useState } from 'react';
import type { RemindSet } from '../domain/remind';
import { saidNoSave } from './platform';
import { closeTa } from './ta';

const KEY = 'huangli.remind.v1';
export const EVT = 'huangli:remind';

const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
export function readRemind(): RemindSet {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '{}') as RemindSet & { kid?: boolean };
    return {
      ...(HM.test(x.daily ?? '') ? { daily: x.daily } : {}), ...(/^1?2?3?4?5?6?7?$/.test(x.wd ?? '') && x.wd && x.wd.length < 7 ? { wd: x.wd } : {}),
      // 宝宝满月、百日、周岁原来单独一个开关（kid），现在跟着家里的日子（D-0042）
      ...(x.picked === true ? { picked: true } : {}), ...(x.moon === true ? { moon: true } : {}), ...(x.moonAm === true ? { moonAm: true } : {}), ...(HM.test(x.moonAt ?? '') ? { moonAt: x.moonAt } : {}), ...(HM.test(x.moonAmAt ?? '') ? { moonAmAt: x.moonAmAt } : {}), ...(x.ya === true ? { ya: true } : {}), ...(x.birth === true || x.kid === true ? { birth: true } : {}), ...(x.fest === true ? { fest: true } : {}), ...(/^\d{4}-\d\d-\d\d$/.test(x.call ?? '') ? { call: x.call } : {}), ...(x.week === true ? { week: true } : {}), ...(x.cut === true ? { cut: true } : {}), ...(x.fang === true ? { fang: true } : {}),
      ...(Array.isArray(x.gods) && x.gods.length ? { gods: x.gods.filter((g) => typeof g === 'string').slice(0, 20) } : {}),
      ...(x.ta === true || x.ta === 'off' ? { ta: x.ta } : {}), ...(x.zao === '23' || x.zao === '24' ? { zao: x.zao } : {}), ...(x.full === true ? { full: true } : {}), ...(x.yun === true ? { yun: true } : {}),
    };
  } catch { return {}; }
}
export function saveRemind(r: RemindSet) {
  const was = readRemind();
  // 和 TA 合适见的日子原来跟着每天一句开的：关掉每天一句，不连它一起关（N17g-4）
  if (was.daily && !r.daily && !was.ta && !r.ta && closeTa()) r = { ...r, ta: true };
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { saidNoSave(); /* 开关不会亮，得说一声为什么 */ }
  window.dispatchEvent(new Event(EVT));
}
/** 问过没有（L02-A、N03-4、N14-1：只问一次）：daily 每天一句问的那天、cut 理发、birth 家人生日替他开过或自己关过、fest 立碑或忌日过后问清明、中元；set 初一十五、拜的神刚设好，当晚几点响一次报个到（N15-3）。 */
const ASKED = 'huangli.askremind.v1';
type Asked = 'picked' | 'daily' | 'cut' | 'birth' | 'due' | 'fest' | 'set' | 'setk' | 'yun';
export function asked(): Partial<Record<Asked, string>> { try { return JSON.parse(localStorage.getItem(ASKED) ?? '{}') ?? {}; } catch { return {}; } }
export function setAsked(k: Asked, v: string) { try { localStorage.setItem(ASKED, JSON.stringify({ ...asked(), [k]: v })); } catch { /* 记不下，下次再问一回 */ } }

export function useRemind(): RemindSet {
  const [r, set] = useState(readRemind);
  useEffect(() => { const on = () => set(readRemind()); window.addEventListener(EVT, on); return () => window.removeEventListener(EVT, on); }, []);
  return r;
}

/** 和 TA 合适见的日子说不说：自己开过、关过的照他的；没动过的跟着每天一句。 */
export const taOn = (r: RemindSet = readRemind()) => (r.ta ? r.ta === true : !!r.daily);

/** 点了才用到排提醒那一套：到时再下。 */
export const turnOn = (p: Partial<RemindSet>): Promise<boolean> => import('./remind').then((m) => m.turnOn(p));
export const firstEve = (p: Pick<RemindSet, 'moon' | 'ya' | 'gods'>): Promise<string> => import('./remind').then((m) => m.firstEve(p));
