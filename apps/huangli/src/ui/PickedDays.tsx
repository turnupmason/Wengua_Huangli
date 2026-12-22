/** 定好的日子：选日子里「就定这天」「加进手机日历」，今日页倒数（2026-12-22：挑完就没了下文，存不下来、也没理由再打开）。 */
import { useEffect, useState } from 'react';
import { type EventId } from '../domain/almanacShared';
import { follow } from '../domain/fanti';
import { deliverIcs, icsText } from '../domain/ics';
import { dateLabel, shareBase } from '../domain/calendarShare';
import { daysTo, setPicked, upcoming, usePicked } from '../services/picked';
import { eventLabel } from './common';
import { tidy } from './tidy';

const linkOf = (event: EventId, date: string) => `${shareBase()}#/pick?e=${event}&m=${date.slice(0, 7)}&d=${date}`;

export function PickThis({ event, date, label }: { event: EventId; date: string; label: string }) {
  const at = usePicked()[event];
  const [say, setSay] = useState('');
  useEffect(() => setSay(''), [event, date]);
  const on = at === date;
  const pick = () => setSay(setPicked(event, on ? null : date) ? (on ? '已取消，今日页不再倒数。' : '定好了，「今日」页会倒数。') : '没能存下来，请检查浏览器是否开了无痕模式。');
  const toCalendar = async () => setSay(await deliverIcs(follow(icsText([{ uid: `pick-${event}-${date.replace(/-/g, '')}`, date, title: label, note: `问卦•黄历选的日子 ${linkOf(event, date)}`, remind: true }])), follow(`${label}-${date}.ics`)));
  return (
    <section className="alm-share-card pick-this" aria-label="定下这一天">
      <h3>{tidy(on ? `${label}定在这天` : `${label}就定这天？`)}</h3>
      <p className="alm-src">{tidy(at && !on ? `原来定的是${dateLabel(at)}，改定会换成这天。` : '记在这台设备上；加进手机日历的，带前一天早上的提醒。')}</p>
      <div className="today-share">
        <button type="button" aria-pressed={on} onClick={pick}>{on ? '取消定日' : at ? '改定这天' : '就定这天'}</button>
        <button type="button" onClick={toCalendar}>加进手机日历</button>
      </div>
      <p className="today-shared" role="status">{tidy(say)}</p>
    </section>
  );
}

export function PickedDays({ today, onPick }: { today: string; onPick: (e: EventId, date?: string) => void }) {
  const days = upcoming(usePicked(), today).slice(0, 3);
  if (!days.length) return null;
  return (
    <p className="today-next today-picked">
      {days.map(([e, d]) => {
        const n = daysTo(d, today);
        return <button key={e} type="button" onClick={() => onPick(e, d)}><b>{tidy(n <= 1 ? `${n ? '明天' : '今天'}${eventLabel(e)}` : `离${eventLabel(e)}还有 ${n} 天`)}</b> <small>{tidy(n < 365 ? dateLabel(d).replace(/^\d{4}年/, '') : dateLabel(d))}<span aria-hidden="true"> ›</span></small></button>;
      })}
    </p>
  );
}
