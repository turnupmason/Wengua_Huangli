/** 定好的日子：选日子里「就定这天」，今日页倒数；加日历在 AddToCalendar.tsx（2026-12-22：挑完就没了下文，存不下来、也没理由再打开）。 */
import { useEffect, useState } from 'react';
import { type EventId } from '../domain/almanacShared';
import { dateLabel } from '../domain/calendarShare';
import { daysTo, setPicked, useComing, usePicked } from '../services/picked';
import { hasNativeBridge } from '../services/platform';
import { tidy } from './tidy';

export function PickThis({ event, date, label }: { event: EventId; date: string; label: string }) {
  const at = usePicked()[event];
  const [say, setSay] = useState('');
  useEffect(() => setSay(''), [event, date]);
  const on = at === date;
  const pick = () => setSay(setPicked(event, on ? null : date) ? (on ? '已取消，今日页不再倒数。' : '定好了，「今日」页会倒数。') : '没能存下来，请检查浏览器是否开了无痕模式。');
  return (
    <section className="alm-share-card pick-this" aria-label="定下这一天">
      <h3>{tidy(on ? `${label}定在这天` : `${label}就定这天？`)}</h3>
      <p className="alm-src">{tidy(at && !on ? `原来定的是${dateLabel(at)}，改定会换成这天。` : '记在这台设备上，「今日」页会倒数还有几天。')}</p>
      <div className="today-share">
        <button type="button" aria-pressed={on} onClick={pick}>{on ? '取消定日' : at ? '改定这天' : '就定这天'}</button>
      </div>
      <p className="today-shared" role="status">{tidy(say)}{on && <> <a href="#/tixing">{hasNativeBridge() ? '到时提醒我 ›' : '到时提醒我，或加到手机日历 ›'}</a></>}</p>
    </section>
  );
}

export function PickedDays({ today, onPick }: { today: string; onPick: (e: EventId, date?: string) => void }) {
  const days = useComing(today).slice(0, 3);
  if (!days.length) return null;
  return (
    <p className="today-next today-picked">
      {days.map(({ key, name, date: d, sang, event, hash }) => {
        const n = daysTo(d, today);
        // z9-N9、y3-N9：头七、出殡这类不说「离…还有」，平平说一句
        const say = n <= 1 ? `${n ? '明天' : '今天'}${sang ? '是' : ''}${name}` : sang ? `${name}，还有 ${n} 天` : `离${name}还有 ${n} 天`;
        return <button key={key} type="button" onClick={() => (event ? onPick(event, d) : void (location.hash = hash))}><b>{tidy(say)}</b> <small>{tidy(n < 365 ? dateLabel(d).replace(/^\d{4}年/, '') : dateLabel(d))}<span aria-hidden="true"> ›</span></small></button>;
      })}
    </p>
  );
}
