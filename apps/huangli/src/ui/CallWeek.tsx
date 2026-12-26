/** 人在国外、给家里长辈打电话：选每周几打，一次放进手机日历，每周到点响（08i-2）。黄历 App 里由提醒响（services/homePlan.ts）。 */
import { useState } from 'react';
import { talkAt } from '../domain/callHome';
import { mdOf, weekOf } from '../domain/familyDays';
import type { IcsDay } from '../domain/ics';
import { shareBase } from '../domain/shareBase';
import { readAsk } from '../services/homeLine';
import { nextWd } from '../services/meet';
import { readRemind } from '../services/remind';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { putTa, type Ta } from '../services/ta';
import { CalendarButton } from './AddToCalendar';
import { RemindMe } from './NextThing';
import { tidy, tidyUser } from './tidy';

export const WD = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
/** 只写人名、两边几点；这边几点照头一回那天算。 */
export function weekCall(ta: Ta, wd: number, today: string): IcsDay | undefined {
  const date = nextWd(today, wd), t = talkAt(date);
  if (!t) return undefined;
  return { title: `给${ta.name}打电话`, date, weekly: true, mark: `历|每周打电话|${ta.name}|${wd}`, at: [Math.ceil(t.at), Math.ceil(t.at) + 1], every: '晚上' /* 到点就响，不提前 */, uid: `call-week-${wd}`, note: `${t.say}。`, url: `${shareBase()}#/today?ta=1&n=${encodeURIComponent(ta.name)}&from=cal` };
}
export function CallWeek({ ta, today }: { ta: Ta; today: string }) {
  const day = ta.wd === undefined ? undefined : weekCall(ta, ta.wd, today), [again, setAgain] = useState(false), [err, setErr] = useState(false);
  const had = !!day && !!readAsk()[day.mark!] && !again;
  return (
    <div className="home-form ta-week">
      <label><b>每周几打？</b><select value={ta.wd ?? ''} onChange={(e) => { setErr(!putTa({ ...ta, wd: e.target.value === '' ? undefined : Number(e.target.value) })); setAgain(false); }}><option value="">不定</option>{WD.map((w, i) => <option key={w} value={(i + 1) % 7}>每{w}</option>)}</select></label>
      {err && <p role="alert">{tidy(NO_SAVE)}</p>}
      {day && <><p>{tidyUser(`下回 ${mdOf(day.date)}（${weekOf(day.date)}），${day.note}别的日子这里不提。`)}</p>
        {hasNativeBridge() ? <div className="home-acts"><RemindMe kind="call" day={readRemind().call ?? day.date} how="每周到点说一声" /></div> : had ? <p>{tidy('已放进手机日历，每周响一回。')}<button type="button" className="dj-inline" onClick={() => setAgain(true)}>再放一次</button></p>
          : <div className="home-acts"><CalendarButton key={ta.wd} label="放进手机日历，每周响" name={day.title} days={() => [day]} /></div>}</>}
    </div>
  );
}
