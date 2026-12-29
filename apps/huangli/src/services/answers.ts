/** 办过没有的答案（「办了」「改天」），存在本机。 */
import type { Answer } from '../domain/after';
import { comingDates, type Coming } from './picked';

/** 办完怎么答的：键「叫法|日期」。 */
export const AFTER = 'huangli.after.v1';

export const read = <T,>(key: string): Record<string, T> => {
  try { const x: unknown = JSON.parse(localStorage.getItem(key) ?? '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, T>) : {}; } catch { return {}; }
};
export const dayKey = (x: { name: string; date: string }) => `${x.name}|${x.date}`;
export const answerOf = (x: { name: string; date: string }): Answer | undefined => read<Answer>(AFTER)[dayKey(x)];

export const NEXT_ASK = 'huangli.nextask.v1';
/** 顺手问的那一句问到哪了：'x' 是点了「不用」，别的是头一回出来的那天。 */
export const readAsk = (): Record<string, string> => read<string>(NEXT_ASK);

/** 还没办的：今天和往后的，去掉已经点了「办完了」的。倒数、提醒、小组件、「我的」都从这里取。 */
export const openDates = (today: string): Coming[] => comingDates(today).filter((x) => !answerOf(x));
