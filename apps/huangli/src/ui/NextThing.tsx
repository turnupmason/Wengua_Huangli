/**
 * 办完一件，接下一件（D-0040 第二节第 3 条）：要准备的事、后面跟着的几件、办完第二天问一句。全部免费，按需加载。
 * NextThing 放在「就定这天」下面；LineMore 是首页倒数那一行点开看到的；DoneEarly 是「已经办完了」，Born 是「已经生了」，QuickFamily 是「顺手记一个」。
 */
import { useEffect, useState } from 'react';
import { bornOn, kidMarks, loadStore, useJia } from '../services/jia';
import { ANNIV, asks, askSay, chainOf, doneSay, isCare, type Chain } from '../domain/after';
import { nowClock, type EventId } from '../domain/almanacShared';
import { goAnyway, shareBase } from '../domain/calendarShare';
import { leftSay } from '../domain/countdown';
import { dayOf, mdOf, occurrences, plus, weekOf } from '../domain/familyDays';
import { prepOf, stageAt, stagesOf, stepsAhead, stepsOf } from '../domain/nextThing';
import { NAME_MAX, addFamily, cleanName, readFamily } from '../services/family';
import { answerOf, askItem, askList, dropHold, markDone, setAnswer, setTicked, ticked, type LineItem } from '../services/homeLine';
import { chongSay, deathDay, familyIcs, hourSay, nextSangSay, pickedPlan } from '../services/homePlan';
import { hasNativeBridge } from '../services/platform';
import { comingDates, daysTo, dropPicked, keepDates, readKept } from '../services/picked';
import { notices } from '../domain/remind';
import { asked, NO_NOTIFY, permission, readRemind, saveRemind, setAsked, turnOn, useRemind, workDay } from '../services/remind';
import { CalendarButton } from './AddToCalendar';
import { DateBox } from './DateBox';
import { KeepNote } from './KeepLine';
import { useRemote } from './common';
import { tidy, tidyUser } from './tidy';
import './next.css';

const when = (d: string, today: string) => `${dayOf(d, today)}（${weekOf(d)}）`;
const NO_SAVE = '没能存下来，请检查浏览器是否开了无痕模式。';
export const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'].map((x) => `${x}月`);
export const DAYS = Array.from({ length: 30 }, (_, i) => (i < 10 ? `初${'一二三四五六七八九十'[i]}` : i === 19 ? '二十' : i === 29 ? '三十' : `${i < 20 ? '十' : '廿'}${'一二三四五六七八九'[(i - 10) % 10]}`));
/** 农历几月初几，两个下拉。 */
export const LunarMd = ({ m, d, set }: { m: string; d: string; set: (m: string, d: string) => void }) => (
  <div className="home-md">
    <select aria-label="农历几月" value={m} onChange={(e) => set(e.target.value, d)}><option value="">几月</option>{MON.map((t, i) => <option key={t} value={i + 1}>{t}</option>)}</select>
    <select aria-label="农历初几" value={d} onChange={(e) => set(m, e.target.value)}><option value="">初几</option>{DAYS.map((t, i) => <option key={t} value={i + 1}>{t}</option>)}</select>
  </div>
);

/** 要准备的事，能打勾，存在这台设备。没有清单的事不显示。brief：首页那一行点开，只列眼下该做的（早的只列要早办的）。 */
export function PrepList({ name, event, date, today, brief }: { name: string; event?: EventId; date: string; today: string; brief?: boolean }) {
  const p = prepOf(name, event);
  const [done, setDone] = useState(() => ticked({ name, date }));
  const n = daysTo(date, today);
  const here = p && stageAt(p, n);
  if (!p || (brief && !here)) return null;
  const flip = (t: string) => { const next = done.includes(t) ? done.filter((x) => x !== t) : [...done, t]; setDone(next); setTicked({ name, date }, next); };
  const two = [['提前几天备好', p.week], [n === 0 ? '出门前看一眼' : '前一晚', p.eve]] as const;
  const far = n > 7 ? stagesOf(p).slice(0, -2) : [];
  return (
    <div className="next-prep">
      {(n <= 1 ? [two[1], two[0]] : brief && n > 7 ? [here!] : [...far, ...two]).map(([h, xs]) => (
        <div key={h}><h3>{h}</h3>{xs.map((t) => <label key={t}><input type="checkbox" checked={done.includes(t)} onChange={() => flip(t)} /><span>{tidy(t)}</span></label>)}</div>
      ))}
    </div>
  );
}

/** 后面跟着哪几件：算得出的给哪天，要另挑的给链接，已经定了的给定的那天。 */
export function NextSteps({ name, date, today, chain = chainOf(name) }: { name: string; date: string; today: string; chain?: Chain }) {
  if (!chain) return null;
  const coming = comingDates(today);
  const wedding = chain === 'cert' ? coming.find((x) => x.name === '婚礼')?.date : undefined;
  const death = chain === 'sang' ? deathDay() : undefined;
  const xs = stepsAhead(stepsOf(chain, date, today, { wedding, death }), today).map((s) => ({ ...s, date: s.date ?? (s.e && coming.find((x) => x.event === s.e && x.name !== '领证')?.date) }));
  return (
    <div className={`next-steps${chain === 'sang' ? ' is-sang' : ''}`}>
      <h3>接下来</h3>
      <ul>{xs.map((s) => (
        <li key={s.name}>
          <span><b>{tidy(s.name)}</b><small>{tidy([s.src === '老习俗' ? `老习俗：${s.when}` : s.when, s.note].filter(Boolean).join('。').replace(/。。/g, '。'))}</small></span>
          {s.date ? <time dateTime={s.date}>{tidy(when(s.date, today))}</time>
            // 从领证去挑婚礼：选日子记着「只是去领证」，先放开
            : s.hash && <a href={s.hash} onClick={() => { if (s.e === 'jiaqu') try { localStorage.removeItem('huangli.lingzheng'); } catch { /* 记不下就算了 */ } }}>{s.e ? '去挑' : '去看'}<span aria-hidden="true"> ›</span></a>}
        </li>
      ))}</ul>
      {chain === 'sang' && !death && <p><a href="#/wode">{tidy('记下过世那天，做七、百日、周年替你排好')}<span aria-hidden="true"> ›</span></a></p>}
    </div>
  );
}

const SWITCH = { picked: ['到时提醒我', '到时会提醒你', '提前 7 天、前一晚 8 点、当天早上各说一次'], birth: ['到日子提醒我', '到日子会提醒你', '提前几天和当天早上各说一次'] } as const;
/** App 里到时说一声：点了就开，开着的写「到时会提醒你」（30 天验收 r16-8、r19-6：原来跳到提醒页，开关还是关的）。网页发不了，旁边是放进手机日历。 */
/** bare：只说会提醒，不带「改」「关掉」（「先放着」那里旁边已有「不用问了」）。 */
export function RemindMe({ kind, how: own, bare }: { kind: keyof typeof SWITCH; how?: string; bare?: boolean }) {
  const r = useRemind();
  // 换了手机把资料拿回来的：开关是开的，这台手机还没问过，当没开（N05-1）
  const [p, setP] = useState<'granted' | 'denied' | 'prompt'>();
  useEffect(() => { if (hasNativeBridge() && r[kind]) void permission().then(setP, () => {}); }, [kind, r]);
  if (!hasNativeBridge()) return null;
  const [ask, on, how] = SWITCH[kind];
  const yes = async () => setP(await turnOn({ [kind]: true }) ? 'granted' : 'denied');
  const off = () => { if (kind === 'birth') setAsked('birth', 'off'); saveRemind({ ...readRemind(), [kind]: undefined }); };
  if (!r[kind] || p === 'prompt') return <div className="home-acts"><button type="button" className="is-main" onClick={() => void yes()}>{ask}</button></div>;
  return p === 'denied' ? <p role="alert">{tidy(NO_NOTIFY)}</p>
    : <p role="status" className="next-on"><b>{on}</b><small>{tidy(own ?? how)}</small>{!bare && <><a href={`#/tixing?to=${kind}`}>改<span aria-hidden="true"> ›</span></a><button type="button" className="is-quiet" onClick={off}>关掉</button></>}</p>;
}
/** 这件事还会响哪几次，照剩下的天数写（N03-9：只剩 4 天了还写「提前 7 天」）。 */
async function whenSay(x: { name: string; date: string }, today: string): Promise<string> {
  // 直接问提醒那边排了哪几条：碰到长假会挪早几天（r14-L）
  const [picked, work] = await Promise.all([pickedPlan(today), workDay()]);
  const at = notices({ picked: true }, `${today}T${String(nowClock().h).padStart(2, '0')}:59`, { days: [], picked: picked.filter((v) => v.name === x.name && v.date === x.date), work }).map((v) => ({ n: daysTo(x.date, v.at.slice(0, 10)), h: Number(v.at.slice(11, 13)) }));
  const far = [...new Set(at.filter((v) => v.n > 1).map((v) => v.n))], eve = at.find((v) => v.n === 1);
  const xs = [far.length && `提前 ${far.join('、')} 天`, eve && `前一晚 ${eve.h > 12 ? eve.h - 12 : eve.h} 点`, at.some((v) => !v.n) && '当天早上'].filter(Boolean);
  return xs.length ? `${xs.join('，')}${at.length > 1 ? '各' : ''}说一次` : '';
}
/** 理发：问一句下回要不要说一声（N03-4）。定的时候、办完的时候各问一回，答了就不再问。 */
function AskCut({ event, at, today }: { event?: EventId; at: 'pin' | 'done'; today: string }) {
  const r = useRemind();
  const [st, setSt] = useState<'ask' | 'on' | 'no' | ''>(() => {
    const was = asked().cut ?? '', key = `${at}|${today}`;
    return event === 'titou' && hasNativeBridge() && !readRemind().cut && (!was || was === key || (at === 'done' && was.startsWith('pin|'))) ? 'ask' : '';
  });
  useEffect(() => { if (st === 'ask') setAsked('cut', `${at}|${today}`); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (!st || (at === 'pin' && !r.picked)) return null;
  if (st === 'ask') return (
    <div className="next-ask" role="group" aria-label="下回理发提醒">
      <p>{tidy('剪完三四周，挑个合适的日子说一声该理发了，要不要？')}</p>
      <div className="home-acts"><button type="button" onClick={() => { setAsked('cut', 'on'); void turnOn({ cut: true }).then((ok) => setSt(ok ? 'on' : 'no')); }}>好</button><button type="button" className="is-quiet" onClick={() => { setAsked('cut', 'x'); setSt(''); }}>不用</button></div>
    </div>
  );
  return <p role="status">{tidy(st === 'on' ? '好，满三周起，头一个合适的日子提前两天说。' : NO_NOTIFY)}<a href="#/tixing?to=cut">改<span aria-hidden="true"> ›</span></a></p>;
}

/** 立完碑、忌日过后七天里问一次：清明、中元这些到日子要不要说（19-G）。答过、开过就不再问。 */
export function AskFest({ today }: { today: string }) {
  const [st, setSt] = useState<'ask' | 'on' | 'no' | ''>(() => {
    const was = asked().fest ?? '', from = plus(today, -7);
    const past = () => comingDates(from).some((x) => x.sang && x.date < today && answerOf(x) !== 'moved') || readFamily().some((x) => x.kind === 'ji' && occurrences(x, from)[0].date < today);
    return hasNativeBridge() && !readRemind().fest && (!was || was === today) && past() ? 'ask' : '';
  });
  useEffect(() => { if (st === 'ask') setAsked('fest', today); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (!st) return null;
  if (st === 'ask') return (
    <div className="next-ask" role="group" aria-label="清明、中元提醒">
      <p>{tidy('清明、中元这些节，提前几天说一声，要不要？')}</p>
      <div className="home-acts"><button type="button" onClick={() => { setAsked('fest', 'on'); void turnOn({ fest: true }).then((ok) => setSt(ok ? 'on' : 'no')); }}>好</button><button type="button" className="is-quiet" onClick={() => { setAsked('fest', 'x'); setSt(''); }}>不用</button></div>
    </div>
  );
  return <p role="status">{tidy(st === 'on' ? '好，过节提前 3 天说一声。' : NO_NOTIFY)}<a href="#/tixing?to=fest">改<span aria-hidden="true"> ›</span></a></p>;
}

const NEXT_ASK = 'huangli.nextask.v1';
/**
 * 定好、办完以后给下一条（网页的人办完就没下文，r02、N01、L01）：理发问四周后要不要也放一条，考试、面试问哪天出成绩，记下来首页倒数、能放进手机日历。
 * 每件只问一次：头一回出来那天一直在，答了、点了「不用」就不再问；办完的时候没答过的再问一回。App 里理发由提醒那句管（AskCut）。
 */
export function NextAsk({ name, event, date, at, today }: { name: string; event?: EventId; date: string; at: 'pin' | 'done'; today: string }) {
  const id = `${name}|${date}`;
  const [st, setSt] = useState<'ask' | 'off'>(() => {
    const was = readAsk()[id];
    return (event === 'kaoshi' || (event === 'titou' && !hasNativeBridge())) && (!was || was === `${at}|${today}` || (at === 'done' && was.startsWith('pin|'))) ? 'ask' : 'off';
  });
  const put = (v: string) => { try { localStorage.setItem(NEXT_ASK, JSON.stringify(Object.fromEntries([...Object.entries(readAsk()).filter(([k]) => k !== id), [id, v]].slice(-40)))); } catch { /* 记不下，下次再问一回 */ } };
  useEffect(() => { if (st === 'ask') put(`${at}|${today}`); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  const [on, setOn] = useState('');
  const [said, setSaid] = useState('');
  if (st === 'off') return null;
  const no = <button type="button" className="is-quiet" onClick={() => { put('x'); setSt('off'); }}>不用</button>;
  const cal = (title: string, d: string, hash: string) => <CalendarButton label="放进手机日历" name={title} days={() => { put('x'); return [{ title, date: d, url: `${shareBase()}${hash}` }]; }} />;
  if (event === 'titou') {
    const d = plus(date, 28);
    return <div className="next-ask" role="group" aria-label="过四周再剪"><p>{tidy(`过四周，${mdOf(d)}（${weekOf(d)}）该剪了，也放一条？`)}</p><div className="home-acts">{cal('该理发了', d, `#/pick?e=titou&m=${d.slice(0, 7)}`)}{no}</div></div>;
  }
  const what = `${name}${/面试/.test(name) ? '结果' : '成绩'}`;
  if (said) return <div className="next-ask"><p role="status">{tidyUser(`记下了，${what} ${when(said, today)}，首页会倒数。`)}</p><div className="home-acts">{cal(what, said, `#/today?d=${said}`)}</div></div>;
  const save = () => { if (/^\d{4}-\d{2}-\d{2}$/.test(on) && on >= today && keepDates('next', [...(readKept().next ?? []).filter((k) => k.name !== what && k.date >= today), { name: what, date: on, hash: `#/today?d=${on}` }])) { put('x'); setSaid(on); } };
  return (
    <div className="next-ask home-form" role="group" aria-label={`哪天出${/面试/.test(name) ? '结果' : '成绩'}`}>
      <label><span>{`${/面试/.test(name) ? '结果' : '成绩'}哪天出？记一下`}</span><DateBox type="date" min={date > today ? date : today} value={on} onChange={(e) => setOn(e.target.value)} /></label>
      <div className="home-acts"><button type="button" disabled={!on} onClick={save}>记下</button>{no}</div>
    </div>
  );
}
const readAsk = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(NEXT_ASK) ?? '{}') ?? {}; } catch { return {}; } };
/** 考完一场：下一场哪天（L01）。 */
const NextExam = ({ name }: { name: string }) => <p><a href="#/pick?e=kaoshi">{tidy(`还有下一场${/面试/.test(name) ? '' : '考试'}？记一下哪天`)}<span aria-hidden="true"> ›</span></a></p>;

const QUICK = 'huangli.askfamily.v1';
/**
 * 「顺手记一个」（D-0042 X-1）：定好日子、办完一件以后，请他留一样每年用得上的。只出一次：头一回跟着哪件事出来，就只在当天、那件事下面；点了「不用」就再不出。
 * 已经记过家里日子的、看病手术、丧事不出。
 */
export function quickOk(name: string, date: string, today: string, event?: EventId, sang = false): boolean {
  if (sang || isCare(name, event)) return false;
  try {
    const was = localStorage.getItem(QUICK), s = loadStore();
    return (was === null || was === `${today}|${name}|${date}`) && !readFamily().length && !(s.sets[s.cur]?.elders ?? []).some((e) => e.lunar);
  } catch { return false; }
}
export function QuickFamily({ name, date, today, event, sang, onSaved }: { name: string; date: string; today: string; event?: EventId; sang?: boolean; onSaved?: () => void }) {
  const [st, setSt] = useState<'ask' | 'form' | 'off'>(() => (quickOk(name, date, today, event, sang) ? 'ask' : 'off'));
  const [who, setWho] = useState('');
  const [[m, d], setMd] = useState(['', '']);
  const [err, setErr] = useState('');
  const [said, setSaid] = useState('');
  const keep = (v: string) => { try { localStorage.setItem(QUICK, v); } catch { /* 记不下，下次再出一回 */ } };
  useEffect(() => { if (st === 'ask') keep(`${today}|${name}|${date}`); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (said) return (
    <div className="next-quick">
      <p role="status">{tidyUser(said)}</p>
      {hasNativeBridge() ? <RemindMe kind="birth" /> : <KeepNote cal={{ label: '放进手机日历，往后 5 年', name: '家里的日子', days: () => familyIcs(readFamily(), today) }} />}
      <a href="#/wode">再记一个，或发给家人<span aria-hidden="true"> ›</span></a>
    </div>
  );
  if (st === 'off') return null;
  const save = () => {
    const n = cleanName(who);
    if (!n) return setErr('写一下是谁，比如妈妈。');
    if (!m || !d) return setErr('选一下农历几月初几。');
    const x = { kind: 'birth' as const, name: n, m: Number(m), d: Number(d) };
    if (!addFamily([x])) return setErr(NO_SAVE);
    keep('ok');
    const [o] = occurrences({ id: '', ...x }, today);
    setSaid(`记好了。${o.title}，${o.date.slice(0, 4) === today.slice(0, 4) ? '今年' : '明年'}是公历${mdOf(o.date)}（${weekOf(o.date)}）。${o.note ? `${o.note}。` : ''}以后每年都替你算好。`);
    onSaved?.();
  };
  return (
    <div className="next-quick">
      <button type="button" className="next-link" aria-expanded={st === 'form'} onClick={() => setSt(st === 'form' ? 'ask' : 'form')}>{tidy('顺手记一个：爸妈的农历生日，每年是公历几号替你算好')}<span aria-hidden="true"> ›</span></button>
      {st === 'form' && <div className="home-form">
        <label><span>谁的生日</span><input value={who} maxLength={NAME_MAX} placeholder="如：妈妈" onChange={(e) => setWho(e.target.value)} /></label>
        <LunarMd m={m} d={d} set={(a, b) => setMd([a, b])} />
        {err && <p role="alert">{tidy(err)}</p>}
        <div className="home-acts"><button type="button" className="is-main" onClick={save}>记下</button></div>
      </div>}
      <button type="button" className="is-quiet" onClick={() => { keep('x'); setSt('off'); }}>不用了</button>
    </div>
  );
}

/** 「就定这天」下面这一块：几点好、冲谁、到时提醒、准备、接下来。 */
export function NextThing({ name, date, today, event, sang = false, hash = '' }: { name: string; date: string; today: string; event?: EventId; sang?: boolean; hash?: string }) {
  const [jia] = useJia();
  const [quick, setQuick] = useState(false);
  const hour = useRemote<string>(event ? `picked:${event}|${date}|${name}|${JSON.stringify(jia)}` : null, () => hourSay({ event, name, date }));
  const rings = useRemote<string>(hasNativeBridge() ? `rings:${event}|${date}|${name}|${today}` : null, () => whenSay({ name, date }, today));
  // 接亲只有下午的钟点：上午接亲的照当地来（N04-7）
  const noAm = event === 'jiaqu' && name !== '领证' && Number(/(\d+)(?::\d\d)?–/.exec(hour.data ?? '')?.[1]) >= 11;
  const says = [hour.data, noAm && '上午接亲的，照当地习惯定时间', event && chongSay(date, today, sang)].filter(Boolean).join('。');
  const cal = { label: '放进手机日历，到时提醒', name, days: () => import('../services/pickedIcs').then((m) => m.pickedIcs([{ name, date, event, hash }], jia)) };
  return (
    <div className={`next-thing${sang ? ' is-sang' : ''}`}>
      {says && <p className="next-says">{tidyUser(`${says}。`)}</p>}
      {hasNativeBridge() ? <><RemindMe kind="picked" how={rings.data ?? ''} /><AskCut event={event} at="pin" today={today} /></> : quick ? <CalendarButton {...cal} /> : <KeepNote cal={cal} />}
      <NextAsk key={`ask${name}${date}`} name={name} event={event} date={date} at="pin" today={today} />
      <QuickFamily name={name} date={date} today={today} event={event} sang={sang} onSaved={() => setQuick(true)} />
      <PrepList key={name + date} name={name} event={event} date={date} today={today} />
      <NextSteps name={name} date={date} today={today} />
      {/* 立碑这类：过世那天多半就在手边，告诉他忌日也能记（19-A）；丧事本身的上面已有 */}
      {sang && chainOf(name) !== 'sang' && !readFamily().some((x) => x.kind === 'ji') && <p><a href="#/wode?ji=1">{tidy('老人的忌日也能记，每年阴历那天替你算好')}<span aria-hidden="true"> ›</span></a></p>}
    </div>
  );
}

/** 「已经办完了」（30 天验收 r16-1）：选哪天办的，记进「办过的事」；成串的接着问顺不顺利、给下一件，看病、手术、丧事只说一句收尾。 */
export function DoneEarly({ item, today, close }: { item: Pick<LineItem, 'key' | 'name' | 'date' | 'event' | 'sang' | 'hash'>; today: string; close: () => void }) {
  const [on, setOn] = useState(item.date < today ? item.date : today);
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState('');
  const { name, sang, event } = item;
  if (ok) {
    if (sang || (!isCare(name, event) && asks(name))) return <AfterAsk item={{ ...item, date: on, of: name, name: askSay(name, on === today ? '今天' : on === plus(today, -1) ? '昨天' : mdOf(on), sang) }} today={today} />;
    return <div className="next-thing"><h3>{tidyUser(`${doneSay(name, sang, event)}。`)}</h3><AskCut event={event} at="done" today={today} /><NextAsk name={name} event={event} date={on} at="done" today={today} />{sang && <AskFest today={today} />}{event === 'kaoshi' && <NextExam name={name} />}<InMine /><QuickFamily name={name} date={on} today={today} event={event} sang={sang} /></div>;
  }
  const save = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(on) || on > today || daysTo(today, on) > 366) return setErr('选一下是哪天办的。');
    if (!markDone(item, on, !sang && !isCare(name, event) && asks(name) ? `done:${today}` : 'seen')) return setErr(NO_SAVE);
    setOk(true);
  };
  return (
    <div className="next-thing">
      <div className="home-form">
        <label><span>{tidyUser(`${name}，哪天办的`)}</span><DateBox type="date" max={today} value={on} onChange={(e) => setOn(e.target.value)} /></label>
        {err && <p role="alert">{tidy(err)}</p>}
        <div className="home-acts"><button type="button" className="is-main" onClick={save}>记下</button><button type="button" onClick={close}>取消</button></div>
      </div>
    </div>
  );
}
const InMine = () => <p><small>{tidy('记在「我的」里了，以后想看是哪天办的，翻得到。')}</small> <a href="#/wode?done=1">去看<span aria-hidden="true"> ›</span></a></p>;

/** 选日子里：这件事办完了还没答的，接着问（16-G）；答了留在原处，接下一件。 */
export function DoneAsk({ event, cert, today }: { event: EventId; cert: boolean; today: string }) {
  const [x] = useState(() => askList(today).find((v) => v.event === event && (event !== 'jiaqu' || (v.name === '领证') === cert)));
  return x ? <AfterAsk item={askItem(x, today)} today={today} /> : null;
}
/** 办完第二天问一句；丧事不问，只轻轻说一句、给下一个要记的日子。 */
export function AfterAsk({ item, today, onAns }: { item: LineItem; today: string; onAns?: () => void }) {
  const real = item.of ?? item.name;
  const [a, setA] = useState<'' | 'ok' | 'bumpy' | 'moved' | 'seen'>('');
  const [saved, setSaved] = useState(false);
  const chain = chainOf(real);
  const [quick] = useState(() => quickOk(real, item.date, today, item.event, item.sang));
  const ans = (x: 'ok' | 'bumpy' | 'moved' | 'seen') => { setAnswer({ name: real, date: item.date }, x); setA(x); onAns?.(); };
  if (item.sang) return (
    <div className="next-thing is-sang">
      <h3>{tidy(`${item.name}。`)}</h3>
      {nextSangSay(today) && <p>{tidy(`${nextSangSay(today)}。`)}</p>}
      <NextSteps name={real} date={item.date} today={today} />
      {a ? null : <p><button type="button" className="is-quiet" onClick={() => ans('seen')}>知道了</button></p>}
    </div>
  );
  if (!a) return (
    <div className="next-thing">
      <h3>{tidy(item.name)}</h3>
      <div className="home-acts"><button type="button" onClick={() => ans('ok')}>顺利</button><button type="button" onClick={() => ans('bumpy')}>有点小插曲</button><button type="button" onClick={() => ans('moved')}>改期了</button></div>
    </div>
  );
  if (a === 'moved') {
    const go = item.event ? `#/pick?e=${item.event}&m=${today.slice(0, 7)}` : item.hash;
    return <div className="next-thing"><p>{tidyUser(`${real}改期了，没关系，重新定一天。`)}<a href={go} onClick={() => {
      if (!item.event) return;
      dropPicked(item.event, item.date);
      if (real === '领证') try { localStorage.setItem('huangli.lingzheng', 'true'); } catch { /* 记不下就算了 */ }
    }}>{item.event ? `再挑一天${real}` : '去改'}<span aria-hidden="true"> ›</span></a></p></div>;
  }
  const kind = chain && ANNIV[chain];
  const had = !!kind && readFamily().some((x) => x.kind === kind && x.from === item.date);
  return (
    <div className="next-thing">
      <h3>{tidyUser(a === 'ok' ? `${real}办好了，恭喜！` : `${real}办成了，过去就好。`) /* 写明说的是哪件（N02-5） */}</h3>
      {kind && (saved || had ? <p role="status">{tidy('记下了，每年快到这天告诉你。')}<a href="#/wode">家里的日子<span aria-hidden="true"> ›</span></a></p>
        : <div className="home-acts"><button type="button" className="is-main" onClick={() => setSaved(addFamily([{ kind, name: '', m: Number(item.date.slice(5, 7)), d: Number(item.date.slice(8)), from: item.date }]))}>{`把${real}这天记成纪念日`}</button></div>)}
      {quick && <QuickFamily name={real} date={item.date} today={today} event={item.event} />}
      <NextAsk name={real} event={item.event} date={item.date} at="done" today={today} />
      {item.event === 'kaoshi' && <NextExam name={real} />}
      <NextSteps name={real} date={item.date} today={today} />
      <InMine />
    </div>
  );
}

/** 「已经生了」（30 天验收 L05-1、L05-7）：选哪天生的，预产期换成真实生日、去掉「家有孕妇」，满月、百日跟着改。 */
export function Born({ due, today, label = '已经生了', done }: { due: string; today: string; label?: string; done?: (said: string) => void }) {
  const [jia, setJia] = useJia();
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(due <= today ? due : today);
  const [err, setErr] = useState('');
  if (!open) return <button type="button" onClick={() => setOpen(true)}>{label}</button>;
  const save = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > today || daysTo(today, d) > 366) return setErr('选一下是哪天生的。');
    setAnswer({ name: '宝宝出生', date: due }, 'seen');
    setJia(bornOn(jia, due, d));
    done?.(bornSay(d));
  };
  return (
    <div className="home-form">
      <label><span>宝宝哪天生的</span><DateBox type="date" max={today} value={d} onChange={(e) => setD(e.target.value)} /></label>
      {err && <p role="alert">{tidy(err)}</p>}
      <div className="home-acts"><button type="button" className="is-main" onClick={save}>记下</button><button type="button" onClick={() => setOpen(false)}>取消</button></div>
    </div>
  );
}
const bornSay = (d: string) => { const [man, bai] = kidMarks(d); return `恭喜！${mdOf(d)}出生，记好了。满月是${mdOf(man[1])}（${weekOf(man[1])}），百日是${mdOf(bai[1])}（${weekOf(bai[1])}）。`; };
/** 宝宝从怀着到周岁：满月、剃胎头、百日、周岁串成一条。还没生的按预产期估，不放进手机日历。 */
export function BabyDays({ today }: { today: string }) {
  const [jia] = useJia();
  const xs = (jia.kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && daysTo(k.birth, today) > -366);
  return <>{xs.map((k) => {
    const who = k.name?.trim() || '宝宝';
    const born = k.birth <= today;
    const marks = kidMarks(k.birth).filter(([, d]) => d >= today);
    return (
      <section key={who + k.birth} className="home-days is-card" data-at={kidMarks(k.birth).map(([, d]) => d).join(' ')}>
        <h2>{tidy(`${who}的日子`)}</h2>
        <p><small>{tidy(born ? `${mdOf(k.birth)}出生。` : `预产期 ${when(k.birth, today)}，还有 ${daysTo(k.birth, today)} 天。`)}</small></p>
        {!born && <div className="home-acts"><Born due={k.birth} today={today} /></div>}
        <NextSteps name={who} date={k.birth} today={today} chain="baby" />
        {born && marks.length > 0 && <CalendarButton label="满月、百日、周岁放进手机日历" name={`${who}的日子`} days={() => marks.map(([n, date]) => ({ title: `${who}${n}`, date, ahead: 3 }))} />}
      </section>
    );
  })}</>;
}

/** 过了预产期：生日改没改。 */
function BornAsk({ item, today, done }: { item: LineItem; today: string; done: (said: string) => void }) {
  const [jia, setJia] = useJia();
  const seen = () => setAnswer({ name: item.of!, date: item.date }, 'seen');
  return (
    <div className="next-thing">
      <h3>宝宝出生了吗？</h3>
      <p><small>{tidy(`现在记的是预产期 ${mdOf(item.date)}。换成真实的生日，满月、百日才算得准。`)}</small></p>
      <div className="home-acts"><button type="button" onClick={() => { seen(); setJia(bornOn(jia, item.date, item.date)); done(bornSay(item.date)); }}>就是这天生的</button><Born due={item.date} today={today} label="别的日子生的" done={done} /><button type="button" onClick={() => { seen(); done('好，生了再到「我的」里点「已经生了」。'); }}>还没生</button></div>
    </div>
  );
}

/** 定好的那件：明天、今天的说钟点和冲谁；7 天以内的给准备清单。 */
function PickMore({ item, today }: { item: LineItem; today: string }) {
  const n = daysTo(item.date, today);
  const hour = useRemote<string>(n <= 1 && item.event ? `eve:${item.key}` : null, () => hourSay(item));
  const say = n <= 1 ? [hour.data, chongSay(item.date, today, item.sang)].filter(Boolean).join('。') : '';
  return <>{say && <p>{tidy(`${say}。`)}</p>}<PrepList key={item.key} name={item.name} event={item.event} date={item.date} today={today} brief /></>;
}

/** 看过没定、放下的那天：定，还是不去了（r14-C）。 */
function HoldAsk({ item }: { item: LineItem }) {
  const [off, setOff] = useState(false);
  if (off) return <p role="status">{tidy('好，不再问了。')}</p>;
  return (
    <div className="next-thing">
      <h3>{tidyUser(item.name)}</h3>
      <div className="home-acts"><button type="button" className="is-main" onClick={() => { location.hash = item.hash; }}>去定</button><button type="button" onClick={() => { dropHold({ event: item.event!, date: item.date }); setOff(true); }}>不去了</button></div>
    </div>
  );
}

/** 从手机日历里那条点回来，这台设备上没有这一天了（L01-B、N01-1）：照定好的样子说，能再定一次。 */
export function FromCal({ name, event, date, today, fix }: { name: string; event: EventId; date: string; today: string; fix: () => void }) {
  const n = daysTo(date, today);
  const [fin, setFin] = useState(n < 0);
  // 办完了，接着给下一步：下一场哪天、哪天出成绩、四周后再剪（L01、r02）
  if (fin) return (
    <>
      <h3>{tidyUser(n < 0 ? `${name}是 ${mdOf(date)}（${weekOf(date)}）` : `${name}办完了`)}</h3>
      <div className="next-thing">
        <NextAsk name={name} event={event} date={date} at="done" today={today} />
        {event === 'kaoshi' && <NextExam name={name} />}
        <NextSteps name={name} date={date} today={today} />
        {!hasNativeBridge() && <KeepNote />}
      </div>
    </>
  );
  return (
    <>
      <h3>{tidyUser(n <= 1 ? leftSay(name, n) : `${name}定在 ${when(date, today)}`)}</h3>
      <p>{tidyUser(`${n > 1 ? `还有 ${n} 天。` : ''}${goAnyway(event) ? '照常去。' : ''}这台手机上没存着这一天，可能清掉了；日历里的还在。`)}</p>
      <div className="next-thing">
        <div className="home-acts"><button type="button" className="is-main" onClick={fix}>再定一次</button>{n === 0 && <button type="button" onClick={() => setFin(true)}>{tidyUser(`${name}：已经办完了`)}</button>}</div>
        <PrepList name={name} event={event} date={date} today={today} />
        {!hasNativeBridge() && <KeepNote />}
      </div>
    </>
  );
}

/** 首页倒数那一行点开看到的：每件一行，家里的日子带农历和「周末提前过」，应景的带老习俗。 */
export function LineMore({ items, today }: { items: LineItem[]; today: string }) {
  // 答过的问话还要接着给下一件，不能一答就收走
  const [asked] = useState(() => items.filter((x) => x.ask));
  // 点了「已经办完了」「已经生了」，那一件就不在单子里了，要说的话留在这儿
  const [fin, setFin] = useState<LineItem | null>(null);
  const [said, setSaid] = useState('');
  // 刚答完一件，底下别的事先不放「已经办完了」，免得点错（N02-5）
  const [ans, setAns] = useState(false);
  const rest = items.filter((x) => !x.ask && x.key !== fin?.key);
  return (
    <ul className="next-more">
      {asked.map((x) => <li key={x.key}>{x.ask === 'born' ? !said && <BornAsk item={x} today={today} done={setSaid} /> : x.ask === 'hold' ? <HoldAsk item={x} /> : <AfterAsk item={x} today={today} onAns={() => setAns(true)} />}</li>)}
      {said && <li role="status">{tidyUser(said)}<a href="#/wode">{tidy('看宝宝的日子')}<span aria-hidden="true"> ›</span></a></li>}
      {fin && <li key={fin.key}><DoneEarly item={fin} today={today} close={() => setFin(null)} /></li>}
      {rest.map((x) => (
        <li key={x.key} className={`next-thing${x.sang ? ' is-sang' : ''}`}>
          {/* 只有一件的，上面那一行已经说了名字和日期 */}
          <a href={x.hash}>{items.length + asked.length > 1 ? <><b>{tidyUser(leftSay(x.name, daysTo(x.date, today), x.sang || x.is))}</b>&nbsp;<small>{tidy(when(x.date, today))}</small></> : x.hash.startsWith('#/wode') ? '看家里的日子' : '看那一天'}<span aria-hidden="true"> ›</span></a>
          {x.note && <p>{tidyUser(/。$/.test(x.note) ? x.note : `${x.note}。`)}</p>}
          {(x.event || prepOf(x.name)) && !x.note && <PickMore item={x} today={today} />}
          {x.due && !said && <div className="home-acts"><Born due={x.date} today={today} done={setSaid} /></div>}
          {x.event && !ans && <button type="button" className="is-quiet" onClick={() => setFin(x)}>{tidyUser(`${x.name}：已经办完了`)}</button>}
        </li>
      ))}
    </ul>
  );
}
