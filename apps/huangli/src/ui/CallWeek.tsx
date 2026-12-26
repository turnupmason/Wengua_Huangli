/** 人在国外、给家里长辈打电话：选每周几打，一次放进手机日历，每周到点响（08i-2）。黄历 App 里由提醒响（services/homePlan.ts）。 */
import { useState } from 'react';
import { talkAt } from '../domain/callHome';
import { mdOf, plus, weekOf } from '../domain/familyDays';
import type { IcsDay } from '../domain/ics';
import { shareBase } from '../domain/shareBase';
import { putAsk, readAsk } from '../services/homeLine';
import { farElder, homeWeeks, nextWd } from '../services/meet';
import { readRemind } from '../services/remind';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { putTa, useTa, type Ta } from '../services/ta';
import { CalendarButton } from './AddToCalendar';
import { RemindMe } from './NextThing';
import { OwedRow } from './PickedDays';
import { tidy, tidyUser } from './tidy';

export const WD = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
/** 只写人名、两边几点；这边几点照头一回那天算。hour：这边现在几点，今天到了点的从下周算起。 */
export function weekCall(ta: Ta, wd: number, today: string, hour = -1): IcsDay | undefined {
  const skip = homeWeeks(today, wd);
  let date = nextWd(today, wd);
  while (skip.includes(date) || (date === today && hour >= (talkAt(date)?.at ?? 24))) date = plus(date, 7);
  const t = talkAt(date);
  if (!t) return undefined;
  return { title: `给${ta.name}打电话`, date, weekly: true, ...(skip.length ? { skip } : {}), mark: `历|每周打电话|${ta.name}|${wd}`, at: [Math.ceil(t.at), Math.ceil(t.at) + 1], every: '晚上' /* 到点就响，不提前 */, uid: `call-week-${wd}`, note: `${t.say}。`, url: `${shareBase()}#/today?ta=1&n=${encodeURIComponent(ta.name)}&from=cal` };
}
const mds = (ds: string[]) => ds.map(mdOf).join('、');
/** 放进手机日历那条，和现在定的回家日子对不对得上：more 还会响的，less 放的时候跳过、现在又不回家了的。放过一回，记下那回跳过哪几天。 */
const skipKey = (ta: Ta) => `历跳|${ta.name}|${ta.wd}`;
function calGap(ta: Ta, today: string): { more: string[]; less: string[] } {
  if (ta.wd === undefined || !readAsk()[`历|每周打电话|${ta.name}|${ta.wd}`]) return { more: [], less: [] };
  const skip = homeWeeks(today, ta.wd), was = (readAsk()[skipKey(ta)] ?? '').split(',').filter((d) => d >= today);
  return { more: skip.filter((d) => !was.includes(d)), less: was.filter((d) => !skip.includes(d)) };
}
/** 每周那条早放好了，后来才定下回家的：首页说一声，点了去换（r08j-2）。 */
export function CallOwed({ today }: { today: string }) {
  const ta = useTa(), [no, setNo] = useState(false), { more } = ta ? calGap(ta, today) : { more: [] };
  if (no || !ta || !more.length || hasNativeBridge() || !farElder(ta) || readAsk()['跳不用'] === more.join()) return null;
  return <OwedRow href="#/today?ta=1" say={`${mds(more)}你在家，日历里给${ta.name}打\u2060电\u2060话那条还会响，去换`} no={() => { putAsk('跳不用', more.join()); setNo(true); }} />;
}
export function CallWeek({ ta, today, hour }: { ta: Ta; today: string; hour?: number }) {
  const day = ta.wd === undefined ? undefined : weekCall(ta, ta.wd, today, hour), skip = day?.skip ?? [], { more, less } = calGap(ta, today), [again, setAgain] = useState(false), [err, setErr] = useState(false);
  const had = !!day && !!readAsk()[day.mark!] && !again && !more.length && !less.length;
  return (
    <div className="home-form ta-week">
      <label><b>每周几打？</b><select value={ta.wd ?? ''} onChange={(e) => { setErr(!putTa({ ...ta, wd: e.target.value === '' ? undefined : Number(e.target.value) })); setAgain(false); }}><option value="">不定</option>{WD.map((w, i) => <option key={w} value={(i + 1) % 7}>每{w}</option>)}</select></label>
      {err && <p role="alert">{tidy(NO_SAVE)}</p>}
      {day && <><p>{tidyUser(`下回 ${mdOf(day.date)}（${weekOf(day.date)}），${day.note}${skip.length ? `在家那${['', '', '两', '三', '四', '五'][skip.length] ?? '几'}周（${mds(skip)}）不响。` : ''}别的日子这里不提。`)}</p>
        {!hasNativeBridge() && more.length + less.length > 0 && <p role="status">{tidyUser(`${more.length ? `早先放进日历的那条，${mds(more)}还会响，再放一次就不响了` : `早先放进日历的那条，${mds(less)}不响，再放一次就补上`}。日历里要是有两条，删掉早先那条。`)}</p>}
        {hasNativeBridge() ? <div className="home-acts"><RemindMe kind="call" day={readRemind().call ?? day.date} how="每周到点说一声" /></div> : had ? <p>{tidy('已放进手机日历，每周响一回。')}<button type="button" className="dj-inline" onClick={() => setAgain(true)}>再放一次</button></p>
          : <div className="home-acts"><CalendarButton key={ta.wd} label="放进手机日历，每周响" name={day.title} days={() => [day]} done={() => putAsk(skipKey(ta), skip.join())} /></div>}</>}
    </div>
  );
}
