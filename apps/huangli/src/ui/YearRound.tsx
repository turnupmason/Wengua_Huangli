/** 「我的」里「一年到头」：先问一句家里用还是开店开厂，一行一件，一次放进手机日历（services/yearRound.ts）。按需加载。 */
import { useEffect, useRef, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { shareBase } from '../domain/shareBase';
import { dayOf, gap, mdOf, weekOf } from '../domain/familyDays';
import { follow } from '../domain/fanti';
import { addFamily, useFamily } from '../services/family';
import { useOpen } from '../services/homeLine';
import { putRound, readRound, roundIcs, roundRows, type Round } from '../services/yearRound';
import { NO_SAVE } from '../services/platform';
import { CalendarButton } from './AddToCalendar';
import { DateBox } from './DateBox';
import { land } from './stay';
import { copyWords } from './dianji/toolShare';
import { tidy, tidyUser, withGo } from './tidy';

const NAMES: [Round, string][] = [['home', '家里用'], ['shop', '开店开厂']];
export function YearRound() {
  const today = nowClock().day;
  useOpen(today); // 定了放假收工、年后开工，跟着换
  const fam = useFamily();
  const [kind, setKind] = useState(readRound), [due, setDue] = useState(''), [err, setErr] = useState(''), [, setPut] = useState(0); // 放好了，按钮上的字跟着换
  const pick = (k: Round) => { putRound(k); setKind(k); };
  const rows = kind ? roundRows(kind, today) : [];
  // 叫「厂房店面合同到期」：签完合同那天还会记一件「合同到期」，两件分得开（34i-4）
  const saveDeal = () => { if (addFamily([{ kind: 'other', name: '厂房店面合同到期', m: Number(due.slice(5, 7)), d: Number(due.slice(8)), lead: 30 }])) { setDue(''); setErr(''); } else setErr(NO_SAVE); };
  const [all, setAll] = useState(() => /[?&]to=year/.test(location.hash));
  const box = useRef<HTMLElement>(null), [msg, setMsg] = useState('');
  useEffect(() => { if (/[?&]to=year/.test(location.hash)) land(() => box.current?.scrollIntoView?.({ block: 'start' })); }, []);
  const send = async () => {
    const text = `${kind === 'shop' ? '店里厂里' : '家里'}一年到头要提前备的：\n${rows.map((r) => `${r.date ? `${mdOf(r.date)}（${weekOf(r.date)}）${r.name}` : `${r.name}（日子还没定）`}：${r.prep}。`).join('\n')}\n${shareBase()}#/wode?to=year`, said = copyWords(text); // 微信不收光是字的分享，先复制好
    void navigator.share?.({ text: follow(text) }).catch(() => {});
    setMsg(await said);
  };
  return (
    <section ref={box} className="remind-card" aria-label="一年到头">
      <h2>一年到头</h2>
      <p className="remind-note">{tidy(kind ? '一年就这几件要提前备。放进手机日历，到时候自己响，平常不用记着来看。' : '清明、端午、中秋这些，提前几天说一声该备什么。家里用，还是开店开厂用？')}</p>
      <div className="home-acts" role="group" aria-label="给谁用">{NAMES.map(([k, t]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => pick(k)}>{t}</button>)}</div>
      {kind && <>
        <ul className="home-rows">{rows.slice(0, all ? undefined : 3).map((r) => (
          <li key={r.key}><a href={r.hash}><b>{tidyUser(r.name)}</b><small>{r.date ? tidyUser(`${dayOf(r.date, today)} ${weekOf(r.date)}，${((n) => (n > r.ahead ? `提前 ${r.ahead} 天说一声` : n > 1 ? `还有 ${n} 天，现在就备` : '前一晚说一声'))(gap(r.date, today))}`) : withGo('还没定，去挑')}</small><small>{tidyUser(r.prep)}</small></a></li>
        ))}</ul>
        {rows.length > 3 && <div className="home-acts"><button type="button" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '收起' : `看全部 ${rows.length} 件`}</button></div>}
        {kind === 'shop' && !fam.some((x) => /合同/.test(x.name)) && <div className="home-form"><label><span>{tidy('厂房、店面的合同哪天到期（选填）')}</span><DateBox type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} /></label>
          {due >= today && <div className="home-acts"><button type="button" onClick={saveDeal}>记下，提前 30 天说一声</button></div>}{err && <p role="alert">{tidy(err)}</p>}</div>}
        <CalendarButton key={kind} label={rows.every((r) => r.put) ? '已放进手机日历，再放一次' : '这一年的都放进手机日历'} name={kind === 'shop' ? '店里厂里一年到头' : '一年到头'} done={() => setPut((n) => n + 1)} days={() => { if (due >= today) saveDeal(); /* 填了没点「记下」的，一起记上（34i-2） */ return roundIcs(kind); }} />
        <p><button type="button" className="dj-inline" onClick={() => void send()}>{kind === 'shop' ? '发给一起管店、管厂的人' : '发给家里人'}</button></p>
        {msg && <p role="status">{tidy(msg)}</p>}
      </>}
    </section>
  );
}
