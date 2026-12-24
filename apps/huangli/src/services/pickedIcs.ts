/** 提醒页「定好的日子」导出：每一天带上那件事的好时辰（第十一轮 r02-4：原来只有日期，会员算出来的时辰没带走）。没开通、断网的照旧只有日子。 */
import { chosenZone, EVENT_LIST, nowClock } from '../domain/almanacShared';
import { goAnyway, shareBase, ZANG_EV } from '../domain/calendarShare';
import { isSang } from '../domain/plain';
import { calAm, calTimes, calUrl } from '../domain/calTimes';
import { hourPlan, NO_HOUR } from '../domain/decisive';
import type { IcsDay } from '../domain/ics';
import { aheadOf, prepOf } from '../domain/nextThing';
import { ZUOQI_LABELS } from '../domain/zuoqiLabels';
import { fetchBasis } from './api';
import type { Jia } from './jia';
import { clockOf } from '../domain/drive';
import { goAt } from './drive';
import { thenOf } from './nextAsk';
import { pickDefaults } from './pickArgs';
import { hourSay } from './homePlan';
import { daysTo, type Coming } from './picked';

/** 网页发不了通知：按本人生日，把往后 30 天的「每天一句」放进手机日历，和 App 早上那条同一句（N11f-2、N06f-3）。eve：前一晚 8 点响，不然当天早上 8 点。只在这台设备上做成文件，不上传。 */
export async function dailyIcs(eve: boolean): Promise<IcsDay[]> {
  const [{ myDigest }, { myTalks }, { planned }] = await Promise.all([import('./digest'), import('./talk'), import('./remind')]);
  const days = await myDigest(true); // 日历到点也亮在锁屏上，和提醒一样不写名字
  return (await planned({ daily: '08:00' }, days, await myTalks(days))).filter((n) => n.daily).slice(0, 30).map((n) => {
    const date = n.at.slice(0, 10), [head, ...rest] = n.body.split(/(?<=。)/);
    return { title: head.replace(/^今天/, '').replace(/。$/, ''), date, note: rest.join(''), url: `${shareBase()}#/today?d=${date}`, uid: `${date.replace(/-/g, '')}-daily`, ...(eve ? {} : { late: true as const }) };
  });
}
export const pickedIcs = (picks: Pick<Coming, 'name' | 'date' | 'event' | 'hash'>[], jia: Jia): Promise<IcsDay[]> => Promise.all(picks.map(async ({ name, date, event, hash }) => {
  const today = nowClock().day;
  const ahead = aheadOf(name, event, daysTo(date, today));
  const day: IcsDay = { title: name, date, url: event ? calUrl(event, date, name) : `${shareBase()}${hash}${/[?&]d=/.test(hash) ? '&from=cal' : ''}`, ...(ahead.length ? { ahead } : {}), ...(event === 'kaoshi' ? { eve: true as const } : {}), then: thenOf({ name, date, event }) };
  // 备注里除了网址，写一句用得上的：日子改不了的写要带什么，能改的写还有哪天也行
  if (event && !ZANG_EV.has(event) && !ZUOQI_LABELS.includes(name) && !isSang(EVENT_LIST.find((x) => x.id === event)!.label)) day.note = goAnyway(event) ? prepOf(name, event)?.eve[0] : name === '领证' ? undefined : await import('./goodDays').then((m) => m.calNote(event, name, date)).catch(() => '') || undefined;
  // 响了要知道做什么：把要备的写进备注（r34-B）
  const p = prepOf(name, event), left = daysTo(date, today), list = p && !ZANG_EV.has(event as never) ? [...(left > 14 ? p.far ?? [] : []), ...p.week] : [];
  if (list.length) day.note = [day.note, `先备好：${list.join('；')}`].filter(Boolean).join('。\n');
  if (!event || name === '领证' || NO_HOUR.has(event)) return day;
  if (name === '返程' && !goAt(date)) return day; // 票早定了，没填几点的放成全天，不写时辰（r08-32-1）
  const go = event === 'chuxing' && goAt(date); // 自己定了几点走的，日历里就写那个点
  if (go) return { ...day, note: `${clockOf(go)}出发`, ...(go.endsWith(':00') && go < '23' ? { at: [+go.slice(0, 2), +go.slice(0, 2) + 1] as [number, number] } : {}) };
  const { couple, zhu } = pickDefaults(event, jia, today);
  const b = await fetchBasis(date, event, couple, zhu).catch(() => null);
  if (!b?.hours) {
    // 十二个时辰是会员的；免费也有的那一段钟点照写
    const say = await hourSay({ event, name, date });
    const m = /^钟点挑(.时（(\d+)–(\d+) 点[^）]*）)/.exec(say);
    return calAm({ ...day, ...(say && !m ? { note: [say, day.note].filter(Boolean).join('。') } : {}) /* 没有好钟点的也写一句（r36d-1） */, ...(m ? { hours: m[1], ...(+m[2] >= 5 && !chosenZone() ? { at: [+m[2], +m[3]] as [number, number] } : {}) } : {}) }, event, name);
  }
  const { ban, win } = hourPlan(event, b.judged?.cautions, b.hours, couple);
  const t = calTimes(date, b.hours, ban, win);
  return calAm({ ...day, ...t, note: [t.note, day.note].filter(Boolean).join('。') || undefined }, event, name);
}));
