/** 定好的日子：选日子里「就定这天」，今日页倒数；加日历在 AddToCalendar.tsx（2026-12-22：挑完就没了下文，存不下来、也没理由再打开）。 */
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { byCourt } from '../domain/errand';
import { chosenZone, cityName, EVENT_LIST, nowClock, showLabel, ymd, type EventId } from '../domain/almanacShared';
import { asks, CAR, finWord, giftHash } from '../domain/after';
import { asName, fieldHelp } from '../domain/fieldHelp';
import { Say } from './Say';
import { dayName, FIXED_NAME, FU, forShop, nameWith, shopOf, whatIn } from '../domain/countdown';
import { dateLabel } from '../domain/calendarShare';
import { dayOf, mdOf, swapSay } from '../domain/familyDays';
import { isSang } from '../domain/plain';
import { isSecret } from '../domain/secret';
import { saidOf } from '../services/pickArgs';
import { readFamily } from '../services/family';
import { lazyRetry, TzDiffNote, useRemote, ZonedSay } from './common';
import { driveDay, goAt, useDrive } from '../services/drive';
import { clockOf } from '../domain/drive';
import { askWhere, farZone, placeName } from '../domain/placeClock';
import { cleanName, NAME_MAX } from '../services/family';
import { parseCal } from '../domain/calLink';
import { loadStore, meBirth, useJia } from '../services/jia';
import { readTa } from '../services/ta';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { swapBack, undoSwap, doneDates, dropHold, giftDue, putAsk, readAsk, heldDates, holdDay, holdOn, slowHold, useOpen, RESULT, answerOf, fixDay, homeFar, isHome, isOver, lineOf, openDates, renameDay, TURN, useLine } from '../services/homeLine';
import { apart, askedOnes, biz, sheetOld, calHour, calSwapped, comingDates, daysTo, dropPicked, inCal, oldCal, noteRaw, type Coming } from '../services/picked';
import { keepChange, sawChange, usePickChanges } from '../services/pickedCheck';
import { land } from './stay';
import { tidy, tidyUser, withGo } from './tidy';
import type { Gone } from './Dropped';
import { KID_DAY, DoneEarly, CalBirth, BackBy, askedName, dayShort, openOf, Pins, type Typed } from './pickedBits';
export { Dropped, DoneEarly, DoneAsk, CalBirth, HoldPlan, SentTicks, FromCal, BackBy, askedName, openOf, Pins, type Typed } from './pickedBits';
import { noDouble, scrollBehavior } from './motion';

// 接下一件带历法库，定了日子、点开那一行才加载
const NextThing = lazyRetry(() => import('./NextThing').then((m) => m.NextThing), '要备的东西', (p, error) => <>{p.acts}{error ?? <p aria-hidden="true" style={{ minHeight: '60vh' }} />}</> /* 清单没取回来，「换一天、改名字、取消定日」照样点得到 */);
/** 定过日子的：选日子页画出来以前先把这一块取好，卡片一次画全，不先矮后高。 */
export const pickedReady = () => (comingDates('').length ? NextThing.preload() : undefined);
const CalMine = lazy(() => import('./NextThing').then((m) => ({ default: m.CalMine })));
const CalTa = lazy(() => import('./CalTa').then((m) => ({ default: m.CalTa })));
const CalMemo = lazy(() => import('./NextThing').then((m) => ({ default: m.CalMemo })));
const Fest = lazy(() => import('./NextThing').then((m) => ({ default: m.AskFest })));
/** 立完碑、忌日过后问一次清明、中元（19-G）。记过这类日子的才去取那一块，问没问过在那边认。 */
export function AskFest({ today }: { today: string }) {
  const [may] = useState(() => hasNativeBridge() && (readFamily().some((x) => x.kind === 'ji') || comingDates('').some((x) => x.sang && !x.guest && x.date < today && daysTo(today, x.date) <= 7)));
  return may ? <Suspense fallback={null}><Fest today={today} /></Suspense> : null;
}
const RemindMe = lazy(() => import('./NextThing').then((m) => ({ default: m.RemindMe })));
const Drive = lazy(() => import('./DriveAsk').then((m) => ({ default: m.DriveAsk })));
/** 常跑车的每周哪几天、平常几点走：出行远行页、提醒页、首页点开都有，换班了随时改得掉（N12-B）。date：那天定了出门，能单填几点走。 */
export const DriveAsk = ({ date, clocked, up }: { date?: string; clocked?: boolean; up?: boolean }) => (up && !date ? null : useDrive().on !== undefined || date || /车|货|长途|带团/.test(saidOf('chuxing')) ? <Suspense fallback={null}><div className="next-thing"><Drive date={date} clocked={clocked} up={up} /></div></Suspense> : null);
const CallOwed = lazy(() => import('./CallWeek').then((m) => ({ default: m.CallOwed })));
const OwedNext = lazy(() => import('./NextThing').then((m) => ({ default: m.OwedNext })));
const LineMore = lazy(() => import('./NextThing').then((m) => ({ default: m.LineMore })));

/** 定好一天以后，还能再记一天的（去程回程、考两天、复查）。 */
const MORE: Partial<Record<EventId, string>> = { kaoshi: '还有别的科目，翻到那天，点「再加一天」。', qiuyi: '还要复查的，翻到那天，点「再加这天」。' };
/** 后面再加的那天多半是哪一天：手术后一天的叫「复查」，不能和手术同名（30 天验收 10-1）。 */
const AGAIN: Partial<Record<EventId, string>> = { chuxing: '返程', qiuyi: '复查' };
/** 放在这天的结论下面（第十一轮：原来在页底，要滑五六屏）；定好后先说「已定这天」、几点好、到时提醒、要备什么，「已经办完了」「换一天」「取消定日」是小字（D-0042 第二节）。 */
/** swapTo：顶上那张卡里用，标题、日子上面已经写了，不再写一遍；换一天由它来。onDone：点了「已经办完了」交给外面接着问（记下以后这张卡就不在了）。 */
/** 刚考过研、初试的，接着的面试是学校复试，不问哪家公司（06i-5）。 */
const yan = (today: string) => [...comingDates('').map((x) => `${x.name}|${x.date}`), ...Object.keys(readAsk()) /* 清过资料、从日历点回来的只剩答过的那笔 */].some((k) => { const d = /(?:考研|初试)[^|]*\|(\d{4}-\d\d-\d\d)$/.exec(k)?.[1]; return !!d && d <= today && daysTo(today, d) <= 150; });
/** 平板变宽变窄，这张卡搬到另一栏重新画：打到一半的名字接着留（盲审六 x44m-1） */
let half: { k: string; what: string; at: '' | 'top' | 'end'; t: number } | undefined;
export function PickThis({ typed, event, date, label, swapTo, driveUp, onDone, from, onDrop, fixSay = '就定这天', dian = '', soft }: { /** 凶日：「就定这天」用浅色，深色留给「换到好日子」（盲审二 s03m-12） */ soft?: boolean; /** 替哪家店挑的（网址 dian=）：店名先填好 */ dian?: string; fixSay?: string; /** 正在填的店名、科目告诉外面：月历下那颗「就定这天」也带上 */ typed?: Typed; /** 取消了交给外面接一句（Dropped） */ onDrop?: (x: Gone) => void; /** 点了「换一天」，换的是哪天：去程、返程只换这一趟 */ from?: string; event: EventId; date: string; label: string; swapTo?: () => void; /** 每周哪几天出车，页面顶上已经有了 */ driveUp?: boolean; onDone?: (x: Coming) => void }) {
  // 页面上叫「领证」的，今日页、提醒也叫「领证」（第十一轮 r14-6）
  const car = !!useDrive().on && event === 'chuxing'; // 常跑车的再加一天是又一趟，不是回程（N12-3）
  // 考试写清是哪一门、面试写清是哪一家：定的时候顺手写，定了还能补、能改（L01h-1）
  const exam = event === 'kaoshi', mian = ((n) => (n ? /面试/.test(n) : label === '面试'))(exam && openDates(nowClock().day).find((x) => x.event === event && x.date === date)?.name);
  const [what, setWhat] = useState(''), [writing, setWriting] = useState<'' | 'top' | 'end'>('');
  // 开业写清是哪家店，别的事定好以后能改叫法（p34h-1）：几件一样的分得出
  const plainName = dayName(event, showLabel(EVENT_LIST.find((x) => x.id === event)!.label)), asked = askedName(event, label);
  // 开着店、在挑开业的才问哪家店：签自己的合同、装自己的房子用不上（r31j-4）；开店时没碰过开业的，底下还有「改名字」
  const [own] = useState(() => biz() || askedOnes()('kaiye') || !!((s) => s.sets[s.cur]?.places?.some((p) => p.shop))(loadStore())), keeper = !!dian || own;
  const fu = mian && yan(nowClock().day);
  const base = fu ? FU : mian ? '面试' : asked && !asked.endsWith(plainName) && asked.length < 6 ? asked : plainName, open1 = event === 'kaiye' && base === '开业', shop = open1 || (keeper && (event === 'qiyue' && /^签/.test(base) || (event === 'zhuangxiu' && base === '装修'))) /* 替几家店各挑各的：签约、装修也写得出是哪家（34i-1） */;
  const box1 = exam || shop;
  // 自己起的叫法，认得出是店名、人家、地方、科目的才拿去写；别的各处照原来的事名，原话只在这一格和「我的」那一行（mang5b）
  const w = cleanName(what), sos = !!fieldHelp(what), good = !sos && asName(w, base), raw = good || sos ? undefined : w, nameIt = good ? nameWith(event, base, w) : '';
  const name = (box1 && nameIt) || (fu ? FU : asked ?? (car ? '出车' : dian && KID_DAY.has(event) ? `${dian}${base}` : undefined));
  useEffect(() => { if (typed) { typed.current = box1 && (what.trim() || fu) ? name ?? (raw ? plainName : '') : ''; typed.raw = box1 ? raw : undefined; } return () => { if (typed) { typed.current = ''; typed.raw = undefined; } }; }, [typed, box1, what, name, fu, raw, plainName]);
  const fix = (n?: string, out?: string[]) => { const ok = fixDay(event, date, n ?? (box1 && raw ? plainName : undefined), out, mine.find((x) => x.date === out?.[0])?.name); if (ok && box1) noteRaw(event, date, raw); return ok; };
  const today = nowClock().day;
  const cert = label === '领证';
  // 办过的不算「已经定了」，换日子也不动它（D-0042：办过的事一直留着）
  const word = exam && openDates(today).some((x) => x.event === event && x.date === date) ? (mian ? '面试' : '考试') : askedName(event, label) ?? '';
  const mine = openOf(event, cert, useOpen(today), word, dian);
  const past = openOf(event, cert, comingDates(''), word, dian).find((x) => x.date === date && !mine.some((y) => y.key === x.key));
  const at = mine.map((x) => x.date);
  const held = heldDates(today).find((x) => x.event === event && x.date === date && (x.name === '领证') === cert);
  const again = !at.length ? undefined : car ? '出车' : date > at[0] ? AGAIN[event] : undefined;
  const [say, setSay] = useState('');
  const [fin, setFin] = useState<Coming | null>(null);
  const from0 = box1 && from ? mine.find((x) => x.date === from) : undefined, was = from0?.name, wasRaw = from0?.raw; // 换一天的，科目跟着过去
  const now = useRef({ what, at: writing });
  useEffect(() => { now.current = { what, at: writing }; });
  useEffect(() => () => { half = { k: `${event}|${date}`, ...now.current, t: Date.now() }; }, [event, date]);
  useEffect(() => { const h = half; half = undefined; if (h?.k === `${event}|${date}` && Date.now() - h.t < 1500 && (h.at || h.what)) { setWhat(h.what); return setWriting(h.at); } setSay(''); setFin(null); setWhat(wasRaw ?? (shop && !open1 ? shopOf(was ?? '') || (KID_DAY.has(event) ? '' : dian) /* 换一天的是签合同、过户，不当店名填 */ : whatIn(was ?? base, base) || (KID_DAY.has(event) ? '' : dian))); setWriting(''); }, [event, date, was, wasRaw, shop, open1, dian]);
  const it = mine.find((x) => x.date === date);
  const both = it || past ? undefined : openDates(today).find((x) => x.event === event && x.date === date); // 同一天已定了婚礼的又来定领证：先直说，照样能定，两件各记一条（盲审五 w03m-2、盲审七 y03m-1）
  const two = !!both && apart(event, name ?? plainName, both.name);
  const on = !!it;
  // 那天家里正好有什么（N37g-1）；一个日子都没记、我家也没填的不取
  const home = useRemote(readFamily().length || localStorage.getItem('huangli.jia.v2') ? `on:${event}:${date}:${name}:${on}` : null, () => import('../services/homePlan').then((m) => m.homeOnAt(event, date, name ?? label, on))).data;
  // 同一天还有哪几件，定之前、定好了都说（盲审七 y26f-1：怕撞日子，定的那一下正该说）
  const also = [...new Set(comingDates(today).filter((x) => x.date === date && x.key !== it?.key && x.key !== both?.key && x.name !== (it?.name ?? name ?? plainName) /* 日课单上的同一件 */ && !answerOf(x)).map((x) => (isSecret(x.name, x.event) ? '另一件你记下的事' : x.name)))];
  const undo = it && swapBack(event, date);
  const fixedHome = /日子是定的/.test(home ?? ''); // 忌日那天进祭祀、扫墓页：只说照常办，不摆「就定这天」（N26f-4）
  // 网页加到日历的那条自己不会变（r12-N1）
  const old = (ds: string[]) => (ds.some((d) => inCal(event, d)) ? '手机日历里旧的那条还会响，要自己删掉。' : '');
  const rename = () => {
    const same = !it!.raw && w === whatIn(it!.name, base), to = same ? it!.name : nameIt || (asked && !asked.endsWith(plainName) ? asked : plainName), was = inCal(event, date);
    if (!renameDay({ event, name: it!.name, date }, to)) return setSay(NO_SAVE);
    noteRaw(event, date, same ? undefined : raw);
    if (sos) return setSay(`好，这天记着，还叫「${to}」。你写的那句没当名字，也没存。`); // 格子、电话都留着，不收、不挪
    if (writing === 'end') document.querySelector('.pick-fixed')?.scrollIntoView?.({ block: 'start', behavior: scrollBehavior() }); // 在卡底改的，回到顶上看新名字
    setWriting('');
    setSay(raw && !same ? `好。首页、提醒里还叫「${to}」，你写的点「改名字」能看到。` : was && to !== it!.name ? `好，首页和「我的」都叫「${to}」了。手机日历里那条还是旧名字${hasNativeBridge() ? '，要改到日历里改' : '，再加一次就换掉'}。` : `好，首页和「我的」都叫「${to}」。`);
  };
  const write = (at: 'top' | 'end') => { setWhat(it!.raw ?? whatIn(it!.name, base)); setWriting(at); setTimeout(() => land(() => box.current?.querySelector('.pick-name')?.scrollIntoView?.({ block: 'center' }))); /* 原来半截压在顶栏底下（盲审七 y46f-2） */ };
  const nameBox = <Say keep line={!good} max={NAME_MAX} value={what} onValue={(v) => { setWhat(v); if (sos) setSay(''); }} note={it ? `这句不当名字，也不存。点「记下」，这天还叫「${plainName}」。` : `这句不当名字，也不存；这天照样能定，叫「${base}」。`}>{(field, help) => <div className="pick-which pick-name"><label><span>{mian ? (fu ? '哪所学校？' : '哪家面试？') : exam ? '考哪门？' : shop && (open1 || !it) ? '哪家店？' : '叫它什么？'}</span><input {...field} autoFocus={!!it} enterKeyHint="done" placeholder={`${shop && !open1 && !it ? '开店的填' : '选填'}，如 ${mian ? (fu ? '某某大学' : '某某公司') : exam ? '高数' : shop ? '旺角店' : event === 'chuxing' ? '去看爸妈' : event === 'qiusi' ? '去庙里' : event === 'qiuyi' ? '妈妈复查' : event === 'ruxue' ? '老大' : '爸妈家'}`} onKeyDown={(e) => { if (!it || e.nativeEvent.isComposing) return; if (e.key === 'Enter') rename(); if (e.key === 'Escape') setWriting(''); }} /></label>{it && <><button type="button" onClick={rename}>记下</button><button type="button" className="is-quiet" onClick={() => setWriting('')}>取消</button></>}{it && sos && say && <small role="status">{tidy(say)}</small>}{!it && raw && <small>{tidy(`首页、提醒里还叫「${name ?? plainName}」，你写的点「改名字」能看到。`)}</small>}{help}</div>}</Say>;
  const onSheet = it && sheetOld(event, it.name, today);
  const box = useRef<HTMLElement>(null);
  const done = (ok: boolean, msg: string) => {
    setSay(ok ? (date === today ? msg.replace('，「今日」页会倒数', '') : msg) : NO_SAVE); // 就是今天的没什么可倒数（盲审二 s22m-9）
    setTimeout(() => box.current?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true })); // 按的那颗换掉了，键盘、读屏接着从新的那颗走
  };
  const finBtn = (cls?: string, text?: string) => it && <button type="button" className={cls} onClick={() => (onDone ?? setFin)(it)}>{text ?? tidyUser(`${it.name}：已经${finWord(it.name)}`) /* 和首页同一颗（N02-5） */}</button>;
  const btn = (text: string, go: () => boolean, msg: string, cls?: string) => <button key={text} type="button" className={cls} onClick={() => done(go(), msg)}>{text}</button>;
  // 定了几天的（去程返程、考两天），换掉哪一天写在按钮上，别的照旧
  // 考几门的多半是再记一门：不说换哪天就只给「再加一天」，要换的从那一天的卡上点「换一天」（L01h-1）
  const outs = from && at.includes(from) ? [from] : !exam && at.length < 4 ? at : []; // 考试、面试多半是又一门、又一家：不给「换成」，一点就把定好的那门冲掉（盲审五 w55f-1）
  const more = (cls?: string) => <>{btn(again ? `再加这天，记成${again}` : '再加一天', () => fix(again ?? name), '加好了，「今日」页两天都会倒数。', cls)}{again === '返程' && btn('不是回程，再出一趟', () => fix(name), '加好了，「今日」页两天都会倒数。', cls === 'pick-main' ? undefined : cls) /* 一周跑几趟的（N12-3） */}{again === '复查' && btn('不是复查，另看一回', () => fix(name), '加好了，「今日」页两天都会倒数。', cls === 'pick-main' ? undefined : cls) /* 换一个孩子看牙的（盲审七 y26f） */}</>;
  if (fin) return <section ref={box} className="pick-this" aria-label="定下这一天"><Suspense fallback={null}><DoneEarly item={fin} today={today} close={() => setFin(null)} /></Suspense></section>;
  if (past && answerOf(past) !== 'moved') return <section ref={box} className="pick-this" aria-label="定下这一天"><p role="status">{tidyUser(`${past.name}，${daysTo(today, date) ? '这天' : '今天'}办过了。`)}<a href="#/wode?done=1">办过的事<span className="go" aria-hidden="true"> ›</span></a></p></section>;
  const acts = it && <p className="pick-small">{swapTo ? <button type="button" className="dj-inline" onClick={swapTo}>换一天</button> : <a href={`#/pick?e=${event}&m=${date.slice(0, 7)}`}>换一天</a>}{!writing && !((exam || open1) && it.name === base) && !it.sang && !isSang(label) && !FIXED_NAME.test(it.name) && <button type="button" className="dj-inline" onClick={() => write('end')}>改名字</button>}{date !== today && finBtn('dj-inline', `已经${finWord(it.name)}`) /* 卡上头一句就是哪件事，这里不再写一遍，四颗排得进一行（盲审六 x23f-5） */ /* 还没到日子，多半是来换一天的，排在后面（盲审六 x02m-7） */}<button type="button" className="dj-inline" onClick={() => { const left = oldCal(event, date), cal = old([date]) || (left ? `手机日历里还有${dayOf(left, today)}那条，要自己删掉。` : ''), put = inCal(event, date), ok = dropPicked(event, date, it.name); /* 去掉以后就查不到放没放过手机日历了 */ if (ok && onDrop) onDrop({ ...it, cal: put, old: left }); else done(ok, at.length > 1 ? `这天取消了，别的照旧倒数。${cal}` : `已取消，今日页不再倒数。${cal}`); }}>取消定日</button></p>; /* 点错了要就近退得回来，原来在后面两屏外（盲审五 w02m-3） */
  return (
    <section ref={box} className={`pick-this${on ? ' is-set' : ''}`} aria-label="定下这一天">
      {it ? !swapTo && <h3 className="pick-set">{tidyUser(`${it.name}已定这天`)}<small>{tidy(((n) => (n > 0 ? `还有 ${n} 天` : n ? '已经过了' : '就是今天'))(daysTo(date, today)))}</small></h3>
        : at.length ? <>{both && two && <p className="next-on" role="status">{tidyUser(`这天已经定了${both.name}，两件各记一条。`)}</p>}{box1 && nameBox}{outs.map((d) => btn(outs.length > 1 ? `${dayOf(d, today)}那天换成这天` : swapSay(date, today), () => fix(box1 && what.trim() ? name : from || at.length > 1 || exam ? undefined /* 照原来那天的叫法（考哪门、面试哪家跟着走，L01h-1） */: name, [d]), `换好了，「今日」页会倒数。${old([d])}`, from ? 'pick-main' : undefined))}{!from && more(outs.length ? undefined : 'pick-main')}</>
          : both && !two ? <p className="next-on" role="status">{tidyUser(`这天已经定了${both.name}，${label}放在同一天，不用另定：到时候照${both.name}那条提醒。`)}</p>
          : !fixedHome && <>{both && <p className="next-on" role="status">{tidyUser(`这天已经定了${both.name}。${label}也定这天的话，两件各记一条。`)}</p>}{box1 && nameBox}{label !== '领证' && (askWhere(event) ? <TzDiffNote pin text="钟点、提醒照你这边的算" events={[event]} /> : <ZonedSay pin event={event} />) /* 原来在时辰格下面、两三屏外，没看见就定了（盲审七 y18m-3） */}<button type="button" className={`is-now${soft ? '' : ' pick-main'}`} onClick={() => { noDouble(); done(fix(name), '定好了，「今日」页会倒数。'); }}>{fixSay}</button></>}
      {onSheet && <p className="next-on" role="status">{tidyUser(`日课单上还是${dayOf(onSheet.date, today)}。`)}<a className="dj-inline" href={onSheet.hash}>{withGo('去改单子')}</a></p>}
      {from && !on && <p className="pick-small">{more('dj-inline')}</p> /* 说了要换的，「换成」是主要那颗，再加一天写成小字（35h-5） */}
      {!at.length && (!both || two) && !fixedHome && holdOn(date, today) && event !== 'kaoshi' && event !== 'qiuyi' && !byCourt(event, label) && !isSang(label) && <p className="pick-small">{held
        ? <>{tidy(`先放着${!held.at ? '，不催你了' : held.now ? '' : `，${dateLabel(held.at).replace(/^\d{4}年/, '')}在「今日」页问你一声${slowHold(event, held.name) && held.asks.length > 2 ? '，往后每月一回' : ''}`}。月历上这天圈着。`)}<button type="button" className="dj-inline" onClick={() => dropHold(held)}>不用问了</button></>
        : <button type="button" className="dj-inline" onClick={async () => holdDay(event, date, name ?? dayName(event, label), today, await import('../services/remind').then((m) => m.workDay()).catch(() => undefined))}>先放着，到时问我</button>}</p>}
      {held && !at.length && <Suspense fallback={null}><RemindMe kind="picked" how="到那天上午提醒你一声" bare /></Suspense>}
      {undo && <p className="pick-small">{tidy(`从${dayOf(undo.from, today)}换过来的。`)}<button type="button" className="dj-inline" onClick={() => { if (undoSwap()) location.hash = `#/pick?e=${event}&m=${undo.from.slice(0, 7)}&d=${undo.from}`; /* 回到原来那天的卡 */ else done(false, ''); }}>撤回</button></p>}
      {also.length > 0 && <p>{tidyUser(`这天还有：${also.join('、')}。`)}</p>}
      {home && <p>{/想换的点「换一天」。$/.test(home) ? <>{tidyUser(home.replace('点「换一天」。', '，'))}{swapTo ? <button type="button" className="dj-inline" onClick={swapTo}>换一天</button> : <a className="dj-inline" href={`#/pick?e=${event}&m=${date.slice(0, 7)}`}>换一天</a>}</> /* 那颗钮在卡底，隔一屏（盲审五 w26m-5） */ : tidyUser(home)}</p>}
      <p role="status">{tidy((it && sos ? '' /* 写在格子底下了 */ : on || !say.includes('倒数') /* 点了「已经办完了」就不再倒数 */ ? (date === today ? say.replace('，「今日」页会倒数', '') : say) : '') || (!on && at.length && !from /* 换日子时页顶已说还定在哪天（r31h-2） */ && !exam /* 考试那张卡下面紧接着就有「已定」那一行 */ ? `${label}已经定了 ${at.map(dateLabel).join('、')}。` : ''))}{on && at.length < 2 && !car && it.name !== '返程' && MORE[event] && tidy(/面试$/.test(it.name) ? MORE[event].replace('科目', '面试') : MORE[event])}</p>
      {on && at.length > 1 && <Pins lead="还定了" xs={mine.filter((x) => x !== it)} />}
      {on && box1 && (writing === 'top' ? nameBox : !writing && it.name === base && (exam || open1) /* 签约、装修多半不是开店的，只留底下那颗小字「改名字」 */ && <button type="button" onClick={() => write('top')}>{fu ? '写上是哪所学校' : mian ? '写上是哪家' : exam ? '写上考哪门' : '写上是哪家店'}</button>)}
      {on && event === 'chuxing' && at.length < 2 && !car && <Suspense fallback={null}><BackBy today={today} none={/^返|回/.test(it.name) ? '' : '回程那天也能定：翻到那天，点「再加这天」。'} /></Suspense>}
      {date === today && it && isOver(it) && finBtn('pick-main') /* 钟点过了，要点的就是它（r02-M） */}
      {writing === 'end' && nameBox}
      {it && <NextThing name={it.name} date={date} today={today} event={event} sang={it.sang} hash={it.hash} acts={acts} />}
      {event === 'chuxing' && <DriveAsk date={it || driveDay(date) ? date : undefined} clocked={!!it} up={driveUp} />}
      {date === today && it && !isOver(it) && finBtn(undefined, `${finWord(it.name)}吗？点这里`) /* 钟点还没到：描边、放在要备的下面，写成一问，不像在宣布办完了（盲审五 w23f-1、w25f-2） */}
      {it && event === 'kaiye' && date > today && <p className="pick-small"><a href={forShop(`#/pro?new=kaidian&kaiye=${date}`, shopOf(it.name))}>{withGo('签约、装修、安门想一起排，用日课单')}</a></p> /* 34h-1 */}
    </section>
  );
}

/** 定了日子以后改了「我家」、等级变了：今日页、提醒页、选日子顶上同一段（D-0039）。event 给了就只说这件事。 */
/** 从立春起算的那一年。 */
const lyOf = (d: string) => Number(d.slice(0, 4)) - (d.slice(5) < '02-04' ? 1 : 0);
export function PickChanges({ event, hide = false }: { event?: EventId; /** 正在换日子：收起来；「前面还有一天也好」那句就算看过了，不再和下面挑的打架（r12d-2、r31h-2） */ hide?: boolean }) {
  const xs = usePickChanges().filter((x) => !event || x.event === event);
  useEffect(() => { xs.filter((x) => !x.worse).forEach(hide ? keepChange : sawChange); }, [xs.length, hide]); // eslint-disable-line react-hooks/exhaustive-deps
  return xs.length && !hide ? <div className="pick-change" role="status">{xs.map((x) => (
    <p key={`${x.event}|${x.date}`} className={x.worse ? 'is-worse' : undefined}>
      <b>{tidy(x.say)}</b>{x.why && tidy(`${x.why.replace(/今年/g, lyOf(x.date) === lyOf(nowClock().day) ? '今\u2060年' /* 说的是定的那天那一年，不跟着翻到的月份换（盲审五 w50m-3） */ : `${lyOf(x.date)}年`)}。`)}{x.worse && x.to === '平' && tidy('约好了的，照常办也行。') /* r36-D */}{x.worse && calHour(x.event, x.date) && !calSwapped(x.event, x.date) && tidy(event ? '手机日历里那条还是原来的钟点，下面点一下就换。' : '手机日历里那条还是原来的钟点。') /* r36c-1 */}
      <span className="pick-acts"><a href={x.hash}>{x.swap ? '看看原因' : '看这天'}<span className="go" aria-hidden="true"> ›</span></a>{x.worse && <a href={x.swap}>换一天<span className="go" aria-hidden="true"> ›</span></a>}{!event && x.worse && calHour(x.event, x.date) && !calSwapped(x.event, x.date) && <a href={x.hash.replace('&why=1', '')}>换日历那条<span className="go" aria-hidden="true"> ›</span></a>}<button type="button" onClick={() => keepChange(x)}>知道了</button></span>
    </p>
  ))}</div> : null;
}

/** 今日页倒数，只占一行（T-首页版面.md 第 3 块）：定好的、家里的、应景的、办完问一句，都由 services/homeLine.ts 给。 */
export function PickedDays({ today, off = false, onPick }: { today: string; /** 正翻着别的日子：那张卡先收着，不挡着那天（r32h） */ off?: boolean; onPick: (e: EventId, date?: string) => void }) {
  const xs = useLine(today);
  const l = lineOf(off ? xs.filter((x) => !isHome(x) && !x.key.startsWith('drive|')) /* 翻到别的日子，不摆明天的生日、今天那趟车（盲审六 x31m-16、x25f-5） */ : xs, today);
  const turn = useTurn(today), soon = !!l && daysTo(l.date || today, today) <= 1; // 今天、明天就有事的（明天考试），那件排在换座位前面（盲审三 t14f）
  // 今天、明天要出车的，几点走、避开几点直接写在这一行，不用点开（N12f-2）
  const go1 = l && !l.first.ask /* 走都走了，不再写几点走 */ && daysTo(l.date || today, today) <= 1 && (l.first.key.startsWith('drive|') || l.first.event === 'chuxing') ? goAt(l.date) : undefined;
  const trip = useRemote<string>(go1 ? `go1:${l!.date}|${go1}` : null, () => import('../services/homePlan').then((m) => m.tripHour(l!.date, go1!))).data;
  const now = nowClock(undefined, l?.first.event), left = !!go1 && (now.day > l!.date || (now.day === l!.date && now.h > Number(go1.slice(0, 2)))); // 过了出门的钟点，不再叫他照那个点走（盲审四 v19m-7）
  const mid = l?.date === today && /国内零点，是这边[^。；]+/.exec(l.first.note ?? '')?.[0];
  const car = useDrive();
  const [tap, setOpen] = useState<boolean | undefined>(() => (/[?&]ask=1/.test(location.hash) && xs.length > 0 /* 早答过了，没有要问的：不留一张空卡 */) || undefined); // 点「昨天搬家，顺利吗？」那条提醒进来的
  useLayoutEffect(() => { if (off) setOpen(undefined); }, [off]); // 自己点开的，翻到别的日子也收起来
  // 出成绩当天直接摊开：接下来有哪件，不点也看得到（L01-Y）
  const [back, setBack] = useState(false);
  const [fin, setFin] = useState('');
  useEffect(() => { const on = (e: Event) => { setFin((e as CustomEvent<string>).detail); setOpen(true); }; window.addEventListener('huangli:fin', on); return () => window.removeEventListener('huangli:fin', on); }, []);
  const [next] = useState(() => !giftDue(today, 3) && doneDates(today).some((x) => !!x.how && !x.sang && daysTo(today, x.date) <= 7)); // 办完接的下一件，进来时已经答过的才留一行
  // 有问话的直接摊开，不用再点一下才看得到那几颗钮；答完了也还开着（34h-6）
  const [asked] = useState(() => (xs[0]?.ask === 'after' && !xs[0].sang ? xs[0] : undefined));
  const open = tap ?? (!off && (!!asked || xs.some((x) => !x.event && !x.ask && x.date === today && RESULT.test(x.name))));
  // 答完了，上面那行还写刚答的那件，不变成「腊八还有 3 天」、底下却在恭喜开业（34h-6）；收起来才接着倒数
  const was = open && asked && !xs.some((x) => x.key === asked.key) ? asked : undefined;
  // 只有一件、还早、没有别的话要说的，点了直接去那天
  // 婚礼、搬家、开业老早就有得办，点开先看眼下该办的（N04-1）
  const plain = l && !was /* 还写着刚答的那件，点了是收起，不跳去别的事 */ && ((!!l.first.todo && xs.every((x) => x.fest)) || (xs.length === 1 && !l.first.ask && !l.first.note && daysTo(l.date, today) > 7 && !['jiaqu', 'banjia', 'kaiye'].includes(l.first.event ?? '')));
  const go = () => { if (!l || !plain) return setOpen(!open); if (l.first.event) onPick(l.first.event, l.date); else location.hash = l.first.hash; };
  // 从手机日历点回来的（memoIcs 的链接）；旧叫法「考试成绩」也认
  const [cal] = useState(() => parseCal(location.hash)); // 晚上看明天的那页会改写地址，进来时先记住
  const q = new URLSearchParams(location.hash.split('?')[1] ?? ''), memo = q.get('from') === 'cal' && !q.has('ta') ? ((n) => (fieldHelp(n) ? '' : n))(cleanName(q.get('n') ?? '').slice(0, 14)) : '', day = q.get('d') ?? '';
  const lost = !!memo && !(/生日|忌日|周年|诞/.test(memo) && readFamily().length) /* 家里的日子还存着的不用说 */ && /^\d{4}-\d\d-\d\d$/.test(day) && !comingDates('').some((x) => (x.date === day || x.every) && x.name.replace('出', '') === memo.replace('出', '')) && !(/成绩|结果/.test(memo) && comingDates('').some((x) => x.name === memo) /* 说了还没出、隔几天再响的那条 */);
  // 日历里「每天一句」「周末约小林」点回来的，这里没存着生日（N06g-2、N11g-3）；进来时看一眼，填好了那句还在
  const [mine] = useState(() => { const s = loadStore(), j = s.sets[s.cur] ?? {}; return !cal || memo ? '' : cal.ta ? !readTa() && 'ta' : q.has('me') && !meBirth(j) && !j.birth && !j.nvBirth ? 'me' : !q.has('me') && cal.t && !/^(小心的日子|今天立春)/.test(cal.t) /* 这两样首句先说 */ && !openDates(today).some((x) => x.date === cal.d) && 'say'; });
  return (
    <>
      {mine && <Suspense fallback={null}>{mine === 'ta' ? <CalTa c={cal!} today={today} /> : <CalMine c={cal!} today={today} plain={mine === 'say'} />}</Suspense>}
      {lost ? <Suspense fallback={null}><CalMemo c={cal!} name={memo} date={day} today={today} back={() => setBack(true)} /></Suspense> : back && <Suspense fallback={null}><CalBirth /></Suspense> /* 记回来了，生日也没了的，接着能填（N29d-2） */}
      {!soon && turn.row}
      {l && <p className="today-next today-picked">
        <button type="button" className={l.first.sang ? 'is-sang' : undefined} aria-expanded={plain ? undefined : !!open} onClick={go}><b>{was ? tidyUser(isSecret(was.of!, was.event) ? '你记下的事' : was.of!) : bigN(off && /^今天/.test(l.say) && l.date === today ? l.say.replace('今天', mdOf(today)) /* 「从今天算，今天入殓」绕口（盲审四 v09m-8） */ : off && /还有|天后|^[今明后]天/.test(l.say) ? `${homeFar(l.first, today) ? '照你这边今天算' : `从${today === ymd(new Date()) ? '' : cityName(chosenZone('') ?? '')}今天算` /* 办事地选了别处，屏上有两个「今天」（盲审四 v19m-4） */}，${l.say}` /* 翻到别的日子，倒数还是从今天起（盲审 s02、s13） */ : l.say)}</b> <small>{tidy(was ? dayShort(was.date) : go1 && !l.first.key.startsWith('drive|') && !car.on ? `${((z) => (z ? placeName(z) : ''))(farZone(l.first.event, l.date))}${clockOf(go1)}${left ? '过了，走了吗？' : '走，照定好的走'}` /* 票改不了：要避开的钟点只在点开以后说，配着「有票的照原来的点走」（r08h-1）；天天出车的照写避开几点 */ : trip ? trip.replace(/^你 /, '').replace('照常走就行，', '').replace(/：.*$/, '') : mid /* 人在国外过除夕的，几点跨年不用点开，比「明天是大年初一」要紧（N34h） */ ? mid : l.soon ? `${l.soon}${l.more > 1 ? `，还有 ${l.more - 1} 件` : ''}` /* 中间的不悄悄略过（r12c-3） */ : l.more > 0 ? `另有 ${l.more} 件` : l.first.todo ? l.first.todo : l.date === today ? '' /* 就是今天，日期上面写着 */ : l.date && dayShort(l.date)) /* 一行放得下：有别的事就不写日子，点开看 */}<span aria-hidden="true" className="pk-go">›</span></small></button>
      </p>}
      {open && <Suspense fallback={null}><LineMore items={xs} today={today} done={fin} /></Suspense>}
      {soon && turn.row}
      <Owed today={today} />
      <OwedGift today={today} />
      {Object.keys(readAsk()).some((k) => k.startsWith('历|每周打电话')) && <Suspense fallback={null}><CallOwed today={today} /></Suspense>}
      {next && !turn.row /* 换月那天只留要紧的那一行，明天再说 */ && <Suspense fallback={null}><OwedNext today={today} /></Suspense>}
      <PickChanges />
    </>
  );
}
/** 「搬家还有 12 天」：那个数字用宋体放大，一眼看见（29批-界面 H）；行高不变。 */
const bigN = (s: string) => { const m = /^(.*)还有 (\d+) 天$/.exec(s); return m ? <>{tidy(m[1])}<span className="alm-nw">还有 <i>{m[2]}</i> 天</span></> : tidy(s); };
/** 还欠一步的那一行：点了去办，「不用了」就收。箭头和字包在一起，窄屏断行不落单。 */
export const OwedRow = ({ href, say, no, yes, did = '放好了' }: { href: string; say: string; no?: () => void; yes?: () => void; did?: string }) => <p className="today-next today-picked"><a href={href}><span>{tidyUser(say)}<span className="go" aria-hidden="true"> ›</span></span></a> {yes && <button type="button" className="is-quiet" style={{ flex: 'none', marginLeft: 'auto', marginRight: no ? 16 : 0 }} onClick={yes}>{did}</button>}{no && <button type="button" className="is-quiet" style={{ flex: 'none', border: 0, color: 'var(--mo-3)', fontWeight: 400 }} onClick={no}>不用了</button>}</p>;
/** 看过「我家九宫格」的，换月、换季那天最上面一行：头、坐换成朝哪边（r17j）。点「换好了」收走，「这个月家里」回到下面原来那行。 */
function useTurn(today: string) {
  const [jia] = useJia(), [no, setNo] = useState(() => readAsk()[TURN] === today), seen = no ? '' : localStorage.getItem('huangli.wojia') ?? '';
  const say = useRemote(seen ? `turn:${today}:${JSON.stringify(jia)}` : null, () => import('../services/wojia').then((m) => m.turnLine(today))).data;
  const row = say ? <OwedRow href="#/tuisuan/wojia" say={`今天起：${say.replace(/坐着(换成)?朝./, (s) => [...s].join('\u2060') /* 窄屏折行不拆在「坐」后面 */)}`} yes={() => { putAsk(TURN, today); setNo(true); }} did="换好了" />
    : say === undefined && seen.includes(`">":"${today}"`) ? <p className="today-next today-picked" style={{ minHeight: 44 }} aria-hidden="true" /> : null;
  return { row };
}
/** 自家办完酒席，三天内留一行：谁随了多少，记一笔（N19g-1：请客那天没空开手机，过后一个字不提）。刚在上面答「顺利」的那张卡里有同一句，这回先不出。 */
function OwedGift({ today }: { today: string }) {
  const [x, set] = useState(() => { const v = giftDue(today, 3); return v && readAsk().gift !== v.date && !(asks(v.name) && !v.how) ? v : undefined; });
  return x ? <OwedRow href={giftHash(x.name, x.date)} say={`${x.name}谁随了多少，记一笔`} no={() => { putAsk('gift', x.date); set(undefined); }} /> : null;
}
/** 车提了、过户还没定：提车那天说过一回，关掉就没了（r09e-1）。两个月里一直留一行，定了、办了、点了「不用」就收。 */
function Owed({ today }: { today: string }) {
  const [no, setNo] = useState(false), xs = comingDates('');
  const car = doneDates(today).find((x) => CAR.test(x.name) && daysTo(today, x.date) <= 60);
  if (!car || no || readAsk().guohu === car.date || xs.some((x) => /过户|上牌/.test(x.name) && x.date >= car.date)) return null;
  return <OwedRow href={`#/pick?e=qiyue&m=${today.slice(0, 7)}&n=${encodeURIComponent(/新/.test(car.name) ? '上牌' : '过户')}`} say={`${/新/.test(car.name) ? '' : '过户、'}上牌还没定日子，去挑`} no={() => { putAsk('guohu', car.date); setNo(true); }} />;
}
