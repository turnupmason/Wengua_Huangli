/**
 * 从手机日历「周五约学长看电影」点回来，网页里存的都被 Safari 清掉了（p05h）：先把日历里写着的说出来，点一下就能发给 TA；想接着每周看的，一张小表填完（05h-6）。
 * 光打开不往手机里写东西；点了发给 TA、点了记下，才把在一起那天写回来（05h-7：点过一下，Safari 那七天重新算起）。
 */
import { useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import type { CalBack } from '../domain/calLink';
import { askOut, doOf } from '../domain/duo';
import { gap, mdOf, plus, weekOf } from '../domain/familyDays';
import { NoteHelp } from './CrisisHelp';
import { weekday } from '../domain/forMe';
import { dayGood } from '../domain/goodHours';
import { sendWords } from '../domain/shareDelivery';
import { digest } from '../services/digest';
import { addFamily, readFamily } from '../services/family';
import { moreBack } from '../services/homeLine';
import { meBirth, useJia } from '../services/jia';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { stays } from '../services/stays';
import { callElder, farElder } from '../services/meet';
import { putTa } from '../services/ta';
import { CallNote } from './CallNote';
import { useRemote } from './common';
import { DateBox } from './DateBox';
import { KeepNote } from './KeepLine';
import { keepHund } from './Nexts';
import { BirthInput } from './PickJiaCard';
import { tidy, tidyUser, withGo } from './tidy';
import './next.css';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** 在一起那天记回「家里的日子」，满 100 天那天跟着有；记过的不动。 */
function together(from: string, today: string): string {
  if (!from || from > today || readFamily().some((x) => /在一起/.test(x.name)) || !addFamily([{ kind: 'other', name: '在一起', m: Number(from.slice(5, 7)), d: Number(from.slice(8)), from }])) return '';
  keepHund(from, today);
  return '在一起那天也记回来了。';
}

export function CalTa({ c, today }: { c: CalBack; today: string }) {
  const name0 = [...c.n].slice(0, 8).join('');
  const [jia, save] = useJia(), [me] = useState(() => meBirth(jia));
  const nth = Number(/在一起第 (\d+) 天/.exec(c.s)?.[1] ?? 0), since = nth && c.d ? plus(c.d, 1 - nth) : '', far = c.d ? gap(c.d, today) : -1, hund = since ? gap(plus(since, 99), today) : 0;
  const day = far === 0 ? '今天' : far > 7 ? mdOf(c.d) : far > 0 ? weekday(c.d, today) : '';
  const what = c.t.replace(/^周[一二三四五六日]/, day), body = (far ? c.s : c.s.replace(/[^。]*今晚[^。]*。/g, '')).replace(/^那天是在一起第 \d+ 天。/, '');
  const fit = far >= 0 && !!name0 && /(合适|可以|正好)$/.test(c.t);
  const ds = useRemote(fit ? `digest:${today}` : null, () => digest()).data, hs = ds?.find((v) => v.d === c.d);
  const [told, setTold] = useState(''), [open, setOpen] = useState(false), [done, setDone] = useState(false), [err, setErr] = useState('');
  const [mine, setMine] = useState(''), [name, setName] = useState(name0), [birth, setBirth] = useState(''), [from, setFrom] = useState(since);
  const born = (d: string) => ISO.test(d) && d >= '1901-01-01' && d <= today;
  const send = () => {
    const words = askOut(c.d, far === 0 ? '今天' : far < 7 ? weekOf(c.d) /* TA 也许明天早上才看 */ : `${mdOf(c.d)}（${weekOf(c.d)}）`, hs ? dayGood(hs, far === 0 ? nowClock().h : undefined).good.map((v) => v.zhi) : [], name0, doOf(c.t));
    const back = together(since, today);
    void sendWords(words).then((m) => setTold(m + back));
  };
  const put = () => {
    if ((!me && !born(mine)) || !name.trim() || !born(birth)) return setErr(`${!me && !born(mine) ? '你的生日' : !name.trim() ? '怎么称呼 TA' : 'TA 的生日'}还没填好。`);
    moreBack();
    if (!putTa({ name: [...name.trim()].slice(0, 8).join(''), birth, ...(from ? { mate: true as const } : {}) })) return setErr(NO_SAVE);
    if (!me) save({ ...jia, single: jia.single ?? !(jia.kids?.length || jia.engaged), birth: mine });
    together(from, today);
    setDone(true);
  };
  return (
    <section className="home-days is-card" aria-label="日历里的那句">
      {c.t && (!c.d && farElder({ name: name0, birth: '' }) ? <><h2>{tidyUser(callElder(name0, today, '今天', false, nowClock().h).say)}</h2><CallNote /></> /* 每周打电话那条（08i-2）：没有哪一天，照今天说 */ : far < 0 ? <><h2>{tidyUser(c.t)}</h2><p>{tidy(`日历里这条说的是 ${mdOf(c.d)}（${weekOf(c.d)}），已经过了。`)}</p></>
        : since && since <= today ? <><h2>{tidy(`在一起第 ${gap(today, since) + 1} 天`)}</h2><p>{tidyUser(`${what}。${body}`)}</p>{hund > 0 && <p>{tidy(`满 100 天还有 ${hund} 天，${mdOf(plus(since, 99))}（${weekOf(plus(since, 99))}）。`)}</p>}</>
          : <><h2>{tidyUser(what)}</h2>{body && <p>{tidyUser(body)}</p>}</>)}
      {fit && <div className="home-acts"><button type="button" className="is-main" onClick={send}>{tidyUser(`发给${name0}`)}</button></div>}
      {told && <p role="status"><small>{tidyUser(told)}</small></p>}
      {done ? <p role="status">{tidyUser(`记下了。往后打开就看得到，哪天合适约${name.trim()}。`)}</p> : !open ? <>
        <p><small>{tidy(`${c.t ? '' : '日历里那句是按你们俩的生日算的，'}${hasNativeBridge() ? '这台手机上没存着你们俩的生日，可能清掉了。' : '这个网页里没存着你们俩的生日。加过主屏幕的，从图标打开，都在那边。'}`)}</small></p>
        <button type="button" className="next-link" onClick={() => setOpen(true)}>{withGo('补上生日，接着每周看')}</button>
      </> : (
        <form className="home-form" onSubmit={(e) => { e.preventDefault(); put(); }}>
          {!me && <BirthInput label="你的生日" value={mine || undefined} onChange={setMine} example="1998-03-15" />}
          <label><b>怎么称呼 TA</b><input value={name} maxLength={8} placeholder="如：对象、妈妈、小林" onChange={(e) => setName(e.target.value)} /></label><NoteHelp person text={name} />
          <BirthInput label="TA 的生日" value={birth || undefined} onChange={setBirth} example="1998-03-15" />
          {since && <label><b>哪天在一起的</b><DateBox type="date" max={today} value={from} onChange={(e) => setFrom(e.target.value)} /></label>}
          {err && <p role="alert">{tidy(err)}</p>}
          <div className="home-acts"><button type="submit" className="is-main">记下</button><button type="button" onClick={() => { setOpen(false); setErr(''); }}>取消</button></div>
          <p><small>{tidy(`${stays('home', '生日')}，这里不发给服务器。`)}</small></p>
        </form>
      )}
      {(told || done) && !hasNativeBridge() && <KeepNote />}
    </section>
  );
}
