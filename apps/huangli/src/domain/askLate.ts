/** 认他话里的时间、属相（askSpan.ts、askWho.ts）：打字找事项时和词典一起取（ui/common.tsx loadSearch），不挡第一眼。没打字时用不到，到以前都给空。 */
import type * as S from './askSpan';
import type * as W from './askWho';
import type { noSuchDay as No } from './askRole';

let m: (Pick<typeof S, 'askHour' | 'askMiss' | 'askSpan' | 'kidFull' | 'splitOff'> & Pick<typeof W, 'askWho'> & { pauses: (s: string) => string; noSuchDay: typeof No }) | undefined;
export const loadAsk = async () => {
  if (m) return;
  const [s, w, p, r] = await Promise.all([import('./askSpan'), import('./askWho'), import('./plainTalk'), import('./askRole')]);
  m = { ...s, askWho: w.askWho, pauses: p.pauses, noSuchDay: r.noSuchDay };
};
export const askSpan = (q: string, today: string) => m?.askSpan(q, today) ?? null;
export const splitOff = (q: string, today: string) => m?.splitOff(q, today) ?? { rest: q, off: null };
export const askHour = (q: string) => m?.askHour(q) ?? null;
export const askMiss = (q: string, today: string) => m?.askMiss(q, today) ?? '';
export const kidFull = (q: string, today: string) => m?.kidFull(q, today) ?? null;
export const askWho = (q: string, today: string) => m?.askWho(m.pauses(q), today) ?? null;
export const noSuchDay = (s: string, today: string): string => m?.noSuchDay(s, today) ?? '';
