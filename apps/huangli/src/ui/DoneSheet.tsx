/** 「办过的事」点开：那件事自己的一张单（D-0047 第 132 条）。哪天办的、后面几回复查一回一行，每行能写一句，只存本机；最底下写下一回哪天。产检、疫苗、复诊、装修同一套。 */
import { useState } from 'react';
import { isOp } from '../domain/after';
import { isCrisis } from '../domain/qiuzhu';
import { mdOf, weekOf } from '../domain/familyDays';
import { doneDates, openDates, type DoneItem } from '../services/homeLine';
import { daysTo } from '../services/picked';
import { CrisisHelp } from './CrisisHelp';
import { withGo, tidy, tidyUser } from './tidy';

export const NOTE_KEY = 'huangli.donenote.v1', NOTE_MAX = 40;
const readNotes = (): Record<string, string> => { try { const x: unknown = JSON.parse(localStorage.getItem(NOTE_KEY) ?? '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, string>) : {}; } catch { return {}; } };
const RENO = /^(zhuangxiu|anmen|anzao)$/;
/** 和它是一串的：手术后的复查、同一样看了几回的、装修后面装门安灶。 */
export const sameRun = (x: { name: string; event?: string; date: string }, y: { name: string; event?: string; date: string }): boolean =>
  y.date !== x.date && !!x.event && ((x.event === y.event && (x.name === y.name || (isOp(x) && /复查|复诊/.test(y.name) && y.date > x.date))) || (x.event === 'zhuangxiu' && RENO.test(y.event ?? '') && y.date > x.date)) && Math.abs(daysTo(y.date, x.date)) <= 400;

export function DoneSheet({ x, today }: { x: DoneItem; today: string }) {
  const [notes, setNotes] = useState(readNotes), [err, setErr] = useState(false);
  const rows = [x, ...doneDates(today).filter((y) => sameRun(x, y))].sort((a, b) => a.date.localeCompare(b.date)), next = openDates(today).find((y) => sameRun(x, y));
  const keep = (k: string, v: string) => {
    const { [k]: _, ...rest } = notes, all = v.trim() ? { ...rest, [k]: v.slice(0, NOTE_MAX) } : rest;
    setNotes(all);
    try { localStorage.setItem(NOTE_KEY, JSON.stringify(all)); setErr(false); } catch { setErr(true); }
  };
  return (
    <div className="next-thing"><div className="home-form">
      {rows.map((y) => <label key={y.key}><span>{tidyUser(`${mdOf(y.date)}（${weekOf(y.date)}）${y.name}`)}</span><input value={notes[y.key] ?? ''} maxLength={NOTE_MAX} placeholder="写一句，只存在这里" onChange={(e) => keep(y.key, e.target.value)} /></label>)}
      {rows.some((y) => isCrisis(notes[y.key] ?? '')) && <CrisisHelp />}
      {err && <p role="alert">{tidy('没存上，可能存满了。')}</p>}
      <p>{next ? <a href={next.hash}>{tidyUser(`下一回：${mdOf(next.date)}（${weekOf(next.date)}）${next.name}`)}<span className="go" aria-hidden="true"> ›</span></a> : <a href={x.event ? `#/pick?e=${x.event}&m=${today.slice(0, 7)}` : `#/today?d=${x.date}`}>{withGo(x.event ? '还有下一回？记一下哪天' : '看那天')}</a>}</p>
    </div></div>
  );
}
