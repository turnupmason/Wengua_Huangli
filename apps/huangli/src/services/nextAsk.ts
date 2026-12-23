/** 考完、上了班以后还有哪几天要记：定日卡上问的、日历文件里跟着放的那一条，都从这里出（L01-N、N01-17）。 */
import { nowClock, type EventId } from '../domain/almanacShared';
import { VAX } from '../domain/after';
import { shareBase } from '../domain/calendarShare';
import { calUrl } from '../domain/calTimes';
import { mdOf, plus, weekOf } from '../domain/familyDays';
import { uidOf, type IcsDay } from '../domain/ics';
import { HUSH, isSecret } from '../domain/secret';
import { hasNativeBridge } from './platform';
import { openDates } from './homeLine';
import { readKept, type KeptDate } from './picked';

export interface NextDay { /** 记下以后叫什么 */ what: string; ask: string }
/** 已经记过的不再问。 */
export function nextDays(name: string, event: EventId | undefined, today: string): NextDay[] {
  const r = /面试|见工/.test(name) && !/考/.test(name) ? '结果' : '成绩';
  const xs: NextDay[] = VAX.test(name) ? [{ what: '打疫苗', ask: '下一针哪天' }] : event === 'kaoshi' ? [{ what: `${name}${r}`, ask: `${r}哪天出` }] : name === '辞职' ? (openDates(today).some((x) => x.event === 'shangren') ? [] : [{ what: '入职', ask: '新工作哪天入职' }]) : event === 'shangren' ? [{ what: '试用期到期', ask: '试用期到哪天' }, { what: '发工资', ask: '哪天发工资' }] : [];
  return xs.filter((x) => !readKept().next?.some((k) => k.name === x.what && k.date >= today));
}
/** 网页发不了提醒，办完第二天要记的那条跟着放进手机日历；App 里自己会问，不放。 */
export function thenOf({ name, date, event }: { name: string; date: string; event?: EventId }): IcsDay | undefined {
  const today = nowClock().day, xs = event && !VAX.test(name) && date >= today && !hasNativeBridge() ? nextDays(name, event, today) : [];
  if (!event || !xs.length) return undefined;
  return { title: `${event === 'kaoshi' ? `${xs[0].what}哪天出` : xs.map((x) => x.ask).join('、')}？记一下`, date: plus(date, 1), url: calUrl(event, date, name), note: '点下面的链接就能记，首页会倒数。', morning: true };
}
/** 记一下的那天放进手机日历：链接照 calUrl 的写法带上叫法，点回来认得是哪件事（N29-3）。 */
export function memoIcs(x: Pick<KeptDate, 'name' | 'date'>): IcsDay {
  return { title: x.name, date: x.date, url: `${shareBase()}#/today?d=${x.date}&from=cal&n=${encodeURIComponent(x.name)}` };
}
/** 日历到点也上锁屏：辞职、看病、备孕这类，标题只写「你记下的事」，真名写进备注（N20-4、N23-2）。编号照原来的名字算，换了标题还是同一条。 */
export const hushDay = (d: IcsDay, event?: string): IcsDay => {
  const name = d.title.replace(/（.*$/, '');
  return isSecret(name, event) ? { ...d, uid: d.uid ?? uidOf(d), title: HUSH, note: [d.title, d.note].filter(Boolean).join('。') } : d;
};
/** 放进去之前先写明一共几条、各是哪天；只有一条的不用说。不想让旁人看见的，说一声标题不写。 */
export function calSays(picks: { name: string; date: string; event?: EventId }[]): string {
  const xs = picks.flatMap((p) => { const t = thenOf(p); return t ? [{ title: p.name, date: p.date }, t] : []; });
  const hid = picks.some((p) => isSecret(p.name, p.event)) ? '标题不写是什么事，点开才看得到。' : '';
  return (xs.length ? `会放进去 ${picks.length + xs.length / 2} 条${picks.length > 1 ? '，除了上面列的，还有' : ''}：${(picks.length > 1 ? xs.filter((_, i) => i % 2) : xs).map((x) => `${mdOf(x.date)}（${weekOf(x.date)}）${x.title}`).join('；')}。` : '') + hid;
}
