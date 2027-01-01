/** 「办过的事」点开：那件事自己的一张单（D-0047 第 132 条）。哪天办的、后面几回复查一回一行，每行能写一句，只存本机；最底下写下一回哪天。产检、疫苗、复诊、装修同一套。 */
import { useState } from 'react';
import { fieldHelp } from '../domain/fieldHelp';
import { mdOf, weekOf } from '../domain/familyDays';
import { doneDates, fixDay, graded, openDates, scoreDay, setAnswer, useOpen, type DoneItem } from '../services/homeLine';
import { useJia } from '../services/jia';
import { comingDates } from '../services/picked';
import { hasNativeBridge } from '../services/platform';
import { CalendarButton } from './AddToCalendar';
import { DateBox } from './DateBox';
import { isFish, keepNote, NOTE_KEY, NOTE_MAX, readNotes, sameRun } from '../services/doneNote';
import { OLD, Say } from './Say';
import { withGo, tidy, tidyUser } from './tidy';

export { NOTE_KEY, NOTE_MAX };
const MINE = '这句不存，下回的单子、提醒里也不写。要是没别的意思，换个说法就能写。';
export function DoneSheet({ x, today }: { x: DoneItem; today: string }) {
  const [notes, setNotes] = useState(readNotes), [err, setErr] = useState(false);
  const rows = [x, ...doneDates(today).filter((y) => sameRun(x, y))].sort((a, b) => a.date.localeCompare(b.date)), next = openDates(today).find((y) => sameRun(x, y));
  const keep = (k: string, v: string) => { setErr(!keepNote(k, v)); setNotes({ ...notes, [k]: v }); };
  return (
    <div className="next-thing">{x.event === 'kaoshi' && (!!x.how || (graded(x.name) && ((k) => !!k && k.date <= today)(scoreDay(x)))) && <Grade x={x} today={today} />}<div className="home-form">
      {rows.map((y) => <Say key={y.key} line note={fieldHelp(notes[y.key]) ? OLD : MINE} max={NOTE_MAX} value={notes[y.key] ?? ''} onValue={(v) => keep(y.key, v)}>{(box, help) => <><label><span>{tidyUser(`${mdOf(y.date)}（${weekOf(y.date)}）${y.name}`)}</span><input {...box} placeholder="写一句，只存在这里" /></label>{help}</>}</Say>)}
      {err && <p role="alert">{tidy('没存上，可能存满了。')}</p>}
      <p>{next ? <a href={next.hash}>{tidyUser(`下一回：${mdOf(next.date)}（${weekOf(next.date)}）${next.name}`)}<span className="go" aria-hidden="true"> ›</span></a> : <a href={x.event ? `#/pick?e=${x.event}&m=${today.slice(0, 7)}` : `#/today?d=${x.date}`}>{withGo(x.event ? '还有下一回？记一下哪天' : '看那天')}</a>}</p>
    </div></div>
  );
}

/** 没过的：补考哪天，填了照考试一样倒数、前一晚响（L01j-3）。一年考一回的那些叫「再考」。 */
export function Makeup({ x, today }: { x: { name: string; date: string }; today: string }) {
  useOpen(today);
  const [jia] = useJia(), [d, setD] = useState(''), [err, setErr] = useState(false);
  const word = /雅思|托福|考研|初试|考公|公务员|资格|职称|教资/.test(x.name) ? '再考' : '补考', name = `${x.name.replace(/出成绩$/, '').replace(/(考试|补考|再考)$/, '')}${word}`;
  const had = comingDates('').filter((y) => y.event === 'kaoshi' && y.name === name && y.date > x.date).pop();
  if (had) return <div className="home-form"><p role="status"><a href={had.hash}>{withGo(`${word} ${mdOf(had.date)}（${weekOf(had.date)}），首页会倒数`)}</a></p>{!hasNativeBridge() && had.date > today && <CalendarButton label="加到日历" name={name} days={() => import('../services/pickedIcs').then((m) => m.pickedIcs([had], jia))} />}</div>;
  return (
    <div className="home-form">
      <label><span>{word === '补考' ? '补考哪天？' : '哪天再考？'}</span><DateBox type="date" min={today} value={d} onChange={(e) => setD(e.target.value)} /></label>
      {err && <p role="alert">{tidy('没存上，可能存满了。')}</p>}
      <div className="home-acts"><button type="button" disabled={d < today} onClick={() => setErr(!fixDay('kaoshi', d, name))}>记下</button></div>
    </div>
  );
}
/** 考试的过了、没过：点错了随时能改（L01j-6）。 */
function Grade({ x, today }: { x: DoneItem; today: string }) {
  const [open, setOpen] = useState(!x.how), say = (a: 'ok' | 'bumpy') => { setAnswer(x, a); setOpen(false); };
  return <>
    {open ? <><p>{tidy(x.how ? '过了没有？改一下' : '过了没有？')}</p><div className="home-acts"><button type="button" aria-pressed={x.how === '过了'} onClick={() => say('ok')}>过了</button><button type="button" aria-pressed={x.how === '没过'} onClick={() => say('bumpy')}>没过</button></div></>
      : <p>{x.how}<button type="button" className="dj-inline" onClick={() => setOpen(true)}>改</button></p>}
    {!open && x.how === '没过' && <Makeup x={x} today={today} />}
  </>;
}

/** 复查、体检办完当场问一句，最记得的就是这时候（10i-3）；「办过的事」里点开还能改。 */
export function SeenNote({ x, today }: { x: { name: string; date: string; event?: string }; today: string }) {
  const key = () => doneDates(today).find((y) => y.name === x.name && y.date === x.date)?.key ?? ''; // 点「已经办完了」那一下，记下是在这张卡出来以后：用到时再找
  const [v, setV] = useState(() => readNotes()[key()] ?? ''), [ok, setOk] = useState<boolean>();
  return (
    <div className="home-form">
      <Say line note={MINE} max={NOTE_MAX} value={v} onValue={(t) => { setV(t); setOk(((k) => !!k && keepNote(k, t))(key())); }}>{(box, help) => <><label><span>{tidy(isFish(x) ? '在哪钓的、钓了几斤？想记就记一句' : '查出来多少？记一句，下回对着看')}</span><input {...box} placeholder="只存在这台设备" /></label>{help}</>}</Say>
      {ok !== undefined && !(ok && !v.trim()) && <p role={ok ? 'status' : 'alert'}>{tidy(ok ? isFish(x) && hasNativeBridge() ? '记下了，下回前一晚的提醒带上这一句。' : '记下了，下回那张单子上会写。' : '没存上，可能存满了。')}</p>}
    </div>
  );
}
