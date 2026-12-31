/** 推算各项共用的：日期范围、日期写法、取古书的表、切「哪一套」。 */
import type { BookTables } from '../../domain/bookDay';
import { fetchDianjiData } from '../../services/knowledge';
import { gzOfYear, isLichunDay, nearLichun, normTime, toBeijing, TZ_OPTIONS, useJiaStore, yearGz } from '../../services/jia';
import { animalOf } from '../../domain/animalOf';
import { lunarOf } from '../../domain/lunarLite';
import { nowClock } from '../../domain/almanacShared';
import { lazyRetry } from '../shell';

/** 1901–2099 年之间（lunar-javascript 与各表都只到这个范围）。 */
export const inRange = (d: string) => d >= '1901-01-01' && d <= '2099-12-31';
export const cnDate = (d: string) => `${d.slice(0, 4)}年${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
/** 结果里说的那一天：不是今年的带上年份（iPhone 实拍 App-62）。 */
export const dayCn = (d: string) => (d.slice(0, 4) === nowClock().day.slice(0, 4) ? cnDate(d).slice(5) : cnDate(d));
/** 摘要条里的生辰：填了时刻的都带上，几个工具一个写法（「2026年3月5日 09:30生」）。 */
export const bornSum = (date: string, time?: string) => `${cnDate(date)}${normTime(time) ? ` ${time}` : ''}生`;
/** 选了海外出生地的，顶上那条也写明（已按当地钟点换算；盲审五 w28m-12）。 */
export const bornAt = (tz?: string) => ((l) => (tz && l ? `（${l.replace(/（.*/, '')}）` : ''))(TZ_OPTIONS.find(([v]) => v === tz)?.[1]);
/** 只看出生那年的（本命、文昌）：挨着立春的才写几点、在哪里出生（盲审七 y28f-1：两张结果结论相反，顶上写得一样）。 */
export const yearSum = (date: string, time?: string, tz?: string) => (nearLichun(date) ? `${bornSum(date, time)}${((b) => (b ? `（${b}）` : bornAt(tz)))(bjAt(date, time, tz))}` : bornSum(date));
/** 「北京时间2月4日 11:00，属马」；不用换算、换不成的给空。 */
const bjAt = (date: string, time?: string, tz?: string): string => {
  const [d, t] = toBeijing(date, time, tz);
  return d === date && t === time ? '' : `北京时间${Number(d!.slice(5, 7))}月${Number(d!.slice(8))}日 ${t}，属${animalOf(yearGz(d, t)!)}`;
};
/** 换成北京时间算的，结果里写明是哪天几点、属什么、出生地填的哪里。 */
export const beijingSay = (who: string, date: string, time?: string, tz?: string): string => {
  if (!tz || !nearLichun(date)) return '';
  const at = bornAt(tz).slice(1, -1), b = bjAt(date, time, tz);
  if (!time) return isLichunDay(date) ? '' /* 另有一句问几点 */ : `${who}在${at}出生，没填几点，换不成北京时间，先按填的这一天看，属${animalOf(yearGz(date)!)}；点最上面的「改」，填上时刻。`;
  return b && `按${b}（出生地：${at}；不对的点最上面的「改」）。`;
};

/** 第十一轮 r24-3：立春换年和正月初一换年算出两个属相的（立春前后出生），说清为什么和平常说的不一样。返回平常说的那个年份。凡是写出「属×」的推算都用这一处（盲审三 t28m-7）。 */
export const otherYear = (birth: string, gz?: string): number | undefined => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || !gz || !inRange(birth)) return undefined;
  const { y } = lunarOf(birth);
  return gzOfYear(y) === gz ? undefined : y;
};
export const lichunSay = (birth: string, gz: string, y: number) => `${gzOfYear(Number(birth.slice(0, 4))) === gz ? '立春后出生，老黄历按立春换年，算新的一年' : '立春前出生，老黄历按立春换年，算上一年'}；平常按正月初一算是属${animalOf(gzOfYear(y))}`;
/** 生日框后面那半句：「，属马（立春前出生……平常按正月初一算是属羊）」。 */
export const shuExtra = (birth: string, gz?: string) => { const y = otherYear(birth, gz); return gz ? `，属${animalOf(gz)}${y ? `（${lichunSay(birth, gz, y)}）` : ''}` : ''; };

/** 取过的表。 */
const tableCache = new Map<string, Promise<BookTables>>();
/** 取几张表，按文件名作键（与 bookDay／bookYear 约定一致）。 */
export function loadBookTables(paths: string[]): Promise<BookTables> {
  const key = paths.join(',');
  let p = tableCache.get(key);
  if (!p) {
    p = Promise.all(paths.map((x) => fetchDianjiData(x))).then((fs) => Object.fromEntries(fs.map((f) => [f.path.split('/').pop()!, JSON.parse(f.text)])));
    p.catch(() => tableCache.delete(key));
    tableCache.set(key, p);
  }
  return p;
}

export const qmTables = () => Promise.all([import('../../domain/qiming'), loadBookTables(['sources/data/qiming-app.json'])]).then(([m, r]) => m.unpackQiming(r['qiming-app.json']) as BookTables);

const SetPickBar = lazyRetry(() => import('./SetPickBar').then((m) => m.SetPickBar), undefined, <></>);
/** 存了几套「我家」时，在工具里也能切；只有一套的不出。 */
export const SetPick = Object.assign(function SetPick() {
  const [store] = useJiaStore();
  return store.sets.length < 2 ? null : <SetPickBar />;
}, { preload: SetPickBar.preload });

/**
 * 出结果时才用得上的（算法、历法库、一大串说法）：表单先出来，这些随后下。
 * 没到就点、按回车、从链接进来自动算、上回的结果恢复：都从 toolKit 的 useRun 走，等到了才算，所以 run 里、结果里直接用 now；
 * 表单上（没点以前就画的）用到的要自己防 now 还没有。tests/round40-8-late 每一样都试。
 */
export interface Late<T = unknown> { now?: T; get: () => Promise<T> }
const LATES: Late[] = [];
export function late<T>(load: () => Promise<T>): Late<T> {
  const x: Late<T> = { get: () => (x.now ? Promise.resolve(x.now) : load().then((m) => (x.now = m ?? (true as T)))) };
  LATES.push(x);
  return x;
}
/** 先在后台下好；有下不到的也不拦别的，点「测算」时再取。 */
export const readyLate = () => Promise.allSettled(LATES.map((x) => x.get()));
/** 历法库按需下：打包以后是 CommonJS 转的，名字在里面取。 */
export const loadLunar = async () => { const { Solar, Lunar } = await import('lunar-javascript'); return { Solar, Lunar }; };
