/** 定好的日子：选日子里「就定这天」，今日页倒数；加日历在 AddToCalendar.tsx（2026-12-22：挑完就没了下文，存不下来、也没理由再打开）。 */
import { useEffect, useState } from 'react';
import { EVENT_LIST, showLabel, type EventId } from '../domain/almanacShared';
import { dateLabel } from '../domain/calendarShare';
import { leftSay } from '../domain/countdown';
import { addPicked, daysTo, dropPicked, keepChange, setPicked, useComing, usePickChanges, usePicked } from '../services/picked';
import { hasNativeBridge } from '../services/platform';
import { tidy } from './tidy';

export function PickThis({ event, date, label }: { event: EventId; date: string; label: string }) {
  const at = usePicked()[event] ?? [];
  const [say, setSay] = useState('');
  useEffect(() => setSay(''), [event, date]);
  const on = at.includes(date);
  // 页面上叫「领证」的，今日页、提醒也叫「领证」（第十一轮 r14-6）
  const name = label !== showLabel(EVENT_LIST.find((e) => e.id === event)!.label) ? label : undefined;
  const done = (ok: boolean, msg: string) => setSay(ok ? msg : '没能存下来，请检查浏览器是否开了无痕模式。');
  const btn = (text: string, go: () => boolean, msg: string) => <button type="button" aria-pressed={on} onClick={() => done(go(), msg)}>{text}</button>;
  return (
    <section className="alm-share-card pick-this" aria-label="定下这一天">
      <h3>{tidy(on ? `${label}定在这天` : `${label}就定这天？`)}</h3>
      <p className="alm-src">{tidy(on && at.length > 1 ? `一共定了 ${at.length} 天：${at.map(dateLabel).join('、')}。` : at.length && !on ? `已经定了${at.map(dateLabel).join('、')}。要办两天的（考两场、去程回程），再加一天就好。` : '记在这台设备上，「今日」页会倒数还有几天。')}</p>
      <div className="today-share">
        {on ? btn('取消定日', () => dropPicked(event, date), at.length > 1 ? '这天取消了，别的照旧倒数。' : '已取消，今日页不再倒数。')
          : at.length ? <>{btn('换成这天', () => setPicked(event, date, name), '换好了，「今日」页会倒数。')}{btn('再加一天', () => addPicked(event, date, name), '加好了，「今日」页两天都会倒数。')}</>
            : btn('就定这天', () => setPicked(event, date, name), '定好了，「今日」页会倒数。')}
      </div>
      <p className="today-shared" role="status">{tidy(say)}{on && <> <a href="#/tixing">{hasNativeBridge() ? '到时提醒我 ›' : '到时提醒我，或加到手机日历 ›'}</a></>}</p>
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

/** 首屏只占一行（第十一轮，真 Safari 屏高 714）：最近的一天，同一天的几件合成「搬家、安床还有 32 天」；还有别的写「另有 2 件」，点开一件一行。 */
export function PickedDays({ today, onPick }: { today: string; onPick: (e: EventId, date?: string) => void }) {
  const all = useComing(today);
  const [open, setOpen] = useState(false);
  // 白事、喜事同一天的不写在一句里
  const near = all.filter((x) => x.date === all[0].date && x.sang === all[0].sang);
  const short = (d: string) => dateLabel(d).replace(daysTo(d, today) < 365 ? /^\d{4}年/ : /^/, '');
  const one = ({ key, name, date: d, sang, event, hash }: (typeof all)[number]) => <button key={key} type="button" className={sang ? 'is-sang' : undefined} onClick={() => (event ? onPick(event, d) : void (location.hash = hash))}><b>{tidy(leftSay(name, daysTo(d, today), sang))}</b> <small>{tidy(short(d))}<span aria-hidden="true"> ›</span></small></button>;
  const names = near.map((x) => x.name);
  const rest = all.length - near.length;
  return (
    <>
      {all.length > 0 && <div className="today-next today-picked">
        {all.length === 1 ? one(all[0]) : <>
          <button type="button" className={all[0].sang ? 'is-sang' : undefined} aria-expanded={open} onClick={() => setOpen(!open)}><b>{tidy(leftSay(names.length > 2 ? `${names[0]}等 ${names.length} 件` : names.join('、'), daysTo(all[0].date, today), all[0].sang))}</b> <small>{tidy(rest ? `另有 ${rest} 件` : short(all[0].date).replace(/（.*/, ''))}<span aria-hidden="true">{open ? ' ▴' : ' ▾'}</span></small></button>
          {open && all.map(one)}
        </>}
      </div>}
      <PickChanges />
    </>
  );
}
