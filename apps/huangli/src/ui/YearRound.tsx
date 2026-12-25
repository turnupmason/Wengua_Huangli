/** 「我的」里「一年到头」：先问一句家里用还是开店开厂，一行一件，一次放进手机日历（services/yearRound.ts）。按需加载。 */
import { useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { gap, mdOf, weekOf } from '../domain/familyDays';
import { addFamily, useFamily } from '../services/family';
import { useOpen } from '../services/homeLine';
import { putRound, readRound, roundIcs, roundRows, type Round } from '../services/yearRound';
import { NO_SAVE } from '../services/platform';
import { CalendarButton } from './AddToCalendar';
import { DateBox } from './DateBox';
import { tidy, tidyUser } from './tidy';

const NAMES: [Round, string][] = [['home', '家里用'], ['shop', '开店开厂']];
export function YearRound() {
  const today = nowClock().day;
  useOpen(today); // 定了放假收工、年后开工，跟着换
  const fam = useFamily();
  const [kind, setKind] = useState(readRound), [due, setDue] = useState(''), [err, setErr] = useState('');
  const pick = (k: Round) => { putRound(k); setKind(k); };
  const rows = kind ? roundRows(kind, today) : [];
  const saveDeal = () => { if (addFamily([{ kind: 'other', name: '合同到期', m: Number(due.slice(5, 7)), d: Number(due.slice(8)) }])) { setDue(''); setErr(''); } else setErr(NO_SAVE); };
  return (
    <section className="remind-card" aria-label="一年到头">
      <h2>一年到头</h2>
      <p className="remind-note">{tidy(kind ? '一年就这几件要提前备。放进手机日历，到时候自己响，平常不用记着来看。' : '清明、端午、中秋这些，提前几天说一声该备什么。家里用，还是开店开厂用？')}</p>
      <div className="home-acts" role="group" aria-label="给谁用">{NAMES.map(([k, t]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => pick(k)}>{t}</button>)}</div>
      {kind && <>
        <ul className="home-rows">{rows.map((r) => (
          <li key={r.key}><a href={r.hash}><b>{tidyUser(r.name)}</b><small>{tidyUser(r.date ? `${r.date.slice(0, 4) === today.slice(0, 4) ? '' : `${r.date.slice(0, 4)}年`}${mdOf(r.date)} ${weekOf(r.date)}，${((n) => (n > r.ahead ? `提前 ${r.ahead} 天说一声` : n > 1 ? `还有 ${n} 天，现在就备` : '前一晚说一声'))(gap(r.date, today))}` : '还没定，点这里挑')}</small><small>{tidyUser(r.prep)}</small></a></li>
        ))}</ul>
        {kind === 'shop' && !fam.some((x) => /合同/.test(x.name)) && <div className="home-form"><label><span>{tidy('厂房、店面的合同哪天到期（选填）')}</span><DateBox type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} /></label>
          {due >= today && <div className="home-acts"><button type="button" onClick={saveDeal}>记下，提前 30 天说一声</button></div>}{err && <p role="alert">{tidy(err)}</p>}</div>}
        <CalendarButton key={kind} label="这一年的都放进手机日历" name={kind === 'shop' ? '店里厂里一年到头' : '一年到头'} days={() => roundIcs(kind)} />
      </>}
    </section>
  );
}
