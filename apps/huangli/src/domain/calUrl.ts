import { EVENT_LIST, showLabel, type EventId } from './almanacShared';
import { dayName } from './countdown';
import { shareBase } from './shareBase';

/** 日历里那条带的链接：from=cal 让选日子知道是从日历点回来的，本机没有这一天时照定好的样子说；叫法不同的（面试、领证）带上名字（L01-B、N01-1）。 */
export const calUrl = (ev: EventId, date: string, name: string) => `${shareBase()}#/pick?e=${ev}&m=${date.slice(0, 7)}&d=${date}${name === '领证' ? '&lz=1' : ''}&from=cal${name === dayName(ev, showLabel(EVENT_LIST.find((e) => e.id === ev)!.label)) ? '' : `&n=${encodeURIComponent(name)}`}`;
