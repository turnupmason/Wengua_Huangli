/** 一件事归在哪一组、是不是丧事。单独一份：记日子的那几处只问这个，不带整份 plain.ts。 */
import { EVENT_GROUPS, EVENT_LIST } from './almanacShared';

export const LABEL_ID = new Map(EVENT_LIST.map((e) => [e.label, e.id]));
export const groupOf = (label: string) => EVENT_GROUPS.slice(1).find((g) => g.ids.includes(LABEL_ID.get(label)!))?.label;
export const isSang = (label: string) => groupOf(label) === '丧葬' || groupOf(label) === '修坟寿材';
