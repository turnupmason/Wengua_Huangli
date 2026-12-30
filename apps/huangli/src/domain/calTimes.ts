/** 加到日历那一条的好时辰（第十轮复测 p29-N3、p37-N3；第十一轮 r02-4）：选日子页和提醒页「定好的日子」同一处算。 */
import { calUrl } from './calUrl';
export { calUrl };
import { chosenZone,  overseas,  type EventId, type ZiliaoHour } from './almanacShared';
import { byClock, goAnyway, shareBase, workClock } from './calendarShare';
import { amLocal, endedHours, hoursFor, topHour } from './decisive';
import type { IcsDay } from './ics';
import { hourLabel, jieTag } from './hourSay';

export function calTimes(date: string, hours: ZiliaoHour[] | undefined, ban: Set<string>, win?: string, ev?: EventId | 'all', set?: boolean): Pick<IcsDay, 'hours' | 'at' | 'note'> {
  if (!hours) return {};
  const gone = endedHours(date, hours); // 看的是今天，已经过了的钟点不再推荐
  // 记在选日子、今日、提醒叫他挑的那一段，写在头一个；别的好时辰跟在后面照钟点排。set：照习俗定的日子，页上从早说到晚（server openAt），取头一段
  const e0 = ev && ev !== 'all' ? ev : 'jisi', bs = hoursFor(e0, hours.filter((h) => !gone.has(h.zhi)), ban, win), { best } = topHour(e0, bs, win);
  if (!best) return {};
  const hs = set && ev !== 'jisi' /* 祭祀先说最好的一段（盲审五 w30f-2），日历跟着 */ ? byClock(bs) : [best, ...byClock(bs.filter((h) => h !== best))];
  // 跨交节、夜里的，和指定了别处时区的，仍放全天
  const i = '子丑寅卯辰巳午未申酉戌亥'.indexOf(hs[0].zhi), zone = chosenZone(ev && ev !== 'all' ? ev : undefined); // 单给这件事选的办事地，从提醒页加进来也认
  return {
    hours: hs.map((h) => hourLabel(h)).join('、'),
    // 第十一轮 r12-5：人在国外、改按北京时间挑的，日历里写明，不然会按当地钟点赴约
    note: workClock(date) || (zone && overseas(Date.parse(`${date}T12:00:00Z`)) ? '时辰按北京时间' : undefined),
    ...(i >= 3 && !jieTag(hs[0]) && !zone ? { at: [2 * i - 1, 2 * i + 1] as [number, number] } : {}),
  };
}

/** 接亲只有下午钟点的：日历里记成全天，备注写明上午接亲的照当地来，不把婚礼记成下午三点（N04-13）。 */
export const calAm = <T extends Pick<IcsDay, 'hours' | 'at' | 'note'>>(d: T, event: EventId | 'all' | undefined, name: string): T => {
  const am = amLocal(event, name, d.hours);
  return am ? { ...d, at: undefined, note: [d.note, am].filter(Boolean).join('。') } : d;
};

/** 加到日历的那一条：标题「搬家（上吉）」，带好时辰、链接。丧事、凶日和「平」的标题不写等级（前一晚弹出「搬家（大凶）」只添堵）；凶日另给 warn，存的时候说一句（第十一轮 r14-4）；日子改不了的（考试、看病、报到、出行，D-0039）和 set（已定的、节令定死的、只有这几天能办的）不劝改（L01-Q）。点开先按自己这台设备上的资料算；放进去时网址另带上日历里写着的字和属相（services/calBits.ts），这里存的清掉了也接得上。 */
export function calDay(o: { ev: EventId | 'all'; name: string; date: string; tier?: string; zang?: boolean; hours?: ZiliaoHour[]; ban: Set<string>; win?: string; set?: boolean }): IcsDay & { warn?: string; set?: boolean } {
  const bad = !!o.tier && /凶/.test(o.tier);
  return calAm({
    title: `${o.name}${o.tier && o.tier !== '平' /* 锁屏上弹出「入职（平）」，只让人多想（N01-28） */ && !bad && !o.zang ? `（${o.tier}）` : ''}`, date: o.date, ...calTimes(o.date, o.hours, o.ban, o.win, o.ev, o.set),
    url: o.ev === 'all' ? `${shareBase()}#/pick?e=all&m=${o.date.slice(0, 7)}&d=${o.date}` : calUrl(o.ev, o.date, o.name),
    ...(o.set ? { set: true } : {}),
    ...(bad && !o.zang && !o.set && !goAnyway(o.ev, '', o.name) ? { warn: `留意：黄历上这天对「${o.name}」是${o.tier}，能改日子的另挑一天。` } : {}),
  }, o.ev, o.name);
}
