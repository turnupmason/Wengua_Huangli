/** 常看的几件这几天的等级：今日、选日子、推算共用。 */
import { useMemo } from 'react';
import { nowClock, type EventId } from '../domain/almanacShared';
import { fetchOften, peekKeptOften, peekOften, peekPublicOften, type OftenAnswer, type OftenItem } from '../services/api';
import { type Jia } from '../services/jia';
import { pickDefaultsFor } from '../services/pickArgs';
import { useRemote } from './shell';
import { useSeenJia } from './toldJia';

/** 这几件事按「我家」该怎么问（为谁办、哪一对）；没选新人生肖的结婚没有结论，不问。 */
/** on：只问这一天的，这天定了的按定的时候那处房子算。 */
export function oftenItems(jia: Jia, today: string, ids: EventId[], on?: string): OftenItem[] {
  if (!ids.length) return [];
  const defaults = pickDefaultsFor(jia, today);
  return ids.flatMap((e) => {
    const a = defaults(e, on);
    return e === 'jiaqu' && !a.couple ? [] : [{ e, couple: a.couple, zhu: a.zhu }];
  });
}
/** who：不按存着的「我家」、按这一份算（推算里刚填、还没存的生日）。 */
export function useOften(date: string, ids: EventId[], n = 8, who?: Jia) {
  const [mine] = useSeenJia(), jia = who ?? mine;
  const today = nowClock().day;
  const items = oftenItems(jia, today, ids, n === 1 ? date : undefined);
  const key = items.length ? `often:${date}:${n}:${JSON.stringify(items)}` : null;
  const r = useRemote<OftenAnswer>(key, () => fetchOften(date, n, items), () => peekPublicOften(date, n, items) ?? peekKeptOften(date, n, items));
  const ok = r.dataKey === key && r.data?.days[0]?.date === date ? r.data : null;
  const cached = useMemo(() => r.loading ? peekOften(date, items) : null, [key, r.loading]);
  const tierOn = (id: EventId, k = 0) => {
    const i = items.findIndex((x) => x.e === id);
    return i < 0 ? undefined : ok ? ok.days[k]?.tiers[i] : k === 0 ? cached?.[i] : undefined;
  };
  // fix15 T6：取不到（断网又没存过）时页面说一句「连上网后显示」
  return { ok, tierOn, /** 算进了「我家」的生年、朝向 */ own: items.some((x) => !!x.couple || !!x.zhu), loading: r.loading, failed: !!key && !ok && (!!r.error || r.dataKey === key), retry: r.retry };
}
