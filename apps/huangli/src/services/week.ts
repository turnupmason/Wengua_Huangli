/**
 * 「这一周」（D-0043 第四节）：往后 7 天每天一行、常办的几件挑哪天。等级、钟点、节俗、家里的日子全取现成那一处，这里只排。
 */
import { HUSH } from '../domain/secret';
import { EVENT_LIST, nowClock, showLabel, type EventId } from '../domain/almanacShared';
import { doneWord } from '../domain/after';
import { gap, mdOf, plus, weekOf } from '../domain/familyDays';
import { readFamily, zhiOf } from './family';
import { yearEnd } from '../domain/nearBest';
import { dayGood, leftSay } from '../domain/goodHours';
import { CHONG, dayGz } from '../domain/ganzhi';
import { bigOn, busyOn, hitsZhi, homeNow, littleWhy, myDigest, sangOn } from './digest';
import { clockAt, goodDays, topDays } from './goodDays';
import { nice } from '../domain/digest';
import { mournNear } from '../domain/homeSay';
import { homeAll, hourSay, notTwice, myFests, tripLines } from './homePlan';
import { driveDays } from './drive';
import { myTalks } from './talk';
import { answerOf, eventState, healing, openDates } from './homeLine';
import { comingDates } from './picked';
import { familyGz, meBirth, newborns, tkdc, type Jia } from './jia';
import { forMeDays } from './forMe';
import { onDay } from '../domain/digest';
import { meetOf } from './meet';
import { badHour, biz } from './picked';
import { badLines } from './pickedCheck';
import { readRemind } from './remindStore';
import { pickDefaults } from './pickArgs';

export interface WeekRow { date: string; /** 自己的、家里的、节日，要紧的在前 */ own: { name: string; hash: string; /** 那件事挑几点；出车那天几点走、几点歇。跟在名字后面 */ say?: string }[]; say: string; hour?: string; /** 冲家里谁，正冲的在前 */ chong?: string }
export interface WeekThing { event: EventId; /** 按生日挑的，点开看那天的「今天对你」 */ own?: true; name: string; /** 约人：哪几天先别约 */ slow?: string; days: { date: string; note: string }[]; /** 已经定了哪天、刚办过 */ state?: string; /** 有好日子，只是落在除夕到初三，没排（今日那格照标上吉，说清为什么这里没有） */ nian?: true; /** 手术后先养着，理发、洗头没排：是哪一件 */ heal?: string; /** 几部书合看是吉、只因冲自己没排的那天 */ hit?: string; /** 合适，只因那天有面试、考试这类没排：哪天、为什么（盲审七 y55m-5：这里说没有，点进去头一个就是） */ busy?: { date: string; why: string } }
export interface Week { from: string; rows: WeekRow[]; things: WeekThing[]; /** 做七没完：先列每天，理发、约人不劝（N26f-3） */ sad?: true }

/** 周日看的是下周：从明天起。 */
export const weekFrom = (today: string) => (new Date(`${today}T00:00:00Z`).getUTCDay() === 0 ? plus(today, 1) : today);
const FIRST: EventId[] = ['titou', 'yanke', 'chuxing', 'qiyue'];
/** 小事在前，再加自己改过的常看，最多六件。 */
export function weekEvents(): EventId[] {
  let own: EventId[] = [];
  try { const x: unknown = JSON.parse(localStorage.getItem('huangli.often') ?? '[]'); if (Array.isArray(x)) own = x.filter((e): e is EventId => EVENT_LIST.some((v) => v.id === e)); } catch { /* 坏了就按平常的 */ }
  // 考试、看病的日子不是自己挑的（D-0042），不列
  return [...new Set([...own, ...FIRST])].filter((e) => e !== 'kaoshi' && e !== 'qiuyi').slice(0, 6);
}
const BUSY = '那天另有定好的事';
/** 「周一先忙自己的，周四先不约」；多半的日子都要缓的，说一句就够。 */
const slowSay = (xs: { d: string; mine: boolean }[], today: string): string => (xs.length > 4 ? '这几天不急着约' : [true, false].map((m) => [xs.filter((x) => x.mine === m).map((x) => (x.d === today ? '今天' : weekOf(x.d))).join('、'), m ? '先忙自己的，别约人' /* 「周日先忙自己的」单看没头没脑 */ : '先不约']).filter(([d]) => d).map((v) => v.join('')).join('，'));
const NAME: Partial<Record<EventId, string>> = { titou: '理发', yanke: '约人吃饭', chuxing: '出远门', qiyue: '签约' };

/** 「宜请客吃饭、理发」：每件带上自己的钟点，和那件事自己那页同一处算；右边平常办事的那份就不出了，一天不给两套（002-4、118-1：同一天这里说 7–9 点，理发页说 13–15 点）。 */
export async function yiClock(say: string, date: string, /** 上面那张单子写了只有几点能用的，照它（盲审七 y54f-8：同一页理发 11–15、13–15 两样） */ only?: (e: EventId) => string | undefined): Promise<string> {
  const [, names, rest = ''] = /^宜([^，；。]+)(.*)$/.exec(say) ?? [];
  if (!names) return '';
  const xs = await Promise.all(names.split('、').map(async (n) => { const e = EVENT_LIST.find((v) => nice([v.label])[0] === n)?.id; return { n, h: e && e !== 'yanke' /* 吃饭就是饭点，不报「7–9 点」 */ ? only?.(e) || await clockAt(e, date) : '' }; }));
  if (!xs.some((x) => x.h)) return '';
  return xs.every((x) => x.h === xs[0].h) ? `宜${names}，挑 ${xs[0].h}${rest}` : `宜${xs.map((x) => `${x.n}${x.h && `（${x.h}）`}`).join('、')}${rest}`;
}

const plainName = (s: string) => s.replace(/（.*?）/g, '');
/** 自己定的、家里的、节日，要紧的在前；这一周的页面和周日晚上的提醒都从这里取。 */
export const weekOwn = (from: string, jia: Jia): { date: string; name: string; what?: string; hash: string }[] => [
  ...notTwice(openDates(from), homeAll(from, jia)).filter((x, i, xs) => !(x.sang && xs.findIndex((y) => y.sang && y.date === x.date && plainName(y.name) === plainName(x.name)) < i) /* 选日子和丧事单里定的是同一场（盲审六 x51m-10） */).map((x) => ({ date: x.date, name: x.name, hash: x.hash })),
  ...homeAll(from, jia).map((x) => ({ date: x.date, name: x.title, hash: `#/wode?d=${x.date}` })),
  ...myFests(from).filter((x) => x.key !== 'weiya' || biz() || readRemind().ya).map((x) => ({ date: x.date, name: x.name, what: x.what.split('。')[0], hash: `#/today?d=${x.date}` })),
];

export async function weekOfDays(today: string, jia: Jia): Promise<Week> {
  const from = weekFrom(today);
  const home = homeNow(today), sad = !!home.qi?.(today);
  const cars = driveDays(from, 7).filter((d) => !openDates(from).some((x) => x.event === 'chuxing' && x.date === d));
  const events = weekEvents().filter((e) => !(e === 'chuxing' && cars.length) && !(sad && (e === 'titou' || e === 'yanke'))); // 刚做完手术的不推理发（r10-A）：healing 那几天 bigOn 不列，下面写一句为什么
  const items = events.map((e) => { const a = pickDefaults(e, jia, today); return { e, couple: a.couple, zhu: a.zhu }; });
  const birth = meBirth(jia);
  // 理发多看几天：下周有更好的一天也说（nearBest 往后看 7 天）
  const now = nowClock(), to = plus(from, 7);
  const set = openDates(from).filter((x) => x.date < to), own = set.filter((x) => x.event || (x.sheet && !x.hour));
  const [digest, often, hours, trips, me] = await Promise.all([myDigest(), goodDays(from, 14, items), Promise.all([badLines(own), Promise.all(own.map((x) => hourSay({ ...x, event: x.event ?? x.sheet } /* 单子上还没选时辰的也写，不然右边是平常办事的钟点（盲审七 y07m-1） */)))]).then(([bad, hs]) => own.map((x, i) => badHour(bad.get(`${x.event}|${x.date}`), hs[i])) /* 对他家算凶的先照实说，和「我的」同一句 */), tripLines(from, cars).then((xs) => xs.map((x) => ({ date: x.date, name: '出车', trip: x.say, hash: `#/pick?e=chuxing&m=${x.date.slice(0, 7)}&d=${x.date}` }))), birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? forMeDays(birth, today, 8, jia).then(meetOf) : undefined]);
  const mineDays: (ReturnType<typeof weekOwn>[number] & { trip?: string })[] = [...weekOwn(from, jia), ...trips], talks = await myTalks(digest.slice(0, 8)); // 每天那句和首页、提醒同一份
  const gzs = familyGz(jia, today), all = [...gzs, ...readFamily().flatMap((x): [string, string][] => ((z) => (z && !gzs.some(([n]) => n === x.name) ? [[x.name, `·${z}`]] : []))(zhiOf(x)))]; // 「家里的日子」记的也算，和「我的」「我们家的一年」同一份人（盲审七 y13m-2）
  /** 冲家里谁，正冲的先写；「冲你」那句已经说了的不重写（盲审五 w13m-Z2）。 */
  const chongOf = (date: string, say: string) => { const z = CHONG(dayGz(date)[1]), xs0 = all.filter(([n, gz]) => gz[1] === z && !say.includes(`冲${n}`)), tiny = newborns(jia, date), xs = xs0.filter(([n]) => !tiny.has(n)), baby = xs0.filter(([n]) => tiny.has(n)).map(([n]) => n).join('、'), of = (on: boolean) => xs.filter(([, gz]) => tkdc(dayGz(date), gz) === on).map(([n]) => n).join('、'); return [of(true) && `正冲${of(true)}`, of(false) && `冲${of(false)}`, baby && `冲${baby}，照常带，不用管` /* 同首页（盲审六 x12m-9） */].filter(Boolean).join('，'); };
  const rows = Array.from({ length: 7 }, (_, i): WeekRow => {
    const date = plus(from, i), d = digest.find((x) => x.d === date), k = talks.find((x) => x.d === date), mine = mineDays.filter((x) => x.date === date);
    // 前一天那句说的是第二天的事（「明天装修」），第二天那行自己写着：这里换成当天那件小事
    const t0 = k?.own && (k.t.includes(HUSH) /* 「5月13日你记下的事」：那天那行自己写着是什么（盲审七 y10f-8） */ || mineDays.some((x) => x.date !== date && k.t.includes(x.name))) ? (sad || mine.length ? '' : d?.p.t ?? '') : onDay(k?.t ?? '', date === now.day ? '今天' : '这天');
    const t = /亲戚|朋友|约|逛街/.test(t0) && home.sad?.(date) ? '' : t0; // 做七没完，不劝走亲访友（盲审 s11）
    // 当天有定好的事：写那件事的钟点，不再写平常办事的那一份，一天不出两套（N03-3）
    const at = [...set.flatMap((x) => (x.date === date && x.hour ? [{ name: x.name, hash: x.hash, say: x.hour }] : [])) /* 单子上定好的时辰照写（盲审五 w51m-6） */, ...own.flatMap((x, k) => (x.date === date && hours[k] ? [{ name: x.name, hash: x.hash, say: hours[k] }] : []))];
    // 今天的好钟点过了没有，和今日页第一屏、提醒同一处算（L01-I、N09-新3）
    const g = d && dayGood(d, date === now.day ? now.h : undefined), gone = at.length ? '' : g ? leftSay(g) : '';
    return { date, own: mine.map(({ name, what, hash, trip }) => ((say) => ({ name, hash, ...(say ? { say } : {}) }))([what, trip ?? at.find((a) => a.hash === hash && a.name === name /* 一张单子上同一天两件的，各写各的 */)?.say].filter(Boolean).join('，'))), say: gone || (mine.some((x) => x.what) /* 过节那行已经写了做什么 */ || /^(办事挑|定好了)/.test(t) || mine.some((x) => (x.name === t || `${x.name}的日子` === t)) /* 上面已写（r22d-3、r27d-6）；「装修」底下不再跟一行「装修的日子」 */ ? '' : t), /* 钟点右边、定的事上面已写 */ ...(g?.h && !at.length && !set.some((x) => x.sang && x.date === date) ? { hour: g.h } : {}) };
  });
  await Promise.all(rows.map(async (r) => { const say = !r.own.length && await yiClock(r.say, r.date, (e) => /只有 ?([\d–、至 ]+点)能用/.exec((often[e] ?? []).find((v) => v.date === r.date)?.note ?? '')?.[1]).catch(() => ''); if (say) { r.say = say; delete r.hour; } else if (!r.own.length && !r.say && r.hour) r.say = '平常事照常'; /* 右边只有钟点的那行，补一句 */ }));
  for (const r of rows) { const chong = chongOf(r.date, r.say); if (chong) r.chong = chong; }
  if (now.h >= 21 && rows[0].date === now.day && rows.length > 1) rows.shift(); // 晚上 9 点后不列快过完的今天（N10f-2）
  const things = events.map((event): WeekThing => {
    const st = eventState(event, today);
    // 填了生日：约人和今日页「往后几天」同一处挑，两页不打架
    const mine0 = event === 'yanke' ? me?.days.filter((d) => d >= from && d <= plus(today, 7) /* 和首页「往后几天」看同样远，不会一处叫下周三、一处说没有（盲审 s06） */ && !bigOn(today, d) && !(d === now.day && now.h >= 20) /* 晚上 8 点起不算今天，和别的几件一样（N10f-2） */) : undefined;
    // 只列三天：最近的、首页说的更好那天一定在（N06g-5）
    const up = mine0?.find((d) => d > today && me!.best.includes(d)), mine = mine0 && (mine0.length > 3 && up && !mine0.slice(0, 3).includes(up) ? [...mine0.slice(0, 2), up] : mine0.slice(0, 3));
    const name = mine ? me!.name : NAME[event] ?? showLabel(EVENT_LIST.find((x) => x.id === event)!.label);
    const heal = event === 'titou' || event === 'muyu' ? rows.map((r) => healing(r.date)).find(Boolean) : undefined;
    const ji = (d: string) => (/忌日$/.test(sangOn(today, d)) && dayGz(d)[1] !== hitsZhi('titou', today) && !heal ? sangOn(today, d) : ''); // 忌日那天照列，写一声（盲审七 y38f-3：不声不响跳过，和选日子、过年安排两样）
    const days = mine ? [] : topDays((often[event] ?? []).filter((d) => (!bigOn(today, d.date, event) || !!ji(d.date)) && ((d.date < to && !yearEnd(event, d.date)) || d.top)), 3).map((x) => (ji(x.date) ? { ...x, note: `这天是${ji(x.date)}` } : busyOn(today, x.date) ? { ...x, note: BUSY } : x)); /* 定了别的事的那天照列，写一声（p04-新1、p05-新1：整天跳过，和选日子说两样） */
    // 定的那趟不在这一周：照样给这周的日子，另说一声（盲审六 x26m-18）
    const later = (event === 'chuxing' || event === 'qiyue') && !!st.next && st.next >= to && days.length > 0;
    return {
      event, name, ...(heal ? { heal } : {}), ...(mine ? { own: true as const, slow: [((ds) => ds.length > 0 && `${ds.map((d) => weekOf(d)).join('、')}有要紧的事，没排`)(me!.days.filter((d) => d >= from && d < to && bigOn(today, d) && own.some((x) => x.date === d))) /* 合适却没列，说一声（盲审四 v06f-6） */, slowSay(me!.slow.filter((x) => x.d >= from && x.d < to && !(x.d === now.day && now.h >= 20)), now.day)].filter(Boolean).join('，') } : {}),
      ...(mine ? {} : ((d) => (d ? { hit: d.date } : {}))((often[event] ?? []).find((d) => d.date < to && /吉/.test(d.tier ?? '') && dayGz(d.date)[1] === hitsZhi('titou', today)))),
      ...(mine ? {} : ((d) => (d ? { busy: { date: d.date, why: littleWhy(today, d.date) } } : {}))((often[event] ?? []).find((d) => d.date < to && /吉/.test(d.tier ?? '') && bigOn(today, d.date, event) && !ji(d.date) && !yearEnd(event, d.date) && dayGz(d.date)[1] !== hitsZhi('titou', today)))),
      ...(!mine && (often[event] ?? []).some((d) => d.date < to && /吉/.test(d.tier ?? '') && yearEnd(event, d.date)) ? { nian: true as const } : {}),
      days: mine ? mine.map((date) => ({ date, note: mournNear(home, date) || (mine.length > 1 && !mine.every((d) => me!.best.includes(d)) && me!.best.includes(date) ? '更好' : '') })) /* 首页那天说「快到忌日，请客没往前排」（盲审七 y30m-1） */ : days,
      // 定了请客，约人照说哪天合适：是两件事（N19-13、N21-2）
      ...(event === 'yanke' ? {} : later ? { slow: `${mdOf(st.next!)}（${weekOf(st.next!)}）那回已经定了` } : st.next && gap(st.next, today) >= 0 ? { state: `next:${st.next}` } : st.rest && st.last && !st.nurse && event !== 'chuxing' ? !comingDates('').some((x) => x.event === event && x.date === st.last && answerOf(x)) ? { state: `was:${st.last}` } /* 还没答办没办的，不替他说办过了（盲审七 y22f-6） */ : { state: `last:${st.last}:${doneWord(st.name ?? name, event)}` } /* 染的说「刚染过」，和首页常看那格一样（r25f-3） */ : {}),
    };
  });
  // 「约人」没列的那天，不叫人「聚一聚」（盲审五 w26m-7）
  const meet = things.find((t) => t.event === 'yanke')?.days.map((x) => x.date) ?? [];
  if (meet.length) for (const r of rows) if (/聚一聚|约顿饭|见见朋友|约上朋友/.test(r.say) && !meet.includes(r.date)) r.say = '平常事照常';
  return { from, rows, things, ...(sad ? { sad: true as const } : {}) };
}
