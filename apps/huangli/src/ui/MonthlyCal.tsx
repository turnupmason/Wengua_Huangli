/** 「每月一条」那颗钮（services/yue.ts）：本命页、提醒页、那个月的页共用。 */
import { useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { dayKey, openDates, putYueCal, yueLacks } from '../services/homeLine';
import { hasNativeBridge } from '../services/platform';
import { CalendarButton } from './AddToCalendar';
import { tidy } from './tidy';

export const MonthlyCal = ({ z, who = '你', label = '每月一条，放 12 个月', says, auto }: { auto?: boolean; z: string; who?: string; label?: string; says?: string }) =>
  <CalendarButton auto={auto} says={says} label={label} wait="正在排 12 个月…" name={`${who === '你' ? '' : who}每月一条`} days={() => import('../services/yue').then((m) => m.yueIcs(z, who))}
    done={() => { const { day, h } = nowClock(); void import('../services/yue').then((m) => putYueCal({ z, who, to: m.yueMonths(day, h)[11], picks: openDates(day).map(dayKey) })); }} />;

/** 放过「每月一条」的，刚定下、记下的那件还不在里头：请他再放一次，放过就不再说（r24j-2）。App 直接写进系统日历，再放会多出一份，不提。 */
export function YueAgain({ date, today }: { date: string; today: string }) {
  const [on, setOn] = useState<ReturnType<typeof yueLacks>>();
  const c = on ?? (hasNativeBridge() ? undefined : yueLacks(date, today));
  if (!c) return null;
  return on ? <div className="yue-again"><MonthlyCal z={c.z} who={c.who} label="再放一次" auto /><p>{tidy('放好看一眼日历，每月 1 号那条要是有两条，删掉旧的。')}</p></div>
    : <p>{tidy('每月 1 号那条也带上这件')}{'　'}<button type="button" className="dj-inline" onClick={() => setOn(c)}>再放一次<span className="go" aria-hidden="true"> ›</span></button></p>;
}
