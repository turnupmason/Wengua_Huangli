/** 「每月一条」那颗钮（services/yue.ts）：本命页、提醒页、那个月的页共用。 */
import { useRef, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { dayKey, openDates, putYueCal, yueLacks } from '../services/homeLine';
import type { Someone } from '../services/jia';
import { hasNativeBridge } from '../services/platform';
import { CalendarButton } from './AddToCalendar';
import { tidy } from './tidy';

export function MonthlyCal({ z, who = '你', born, label = '每月一条，放 12 个月', says, again }: { /** 换新的那一份：点出来就放，放好收成一句 */ again?: boolean; z: string; who?: string; /** 表上刚填的生日，还没存也照它挑（r24k-1） */ born?: Someone; label?: string; says?: string }) {
  const good = useRef<string[]>([]);
  return <CalendarButton auto={again} once={again} says={says} label={label} wait="正在排 12 个月…" name={`${who === '你' ? '' : who}每月一条`} days={() => import('../services/yue').then((m) => m.yueIcs(z, who, born, (xs) => { good.current = xs; }))}
    done={() => { const { day, h } = nowClock(); void import('../services/yue').then((m) => putYueCal({ z, who, to: m.yueMonths(day, h)[11], picks: openDates(day).map(dayKey), good: good.current })); }} />;
}

/** 同一张卡上「再放一次」说的是这一件，这颗说的是每月那条（r24k-4）。 */
const RENEW = '把每月那条换新';
/** 放过「每月一条」的，刚定下、记下的那件还不在里头：请他再放一次，放过就不再说（r24j-2）。App 直接写进系统日历，再放会多出一份，不提。 */
export function YueAgain({ date, today }: { date: string; today: string }) {
  const [on, setOn] = useState<ReturnType<typeof yueLacks>>();
  const c = on ?? (hasNativeBridge() ? undefined : yueLacks(date, today));
  if (!c) return null;
  return on ? <div className="yue-again"><MonthlyCal z={c.z} who={c.who} label={RENEW} again /><p>{tidy('放好看一眼日历，每月 1 号那条要是有两条，删掉旧的。')}</p></div>
    : <p>{tidy('每月 1 号那条还没写上这件')}{'　'}<button type="button" className="dj-inline" onClick={() => setOn(c)}>{RENEW}<span className="go" aria-hidden="true"> ›</span></button></p>;
}
