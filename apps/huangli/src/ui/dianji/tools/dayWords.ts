/** 古书论日出结果时要用的说法：大事能不能办、这天的总评。 */
import { BIG_IDS, bigHead, bigNo, bigOk, leafSummary, liJueSay } from '../../../domain/plain';
import type { EventId } from '../../../domain/almanacShared';
import { YI_EV } from './DayTool';

export { BIG_IDS, bigHead, bigNo, bigOk, leafSummary, liJueSay };
export const DAY_EV = [...new Set([...BIG_IDS, ...Object.values(YI_EV)])];
/** 论日第一句：几部书合看，常办的大事哪几件能办、哪几件另挑（和选日子同一份等级）。逐件点名，不笼统说「大事另挑日子」。 */
export function daySum(tiers: Partial<Record<EventId, string>>): string {
  const [ok, no] = [bigOk(tiers as never), bigNo(tiers as never)].map((l) => (l.length ? `${l.slice(0, 4).join('、')}${l.length > 4 ? '这些' : ''}` : ''));
  return ok || no ? [ok && `${ok}能办`, no && `${no}另挑日子`].filter(Boolean).join('；') : Object.keys(tiers).length ? '常办的几件大事都只是「平」，可考虑' : '';
}
