/**
 * 从提醒点进「我的」的两样：手术后该约复查了，约了哪天（10g-B）；搬完家那几样一样样勾（16g-A）。没从提醒进来的，没记、没勾完的也一直在。
 */
import { useState } from 'react';
import { chainOf } from '../domain/after';
import { plus } from '../domain/familyDays';
import { answerOf, fixDay, FU_LATER, fuAsk, putAsk, setTicked, ticked } from '../services/homeLine';
import { useJia } from '../services/jia';
import { comingDates, daysTo, keepDates, readKept, type Coming } from '../services/picked';
import { hasNativeBridge } from '../services/platform';
import { dateLabel } from '../domain/calendarShare';
import { CalendarButton } from './AddToCalendar';
import { DateBox } from './DateBox';
import { RemindMe } from './NextThing';
import { tidy, tidyUser, Zw } from './tidy';

const MOVED = ['水、电、燃气过户', '宽带移过来', '物业登记车位、门禁，收房单子对一遍', '身份证、银行卡、快递的地址改掉'];
const day = (d: string) => dateLabel(d).replace(/^\d{4}年/, '');

/** top：从提醒点进来的那一样，放最上面；别的一样留在「定好的日子」下面。 */
export function FromNote({ today, top = false }: { today: string; top?: boolean }) {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? ''), fu = q.get('fu') ?? '', ban = q.get('ban') ?? '';
  const [op] = useState(() => (top === !!fu ? fuAsk(today, fu) : undefined));
  // 搬家两个月内、还没勾完的
  const [home] = useState(() => (top !== !!ban ? undefined : comingDates('').filter((x) => chainOf(x.name) === 'move' && x.date < today && answerOf(x) !== 'moved' && (ban ? x.date === ban : daysTo(today, x.date) <= 60 && MOVED.some((t) => !ticked(x).includes(t)))).pop()));
  return <>{op && <Fu x={op} today={today} />}{home && <Moved x={home} today={today} />}</>;
}

function Fu({ x, today }: { x: Coming; today: string }) {
  const [jia] = useJia();
  const [d, setD] = useState(''), [err, setErr] = useState(''), [set, setSet] = useState<{ name: string; date: string }>(), [no, setNo] = useState(false);
  if (no) return <section className="remind-card"><p role="status">{tidy('好，不问了。')}</p></section>;
  if (set) return (
    <section className="remind-card">
      <p role="status">{tidy(`记下了，${set.name === FU_LATER ? `${day(set.date)}再说一声` : `复查 ${day(set.date)}，首页会倒数`}。`)}</p>
      {hasNativeBridge() ? <RemindMe kind="picked" how="到时说一声" /> : <CalendarButton label="放进手机日历，到时提醒" name={set.name} days={() => import('../services/pickedIcs').then((m) => m.pickedIcs([{ ...set, hash: `#/wode?fu=${x.date}`, ...(set.name === FU_LATER ? {} : { event: 'qiuyi' as const }) }], jia))} />}
    </section>
  );
  const save = (ok: boolean, v: { name: string; date: string }) => (ok ? setSet(v) : setErr('没能存下来，请检查浏览器是否开了无痕模式。'));
  const later = { name: FU_LATER, date: plus(today, 3) };
  return (
    <section className="remind-card next-thing" aria-label="该约复查了">
      <h2>{tidyUser(`${x.name}过去 ${daysTo(today, x.date)} 天了，`)}<Zw /><span className="alm-nw">该约复查了</span></h2>
      <div className="next-ask home-form">
        <label><span>{tidy('约了哪天？记一下')}</span><DateBox type="date" min={today} value={d} onChange={(e) => setD(e.target.value)} /></label>
        {err && <p role="alert">{tidy(err)}</p>}
        <div className="home-acts"><button type="button" disabled={!d || d < today} onClick={() => save(fixDay('qiuyi', d, '复查'), { name: '复查', date: d })}>记下</button><button type="button" onClick={() => save(keepDates('next', [...(readKept().next ?? []).filter((k) => k.name !== FU_LATER), { ...later, hash: `#/wode?fu=${x.date}` }]), later)}>过三天再说</button><button type="button" className="is-quiet" onClick={() => { putAsk(`复查|${x.date}`, 'x'); setNo(true); }}>不用复查</button></div>
      </div>
      <small>{tidy('单子和病历放一起。哪里不舒服别等，先问医生。')}</small>
    </section>
  );
}

function Moved({ x, today }: { x: Coming; today: string }) {
  const [done, setDone] = useState(() => ticked(x));
  const flip = (t: string) => { const next = done.includes(t) ? done.filter((v) => v !== t) : [...done, t]; setDone(next); setTicked(x, next); };
  return (
    <section className="remind-card" aria-label="搬完家要办的">
      <h2>{tidyUser(`${x.name} ${daysTo(today, x.date)} 天了，`)}<Zw /><span className="alm-nw">这几样办了没有</span></h2>
      <div className="next-prep"><div>{MOVED.map((t) => <label key={t}><input type="checkbox" checked={done.includes(t)} onChange={() => flip(t)} /><span>{tidy(t)}</span></label>)}</div></div>
      {MOVED.every((t) => done.includes(t)) && <p role="status">{tidy('都办好了。')}</p>}
    </section>
  );
}
