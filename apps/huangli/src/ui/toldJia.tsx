/**
 * 推算页填了、没存进「我家」的人和朝向，点「去挑日子」时带去选日子（盲审四 v28m-1、2：刚叫人避开的日子，下一屏当首选）。
 * 资料只放这次打开的 sessionStorage，地址里只有 tf=哪一页，生日不进地址、不写进「我家」。
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useJia, type Jia } from '../services/jia';
import type { Couple, EventId, Zhu } from '../domain/almanacShared';

export interface Told { from: string; jia: Jia; /** 日课单带来的（盲审六 x39f-1）：那边这件事就是按这两样判的，照用，同一天两处一个等级；坟的坐山、过世的人的生日只给这一页看 */ by?: { event: EventId; couple?: Couple; zhu?: Zhu }; fen?: string; wang?: string }
const KEY = 'huangli.told';
const Ctx = createContext<(Told & { drop: () => void }) | null>(null);
const mem: Record<string, Told> = {}; // 存不进 sessionStorage 的（无痕窗口），这次打开里也还在
const readAll = (): Record<string, Told> => { try { return { ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}'), ...mem }; } catch { return mem; } };
export const writeTold = (id: string, t?: Told) => {
  const all = readAll();
  if (t) all[id] = mem[id] = t; else { delete all[id]; delete mem[id]; }
  try { sessionStorage.setItem(KEY, JSON.stringify(all)); } catch { /* 只留在 mem 里 */ }
};

/** 选日子这一页按哪一套算：从推算带了人来的用带来的；「我家」改了、点了「改按我家算」就放下。 */
export function ToldJia({ id, children }: { id?: string; children: ReactNode }) {
  const [jia] = useJia(), now = JSON.stringify(jia), [was] = useState(now), [off, setOff] = useState(false);
  const told = useMemo(() => (id ? readAll()[id] : undefined), [id]);
  const v = useMemo(() => (told?.jia && !off && now === was ? { ...told, drop: () => { writeTold(id!); setOff(true); } } : null), [told, off, now === was]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useTold = () => useContext(Ctx);
/** 只看不改的地方用：带了人来的给带来的，没有给「我家」。要存资料的照用 useJia，免得把带来的人存进去。 */
export const useSeenJia = (): [Jia] => { const [jia] = useJia(); return [useTold()?.jia ?? jia]; };
