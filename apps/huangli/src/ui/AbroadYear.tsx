/** 在国外过年，一周做一件（N34、r08、r32、N36）：过年安排页最上头。这周这件放大，下面是整张；做好的划掉收着，能撤回。国内一个人过、不回家的也有一张。 */
import { useRef, useState, type ReactNode } from 'react';
import { abroadText, eveCall, spanSay, type AbroadItem } from '../domain/abroadYear';
import { shareBase } from '../domain/calendarShare';
import { gap, mdOf, weekOf } from '../domain/familyDays';
import { follow } from '../domain/lang';
import { abroadPut, type Abroad } from '../services/abroad';
import { loadSoon } from '../services/homeLine';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { CallCal } from './CallCal';
import { copyWords } from './dianji/toolShare';
import { RemindMe } from './NextThing';
import { tidy, tidyWords, withGo, toldAs } from './tidy';
import './next.css';
import './abroad.css';

export const HEAD = (solo: boolean) => (solo ? '一个人过年' : '在国外过年');
/** 一行点开，和家里的日子那几行一个样。 */
export function Fold({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <ul className="home-rows"><li><button type="button" className="home-open" aria-expanded={open} onClick={() => setOpen(!open)}><span>{tidy(label)}</span><span className="home-turn" aria-hidden="true">›</span></button>{open && children}</li></ul>;
}

export function AbroadYear({ x, today, redo }: { x: Abroad; today: string; /** 记了一笔，页面重读一遍 */ redo: () => void }) {
  const { y, at, solo } = x, items = y.items, [msg, setMsg] = useState(''), [open, setOpen] = useState(''), [last, setLast] = useState<AbroadItem>();
  const box = useRef<HTMLElement>(null), tapped = useRef(0);
  const put = (k: string, v?: string) => { const ok = abroadPut(y.year, k, v); setMsg(ok ? '' : NO_SAVE); if (ok) { redo(); void loadSoon(today).catch(() => {}); /* 首页那行先算好 */ } return ok; };
  const done = (i: AbroadItem, v = today) => {
    if (Date.now() - tapped.current < 600) return; // 连点两下，不把换上来的下一件也点掉
    tapped.current = Date.now();
    if (put(i.key, v)) { setLast(i); setOpen(''); setTimeout(() => box.current?.querySelector<HTMLElement>('[data-undo]')?.focus({ preventScroll: true })); }
  };
  const undo = (i: AbroadItem) => { if (put(i.key)) setLast(undefined); };
  const past = today >= y.eve, live = items.filter((_, n) => !past || n >= at); // 过了除夕，前面没做的不再列
  const far = gap(items[0].on, today) > 14; // 离第一件还早（春天、夏天点进来）：只列单子，不催
  const now = items[at], big = far ? undefined : items.slice(at).find((i) => !x.done(i.key)), early = !!big && big !== now;
  const todo = live.filter((i) => i !== big && !x.done(i.key)), before = todo.filter((i) => items.indexOf(i) < at), after = todo.filter((i) => items.indexOf(i) >= at), did = items.filter((i) => x.done(i.key));
  const call = eveCall(y.eve), rang = x.done('日历');
  const send = async () => {
    const text = `${abroadText({ ...y, items: items.filter((i, n) => n >= at && !x.done(i.key)) }, `${solo ? '不回家过年' /* 发给一起过年的人，不叫「一个人过年」（盲审五 w58f-14） */ : HEAD(false)}，一周做一件`)}\n${shareBase()}#/guonian`, said = copyWords(text); // 微信不收光是字的分享，先复制好
    void navigator.share?.({ text: follow(text) }).catch(() => {});
    setMsg(await said);
  };
  const go = (i: AbroadItem) => i.go && <a href={i.go[0]}>{withGo(i.go[1])}</a>;
  const no = (i: AbroadItem) => <button type="button" onClick={() => done(i, 'x')}>这件不用</button>; // 爸妈不在了的、不买年货的，原来只能点「做好了」（盲审七 y52m-11）
  const rows = (xs: AbroadItem[]) => (
    <ul className="home-rows">{xs.map((i) => (
      <li key={i.key}>
        <button type="button" className="home-open" aria-expanded={open === i.key} onClick={() => setOpen(open === i.key ? '' : i.key)}>
          <span className="guonian-day"><span>{tidy(i.title)}</span><time dateTime={i.day ?? i.on}>{mdOf(i.day ?? i.on)}</time></span><span className="home-turn" aria-hidden="true">›</span>
        </button>
        {open === i.key && <div className="home-more"><p>{tidy(i.how)}</p><div className="home-acts">{go(i)}<button type="button" onClick={() => done(i)}>做好了</button>{no(i)}</div></div>}
      </li>
    ))}</ul>
  );
  return (
    <section ref={box} className="home-days is-card abroad">
      <h2>{tidy(`${HEAD(solo)}，${early || !big || now.on > today ? '一周' : spanSay(y, at, today)}做一件`)}</h2>
      {early && <p role="status" className="abroad-did"><span>{tidy(`${x.skip((last ?? now).key) ? '这件不用了' : last && last !== now ? '记下了' : `${spanSay(y, at, today)}的做好了`}：${(last ?? now).title}。`)}</span>{!(last ?? now).auto && <button type="button" data-undo="" className="dj-inline" onClick={() => undo(last ?? now)}>撤回</button>}</p>}
      {big ? <div key={big.key} className="abroad-now">
        {(early || now.on > today) && <p><small>{tidy(`${early ? '下一件，' : ''}${spanSay(y, items.indexOf(big), today)}`)}</small></p>}
        <h3>{tidyWords(big.title)}</h3>
        <p>{tidy(big.how)}</p>
        {go(big)}
        <div className="home-acts"><button type="button" className={early ? undefined : 'is-main'} onClick={() => done(big)}>{early ? '提前做好了' : '做好了'}</button>{no(big)}</div>
      </div> : far ? <p>{tidy(`${mdOf(items[0].on)}（${weekOf(items[0].on)}）起，一周做一件，到时候「今日」页最上面会写。`)}</p> : <div className="abroad-now">
        <h3>{tidy('都做好了，好好过年')}</h3>
        <p>{tidy(today < y.eve ? '除夕那天再来，几点和家里视频写在这儿。' : '明年快过年的时候，这张单子从头再来。')}</p>
      </div>}
      {!solo && today < call.on && <div className="abroad-eve">
        <p><b>{tidy('除夕给家里打电话')}</b><span>{tidy(`${mdOf(call.on)}（${weekOf(call.on)}）${call.clock}`)}</span></p>
        {hasNativeBridge() ? <RemindMe kind="call" day={call.on} />
          : <CallCal x={call} had={rang} done={() => void abroadPut(y.year, '日历', today)} />}
      </div>}
      {before.length > 0 && <><h4 aria-level={3}>{tidy('前面的，来得及就补上')}</h4>{rows(before)}</>}
      {after.length > 0 && <><h4 aria-level={3}>{tidy(far ? '整张单子' : items[at + 1]?.on >= y.items.find((i) => i.key === '小年')!.on ? '往后几件' : '往后每周一件')}</h4>{rows(after)}</>}
      {did.length > 0 && <Fold label={`${did.some((i) => x.skip(i.key)) ? '做好的、不用的' : '做好的'} ${did.length} 件`}><ul className="home-rows abroad-done">{did.map((i) => <li key={i.key}><s>{tidy(i.title)}</s>{x.skip(i.key) && <small>不用</small>}{!i.auto && <button type="button" onClick={() => undo(i)} aria-label={`撤回：${i.title}`}>撤回</button>}</li>)}</ul></Fold>}
      <div className="home-acts"><button type="button" onClick={() => void send()}>{solo ? '发给家人' : '发给一起过年的人'}</button></div>
      {msg && <p role={toldAs(msg)}>{tidy(msg)}</p>}
      <p className="abroad-off"><button type="button" className="dj-inline" onClick={() => put('off', 'x')}>{solo ? '今年回家过，不用这张' : '今年回去过，不用这张'}</button></p>
    </section>
  );
}
