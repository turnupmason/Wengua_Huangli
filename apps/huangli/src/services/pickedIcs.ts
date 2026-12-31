/** 提醒页「定好的日子」导出：每一天带上那件事的好时辰（第十一轮 r02-4：原来只有日期，会员算出来的时辰没带走）。没开通、断网的照旧只有日子。 */
import { cutAfter } from '../domain/cutAfter';
import { chosenZone, EVENT_LIST, nowClock } from '../domain/almanacShared';
import { thereOnly } from '../domain/placeClock';
import { fixedDay, goAnyway, shareBase, whoseClock, ZANG_EV } from '../domain/calendarShare';
import { isSang } from '../domain/plain';
import { calAm, calTimes, calUrl } from '../domain/calTimes';
import { clockSet, hourPlan } from '../domain/decisive';
import { uidOf, type IcsDay } from '../domain/ics';
import { HOMING } from '../domain/homeSay';
import { memoOf } from '../domain/after';
import { occurrences, plus, zuoqiAhead } from '../domain/familyDays';
import { guonian } from '../domain/guonian';
import { aheadOf, prepOf } from '../domain/nextThing';
import { nianOf } from '../domain/nian';
import { ZUOQI_LABELS } from '../domain/zuoqiLabels';
import { fetchBasis } from './api';
import { loadStore, type Jia } from './jia';
import { clockOf } from '../domain/drive';
import { goAt } from './drive';
import { nianPut } from './guonian';
import { calIn, memoIcs, thenOf } from './nextAsk';
import { pickDefaults } from './pickArgs';
import { readAsk } from './homeLine';
import { readRemind } from './remindStore';
import { hourSay, sheetArgs } from './homePlan';
import { badLines } from './pickedCheck';
import { comingDates, daysTo, toldAt, type Coming } from './picked';

/**
 * 网页发不了通知：按本人生日，把往后 30 天的「每天一句」加到日历，和 App 那条同一句（N11f-2、N06f-3）。只在这台设备上做成文件，不上传。
 * eve：前一晚 8 点响，说的是明天，就放在前一晚那一格，几时看都不指错天（N01g-3、N06g-3）；不然放在当天，早上 8 点响。after：上回放到哪天，接着往后放。
 * 链接带 me=1（那天「对你」）、from=cal（手机里没存着生日的，先说从图标打开），不带任何个人资料。最后一条说放完了，点开再放（N06g-1）。
 */
export async function dailyIcs(eve: boolean, after = ''): Promise<IcsDay[]> {
  const [{ myDigest }, { myTalks }, { planned }, { familyAll }] = await Promise.all([import('./digest'), import('./talk'), import('./remind'), import('./homePlan')]);
  const daily = eve ? '20:00' : '08:00', today = nowClock().day, s = loadStore();
  let days = await myDigest(true); // 日历到点也亮在锁屏上，和提醒一样不写是什么手术
  // 前一晚响的：那天自己已经加到日历的，同一个钟点会响，不说两遍
  const put = (readAsk()['历家'] ?? '').split('|'), own = new Set(!eve ? [] : [...comingDates(today).filter(calIn).map((x) => x.date), ...familyAll(today, s.sets[s.cur] ?? {}).filter((x) => put.includes(`${x.name}${x.m}-${x.d}`)).flatMap((x) => [...zuoqiAhead(x, today), ...occurrences(x, today)].map((o) => o.date))]);
  // 过年安排放过的，那几天前一晚已经响一声：晚上这条不放，早上那条不再说节日；除夕到初三整句都是过年的，也不放（N34h-3：「明天：腊八」「明天腊八：喝腊八粥」同一分钟各一声）
  const g = guonian(today, readRemind().zao), fest = new Set(nianPut(g) ? g.rows.map((x) => x.date) : []);
  if (fest.size) days = days.filter((x) => !fest.has(x.d) || !(eve || nianOf(x))).map((x) => (fest.has(x.d) ? { ...x, e: undefined, n: undefined } : x));
  const at = (d: string) => ({ uid: `${d.replace(/-/g, '')}-daily`, ...(eve ? { date: plus(d, -1), at: [20, 21] as [number, number], every: '晚上' as const } : { date: d, every: '早上' as const }) });
  const xs = (await planned({ daily, ta: 'off' }, days, await myTalks(days, true))).filter((n) => n.at.endsWith(daily)).map((n) => ({ n, d: plus(n.at.slice(0, 10), eve ? 1 : 0) })).filter(({ d }) => d > after && !own.has(d)).slice(0, 30);
  if (!xs.length) return [];
  return [...xs.map(({ n, d }): IcsDay => {
    const [head, ...rest] = n.daily ? cutAfter(n.body.replace('往后的，打开一下 App 才接着说。', ''), '。') : [n.title, n.body]; // 出车那天是另一条
    return { ...at(d), title: (!eve ? head.replace(/^今天(?![是冲])/, '') : /明天|后天/.test(head) ? head : `明天${head}`).replace(/。$/, ''), note: rest.join(''), url: `${shareBase()}${n.hash.startsWith('#/pick') ? n.hash : `#/today?d=${d}&from=cal&me=1${n.hash.includes('why=1') ? '&why=1' : ''}`}` };
  }), { ...at(plus(xs.at(-1)!.d, 1)), title: `这 ${xs.length} 句说完了，点开再放 30 天`, url: `${shareBase()}#/tixing?to=day&from=cal` }];
}
export const pickedIcs = (picks: Pick<Coming, 'name' | 'date' | 'event' | 'hash' | 'every'>[], jia: Jia): Promise<IcsDay[]> => Promise.all(picks.map(async ({ name, date, event, hash, every }) => {
  if (memoOf({ name, event, every }) && /^#\/today\?d=/.test(hash)) return memoIcs({ name, date, every }); // 发工资、出成绩：和首页那颗放的是同一条
  const today = nowClock().day;
  const ahead = aheadOf(name, event, daysTo(date, today));
  const day: IcsDay = { title: name, date, url: event ? calUrl(event, date, name) : `${shareBase()}${hash}${/[?&]d=/.test(hash) ? '&from=cal' : ''}`, ...(ahead.length ? { ahead } : {}), ...(event === 'kaoshi' ? { eve: true as const, uid: uidOf({ title: /面试/.test(name) ? '面试' : '考试', date }) } : {}) /* 编号不跟着科目变：写上哪一门再放一次，是换掉那条，不多一条 */, then: thenOf({ name, date, event }) };
  // 对他家算凶的，备注头一句照实说（和「我的」同一句）；点开就能换
  const bad = (await badLines([{ name, date, event } as Coming]).catch(() => undefined))?.get(`${event}|${date}`);
  // 备注里除了网址，写一句用得上的：日子改不了的写要带什么，能改的写还有哪天也行
  if (event && !ZANG_EV.has(event) && !ZUOQI_LABELS.includes(name) && !isSang(EVENT_LIST.find((x) => x.id === event)!.label)) day.note = goAnyway(event, '', name) ? prepOf(name, event)?.eve[0] : name === '领证' ? undefined : await import('./goodDays').then((m) => m.calNote(event, name, date)).catch(() => '') || undefined;
  if (bad) day.note = [`${bad}，要换的点开挑一天`, day.note].filter(Boolean).join('。\n');
  // 响了要知道做什么：把要备的写进备注（r34-B）
  const p = prepOf(name, event), left = daysTo(date, today), list = p && !ZANG_EV.has(event as never) ? [...(left > 14 ? p.far ?? [] : []), ...p.week] : [];
  if (list.length) day.note = [day.note, `先备好：${list.join('；')}`].filter(Boolean).join('。\n');
  if (!event || clockSet(event, name)) return day;
  if ((name === '返程' || (event === 'chuxing' && HOMING.test(name))) && !goAt(date)) return day; // 票早定了，没填几点的放成全天，不写时辰（r08-32-1）
  const go = event === 'chuxing' && goAt(date); // 自己定了几点走的，日历里就写那个点
  if (go) return { ...day, note: `${clockOf(go)}出发`, ...(go.endsWith(':00') && go < '23' ? { at: [+go.slice(0, 2), +go.slice(0, 2) + 1] as [number, number] } : {}) };
  const { couple, zhu } = (await sheetArgs(event, date)) ?? pickDefaults(event, jia, today, date);
  const b = toldAt(event, date)?.hour ? null /* 对方那边算好的，照他那段（r12h-1） */ : await fetchBasis(date, event, couple, zhu).catch(() => null);
  if (!b?.hours) {
    // 十二个时辰是会员的；免费也有的那一段钟点照写
    const say = await hourSay({ event, name, date });
    const m = /^(?:钟点挑|时辰定在)(.时（(?:\S+时间 )?(\d+)–(\d+) 点[^）]*）)/.exec(thereOnly(say));
    return calAm({ ...day, ...(say && !m ? { note: [say, day.note].filter(Boolean).join('。') } : {}) /* 没有好钟点的也写一句（r36d-1） */, ...(m ? { hours: m[1].replace(/（\S+时间 /, '（') /* 和以前存下的比，不当成钟点变了 */, note: [whoseClock(date, event), day.note].filter(Boolean).join('。'), ...(+m[2] >= 5 && !chosenZone(event) ? { at: [+m[2], +m[3]] as [number, number] } : {}) } : {}) }, event, name);
  }
  const { ban, win } = hourPlan(event, b.judged?.cautions, b.hours, couple);
  const t = calTimes(date, b.hours, ban, win, event, !!fixedDay(b.judged?.cautions ?? []));
  return calAm({ ...day, ...t, note: [t.note, day.note].filter(Boolean).join('。') || undefined }, event, name);
}));
