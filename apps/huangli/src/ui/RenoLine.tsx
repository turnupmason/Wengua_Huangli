/** 装修到哪了（N24 要什么）：整条线一眼看完，工地上的几步能说「验过了」「拖了一周」、能改日子，后面跟着挪。首页倒数点开、开工以后那张卡、「我的」同一份。 */
import { useEffect, useState } from 'react';
import { shopOf } from '../domain/countdown';
import { dayOf, plus, weekOf } from '../domain/familyDays';
import { FOLLOW_EVT, putFollow, readFollow } from '../services/follow';
import { AFTER_EVT } from '../services/homeLine';
import { daysTo } from '../services/picked';
import { NO_SAVE } from '../services/platform';
import { renoDone, renoGuess, renoLater, renoLeft, renoLine, renoMove, renoStop, type RenoStep } from '../services/reno';
import { DateBox } from './DateBox';
import { tidy, tidyUser, withGo } from './tidy';

const about = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8)) <= 10 ? '初' : Number(d.slice(8)) <= 20 ? '中' : '底'}`;

export function RenoLine({ x, today }: { x: { name: string; date: string }; today: string }) {
  const [, tick] = useState(0);
  const [at, setAt] = useState('');
  const [on, setOn] = useState('');
  const [said, setSaid] = useState<[string, string]>(['', '']);
  useEffect(() => {
    const f = () => tick((n) => n + 1), evts = [FOLLOW_EVT, AFTER_EVT, 'huangli:picked'];
    for (const e of evts) window.addEventListener(e, f);
    return () => { for (const e of evts) window.removeEventListener(e, f); };
  }, []);
  const xs = renoLine(x), now = xs.find((s) => s.key && !s.done && s.date >= plus(today, -7)), left = renoLeft(x)?.step.name;
  const tell = (s: RenoStep, ok: boolean, say: string) => { setSaid([s.name, ok ? say : NO_SAVE]); if (ok) setAt(''); };
  const from = (s: RenoStep) => (!s.set && s.date < today ? s.hash!.replace(/m=[\d-]+&af=[\d-]+/, `m=${today.slice(0, 7)}`) : s.hash); // 估的那天已经过了，从今天挑起
  const past = (s: RenoStep) => !!s.set && s.date < today; // 自己定的那天过了，算办了；没办成的在首页「顺利吗」那里改
  const say = (s: RenoStep): string => {
    const day = `${dayOf(s.date, today)} ${weekOf(s.date)}`; // 和同一张卡上面几行同一个写法
    if (s.done) return `${dayOf(s.date, today)}${s.it}${s.act}`;
    if (past(s)) return `${dayOf(s.date, today)}${/搬/.test(s.name) ? '搬的' : /业/.test(s.name) ? '开的' : '装的'}`;
    if (s.key) return s.date < today ? `${day}${s === now ? `，${s.act}吗？` : ''}` : `${day}${s === now ? `。${s.note}` : ''}`;
    return s.set ? (s.late ? `${day}，照现在的进度怕赶不上` : day) : s.date < today ? '还没定' : `大约${about(s.date)}，还没定`;
  };
  return (
    <div className="next-steps">
      <h3>{tidyUser(`${shopOf(x.name)}装修到哪了`)}</h3>
      {xs.some((s) => s.est && !s.done && s.date >= today) && <p><small>{tidy(`${xs.some((s) => s.key && !s.est) ? '还没到的' : '这几步'}是${renoGuess(x)}`)}</small></p>}
      <ul>{xs.map((s) => (
        <li key={s.name} data-at={s.date} className={s.done || past(s) ? 'is-done' : undefined}>
          <span><b>{tidy(s.name)}</b><small role={s.done ? 'status' : undefined}>{tidy(say(s))}</small></span>
          {past(s) ? null : s.hash ? !(said[0] === s.name && !s.set) && <a href={`${from(s)}${s.late ? `&huan=${s.date}` /* 直接列好日子，带「换成」哪天的钮（N24） */ : ''}`} aria-label={`${s.late ? '换一天' : s.set ? '看' : '去挑'}${s.name}`}>{s.late ? '换一天' : s.set ? '去看' : '去挑'}<span className="go" aria-hidden="true"> ›</span></a>
            : s.date >= plus(today, -7) && <button type="button" className="dj-inline" aria-expanded={at === s.key} aria-label={`改${s.name}的日子`} onClick={() => { setAt(at === s.key ? '' : s.key!); setOn(s.date < today ? today : s.date); }}>{withGo('改日子')}</button>}
          {said[0] === s.name && !s.done && <p role="status">{tidy(said[1])}</p>}
          {left === s.name && said[0] !== s.name && <div className="home-acts"><button type="button" className="is-quiet" onClick={() => tell(s, renoStop(x), '好，不再提。要挑的时候，去「选日子」。')}>不用挑了</button></div>}
          {at === s.key && s.key ? <div className="home-form">
            <label><span>{tidy(`${s.name}是哪天`)}</span><DateBox type="date" min={today} value={on} onChange={(e) => setOn(e.target.value)} /></label>
            <div className="home-acts"><button type="button" className="is-main" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(on) || on < today} onClick={() => tell(s, renoMove(s, on), '改好了，后面几步跟着挪。')}>改好了</button><button type="button" onClick={() => putFollow(s.key!, 'x')}>不用提醒这步</button></div>
          </div> : s === now && daysTo(s.date, today) <= 3 && <div className="home-acts">
            <button type="button" onClick={() => tell(s, renoDone(s, today), '')}>{s.act}</button>
            <button type="button" onClick={() => tell(s, renoLater(s, today), ((d) => `好，${daysTo(d, today) > 14 ? '过年停工不算，' : ''}挪到${dayOf(d, today)}，后面几步跟着挪。`)(readFollow()[s.key!] ?? today))}>拖了一周</button>
          </div>}
        </li>
      ))}</ul>
    </div>
  );
}
