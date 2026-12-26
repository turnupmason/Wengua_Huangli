/** 「办过的事」点开：那件事自己的一张单（D-0047 第 132 条）。哪天办的、后面几回复查一回一行，每行能写一句，只存本机；最底下写下一回哪天。产检、疫苗、复诊、装修同一套。 */
import { useState } from 'react';
import { isCrisis } from '../domain/qiuzhu';
import { mdOf, weekOf } from '../domain/familyDays';
import { doneDates, openDates, type DoneItem } from '../services/homeLine';
import { hasNativeBridge } from '../services/platform';
import { isFish, keepNote, NOTE_KEY, NOTE_MAX, readNotes, sameRun } from '../services/doneNote';
import { CrisisHelp } from './CrisisHelp';
import { withGo, tidy, tidyUser } from './tidy';

export { NOTE_KEY, NOTE_MAX };
export function DoneSheet({ x, today }: { x: DoneItem; today: string }) {
  const [notes, setNotes] = useState(readNotes), [err, setErr] = useState(false);
  const rows = [x, ...doneDates(today).filter((y) => sameRun(x, y))].sort((a, b) => a.date.localeCompare(b.date)), next = openDates(today).find((y) => sameRun(x, y));
  const keep = (k: string, v: string) => { setErr(!keepNote(k, v)); setNotes({ ...notes, [k]: v }); };
  return (
    <div className="next-thing"><div className="home-form">
      {rows.map((y) => <label key={y.key}><span>{tidyUser(`${mdOf(y.date)}（${weekOf(y.date)}）${y.name}`)}</span><input value={notes[y.key] ?? ''} maxLength={NOTE_MAX} placeholder="写一句，只存在这里" onChange={(e) => keep(y.key, e.target.value)} /></label>)}
      {rows.some((y) => isCrisis(notes[y.key] ?? '')) && <CrisisHelp />}
      {err && <p role="alert">{tidy('没存上，可能存满了。')}</p>}
      <p>{next ? <a href={next.hash}>{tidyUser(`下一回：${mdOf(next.date)}（${weekOf(next.date)}）${next.name}`)}<span className="go" aria-hidden="true"> ›</span></a> : <a href={x.event ? `#/pick?e=${x.event}&m=${today.slice(0, 7)}` : `#/today?d=${x.date}`}>{withGo(x.event ? '还有下一回？记一下哪天' : '看那天')}</a>}</p>
    </div></div>
  );
}

/** 复查、体检办完当场问一句，最记得的就是这时候（10i-3）；「办过的事」里点开还能改。 */
export function SeenNote({ x, today }: { x: { name: string; date: string; event?: string }; today: string }) {
  const key = () => doneDates(today).find((y) => y.name === x.name && y.date === x.date)?.key ?? ''; // 点「已经办完了」那一下，记下是在这张卡出来以后：用到时再找
  const [v, setV] = useState(() => readNotes()[key()] ?? ''), [ok, setOk] = useState<boolean>();
  return (
    <div className="home-form">
      <label><span>{tidy(isFish(x) ? '在哪钓的、钓了几斤？想记就记一句' : '查出来多少？记一句，下回对着看')}</span><input value={v} maxLength={NOTE_MAX} placeholder="只存在这台设备" onChange={(e) => { setV(e.target.value); setOk(((k) => !!k && keepNote(k, e.target.value))(key())); }} /></label>
      {ok !== undefined && <p role={ok ? 'status' : 'alert'}>{tidy(ok ? isFish(x) && hasNativeBridge() ? '记下了，下回前一晚的提醒带上这一句。' : '记下了，下回那张单子上会写。' : '没存上，可能存满了。')}</p>}
    </div>
  );
}
