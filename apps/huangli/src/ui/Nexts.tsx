/** 手头那件办完、定好以后，把下一件摆出来（D-0045）：下一趟、除夕打电话、在一起的日子。NextThing、TaLine 里用。 */
import { useEffect, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { aheadOf, eveHome } from '../domain/callHome';
import { clockOf, inHours } from '../domain/drive';
import { atHome } from '../domain/duo';
import { gap, mdOf, plus, weekOf } from '../domain/familyDays';
import { guonian } from '../domain/guonian';
import { isEve } from '../domain/nearBest';
import { shareBase } from '../domain/calendarShare';
import { goAt, putDrive, readDrive, trips } from '../services/drive';
import { addFamily, readFamily } from '../services/family';
import { fixDay, putAsk, readAsk } from '../services/homeLine';
import { lastTrip, nextTrips } from '../services/nextTrip';
import { memoIcs } from '../services/nextAsk';
import { comingDates, keepDates, readKept } from '../services/picked';
import { hasNativeBridge } from '../services/platform';
import { readRemind, turnOn } from '../services/remind';
import { CalendarButton } from './AddToCalendar';
import { KeepNote } from './KeepLine';
import { DateBox } from './DateBox';
import { useRemote } from './common';
import { tidy, tidyUser } from './tidy';
import './next.css';

const when = (d: string) => `${mdOf(d)}（${weekOf(d)}）`;
/** 出过门的：下一趟哪天。头一趟的先收成一行，不是人人都常跑（r08 一年两趟）。 */
export function TripNext({ date, today }: { date: string; today: string }) {
  const [open, setOpen] = useState(() => trips().length > 1), [said, setSaid] = useState('');
  const last = lastTrip(date), r = useRemote(open ? `trip:${today}|${last.stay ?? ''}` : null, () => nextTrips(today, last.stay));
  if (readDrive().on) return null; // 常跑车的有自己的一套
  if (said) return <p role="status">{tidy(said)}</p>;
  if (!open) return <button type="button" className="next-link" onClick={() => setOpen(true)}>{tidy('还要出门？看下一趟哪天好走')}<span className="go" aria-hidden="true"> ›</span></button>;
  if (!r.data) return <p role="status">{tidy(r.error ? '网络断了，连上再看下一趟哪天好走。' : '正在看下一趟哪天好走…')}</p>;
  /** 照上回那个钟点走，那天行不行（N18-R） */
  const same = (h: string) => !!last.at && inHours(last.at, h);
  const fix = (d: string, h: string, back?: string) => {
    if (!fixDay('chuxing', d, comingDates('').find((x) => x.event === 'chuxing' && x.date === date && x.name !== '返程')?.name /* 沿用上回的叫法（r25f-6） */)) return setSaid('没能存下来，请检查浏览器是否开了无痕模式。');
    if (last.at && same(h)) putDrive({ go: { ...readDrive().go, [d]: last.at } });
    if (back) fixDay('chuxing', back, '返程');
    setSaid(`定好了，下一趟 ${when(d)}${last.at && same(h) && goAt(d) ? `，${clockOf(last.at)}走` : ''}${back ? `，${when(back)}回` : ''}。首页会倒数。`);
  };
  return (
    <div className="next-ask" role="group" aria-label="下一趟哪天走">
      <p>{tidy(r.data.length ? `下一趟哪天走？${r.data.map((x) => `${when(x.date)}${isEve(x.date) ? '，除夕，' : ''}${/吉/.test(x.tier) ? '合适' : '也走得'}${!x.h || r.data!.every((v) => same(v.h)) ? '' : same(x.h) ? `，照上回 ${clockOf(last.at!)}走` : `，${x.h}`}`).join('；')}${last.at && r.data.every((x) => same(x.h)) ? `，照上回 ${clockOf(last.at)}走` : ''}。` : '往后两个月，没有特别适合出远门的，定了的照常走。')}</p>
      {r.data.length > 0 && <div className="home-acts">{r.data.map((x) => <button key={x.date} type="button" onClick={() => fix(x.date, x.h, x.back)}>{tidy(`就定 ${mdOf(x.date)}${x.back ? `，${mdOf(x.back)}回` : ''}`)}</button>)}</div>}
      <p><a href={`#/pick?e=chuxing&m=${(r.data[0]?.date ?? today).slice(0, 7)}`}>看别的日子<span className="go" aria-hidden="true"> ›</span></a></p>
      {readRemind().daily && !readDrive().far && readAsk().far !== 'x' /* 说过不用、自己关掉的不再问（r03g-3） */ && <p><button type="button" className="dj-inline" onClick={() => setSaid(putDrive({ far: true }) ? '好，每天那句先说跑长途避开几点。' : '没能存下来，请检查浏览器是否开了无痕模式。')}>每天那句也说跑长途避开几点</button></p>}
    </div>
  );
}

/** 宝宝的事办完，问一回后面要不要提醒（r23e-1：打针、百日的提醒早就有，不去「我的」翻就不知道）。 */
export const babyOn = () => hasNativeBridge() && !readRemind().birth && readAsk().baby !== 'x';
export function BabyAsk() {
  const [off, setOff] = useState(() => !babyOn()), [set, setSet] = useState(false);
  if (set) return <p role="status">{tidy('好，到时说一声。')}</p>;
  return off ? null : (
    <div className="next-ask" role="group" aria-label="宝宝的日子">
      <p>{tidy('往后每满一个月翻一下接种本，还有百日、周岁，要不要到时说一声？')}</p>
      <div className="home-acts"><button type="button" onClick={() => void turnOn({ birth: true }).then((ok) => { if (ok) setSet(true); })}>到时说一声</button><button type="button" className="is-quiet" onClick={() => { putAsk('baby', 'x'); setOff(true); }}>不用了</button></div>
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
  const g = guonian(today, readRemind().zao), [off, setOff] = useState(() => !nianOn(today)), [set, setSet] = useState(false);
  const eve = eveHome(g.eve), done = () => putAsk(nianId(today), 'x');
  if (off) return null;
  const small = g.rows.find((x) => x.key.startsWith('xiaonian') && x.date > today);
  return (
    <div className="next-ask" role="group" aria-label="过年">
      <p>{tidy(eve ? `除夕是 ${when(g.eve)}。${eve}。给家里打个电话？` : `除夕还有 ${gap(g.eve, today)} 天，${when(g.eve)}${small ? `；小年 ${when(small.date)}` : ''}。`)}</p>
      {eve && <CalendarButton label="除夕打电话，放进手机日历" name="除夕打电话" days={() => { done(); return [{ title: '除夕：给家里打电话拜年', date: g.eve, note: `${eve}。`, url: `${shareBase()}#/guonian`, ...(aheadOf(g.eve) <= -14 ? { late: true as const } : { morning: true }) }]; }} />}
      {!eve && hasNativeBridge() && !readRemind().fest && !set && <div className="home-acts"><button type="button" onClick={() => void turnOn({ fest: true }).then((ok) => { if (ok) setSet(true); })}>小年、除夕前说一声</button></div>}
      {set && <p role="status">{tidy('好，到时说一声。')}</p>}
      <p><a href="#/guonian" onClick={done}>{tidy(gap(g.eve, today) < 40 /* 和过年安排同一个条件：没到日子那一段还没有（p13-L2） */ ? '哪天做什么、年前哪天宜理发' : '过年哪天做什么')}<span className="go" aria-hidden="true"> ›</span></a></p>
      <button type="button" className="is-quiet" onClick={() => { done(); setOff(true); }}>不用了</button>
    </div>
  );
}

const HUND = '在一起满 100 天';
const TOGETHER = 'together';
/** 和 TA 在一起的日子（r04）：满百天、每年那天提前说。记过、说不用的不再问。 */
/** once：首页上只问头一天，没理就收（r01d-3：还没在一起，回回问）；约会办完那张卡照问。 */
const LOVER = /对象|男友|女友|男朋友|女朋友|宝贝|亲爱|未婚/, KIN = /[爸妈爹娘爷奶姥舅姨姑叔伯婶嫂哥弟姐妹]|外公|外婆|公公|婆婆|儿子|女儿|闺蜜|朋友|同事|同学|老板|领导|老师/;
export function Together({ name, today = nowClock().day, once }: { name: string; today?: string; once?: boolean }) {
  const [st, setSt] = useState<'ask' | 'form' | 'off'>(() => (readAsk()[TOGETHER] === 'x' || (once && (readAsk()[TOGETHER] ?? today) !== today) || (KIN.test(name) && !LOVER.test(name)) || readFamily().some((x) => /在一起/.test(x.name) || x.kind === 'cert' || x.kind === 'wed') ? 'off' : 'ask'));
  // 老公、老婆问结婚是哪天（N23f-4）
  const home = atHome(name);
  // 叫得出是对象的直接问哪天在一起；光一个名字的先问是不是，同事、朋友不尴尬（N09f-4、N17f-5）
  const [sure, setSure] = useState(() => home || LOVER.test(name));
  const [d, setD] = useState(''), [said, setSaid] = useState(''), hund = d && !home ? plus(d, 99) : '';
  useEffect(() => { if (st === 'ask' && !readAsk()[TOGETHER]) putAsk(TOGETHER, today); }, [st]); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (said) return <div className="next-ask"><p role="status">{tidyUser(said)}</p>{!hasNativeBridge() && hund > today && <CalendarButton label="满 100 天放进手机日历" name={HUND} days={() => [memoIcs({ name: HUND, date: hund })]} />}{!hasNativeBridge() && <KeepNote />}</div>;
  if (st === 'off') return null;
  const save = () => {
    if (!addFamily([{ ...(home ? { kind: 'wed' as const, name: '' } : { kind: 'other' as const, name: '在一起' }), m: Number(d.slice(5, 7)), d: Number(d.slice(8)), from: d }])) return setSaid('没能存下来，请检查浏览器是否开了无痕模式。');
    if (hund > today) keepDates('next', [...(readKept().next ?? []).filter((x) => x.name !== HUND), { name: HUND, date: hund, hash: `#/today?d=${hund}` }]);
    setSaid(`记下了。${hund > today ? `满 100 天是 ${when(hund)}，` : ''}每年这天快到了也说一声。`);
  };
  if (!sure) return (
    <div className="next-ask" role="group" aria-label={`${name}是你什么人`}>
      <p>{tidyUser(`${name}是你对象吗？`)}</p>
      <div className="home-acts"><button type="button" onClick={() => { setSure(true); setSt('form'); }}>是</button><button type="button" onClick={() => { putAsk(TOGETHER, 'x'); setSt('off'); }}>不是</button></div>
    </div>
  );
  return (
    <div className="next-quick">
      <button type="button" className="next-link" aria-expanded={st === 'form'} onClick={() => setSt(st === 'form' ? 'ask' : 'form')}>{tidyUser(home ? `和${name}哪天结的婚？记一下，周年提前告诉你` : `和${name}在一起了的，记一下哪天？满 100 天、周年提前告诉你`)}<span className="go" aria-hidden="true"> ›</span></button>
      {st === 'form' && <div className="home-form"><label><span>{home ? '哪天结的婚' : '哪天在一起的'}</span><DateBox type="date" max={today} value={d} onChange={(e) => setD(e.target.value)} /></label>
        <div className="home-acts"><button type="button" className="is-main" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > today} onClick={save}>记下</button></div></div>}
      <button type="button" className="is-quiet" onClick={() => { putAsk(TOGETHER, 'x'); setSt('off'); }}>不用了</button>
    </div>
  );
}
