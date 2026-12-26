/** 手头那件办完、定好以后，把下一件摆出来（D-0045）：下一趟、除夕打电话、在一起的日子。NextThing、TaLine 里用。 */
import { useEffect, useState } from 'react';
import { nowClock, type EventId } from '../domain/almanacShared';
import { eveCall } from '../domain/abroadYear';
import { eveHome } from '../domain/callHome';
import { TEMPLE } from '../domain/after';
import { clockOf, inHours } from '../domain/drive';
import { shown } from '../domain/errand';
import { atHome } from '../domain/duo';
import { dayOf, gap, mdOf, plus, weekOf } from '../domain/familyDays';
import { guonian } from '../domain/guonian';
import { isEve } from '../domain/nearBest';
import { isSecretWord } from '../domain/secret';
import { goAt, putDrive, readDrive, trips } from '../services/drive';
import { addFamily, mournYear, readFamily } from '../services/family';
import { nextAgain } from '../services/goodDays';
import { answerOf, fixDay, openDates, putAsk, readAsk, sawTwice, twice } from '../services/homeLine';
import { isMate } from '../services/meet';
import { answerGo, backDays, lastTrip, nextTrips } from '../services/nextTrip';
import { memoIcs } from '../services/nextAsk';
import { comingDates, keepDates, readKept } from '../services/picked';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { readRemind, turnOn } from '../services/remind';
import { NoNotify } from './NoNotify';
import { RemindMe } from './NextThing';
import { putTa, readTa } from '../services/ta';
import { CalendarButton } from './AddToCalendar';
import { CallCal, callSet } from './CallCal';
import { KeepNote } from './KeepLine';
import { DateBox } from './DateBox';
import { useRemote, useRounds } from './common';
import { tidy, tidyUser, withGo } from './tidy';
import './next.css';

const when = (d: string) => `${dayOf(d, nowClock().day)}（${weekOf(d)}）`;
/** 一回接一回的（去庙里、钓鱼、收账）：下回哪天合适，点一下就定（N23 要什么、r39h-1、p04h-3）；锁屏、首页照旧不写求子。lead：还没点「去过了」，先道一声辛苦。 */
export function TempleNext({ event, name, date, today, lead = false }: { event: EventId; name: string; date: string; today: string; lead?: boolean }) {
  const [said, setSaid] = useState(''), next = openDates(today).find((x) => x.event === event && x.date > date);
  const r = useRemote(next ? null : `again:${event}|${date}`, () => nextAgain(event, date)).data, hid = isSecretWord(name, event), it = hid || TEMPLE.has(event) ? '下回' : `下回${shown(name)}`;
  if (said) return <p role="status">{tidy(said)}</p>;
  if (next || !r) return lead ? <p>{tidy(`辛苦了，早点歇着。${next ? `下回${when(next.date)}，已经记着了。` : ''}`)}</p> : null;
  return (
    <div className="next-ask" role="group" aria-label="下回哪天合适">
      <p>{tidyUser(`${lead ? '辛苦了。' : ''}${it === '下回' ? '下回合适' : it}：${r.say}${r.dark ? `，${r.dark}` : ''}。${r.alt ? `白天能去的，${r.alt.say}。` : ''}${r.skip ? `${r.skip}。` : ''}`)}</p>
      <div className="home-acts">{[r.date, ...(r.alt ? [r.alt.date] : [])].map((d) => <button key={d} type="button" onClick={() => setSaid(fixDay(event, d, name) ? `记好了，${when(d)}。${hid ? '到时候只说「你记下的事」，不写是什么。' : '首页会倒数。'}` : NO_SAVE)}>{`就定 ${mdOf(d)}`}</button>)}</div>
    </div>
  );
}
/** 前一晚提醒说了「明天钓鱼（7–9 点）也合适」，点进来头一句底下接着说，当场能定（39j-1）；理发首句自己说，不在这儿。 */
export function RoundDay({ date, today, className }: { date: string; today: string; className?: string }) {
  const xs = useRounds(today, true)?.filter((x) => x.date === date && !x.hid && x.event !== 'titou') ?? [], [said, setSaid] = useState('');
  if (said) return <p className={className} role="status">{tidy(said)}</p>;
  if (!xs.length) return null;
  const x = xs[0], h = /\d+–(\d+) 点/.exec(x.say), day = date === today ? '今天' : date === plus(today, 1) ? '明天' : '这天';
  return <p className={className}>{tidyUser(`${day}${x.name}${h && !(date === today && Number(h[1]) <= nowClock().h) ? `（${h[0]}）` : ''}也合适。`)}<button type="button" className="dj-inline" onClick={() => setSaid(fixDay(x.event, date, x.own) ? `${x.name}定好了。` : NO_SAVE)}>{`就定${day}`}</button></p>;
}
/** 出过门的：下一趟哪天。头一趟的先收成一行，不是人人都常跑（r08 一年两趟）。 */
export function TripNext({ date, today }: { date: string; today: string }) {
  const [open, setOpen] = useState(() => trips().length > 1), [said, setSaid] = useState('');
  const last = lastTrip(date), r = useRemote(open ? `trip:${today}|${last.stay ?? ''}` : null, () => nextTrips(today, last.stay));
  if (readDrive().on) return null; // 常跑车的有自己的一套
  if (said) return <p role="status">{tidy(said)}</p>;
  if (!open) return <button type="button" className="next-link" onClick={() => setOpen(true)}>{withGo('还要出门？看下一趟哪天好走')}</button>;
  if (!r.data) return <p role="status">{tidy(r.error ? '网络断了，连上再看下一趟哪天好走。' : '正在看下一趟哪天好走…')}</p>;
  /** 照上回那个钟点走，那天行不行（N18-R） */
  const same = (h: string) => !!last.at && inHours(last.at, h);
  const fix = (d: string, h: string, back?: string) => {
    if (!fixDay('chuxing', d, comingDates('').find((x) => x.event === 'chuxing' && x.date === date && x.name !== '返程')?.name /* 沿用上回的叫法（r25f-6） */)) return setSaid(NO_SAVE);
    if (last.at && same(h)) putDrive({ go: { ...readDrive().go, [d]: last.at } });
    if (back) fixDay('chuxing', back, '返程');
    setSaid(`定好了，下一趟 ${when(d)}${last.at && same(h) && goAt(d) ? `，${clockOf(last.at)}走` : ''}${back ? `，${when(back)}回` : ''}。首页会倒数。`);
  };
  return (
    <div className="next-ask" role="group" aria-label="下一趟哪天走">
      <p>{tidy(r.data.length ? `下一趟哪天走？${r.data.map((x) => `${when(x.date)}${isEve(x.date) ? '，除夕，' : ''}${/吉/.test(x.tier) ? '合适' : '也走得'}${!x.h || r.data!.every((v) => same(v.h)) ? '' : same(x.h) ? `，照上回 ${clockOf(last.at!)}走` : `，${x.h}`}`).join('；')}${last.at && r.data.every((x) => same(x.h)) ? `，照上回 ${clockOf(last.at)}走` : ''}。` : '往后两个月，没有特别适合出远门的，定了的照常走。')}</p>
      {r.data.length > 0 && <div className="home-acts">{r.data.map((x) => <button key={x.date} type="button" onClick={() => fix(x.date, x.h, x.back)}>{tidy(`就定 ${mdOf(x.date)}${x.back ? `，${mdOf(x.back)}回` : ''}`)}</button>)}</div>}
      <p><a href={`#/pick?e=chuxing&m=${(r.data[0]?.date ?? today).slice(0, 7)}`}>看别的日子<span className="go" aria-hidden="true"> ›</span></a></p>
      {readRemind().daily && !readDrive().far && readAsk().far !== 'x' /* 说过不用、自己关掉的不再问（r03g-3） */ && <p><button type="button" className="dj-inline" onClick={() => setSaid(putDrive({ far: true }) ? '好，每天那句先说跑长途避开几点。' : NO_SAVE)}>每天那句也说跑长途避开几点</button></p>}
    </div>
  );
}

/** 定了哪天走、哪天开工的：回程挑中间哪天，不用一天天点（N02g-5）。选日子「出远门」、定好那天的卡上都用它。 */
export function BackBy({ today, none = '' }: { today: string; /** 没定哪天得回来的，写这一句 */ none?: string }) {
  const [said, setSaid] = useState(''), [n, again] = useState(0), xs = comingDates(today);
  const { data: r, loading } = useRemote(`back:${today}|${n}|${xs.map((x) => `${x.name}${x.date}`).join()}`, () => backDays(today));
  if (said) return <div className="next-thing"><p role="status">{tidy(said)}</p></div>;
  if (!r || readDrive().on) return none && !loading ? <p role="status">{tidy(none)}</p> : null;
  const ans = (there: boolean) => { answerGo(r.go, r.on, there); again(n + 1); };
  if (r.ask) return <div className="next-thing"><div className="next-ask" role="group" aria-label="回程哪天"><p>{tidyUser(`${mdOf(r.on)}${r.by}，这趟是去办这件事的吗？`)}</p><div className="home-acts"><button type="button" onClick={() => ans(true)}>是，办完再回</button><button type="button" onClick={() => ans(false)}>不是，得赶回来</button></div></div></div>;
  return (
    <div className="next-thing"><div className="next-ask" role="group" aria-label="回程哪天">
      <p>{tidyUser(r.there ? `${mdOf(r.on)}${r.by}，办完再回：${r.days.map((x) => `${when(x.date)}${/吉/.test(x.tier) ? '合适' : x.tier === '平' ? '也走得' : '轻一些'}`).join('，')}${r.days.length ? '；' : ''}有票的照常回。` : `${mdOf(r.on)}${r.by}，${r.days.length && r.days[0].tier !== '凶' ? `赶在前头回来：${r.days.map((x) => `${when(x.date)}${/吉/.test(x.tier) ? '合适' : '也走得'}`).join('，')}。` : `前头这几天都不算好${r.days.length ? `，${r.days.map((x) => when(x.date)).join('、')}轻一些` : ''}；票买好了的照常回。`}`)}</p>
      {r.days.length > 0 && <div className="home-acts">{r.days.map((x) => <button key={x.date} type="button" onClick={() => setSaid(fixDay('chuxing', x.date, '返程') ? `记好了，${when(x.date)}回。首页会倒数。` : NO_SAVE)}>{`就定 ${mdOf(x.date)}回`}</button>)}</div>}
    </div></div>
  );
}

/** 宝宝的事办完，问一回后面要不要提醒（r23e-1：打针、百日的提醒早就有，不去「我的」翻就不知道）。 */
export const babyOn = () => hasNativeBridge() && !readRemind().birth && readAsk().baby !== 'x';
export function BabyAsk() {
  const [off, setOff] = useState(() => !babyOn()), [set, setSet] = useState(false), [no, setNo] = useState(false);
  if (no) return <p role="alert"><NoNotify /></p>; // 点了不允许的：原来什么也不说，按钮像坏了（2026-12-24 走查）
  if (set) return <p role="status">{tidy('好，到时说一声。')}</p>;
  return off ? null : (
    <div className="next-ask" role="group" aria-label="宝宝的日子">
      <p>{tidy('往后每满一个月翻一下接种本，还有百日、周岁，要不要到时说一声？')}</p>
      <div className="home-acts"><button type="button" onClick={() => void turnOn({ birth: true }).then((ok) => (ok ? setSet : setNo)(true))}>到时说一声</button><button type="button" className="is-quiet" onClick={() => { putAsk('baby', 'x'); setOff(true); }}>不用了</button></div>
    </div>
  );
}

const NIAN = 60;
const nianId = (today: string) => `nian|${guonian(today).spring.slice(0, 4)}`;
/** 离过年两个月以内、还没说过不用的。 */
export const nianOn = (today: string) => { const g = guonian(today); return today < g.eve && gap(g.eve, today) <= NIAN && readAsk()[nianId(today)] !== 'x'; };
/** 人在国外、和国内差着钟点的，过年头一件是打电话回家（r02）。 */
export const awayNian = (today: string) => !!eveHome(guonian(today).eve);
export function NianNext({ today }: { today: string }) {
  const g = guonian(today, readRemind().zao), [off, setOff] = useState(() => !nianOn(today)), [set, setSet] = useState(false), [no, setNo] = useState(false);
  const eve = eveHome(g.eve), call = eve ? { ...eveCall(g.eve), ...(mournYear(g.eve) ? { ask: '问问家里几个人一起过。' } : {}) } : undefined, done = () => putAsk(nianId(today), 'x');
  const [was] = useState(() => !!call && callSet(call));
  if (off) return null;
  if (was) return <p>{tidy(`除夕是 ${when(g.eve)}。${eve}，到时会提醒你。`)}</p>; // 几点打还写着（32h-3），设过了就不再问
  const small = g.rows.find((x) => x.key.startsWith('xiaonian') && x.date > today);
  return (
    <div className="next-ask" role="group" aria-label="过年">
      <p>{tidy(eve ? `除夕是 ${when(g.eve)}。${eve}。给家里打个电话？` : `除夕还有 ${gap(g.eve, today)} 天，${when(g.eve)}${small ? `；小年 ${when(small.date)}` : ''}。`)}</p>
      {call && (hasNativeBridge() ? <RemindMe kind="call" day={call.on} /> : <CallCal x={call} done={done} />)}
      {!eve && hasNativeBridge() && !readRemind().fest && !set && !no && <div className="home-acts"><button type="button" onClick={() => void turnOn({ fest: true }).then((ok) => (ok ? setSet : setNo)(true))}>过节前说一声</button></div>}
      {no && <p role="alert"><NoNotify /></p>}
      {set && <p role="status">{tidy('好，到时说一声。')}</p>}
      <p><a href="#/guonian" onClick={done}>{withGo(gap(g.eve, today) < 40 /* 和过年安排同一个条件：没到日子那一段还没有（p13-L2） */ ? '哪天做什么、年前哪天宜理发' : '过年哪天做什么')}</a></p>
      <button type="button" className="is-quiet" onClick={() => { done(); setOff(true); }}>不用了</button>
    </div>
  );
}

const HUND = '在一起满 100 天';
/** 满 100 天那天也记上，哪儿记的「在一起」都一样（N17g-1）；过了的给空。 */
export function keepHund(from: string, today: string): string {
  const d = plus(from, 99);
  if (d <= today) return '';
  dropHund([{ name: HUND, date: d, hash: `#/today?d=${d}` }]);
  return d;
}
/** 「在一起」去掉了，满 100 天那天也不提了。 */
export const dropHund = (more: { name: string; date: string; hash: string }[] = []) => keepDates('next', [...(readKept().next ?? []).filter((x) => x.name !== HUND), ...more]);
const TOGETHER = 'together';
/** 和 TA 在一起的日子（r04）：满百天、每年那天提前说。记过、说不用的不再问。 */
/** once：首页上问头一天，没理的隔三天再问一回就收（r01d-3：还没在一起，回回问；05h-2：错过一眼就没了）；约会办完那张卡照问。 */
const KIN = /[爸妈爹娘爷奶姥舅姨姑叔伯婶嫂哥弟姐妹]|外公|外婆|公公|婆婆|儿子|女儿|闺蜜|朋友|同事|同学|老板|领导|老师/;
/** since：表白成了那天，不问「是不是对象」，日子替他填好 */
export function Together({ name, today = nowClock().day, once, pick, since}: { name: string; today?: string; once?: boolean; /** 「换人」里那一颗「在一起了」：点了才出来（r14h） */ pick?: boolean; since?: string}) {
  // 定了哪天表白的：还没到、没说成了，先不问（05i-2）；成了的，日子替他填好（05i-3）
  const [love] = useState(() => comingDates('').filter((x) => /表白|告白/.test(x.name) && gap(today, x.date) <= 60).at(-1)), yes = !!love && answerOf(love) === 'ok';
  const [st, setSt] = useState<'ask' | 'form' | 'off'>(() => (love && !yes ? 'off' : readAsk()[TOGETHER] === 'x' || (once && !twice(TOGETHER, today)) || (KIN.test(name) && !isMate(name)) || readFamily().some((x) => /在一起/.test(x.name) || x.kind === 'cert' || x.kind === 'wed') ? 'off' : 'ask'));
  // 老公、老婆问结婚是哪天（N23f-4）
  const home = atHome(name);
  // 叫得出是对象的直接问哪天在一起；光一个名字的先问是不是，同事、朋友不尴尬（N09f-4、N17f-5）
  const [sure, setSure] = useState(() => home || !!since || yes || isMate(name));
  const [d, setD] = useState(since ?? (yes ? love.date : '')), [said, setSaid] = useState(''), hund = d && !home ? plus(d, 99) : '';
  useEffect(() => { const t = readTa(); if (since && t?.name === name && !t.mate) putTa({ ...t, mate: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 点了「成了」就是对象，过两天再问时不问「是你对象吗」（05h-2）
  useEffect(() => { if (st === 'ask') sawTwice(TOGETHER, today); }, [st]); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (said) return <div className="next-ask"><p role="status">{tidyUser(said)}</p>{!hasNativeBridge() && hund > today && <CalendarButton label="满 100 天放进手机日历" name={HUND} days={() => [memoIcs({ name: HUND, date: hund })]} />}{!hasNativeBridge() && <KeepNote />}</div>;
  if (pick && (st === 'off' ? !home && !readFamily().some((x) => /在一起/.test(x.name) || x.kind === 'cert' || x.kind === 'wed') : !sure)) return <p><button type="button" className="dj-inline" onClick={() => { setSure(true); setSt('form'); }}>{withGo('在一起了')}</button></p>;
  if (st === 'off') return null;
  const save = () => {
    if (!addFamily([{ ...(home ? { kind: 'wed' as const, name: '' } : { kind: 'other' as const, name: '在一起' }), m: Number(d.slice(5, 7)), d: Number(d.slice(8)), from: d }])) return setSaid(NO_SAVE);
    if (hund) keepHund(d, today);
    setSaid(`记下了。${hund > today ? `满 100 天是 ${when(hund)}，` : ''}每年这天快到了也说一声。`);
  };
  if (!sure) return (
    <div className="next-ask" role="group" aria-label={`${name}是你什么人`}>
      <p>{tidyUser(`${name}是你对象吗？`)}</p>
      <div className="home-acts"><button type="button" onClick={() => { const t = readTa(); if (t?.name === name) putTa({ ...t, mate: true }); /* 记住，没填日子的下回不再问是不是（N17g-11） */ setSure(true); setSt('form'); }}>是</button><button type="button" onClick={() => { putAsk(TOGETHER, 'x'); setSt('off'); }}>不是</button></div>
    </div>
  );
  return (
    <div className="next-quick">
      <button type="button" className="next-link" aria-expanded={st === 'form'} onClick={() => setSt(st === 'form' ? 'ask' : 'form')}>{tidyUser(home ? `和${name}哪天结的婚？记一下，周年提前告诉你` : `和${name}哪天在一起的？记一下，${/新郎|新娘|未婚/.test(name) ? '' : '满 100 天、'}周年提前告诉你`)}<span className="go" aria-hidden="true"> ›</span></button>
      {st === 'form' && <div className="home-form"><label><span>{home ? '哪天结的婚' : '哪天在一起的'}</span><DateBox type="date" max={today} value={d} onChange={(e) => setD(e.target.value)} /></label>
        <div className="home-acts"><button type="button" className="is-main" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > today} onClick={save}>记下</button></div></div>}
      <button type="button" className="is-quiet" onClick={() => { putAsk(TOGETHER, 'x'); setSt('off'); }}>不用了</button>
    </div>
  );
}
