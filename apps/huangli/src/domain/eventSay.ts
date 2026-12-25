/** 一件事叫什么、没有能用的时辰时怎么说。 */
import { EVENT_LIST, showLabel, type EventId } from './almanacShared';

export const eventLabel = (id: EventId | 'all') => showLabel(EVENT_LIST.find((e) => e.id === id)?.label ?? '');
/** 「平」但这件事的时段里没有能用的时辰：会员、免费同一句。 */
export const NO_HOUR_SAY = '但白天没有合适的时辰：约好了的照常办，没约的另挑一天' /* 和红框「约好了的，照常办也行」一个主意（r36c-3） */;
/** 出远门的不叫人另挑：早上那句说「照常走」（N18-X）。 */
export const noHourSay = (ev?: string) => (ev === 'chuxing' ? '照常走，照方便的钟点出门就行' : NO_HOUR_SAY);
