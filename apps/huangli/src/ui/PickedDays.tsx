/** 定好的日子：选日子里「就定这天」，今日页倒数；加日历在 AddToCalendar.tsx（2026-12-22：挑完就没了下文，存不下来、也没理由再打开）。 */
import { useEffect, useState } from 'react';
import { EVENT_LIST, showLabel, type EventId } from '../domain/almanacShared';
import { dateLabel } from '../domain/calendarShare';
import { leftSay } from '../domain/countdown';
import { addPicked, daysTo, dropPicked, keepChange, setPicked, useComing, usePickChanges, usePicked } from '../services/picked';
import { hasNativeBridge } from '../services/platform';
import { tidy } from './tidy';

/** 定好一天以后，还能再记一天的（去程回程、考两天、复查）。 */
const MORE: Partial<Record<EventId, string>> = { chuxing: '回程那天也能定：翻到那天，点「再加一天」。', kaoshi: '考两天的，翻到另一天，点「再加一天」。', qiuyi: '还要复查的，翻到那天，点「再加一天」。' };
/** 放在这天的结论下面（第十一轮：原来在页底，要滑五六屏）；定好后最显眼的是「到时提醒我」，取消是小字。 */
export function PickThis({ event, date, label }: { event: EventId; date: string; label: string }) {
  const at = usePicked()[event] ?? [];
  const [say, setSay] = useState('');
  useEffect(() => setSay(''), [event, date]);
  const on = at.includes(date);
  // 页面上叫「领证」的，今日页、提醒也叫「领证」（第十一轮 r14-6）
  const name = label !== showLabel(EVENT_LIST.find((e) => e.id === event)!.label) ? label : undefined;
  const done = (ok: boolean, msg: string) => setSay(ok ? msg : '没能存下来，请检查浏览器是否开了无痕模式。');
  const btn = (text: string, go: () => boolean, msg: string) => <button type="button" onClick={() => done(go(), msg)}>{text}</button>;
  return (
    <section className="pick-this" aria-label="定下这一天">
      {on ? <a className="pick-main" href="#/tixing">{hasNativeBridge() ? '到时提醒我' : '到时提醒我，或加到手机日历'}<span aria-hidden="true"> ›</span></a>
        : at.length ? <>{btn('换成这天', () => setPicked(event, date, name), '换好了，「今日」页会倒数。')}{btn('再加一天', () => addPicked(event, date, name), '加好了，「今日」页两天都会倒数。')}</>
          : <button type="button" className="pick-main" onClick={() => done(setPicked(event, date, name), '定好了，「今日」页会倒数。')}>就定这天</button>}
      <p role="status">{tidy(say || (on ? (at.length > 1 ? `一共定了 ${at.length} 天：${at.map(dateLabel).join('、')}。` : `${label}已定这天，「今日」页会倒数。`) : at.length ? `${label}已经定了${at.map(dateLabel).join('、')}。` : ''))}{on && at.length < 2 && MORE[event] && tidy(MORE[event])}
        {on && <button type="button" className="dj-inline" onClick={() => done(dropPicked(event, date), at.length > 1 ? '这天取消了，别的照旧倒数。' : '已取消，今日页不再倒数。')}>取消定日</button>}</p>
    </section>
  );
}

/** 定了日子以后改了「我家」、等级变了：今日页、提醒页、选日子顶上同一段（D-0039）。event 给了就只说这件事。 */
export function PickChanges({ event }: { event?: EventId }) {
  const xs = usePickChanges().filter((x) => !event || x.event === event);
  return xs.length ? <div className="pick-change" role="status">{xs.map((x) => (
    <p key={`${x.event}|${x.date}`} className={x.worse ? 'is-worse' : undefined}>
      <b>{tidy(x.say)}</b>{x.why && tidy(`${x.why}。`)}
      <span className="pick-acts"><a href={x.hash}>看看原因<span aria-hidden="true"> ›</span></a>{x.worse && <a href={x.swap}>换一天<span aria-hidden="true"> ›</span></a>}<button type="button" onClick={() => keepChange(x)}>知道了</button></span>
    </p>
  ))}</div> : null;
}

export function PickedDays({ today, onPick }: { today: string; onPick: (e: EventId, date?: string) => void }) {
  const days = useComing(today).slice(0, 3);
  return (
    <>
      {days.length > 0 && <p className="today-next today-picked">
        {days.map(({ key, name, date: d, sang, event, hash }) => {
          const n = daysTo(d, today);
          return <button key={key} type="button" className={sang ? 'is-sang' : undefined} onClick={() => (event ? onPick(event, d) : void (location.hash = hash))}><b>{tidy(leftSay(name, n, sang))}</b> <small>{tidy(n < 365 ? dateLabel(d).replace(/^\d{4}年/, '') : dateLabel(d))}<span aria-hidden="true"> ›</span></small></button>;
        })}
      </p>}
      <PickChanges />
    </>
  );
}
