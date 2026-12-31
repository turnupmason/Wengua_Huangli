/** 「我的」里「一年到头」：先问一句家里用还是开店开厂，一行一件，一次加到日历（services/yearRound.ts）。按需加载。 */
import { useEffect, useRef, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { shareBase } from '../domain/shareBase';
import { gap, mdOf, weekOf, yearsIn } from '../domain/familyDays';
import { follow } from '../domain/lang';
import { useFamily } from '../services/family';
import { useOpen } from '../services/homeLine';
import { keepDates, readKept } from '../services/picked';
import { dealAsk, putRound, readRound, roundIcs, roundRows, type Round } from '../services/yearRound';
import { NO_SAVE } from '../services/platform';
import { CalendarButton } from './AddToCalendar';
import { DateBox } from './DateBox';
import { land } from './stay';
import { copyWords } from './dianji/toolShare';
import { tidy, tidyUser, withGo, toldAs } from './tidy';

const NAMES: [Round, string][] = [['home', '家里用'], ['shop', '开店开厂']];
export function YearRound() {
  const today = nowClock().day;
  useOpen(today); // 定了放假收工、年后开工，跟着换
  useFamily();
  const [kind, setKind] = useState(readRound), [due, setDue] = useState(''), [err, setErr] = useState(''), [, setPut] = useState(0); // 放好了，按钮上的字跟着换
  const pick = (k: Round) => { putRound(k); setKind(k); };
  const rows = kind ? roundRows(kind, today) : [], yr = yearsIn(rows.flatMap((r) => r.date ?? []), today);
  // 和签完约记的「合同到期」存在一处：哪边记了都只问一回、日历里只有一条（34j-4）
  const deal = kind === 'shop' ? dealAsk(today) : undefined;
  const saveDeal = () => { if (deal && keepDates('next', [...(readKept().next ?? []), { name: deal.name, date: due, hash: `#/today?d=${due}` }])) { setDue(''); setErr(''); } else setErr(NO_SAVE); };
  const [all, setAll] = useState(() => /[?&]to=year/.test(location.hash));
  const box = useRef<HTMLElement>(null), [msg, setMsg] = useState('');
  useEffect(() => { if (/[?&]to=year/.test(location.hash)) land(() => box.current?.scrollIntoView?.({ block: 'start' })); }, []);
  const send = async () => {
    const text = `${kind === 'shop' ? '店里厂里' : '家里'}一年到头要提前备的：\n${rows.map((r) => `${r.date ? `${mdOf(r.date)}（${weekOf(r.date)}）${r.name}` : `${r.name}（日子还没定）`}：${r.prep}。`).join('\n')}\n${shareBase()}#/wode?to=year`, said = copyWords(text); // 微信不收光是字的分享，先复制好
    void navigator.share?.({ text: follow(text) }).catch(() => {});
    setMsg(await said);
  };
  return (
    <section ref={box} className="remind-card" aria-label="提前要备的">
      <h2>提前要备的</h2>{/* 原叫「一年到头」，和「我们家的一年」分不清（盲审六 x23f-16） */}
      <p className="remind-note">{tidy(kind ? '一年就这几件要提前备。加到日历，到时候自己响，平常不用记着来看。' : '清明、端午、中秋这些，提前几天说一声该备什么。家里用，还是开店开厂用？')}</p>
      <div className="home-acts" role="group" aria-label="给谁用">{NAMES.map(([k, t]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => pick(k)}>{t}</button>)}</div>
      {kind && <>
        <ul className="home-rows">{rows.slice(0, all ? undefined : 3).map((r) => (
          <li key={r.key}><a href={r.hash}><b>{tidyUser(r.name)}</b><small>{r.date ? tidyUser(`${yr(r.date)}${mdOf(r.date)}（${weekOf(r.date)}），${((n) => (n > r.ahead ? `提前 ${r.ahead} 天说一声` : n > 1 ? `还有 ${n} 天，现在就备` : '前一晚说一声'))(gap(r.date, today))}`) : <>还没定，<span className="mine-go"><u>去挑</u><span className="go" aria-hidden="true"> ›</span></span></>}</small><small>{tidyUser(r.prep)}</small></a></li>
        ))}</ul>
        {rows.length > 3 && <div className="home-acts"><button type="button" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '收起' : `看全部 ${rows.length} 件`}</button></div>}
        {deal && <div className="home-form"><label><span>{tidyUser(deal.ask)}</span><DateBox type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} /></label>
          {due >= today && <div className="home-acts"><button type="button" onClick={saveDeal}>记下，提前 30 天说一声</button></div>}{err && <p role="alert">{tidy(err)}</p>}</div>}
        <CalendarButton key={kind} label={rows.every((r) => r.put) ? '已加到日历，再加一次' : '这一年的都加到日历'} name={kind === 'shop' ? '店里厂里一年到头' : '一年到头'} done={() => setPut((n) => n + 1)} days={() => { if (due >= today) saveDeal(); /* 填了没点「记下」的，一起记上（34i-2） */ return roundIcs(kind); }} />
        <p><button type="button" className="dj-inline" onClick={() => void send()}>{withGo(kind === 'shop' ? '发给一起管店、管厂的人' : '发给家人')}</button></p>
        {msg && <p role={toldAs(msg)}>{tidy(msg)}</p>}
      </>}
    </section>
  );
}
