/** 考完、上了班以后还有哪几天要记：定日卡上问的、日历文件里跟着放的那一条，都从这里出（L01-N、N01-17）。 */
import { nowClock, type EventId } from '../domain/almanacShared';
import { memoOf, VAX } from '../domain/after';
import { shareBase } from '../domain/shareBase';
import { calUrl } from '../domain/calUrl';
import { mdOf, plus, weekOf } from '../domain/familyDays';
import { uidOf, type IcsDay } from '../domain/ics';
import { HUSH, isLockWord, offLock } from '../domain/secret';
import { hasNativeBridge } from './platform';
import { moreAfter, nextDays, readAsk, whatSay } from './homeLine';
import { daysTo, inCal, type Coming, type KeptDate } from './picked';

export { nextDays } from './homeLine';
/** 网页发不了提醒，办完第二天要记的那条跟着加到日历；App 里自己会问，不放。 */
export function thenOf({ name, date, event }: { name: string; date: string; event?: EventId }): IcsDay | undefined {
  const today = nowClock().day, xs = event && !VAX.test(name) && date >= today && !hasNativeBridge() && !moreAfter({ name, date, event }) /* 连考两天，考完最后一天才问（r06-N1） */ ? nextDays(name, event, today) : [];
  if (!event || !xs.length) return undefined;
  return { ...(event === 'kaoshi' ? { uid: uidOf({ title: `${/面试/.test(name) ? '面试结果' : '考试成绩'}哪天出？记一下`, date: plus(date, 1) }) } : {}) /* 写上是哪一门以后再放一次，还是同一条 */, title: `${event === 'kaoshi' ? `${xs.length > 1 ? '考试成绩' : xs[0].what.replace('出', '')}哪天出` : `${xs[0].shop ?? ''}${xs.map((x) => x.ask).join('、')}`}？记一下`, date: plus(date, 1), url: `${calUrl(event, date, name)}&jot=1` /* 点进来直接记，不先问顺不顺利（34d-4） */, note: '点下面的链接就能记，首页会倒数。', morning: true };
}
/** 这一天放进过手机日历没有；每月都记的，放过一回就是每个月都有了（N01g-2）。 */
export const calIn = (x: Pick<Coming, 'name' | 'date' | 'event' | 'every'>): boolean => (x.event ? inCal(x.event, x.date) : Object.keys(readAsk()).some((k) => k === `历|${x.name}|${x.date}` || (!!x.every && k.startsWith(`历|${x.name}|`))));
/** 记一下的那天加到日历：提前几天响、写哪句和 App 的提醒同一处；链接照 calUrl 的写法带上叫法，点回来认得是哪件事。 */
export function memoIcs(x: Pick<KeptDate, 'name' | 'date' | 'every'>): IcsDay {
  const m = memoOf(x), left = daysTo(x.date, nowClock().day), ahead = m?.at.filter((n) => n > 1 && n < left) ?? [];
  return { title: x.name, date: x.date, mark: `历|${x.name}|${x.date}`, ...(x.every ? { uid: uidOf({ title: x.name, date: `0000-00-${x.date.slice(8)}` }) } : {}) /* 下个月再放一次还是同一条 */, url: `${shareBase()}#/today?d=${x.date}&from=cal&n=${encodeURIComponent(x.name)}${x.every ? '&every=1' : ''}`, ...(m?.say ? { note: `${m.say}。` } : {}), ...(ahead.length ? { ahead } : {}), ...(m && !m.at.includes(1) ? { morning: true } : {}), ...(/成绩$|结果$/.test(x.name) ? { dawn: true as const } : {}) /* 当天也响一次：点进来就是「接下来」（L01-Y） */, ...(x.every ? { monthly: Number(x.date.slice(8)) } : {}) };
}
/** 日历到点也上锁屏：辞职、看病、备孕这类，标题只写「你记下的事」，真名写进备注（N20-4、N23-2）；第二天接着问的那条（新工作哪天入职）也一样，和 App 第二天那句同一句。编号照原来的名字算，换了标题还是同一条。 */
export const hushDay = (d: IcsDay, event?: string): IcsDay => {
  const name = d.title.replace(/（.*$/, '');
  return offLock(name, event) ? { ...d, uid: d.uid ?? uidOf(d), title: HUSH, note: [d.title, d.note].filter(Boolean).join('。'), ...(d.then ? { then: { ...d.then, uid: uidOf(d.then), title: '昨天那件事，办得怎么样？', note: `${d.then.title}。${d.then.note}` } } : {}) } : d;
};
/** 放进去之前先写明一共几条、各是哪天；只有一条的不用说。不想让旁人看见的，说一声标题不写。 */
export function calSays(picks: { name: string; date: string; event?: EventId }[], /** 页面上已经列着这几天 */ listed = false, /** 旁边就有「不写是什么事」那个勾：自己勾的不在这里说，勾一下不把按钮往下顶 */ box = false): string {
  const then = picks.flatMap((p) => { const t = thenOf(p); return t ? [{ t, xs: nextDays(p.name, p.event, nowClock().day), kao: p.event === 'kaoshi' }] : []; });
  const lead = picks.length < 2 || (listed && !then.length) ? '' : listed && picks.length > 3 /* 上面列着好几天的，不再抄一遍 */ ? `上面这 ${picks.length} 天都放进去。` : `会放进去 ${picks.length} 天：${picks.map((p) => `${mdOf(p.date)}（${weekOf(p.date)}）${p.name}`).join('；')}。`;
  // 第二天那条直说提醒他记什么，不抄日历里的标题（「哪天付款、哪天交房、合同到哪天？记一下」像没写完的句子）
  const hid = picks.some((p) => (box ? isLockWord : offLock)(p.name, p.event)) ? '加到日历时，标题不写是什么事，点开才看得到。' : '';
  return lead + then.map(({ t, xs, kao }) => `${lead ? '' : `定了${mdOf(plus(t.date, -1))}，`}${mdOf(t.date)}（${weekOf(t.date)}）还会提醒你记下${kao ? `${xs.length > 1 ? '考试成绩' : xs[0].what.replace('出', '')}哪天出` : `${whatSay(xs)}的日子`}。`).join('') + hid;
}
