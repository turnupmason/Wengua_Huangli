/** 加到日历那一条的好时辰（第十轮复测 p29-N3、p37-N3；第十一轮 r02-4）：选日子页和提醒页「定好的日子」同一处算。 */
import { chosenZone, EVENT_LIST, overseas, showLabel, type EventId, type ZiliaoHour } from './almanacShared';
import { byClock, goAnyway, shareBase, workClock } from './calendarShare';
import { dayName } from './countdown';
import { amLocal, endedHours, EVE_ONLY } from './decisive';
import type { IcsDay } from './ics';
import { bestHours, hourLabel, jieTag } from './hourSay';

export function calTimes(date: string, hours: ZiliaoHour[] | undefined, ban: Set<string>, win?: string): Pick<IcsDay, 'hours' | 'at' | 'note'> {
  if (!hours) return {};
  const gone = endedHours(date, hours); // 看的是今天，已经过了的钟点不再推荐
  const hs = byClock(bestHours(hours.filter((h) => !gone.has(h.zhi)), ban, win).hours);
  if (!hs.length || hs.every((h) => EVE_ONLY(win, h))) return {};
  // 第一个推荐时辰的钟点；跨交节、夜里的，和指定了别处时区的，仍放全天
  const i = '子丑寅卯辰巳午未申酉戌亥'.indexOf(hs[0].zhi);
  return {
    hours: hs.map((h) => hourLabel(h)).join('、'),
    // 第十一轮 r12-5：人在国外、改按北京时间挑的，日历里写明，不然会按当地钟点赴约
    note: workClock(date) || (chosenZone() && overseas(Date.parse(`${date}T12:00:00Z`)) ? '时辰按北京时间' : undefined),
    ...(i >= 3 && !jieTag(hs[0]) && !chosenZone() ? { at: [2 * i - 1, 2 * i + 1] as [number, number] } : {}),
  };
}

/** 接亲只有下午钟点的：日历里记成全天，备注写明上午接亲的照当地来，不把婚礼记成下午三点（N04-13）。 */
export const calAm = <T extends Pick<IcsDay, 'hours' | 'at' | 'note'>>(d: T, event: EventId | 'all' | undefined, name: string): T => {
  const am = amLocal(event, name, d.hours);
  return am ? { ...d, at: undefined, note: [d.note, am].filter(Boolean).join('。') } : d;
};

/** 日历里那条带的链接：from=cal 让选日子知道是从日历点回来的，本机没有这一天时照定好的样子说；叫法不同的（面试、领证）带上名字（L01-B、N01-1）。 */
export const calUrl = (ev: EventId, date: string, name: string) => `${shareBase()}#/pick?e=${ev}&m=${date.slice(0, 7)}&d=${date}${name === '领证' ? '&lz=1' : ''}&from=cal${name === dayName(ev, showLabel(EVENT_LIST.find((e) => e.id === ev)!.label)) ? '' : `&n=${encodeURIComponent(name)}`}`;
/** 加到日历的那一条：标题「搬家（上吉）」，带好时辰、链接。丧事、凶日和「平」的标题不写等级（前一晚弹出「搬家（大凶）」只添堵）；凶日另给 warn，存的时候说一句（第十一轮 r14-4）；日子改不了的（考试、看病、报到、出行，D-0039）和 set（已定的、节令定死的、只有这几天能办的）不劝改（L01-Q）。点开先按自己这台设备上的资料算；放进去时网址另带上日历里写着的字和属相（services/calBits.ts），这里存的清掉了也接得上。 */
export function calDay(o: { ev: EventId | 'all'; name: string; date: string; tier?: string; zang?: boolean; hours?: ZiliaoHour[]; ban: Set<string>; win?: string; set?: boolean }): IcsDay & { warn?: string; set?: boolean } {
  const bad = !!o.tier && /凶/.test(o.tier);
  return calAm({
    title: `${o.name}${o.tier && o.tier !== '平' /* 锁屏上弹出「入职（平）」，只让人多想（N01-28） */ && !bad && !o.zang ? `（${o.tier}）` : ''}`, date: o.date, ...calTimes(o.date, o.hours, o.ban, o.win),
    url: o.ev === 'all' ? `${shareBase()}#/pick?e=all&m=${o.date.slice(0, 7)}&d=${o.date}` : calUrl(o.ev, o.date, o.name),
    ...(o.set ? { set: true } : {}),
    ...(bad && !o.zang && !o.set && !goAnyway(o.ev, '', o.name) ? { warn: `留意：黄历上这天对「${o.name}」是${o.tier}，能改日子的另挑一天。` } : {}),
  }, o.ev, o.name);
}
