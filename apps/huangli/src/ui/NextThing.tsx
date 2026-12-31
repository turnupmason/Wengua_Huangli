/**
 * 办完一件，接下一件（D-0040 第二节第 3 条）：要准备的事、后面跟着的几件、办完第二天问一句。全部免费，按需加载。
 * NextThing 放在「就定这天」下面；LineMore 是首页倒数那一行点开看到的；DoneEarly 是「已经办完了」，Born 是「已经生了」，QuickFamily 是「顺手记一个」。
 */
import { Fragment, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { bornOn, noDue, jiaNames, askSide, kidMarks, lateSay, loadStore, meBirth, twinsOne, unborn, useJia, wedSide } from '../services/jia';
import { ANNIV, asks, askSay, CAR, chainOf, doneOnce, doneSay, finWord, giftHash, giftOf, isCare, memoDone, memoOf, SCHOOL, scoreOf, TEMPLE, VAX, type Chain } from '../domain/after';
import { nowClock, workOffset, type EventId } from '../domain/almanacShared';
import { clock } from '../domain/callHome';
import { farZone } from '../domain/placeClock';
import { CALENDAR_ONLY } from '../domain/flags';
import { goAnyway, shareBase, whoseClock } from '../domain/calendarShare';
import { calNow, type CalBack } from '../domain/calLink';
import { toldOf, toldSay, type Told } from '../domain/told';
import { FAR_DAYS, forShop, leftSay, sameShop, shopOf } from '../domain/countdown';
import { errandOf, shown } from '../domain/errand';
import { amLocal } from '../domain/decisive';
import { FAR_BED, behindSay, earlyNow, farBed, lateNow, nearMove, wineEarly } from '../services/order';
import { dayFrom, dayOf, mdOf, occurrences, plus, weekOf } from '../domain/familyDays';
import { CHONG, dayGz } from '../domain/ganzhi';
import { guonian } from '../domain/guonian';
import { HOMING, jotBig } from '../domain/homeSay';
import { isFish, lastNote, SEEN } from '../services/doneNote';
import { sendWords } from '../domain/shareDelivery';
import { currentLang } from '../domain/lang';
import { shareHref } from '../domain/shareLink';
import { byWho, heard, known, later, PAIR, sentBy, sentOn, sentTicks, spent, tagOf, tickHash, whoDid, whoOff } from '../domain/tickLink';
import { Makeup, SeenNote } from './DoneSheet';
import { prepOf, stageAt, stagesOf, stepsAhead, stepsOf, type Prep } from '../domain/nextThing';
import { NAME_MAX, addFamily, cleanName, mournYear, readFamily, zuoqiDay } from '../services/family';
import { AFTER_EVT, answerOf, undoDone, clearAnswer, askItem, askList, calFrom, clearOld, homeFar, DEBT, doneDates, settle, sameDebt, owing, examRun, runOfScore, scoreDay, useOpen, fixDay, isSmall, moreAfter, oldDay, openDates, yunDates, stopYun, dropHold, heldDates, holdLater, isOver, isScoreDue, graded, markDone, putAsk, readAsk, redoTicks, RESULT, sawTwice, setAnswer, setTicked, setTicksLost, moreBack, setOff, rawOff, rawTicks, ticked, ticksLost, twice, type Held, type LineItem, waiting, dayKey, isOut, NO_TERM, outKey, termKey, termOf } from '../services/homeLine';
import { amSay, chongSay, deathDay, familyIcs, hourAll, hourLeft, hourLine, nextSangSay, OWN_AT, sameHour, sheetHour } from '../services/homePlan';
import { anyOn } from '../domain/remind';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { clockOf } from '../domain/drive';
import { hushed, isLockWord, isSecret, setHushed } from '../domain/secret';
import { goAt, trips, useDrive } from '../services/drive';
import { calNote, cutMonths, nextCut } from '../services/goodDays';
import { isAgain } from '../services/rounds';
import { calIn, calSays, memoIcs, nextDays } from '../services/nextAsk';
import type { NextDay } from '../services/homeLine';
import { iosSafari } from '../services/stays';
import { scrollBehavior } from './motion';
import { comingDates, daysTo, dropPicked, inCal, markSent, sentOld, calHour, infos, keepDates, readKept, readPicked, sameHouse, type Coming, type KeptDate } from '../services/picked';
import { usePickChanges, whyOf } from '../services/pickedCheck';
import { factKey } from '../services/pickArgs';
import { asked, NO_NOTIFY, permission, readRemind, ringsOf, saveRemind, setAsked, turnOn, useRemind } from '../services/remind';
import { calSaid, CalendarButton } from './AddToCalendar';
import { YueAgain } from './MonthlyCal';
import { DateBox } from './DateBox';
export { Dropped } from './Dropped';
import { NextFew } from './NextFew';
import { ShareButtons } from './ShareButtons';
import { KeepNote } from './KeepLine';
import { DriveAsk, GoClock, Trips } from './DriveAsk';
import { awayNian, babyOn, BabyAsk, nianOn, NianNext, TempleNext, Together, TripNext } from './Nexts';
import { atHome } from '../domain/duo';
import { OwedRow } from './PickedDays';
import { closeTa, putTa } from '../services/ta';
import { bedSoon, deskFang } from '../services/wojia';
import { renoNow } from '../services/reno';
import { RenoLine } from './RenoLine';
import { TearGo } from './Tear';
import { animalOf, lazyRetry, useRemote } from './common';
import { NoNotify, SettingsLink } from './NoNotify';
import { Heard, Say } from './Say';
import { endR, tidy, tidyUser, withGo } from './tidy';
import './next.css';
import './remind.css';

const when = (d: string, today: string) => `${dayOf(d, today)}（${weekOf(d)}）`;
export const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'].map((x) => `${x}月`);
export const DAYS = Array.from({ length: 30 }, (_, i) => (i < 10 ? `初${'一二三四五六七八九十'[i]}` : i === 19 ? '二十' : i === 29 ? '三十' : `${i < 20 ? '十' : '廿'}${'一二三四五六七八九'[(i - 10) % 10]}`));
/** 农历几月初几，两个下拉。 */
export const LunarMd = ({ m, d, set, bad }: { m: string; d: string; /** 没填就点了记下：初几也标红（盲审七 y38f-6；几月由外面的 Bad 标） */ bad?: boolean; set: (m: string, d: string) => void }) => (
  <div className="home-md">
    <select aria-label="农历几月" value={m} onChange={(e) => set(e.target.value, d)}><option value="">几月</option>{MON.map((t, i) => <option key={t} value={i + 1}>{t}</option>)}</select>
    <select aria-label="农历初几" aria-invalid={(bad && !d) || undefined} value={d} onChange={(e) => set(m, e.target.value)}><option value="">初几</option>{DAYS.map((t, i) => <option key={t} value={i + 1}>{t}</option>)}</select>
  </div>
);

/** 要准备的事，能打勾，存在这台设备。没有清单的事不显示。brief：首页那一行点开，只列眼下该做的（早的只列要早办的）。 */
export function PrepList({ name, event, date, today, brief, onTick, back, lost }: { /** 从日历点回来、还没再定的：勾过哪几样这里不知道 */ lost?: boolean; /** 还没定，倒着排：每段写最晚哪天 */ back?: boolean; name: string; event?: EventId; date: string; today: string; brief?: boolean; onTick?: () => void }) {
  const p = prepOf(name, event);
  const [done, setDone] = useState(() => ticked({ name, date }));
  const [told, setTold] = useState(''), [jia, save] = useJia(), [gone, setGone] = useState(() => lost || ticksLost({ name, date })), [side, putSide] = useState(() => readAsk()[SIDE] as '男' | '女' | undefined);
  const n = daysTo(date, today), [from] = useState(done);
  useLayoutEffect(() => { if (gone && !lost && !brief && !back && event && takeSent(name, event, date)) { setDone(ticked({ name, date })); setGone(false); } }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在点开那一下
  const here = p && (stageAt(p, n) ?? stagesOf(p)[0]); // 还早的，点开也看得到头一段要备什么（r11f-4）
  if (!p || (brief && !here) || (n === 0 && nowClock().h >= 18) /* 当天晚上，该办的早办了（r24d-4） */) return null;
  if (n === 0) p.eve = p.eve.filter((t) => !/早点睡|早点休息/.test(t)); // 当天早上不说早点睡（N29d-3）
  const redo = redoTicks({ name, date }, done), last = lastNote({ name, event, date }, today); // 上回查出来多少（10i-3）
  // 两个人的单子，每样记上是谁、哪天勾的（r12k-1）
  const both = !!event && PAIR.has(event), me = both ? wedSide(jia) ?? side : undefined;
  // 婚礼、订婚：勾好的能发给另一半，点开合到那边（r12i）
  const pair = !brief && !back && both, all = stagesOf(p).flatMap(([, xs]) => xs), mine = all.filter((t) => done.includes(t)), came = both ? sentTicks(event, date, all) : [], tag = (x: string) => ((t, b = '') => [t, /^\d/.test(b) ? tagOf(me, b) : b] as const)(...(x.split('\t') as [string, string?])), offs = new Map(both ? rawOff({ name, date }).map(tag) : []);
  const got = pair ? came.filter((t) => !done.includes(t) && !(offs.has(t) && spent(sentBy(t), offs.get(t), me))) : [];
  const left = all.filter((t) => !done.includes(t)), own = new Map(both ? rawTicks({ name, date }).map(tag) : []);
  const by = (t: string) => { const b = own.get(t); return known(b) || !came.includes(t) ? b : sentBy(t); };
  // 对方取消了、我这边还勾着的：先问一句，两边说的才对得上（r12l-1）；我这边后来又勾过的不问
  const drop = pair ? sentTicks(event, date, all, 'off').filter((t) => done.includes(t) && !later(by(t), sentBy(t, 'off'))) : [], wait = got.length + drop.length > 0;
  const put = (next: string[], offBy = (_: string): string | undefined => tagOf(me, today)) => { if (both) setOff({ name, date }, all.filter((t) => !next.includes(t) && (done.includes(t) || offs.has(t))).map((t) => `${t}\t${done.includes(t) ? offBy(t) : offs.get(t)}`)); setTicked({ name, date }, next.map((t) => (both ? `${t}\t${done.includes(t) || got.includes(t) ? by(t) ?? '?' : tagOf(me, today)}` : t))); heard(all.filter((t) => next.includes(t) !== done.includes(t))); setDone(next); onTick?.(); };
  const flip = (t: string) => put(done.includes(t) ? done.filter((x) => x !== t) : [...done, t]);
  const answer = (yes: boolean) => { if (yes) put(done.filter((t) => !drop.includes(t)), (t) => sentBy(t, 'off')); else { const t = new Set(drop); setTicked({ name, date }, done.map((x) => `${x}\t${t.has(x) ? tagOf(me, today) : by(x) ?? '?'}`)); heard(drop); setDone([...done]); } };
  const setSide = (s: '男' | '女') => { if (jia.engaged && askSide(jia)) save({ ...jia, self: s }); putAsk(SIDE, s); putSide(s); };
  const found = () => { setTicksLost({ name, date }, false); setGone(false); };
  // 两个人一起勾：还差几样、先办哪样，写在单子上头，也写进发过去的话里（r12j-3、r12j-6）
  const rest = !left.length ? '都勾好了' : `还差 ${left.length} 样${n > 1 ? `，最急的是${left[0].split(/[，：；]/)[0]}` : ''}`;
  const bits = useRemote<Record<string, string>>(pair && n >= 0 ? `tickbits:${event}|${date}|${name}|${localStorage.getItem('huangli.jia.v2')}` : null, () => import('../services/calBits').then((m) => m.tickBits(event!, date, name))).data ?? {};
  const soft = useRemote(pair && n >= 0 ? `tickhour:${event}|${date}|${name}|${localStorage.getItem('huangli.jia.v2')}` : null, () => import('../services/homePlan').then((m) => m.hourSay({ event, name, date }))).data ?? '';
  // 和分享那天同一种短网址
  const link = () => { const q = new URLSearchParams(tickHash(event!, date, mine, by, me, all.filter((t) => offs.has(t) && !done.includes(t)), (t) => offs.get(t)).split('?')[1]); for (const [k, v] of Object.entries(bits)) q.set(k, v); return shareHref(shareBase(), event!, date, q, currentLang() === 'fan'); };
  // 首页只列眼下这一段；都勾完了接着给下一段，刚勾完的那段还在上面，点错了改得回来（r12l-6）
  // 离日子还远、「现在就能办的」（酒店、司仪）还没勾完的，从那一段列起，连眼下这一段一起给（盲审三 t03m-11）
  const cur = stagesOf(p).findIndex(([h]) => h === here![0]), first = brief && !(p.now && n > FAR_DAYS && p.now.some((t) => !from.includes(t))) ? cur : 0;
  const ahead = stagesOf(p).slice(first), open = (xs: string[]) => ahead.findIndex(([, v]) => v.some((t) => !xs.includes(t))), upTo = open(done), at0 = open(from), soon = ahead.slice(at0 < 0 ? -1 : upTo < 0 ? at0 : Math.min(at0, upTo), upTo < 0 ? undefined : Math.max(upTo, cur - first) + 1);
  const skipped = brief ? stagesOf(p).slice(0, first).flatMap(([, v]) => v).filter((t) => !done.includes(t) && !(n <= 1 && p.week?.includes(t)) /* 底下就列着 */ && !(n <= 2 && p.now?.includes(t)) /* 明后天就办了，不催量柜子（盲审六 x06f-8） */) : [];
  const two = [['提前几天备好', p.week], [n > 0 ? '前一晚' : /工具|安全帽|清出来|收拾出来|腾出来|搬开|清空|灶台/.test(p.eve.join()) ? '动手前看一眼' /* 修船、装修不是出门（盲审五 w19m-4） */ : '出门前看一眼', p.eve]] as const;
  // 已经过了那个时候的写「尽快办」（p16-L4：还剩 31 天，写着「提前一个半月」）
  /** 首页说「该先办的还有 3 样」的那几段，卡上也叫「该先办的」（盲审五 w19m-5）；离得远、那几段还列着的照原名。 */
  const over = stagesOf(p).slice(0, n <= FAR_DAYS ? cur : 0).map(([h]) => h);
  const late = ([h, xs, at]: ReturnType<typeof stagesOf>[number]) => [over.includes(h) ? '该先办的' : /^提前/.test(h) && n < at - 7 ? '尽快办' : h, xs] as const;
  // 连着两段都过了时候的，合成一个「尽快办」，不写两遍
  const far = n > 7 ? stagesOf(p).slice(0, -2).map(late).reduce<(readonly [string, readonly string[]])[]>(joinSame, []) : brief ? [] : ((xs) => (xs.length ? [['该先办的', xs] as const] : []))(stagesOf(p).slice(0, cur).filter(([, v]) => v !== p.week && v !== p.eve).flatMap(([, v]) => v).filter((t) => !from.includes(t))) /* 最后七天也列出还没勾的，首页说的「最急的是」那一样才有处勾（盲审五 w31m-4） */;
  return (
    <>{!brief && redo && <p role="status">{tidy(`从${dayOf(redo[0], today)}改过来的：和人家约过日子的 ${redo[1].length} 样先去了勾，按新日子对好再勾上。别的照旧。`)}</p>}
    {got.length > 0 && <><Lines s={sentSay(got, by, me)} /><div className="home-acts"><button type="button" onClick={() => { put([...done, ...got]); found(); }}>我这边也勾上</button></div></>}
    {drop.length > 0 && <><Lines s={whoOff(drop, (t) => sentBy(t, 'off'), me)} /><div className="home-acts"><button type="button" onClick={() => answer(true)}>我这边也取消</button><button type="button" className="is-quiet" onClick={() => answer(false)}>还留着</button></div></>}
    {pair && !wait /* 刚发来的先合上，再说还差哪样（r12k-3） */ && <p className="next-sent">{tidy(gone ? `勾过的不在这里，点开聊天里最近那条单子就回来。${mine.length ? `这里勾好了 ${mine.length} 样。` : ''}` : `${mine.length ? `勾好 ${mine.length} 样，` : ''}${rest}。发给对方，两个人勾的会合在一起。`)}</p>}
    {pair && !me && [...mine.map(by), ...offs.values()].some((b) => /^\d/.test(b ?? '')) /* 先问再发：先发了，那几样就一直没写是谁勾的（r12l-2） */ && <><p>{tidy('你是哪一位？写上是谁勾的，两个人都看得清。')}</p><div className="home-acts">{(['男', '女'] as const).map((s) => <button key={s} type="button" onClick={() => setSide(s)}>{`我是${s === '男' ? '新郎' : '新娘'}`}</button>)}</div></>}
    {pair && !wait && <><div className="home-acts">{gone && <button type="button" onClick={found}>没勾过</button>}{(!gone || mine.length > 0) && <button type="button" onClick={() => { const q = { e: event!, d: date, ...bits }, t = bits.v ? toldOf(String(new URLSearchParams(q))) : null, was = sentOld(event!, date); markSent(event!, date); void sendWords(`${was ? `改期了：原来说${when(was, today)}，改到这天。\n` : '' /* 和「分享这天」一样说（盲审七 y58m-5） */}${name} ${when(date, today)}。${t ? `${toldSay(t)}${t.hour && soft.includes('白天没有更合适的') ? '，白天没有更合适的' : '' /* 退一步才用的，不写成推荐（盲审七 y58m-4） */}${t.hour && !/时间/.test(t.hour) ? `，${whoseClock(date, event!)}` : ''}。` : ''}\n要准备的，${mine.length ? whoDid(mine, by, '我', me) : '我们俩一起勾。'}${gone ? '' : `${/\n/.test(whoDid(mine, by, '我', me)) ? '\n' : ''}${rest}。`}\n点开能合到你那边的单子上：\n${link()}`).then((s) => setTold(s.replace(/^(已复制[^：]*)：「[^]*$/, '$1。') /* 网址长，抄好了的不在页上再写一遍 */)); }}>{withGo(mine.length ? `把勾好的 ${mine.length} 样发给 TA` : '发给 TA')}</button>}</div>{told && <p role="status" style={{ overflowWrap: 'anywhere' }}><small>{tidy(told)}</small></p>}</>}
    {last && <p>{tidyUser(`上回 ${mdOf(last.x.date)}：${last.t.replace(/[。，]$/, '')}。`)}</p>}
    {skipped.length > 0 && <p>{tidy(`该先办的还有 ${skipped.length} 样没勾，最急的是${skipped[0].split(/[，：；]/)[0]}。`)}{event && <a className="dj-inline" href={`#/pick?e=${event}&m=${date.slice(0, 7)}&d=${date}`}>{withGo('去看')}</a>}</p> /* 首页点开只列眼下这段，酒店没订的看不到（盲审四 v03m-7） */}
    <div className="next-prep">
      {(back ? backPlan(p, date, today) : n <= 1 ? [two[1], two[0], ...far] : brief && n > 7 ? soon.map(late) : [...far, ...two]).map(([h, xs], i) => (
        <div key={i}><h3>{h}</h3>{xs.map((t) => <label key={t}><input type="checkbox" checked={done.includes(t)} onChange={() => flip(t)} /><span>{tidy(n === 0 ? t.replace(/^明天/, '今天') : t) /* 单子是前一晚的口气，到当天换过来（盲审四 v29m-1） */}{((w) => w && <small className="next-who">{tidy(w)}</small>)(both && !back && done.includes(t) && byWho(by(t), me, mdOf))}</span></label>)}</div>
      ))}
    </div></>
  );
}

const SIDE = '新人'; // 拿手机的是新郎还是新娘：没填「我家」的，单子上答过的记在这儿
const sentSay = (xs: string[], by: (t: string) => string | undefined, me?: '男' | '女') => whoDid(xs, by, '你', me).replace(/^勾/, '发来的单子上，勾');
/** 一人一行（r12l-P2）。 */
const Lines = ({ s }: { s: string }) => <p role="status" className="next-sent">{s.split('\n').map((x, i) => <Fragment key={i}>{i > 0 && <br />}{tidy(x)}</Fragment>)}</p>;
const allOf = (name: string, event: EventId) => ((p) => (p ? stagesOf(p).flatMap(([, v]) => v) : []))(prepOf(name, event));
/** 对方发来的单子，这边还没定的：先看得到勾好了哪几样（r12j-3：原来点了「就定这天」才有）。top：抬头底下先说一句有几样（r12l-4）。 */
export function SentTicks({ name, event, date, top }: { name: string; event: EventId; date: string; top?: boolean }) {
  const [jia] = useJia(), all = allOf(name, event), xs = sentTicks(event, date, all);
  if (top) return all.length && PAIR.has(event) && sentOn(event, date) ? <p>{tidy(xs.length ? `要准备的单子勾好 ${xs.length} 样，还差 ${all.length - xs.length} 样。` : `要准备的单子有 ${all.length} 样，还没勾。`)}</p> : null;
  return xs.length ? <Lines s={sentSay(xs, sentBy, wedSide(jia))} /> : null;
}
/** 这边一样都没勾的（头一回点开、被清掉了）：就定的时候把发来的直接带上，不用再点一次（r12l-4）。 */
export function takeSent(name: string, event: EventId, date: string): number {
  const x = { name, date }, all = allOf(name, event), xs = PAIR.has(event) && !ticked(x).length ? sentTicks(event, date, all) : [];
  if (!xs.length) return 0;
  setTicked(x, xs.map((t) => `${t}\t${sentBy(t) ?? '?'}`)); setOff(x, sentTicks(event, date, all, 'off').map((t) => `${t}\t${sentBy(t, 'off') ?? '?'}`));
  setTicksLost(x, false); heard(all);
  return xs.length;
}

const NO_WED = 'nowed';
/** 挨着两段同一个标题的合成一段（盲审六 x06f-9）。 */
function joinSame(a: (readonly [string, readonly string[]])[], [h, xs]: readonly [string, readonly string[]]): (readonly [string, readonly string[]])[] { return a.at(-1)?.[0] === h ? [...a.slice(0, -1), [h, [...a.at(-1)![1], ...xs]]] : [...a, [h, xs]]; }
/** 从那天倒着排：每段写最晚哪天办好；已经过了那个时候的写「现在就办」（r14：酒店最晚几月订、请帖几月发）。 */
const backPlan = (p: Prep, date: string, today: string) => stagesOf(p).map(([h, xs, at]) => [at === Infinity || daysTo(date, today) <= at ? '现在就办' : at === 1 ? h : `${dayOf(plus(date, -at), today)}以前`, xs] as const).reduce<(readonly [string, readonly string[]])[]>(joinSame, []);
/** 先放着、还没定的那天：点进来先看要是定它，什么时候该办什么；能发给家里人一起看，发出去的只有日子和单子，不带生日。 */
export function HoldPlan({ holds, today, fix, bad = '' }: { holds: Held[]; today: string; /** 这天算凶：单子上、发出去的都写明（盲审六 x06f-1） */ bad?: string; fix: (x: Held) => void }) {
  const x = holds[0], p = prepOf(x.name, x.event);
  if (!p) return null;
  const words = () => { const done = ticked(x); return [`${x.name}要是定${when(x.date, today)}，这样倒着排：`, bad && `${bad}。`, ...backPlan(p, x.date, today).flatMap(([h, xs]) => ((left) => (left.length ? [`${h}：${left.join('；')}`] : []))(xs.filter((t) => !done.includes(t)))), done.length ? '办好的没有列。' : '', `${shareBase()}${x.hash}&sh=1`].filter(Boolean).join('\n'); };
  return (
    <>
      <h3>{tidyUser(`${x.name}要是定`)} <span className="alm-nw">{when(x.date, today)}</span>{tidy('，这样倒着排')}</h3>
      {bad && <p><b>{tidy(`${bad}。`)}</b></p>}
      <p>{tidy(`还没定，先放着。还有 ${daysTo(x.date, today)} 天。`)}{holds.slice(1).map((v) => <a key={v.date} className="dj-inline" href={v.hash}>{withGo(`换成看${dayOf(v.date, today)}`)}</a>)}</p>
      <div className="next-thing">
        <PrepList back name={x.name} event={x.event} date={x.date} today={today} />
        <div className="home-acts"><button type="button" className={bad ? undefined : 'is-main'} onClick={() => fix(x)}>就定这天</button></div>
        <p>{tidy('两个人一起看：发过去的只有日子和这张单子，不带生日。')}</p>
        <ShareButtons text={words} />
      </div>
    </>
  );
}
/** 同一个事项、两件事的（订婚和过大礼、签约和过户）照叫法认，不拿这一件顶那一件（r11-B2、r09-A4） */
const twin = (s: { name: string; e?: EventId }) => s.name === '过大礼' || /上牌$/.test(s.name);
/** 后面还剩哪几件，办过的不列；首页留的那一行（OwedNext）和这张单子是同一份。 */
function leftSteps(name: string, date: string, today: string, chain: Chain, noWed: boolean, late?: boolean) {
  const coming = comingDates(today);
  const wedding = chain === 'cert' || chain === 'engage' ? coming.find((x) => x.name === '婚礼')?.date : chain === 'bed' ? coming.find((x) => x.event === 'jiaqu' && x.name !== '领证')?.date : undefined;
  // 办过的不再叫人「去挑」（N27-2）
  // 有两套房的：滨江那套搬家，不拿家里那张床的日子顶
  const home = (x: { event?: EventId; date: string }) => sameHouse({ event: ({ move: 'banjia', bed: 'anchuang', reno: 'zhuangxiu' } as Partial<Record<Chain, EventId>>)[chain], date }, x);
  const gone = doneDates(today).filter(home), did = gone.filter((x) => (x.date >= date || (chain === 'deal' && x.event === 'banjia' && daysTo(today, x.date) <= 60)) && x.name !== '领证' && sameShop(name, x.name)).map((x) => x.event);
  // 和朋友约顿饭，不算请过暖房
  const dian = shopOf(name), shopStep = (e?: string) => !!dian && /^(zhuangxiu|kaiye)$/.test(e ?? ''); // 这家店的下一步，不拿别家店的来顶
  const fits = (s: { name: string; e?: EventId }, x: { name: string; event?: EventId; date: string }) => x.event === s.e && sameShop(name, x.name) && home(x) && x.name !== '领证' && (!twin(s) || s.name.startsWith(x.name)) && !(s.name === '暖房' && (isSmall(x) || x.date < date /* 搬家以前请的不是暖房（盲审七 y04m-1） */ || !/^请客$|暖房|乔迁|温居|新家|新居/.test(x.name) /* 自己起了名字的（奶奶寿宴），也不是 */));
  const xs = stepsAhead(stepsOf(chain, date, today, { late, wedding, death: chain === 'sang' ? deathDay() : undefined, name, noWed, moved: did.includes('banjia') || coming.some((x) => x.event === 'banjia'), shop: chain === 'deal' && !/房|车/.test(name) && (!!dian || ((s) => !!s.sets[s.cur]?.places?.some((p) => p.shop))(loadStore())) }), today).filter((s) => !s.e || !(twin(s) || s.name === '暖房' ? gone.some((x) => fits(s, x) && (twin(s) || x.date >= date)) : did.includes(s.e))).filter((s) => !(chain === 'move' && !s.date && (s.e === 'anchuang' || s.name === '暖房') && daysTo(today, date) > 60) /* 搬完好几个月了，不再劝搬家前安床（盲审六 x19m-7） */).map((s) => ({ ...s, ...(s.hash && shopStep(s.e) ? { hash: forShop(s.hash, dian) } : {}), date: s.date ?? (s.e && coming.find((x) => (fits(s, x) || (!x.event && s.name.startsWith(x.name))) && !(chain === 'move' && s.e === 'anchuang' && !nearMove(date, x.date)) /* 日课单上定的不带事项，照名字认（盲审 s13） */)?.date) }));
  // 知道他哪年生的，书桌放哪边直接写，不叫他自己去算（r17h-3）
  const desk = chain === 'bed' && !wedding && ![readAsk().desk, readAsk()[`then|${name}|${date}`]].includes('x') /* 点过「放好了」就收走（r17i-7） */ ? deskFang(today) : '';
  return { wedding, xs: desk ? [{ name: `书桌放${desk}那一边`, when: '有空就能挪', hash: '#/tuisuan/wenchang?desk=me', note: '照你的出生年看的，坐着学习、办公都用得上。' } as (typeof xs)[number], ...xs] : xs };
}
const OWED = /^(bed|move|engage|deal|house)$/; // 只领证的不天天提婚礼，那张卡里有
/** 办完接的下一件在首页留着，到点「放好了」或「不用了」，最多 7 天（r17h-3）。这回刚在上面答完的不摆，那张卡里有同一句。 */
export function OwedNext({ today }: { today: string }) {
  const [x, set] = useState(() => {
    for (const v of doneDates(today)) {
      const c = chainOf(v.name, v.event);
      if (!v.how || v.sang || !c || !OWED.test(c) || daysTo(today, v.date) > 7 || isSecret(v.name, v.event)) continue;
      const s = leftSteps(v.name, v.date, today, c, readAsk()[NO_WED] === 'x').xs.find((y) => y.hash && !y.date), id = s && `then|${v.name}|${v.date}`;
      if (s && !CAR.test(v.name) && readAsk()[id!] !== 'x') return { ...s, id: id! };
    }
  });
  const [said, setSaid] = useState('');
  if (said) return <p role="status">{tidy(said)}</p>;
  if (!x) return null;
  const off = (s: string) => { putAsk(x.id, 'x'); if (desk) putAsk('desk', 'x'); setSaid(s); set(undefined); }, desk = x.name.startsWith('书桌');
  return <OwedRow href={x.hash!} say={desk || !x.e ? x.name : `下一件：${x.name}，挑个日子`} yes={desk ? () => off('好，放好了。') : undefined} no={() => off('好，不提了。')} />;
}
const MATE = '记成家里人';
/** 领完证、办完婚礼，App 里还叫「新郎」「新娘」（r15-N4）：问一句记成家里人，生日接着用，不用再填。 */
export function BeMate({ today, stay }: { today: string; /** 「我的」里的「改称呼」：一直在，点开才给选（r15i-1） */ stay?: boolean }) {
  const [jia, setJia] = useJia(), ta = closeTa(), [said, setSaid] = useState('');
  const two = !jia.single && !!(jia.birth || jia.nvBirth) && (!!jia.engaged || (!!jia.birth && !!jia.nvBirth && !jia.nanName && !jia.nvName && !jia.self));
  const [on] = useState(() => stay || (two || (!!ta && !atHome(ta.name))) && twice(MATE, today));
  useEffect(() => { if (on && !stay) sawTwice(MATE, today); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (said) return <p role="status">{tidyUser(said)}</p>;
  if (!on) return null;
  const be = (who: '老公' | '老婆') => {
    const mine = who === '老公' ? '女' : '男', birth = (jia.birth && jia.nvBirth ? (who === '老公' ? jia.birth : jia.nvBirth) : undefined) ?? ta?.birth;
    if (two || (jia.birth && jia.nvBirth && !jia.single)) setJia({ ...jia, engaged: undefined, self: mine, ...(who === '老公' ? { nanName: who } : { nvName: who }) });
    if (birth && !putTa({ ...(ta?.birth === birth ? ta : {}), name: who, birth, mate: true })) return setSaid(NO_SAVE);
    putAsk(MATE, 'x');
    setSaid(`好，往后都叫${who}。${birth ? `每周四晚上说一声周末你俩哪天都顺。` : `在「我家」填上${who}的生日，周末哪天你俩都顺就能告诉你。`}`);
  };
  return (
    <div className="next-ask" role="group" aria-label="记成家里人">
      <p>{tidyUser(stay ? '往后叫什么？' : `把${two ? jiaNames(jia).find((n) => n !== '你' && n !== '我') ?? 'TA' : ta!.name}记成家里人？`)}<small>{tidy('生日不用再填，称呼在「我家」随时能改。')}</small></p>
      <div className="home-acts">{(['老公', '老婆'] as const).filter((w) => (!two && !stay) || !jia.self || (w === '老公') === (jia.self === '女')).map((w) => <button key={w} type="button" onClick={() => be(w)}>{`叫${w}`}</button>)}{!stay && <button type="button" className="is-quiet" onClick={() => { putAsk(MATE, 'x'); setSaid('好，照旧。'); }}>不用</button>}</div>
    </div>
  );
}
/** 改了日子，前头该办的落到后面去了。 */
const LateNote = ({ name, date, event, today }: { name: string; date: string; event?: EventId; today: string }) => (event ? <>{[...lateNow({ name, date, event }, today), ...earlyNow({ name, date, event }, today)].map((x) => <p key={x.key} role="status">{tidyUser(behindSay({ name, date }, x, today))}<a className="dj-inline" href={`#/pick?e=${x.event}&m=${x.date.slice(0, 7)}&huan=${x.date}`}>{withGo('换一天')}</a></p>)}{((x) => x && <p role="status">{tidyUser(event === 'anchuang' ? FAR_BED : `安床还定在${dayOf(x.date, today)}，${FAR_BED}`)}<a className="dj-inline" href={`#/pick?e=anchuang&m=${x.date.slice(0, 7)}&huan=${x.date}`}>{withGo('换一天')}</a></p>)(farBed({ name, date, event }, today))}</> : null);
/** 后面跟着哪几件：算得出的给哪天，要另挑的给链接，已经定了的给定的那天。 */
export function NextSteps({ name, date, today, event, chain = chainOf(name, event), late }: { name: string; date: string; today: string; event?: string; chain?: Chain; /** 过了预产期还没生 */ late?: boolean }) {
  if (!chain) return null;
  if (chain === 'reno') return date > today ? <><LateNote name={name} date={date} event={event as EventId} today={today} /><p><a href="#/wode?reno=1">{withGo('开工以后哪天验水电、哪天量橱柜，都排好了，去看')}</a></p></> : <RenoLine x={{ name, date }} today={today} />;
  const [noWed, setNoWed] = useState(() => readAsk()[NO_WED] === 'x');
  const death = chain === 'sang' ? deathDay() : undefined, { wedding, xs } = leftSteps(name, date, today, chain, noWed, late);
  const held = wedding || (chain !== 'cert' && chain !== 'engage') ? undefined : heldDates(today).find((x) => x.event === 'jiaqu' && x.name !== '领证'); // 先放着的那天婚礼，直接就能定（r14h-6）
  if (!xs.length && chain === 'deal') return null;
  return (
    <div className={`next-steps${chain === 'sang' ? ' is-sang' : ''}`}>
      <h3>接下来</h3>
      <LateNote name={name} date={date} event={event as EventId} today={today} />
      {chain === 'baby' && openDates(today).map((x) => ((w) => w && <p key={x.key} role="status">{tidyUser(w)}<a className="dj-inline" href={`#/pick?e=${x.event}&m=${x.date.slice(0, 7)}&huan=${x.date}`}>{withGo('换一天')}</a></p>)(wineEarly(x, [date])))}
      <ul>{xs.map((s) => (
        <li key={s.name}>
          <span><b>{tidy(s.name)}</b><small>{tidy([s.src === '老习俗' ? `老习俗：${s.when}` : s.when, s.note].filter(Boolean).join('。').replace(/。。/g, '。'))}</small></span>
          {s.date ? <time dateTime={s.date}>{s.e && '已定 '}{endR(when(s.date, today))}</time>
            : s.name === '婚礼' && held ? <a href={held.hash}>{withGo(`放着${dayOf(held.date, today)}，就定这天`)}</a>
            // 从领证去挑婚礼：选日子记着「只是去领证」，先放开
            : s.hash && <a href={s.hash} onClick={() => { if (s.e === 'jiaqu') try { localStorage.removeItem('huangli.lingzheng'); } catch { /* 记不下就算了 */ } }}>{s.e ? '去挑' : '去看'}<span className="sr">{s.name}</span><span className="go" aria-hidden="true"> ›</span></a>}
        </li>
      ))}</ul>
      {chain === 'cert' && !wedding && (noWed ? <p role="status"><small>{tidy('好，不提婚礼了。')}</small><button type="button" className="dj-inline" onClick={() => { putAsk(NO_WED, ''); setNoWed(false); }}>又要办了</button></p>
        : <button type="button" className="is-quiet" onClick={() => { putAsk(NO_WED, 'x'); setNoWed(true); }}>不办婚礼，别再提</button>)}
      {chain === 'sang' && !death && <p><a href="#/wode">{withGo('记下过世那天，做七、百日、周年替你排好')}</a></p>}
    </div>
  );
}

const SWITCH = { picked: ['到时提醒我', '到时会提醒你', '提前 7 天、前一晚 8 点、当天早上各说一次'], birth: ['到时提醒我', '到时会提醒你', '提前 3 天左右、前一晚 8 点、当天早上各说一次'], call: ['到时提醒我', '到时会提醒你', '到点说一声'] } as const;
/** App 里到时说一声：点了就开，开着的写「到时会提醒你」（30 天验收 r16-8、r19-6：原来跳到提醒页，开关还是关的）。网页发不了，旁边是加到日历。 */
/** bare：只说会提醒，不带「改」「关掉」（「先放着」那里旁边已有「不用问了」）。 */
export function RemindMe({ kind, day, how: own, bare, one, cal }: { /** 已经放进手机日历、到时会响的：不再摆一颗大的，前面这句写在同一行（盲审七 y01f-8） */ cal?: string; /** 初一、初二那通：开着「过节」也不自己响，要单点 */ one?: boolean; kind: keyof typeof SWITCH; /** call：只管哪天这一通 */ day?: string; how?: string; bare?: boolean }) {
  const r = useRemind(), fest = r.fest && !one, open = kind === 'call' ? fest || r.call === day /* 过节都说的，这通电话也在里面 */ : r[kind];
  // 换了手机把资料拿回来的：开关是开的，这台手机还没问过，当没开（N05-1）
  const [p, setP] = useState<'granted' | 'denied' | 'prompt'>();
  useEffect(() => { if (hasNativeBridge() && open) void permission().then(setP, () => {}); }, [kind, r]);
  if (!hasNativeBridge()) return null;
  const [ask, on, how] = SWITCH[kind];
  // 「到时提醒我」一样管定好的日子：交房租、看牙也要响（N38f-1）；自己关掉过的不替他开
  const yes = async () => setP(await turnOn({ [kind]: day ?? true, ...(kind === 'birth' && asked().picked !== 'off' && openDates(nowClock().day).length ? { picked: true } : {}) }) ? 'granted' : 'denied');
  const off = () => { if (kind !== 'call') setAsked(kind, 'off'); saveRemind({ ...readRemind(), [kind]: undefined }); };
  if (cal !== undefined && (!open || p === 'prompt')) return <p className={cal ? undefined : 'pick-small'}>{tidy(cal)}<button type="button" className="dj-inline" onClick={() => void yes()}>App 里也提醒一次</button></p>;
  if (!open || p === 'prompt') return <div className="home-acts"><button type="button" className={anyOn(r) || bare /* 上面已有「就定这天」（盲审六 x34m-28） */ ? undefined /* 早开过提醒的，不再涂黑抢主按钮（r31h-排11） */ : 'is-main'} onClick={() => void yes()}>{ask}</button></div>;
  return p === 'denied' ? <p role="alert"><NoNotify /></p>
    : <p role="status" className="next-on"><b>{on}</b><small>{tidy(own ?? how)}</small>{!bare && <>{(kind !== 'call' || fest) && <a href={`#/tixing?to=${kind === 'call' ? 'fest' : kind}`}>改<span className="sr">提醒</span><span className="go" aria-hidden="true"> ›</span></a>}{!(kind === 'call' && fest) && <button type="button" className="is-quiet" onClick={off}>关掉<span className="sr">提醒</span></button>}</>}</p>;
}
/** 这件事还会响哪几次，照剩下的天数写（N03-9：只剩 4 天了还写「提前 7 天」）。 */
async function whenSay(x: { name: string; date: string; event?: EventId }): Promise<string> {
  // 直接问提醒那边真排了哪几条，不在这里另算（r14-L、N04h-1）
  const rings = await ringsOf(x.name, x.date), far = x.event && farZone(x.event, x.date), last = far ? rings.filter((v) => daysTo(x.date, v.slice(0, 10)) < 3) : []; // 按国内时间定的，后两次照手机上的钟点写
  const at = rings.filter((v) => !last.includes(v)).map((v) => ({ n: daysTo(x.date, v.slice(0, 10)), h: Number(v.slice(11, 13)), t: v.slice(11) }));
  const days = [...new Set(at.filter((v) => v.n > 1).map((v) => v.n))], eve = at.find((v) => v.n === 1), day = at.find((v) => !v.n);
  const xs = [days.length > 0 && days.length < 4 && days.map((n) => mdOf(plus(x.date, -n))).join('、') /* 都写日期：写「提前 16 天」要自己算是哪天（N32-12），和天数混着写也要算（35h-9） */, eve && `前一晚 ${eve.h > 12 ? eve.h - 12 : eve.h} 点`, day && `当天早上${day.t === '08:00' ? '' : ` ${clockOf(day.t)}`}` /* 设了几点、几点走的，写准几点响（N12-D） */, ...last.map((v) => `${mdOf(v.slice(0, 10))}${clock(+v.slice(11, 13) + +v.slice(14) / 60)}（你这边的钟点）` /* 盲审三 t18m-3 */)].filter(Boolean);
  // 刚定好明天就响，不说清像响错了（盲审二 s05m-15）；日子只说一遍（盲审五 w45m-14）
  const soon = days.some((n) => plus(x.date, -n) === plus(nowClock().day, 1)), md = (n: number) => mdOf(plus(x.date, -n)), rest = soon ? days.slice(1) : days;
  // 五六个日子排一串，没人读得完：先说一共几次、哪几天，再说最后那两次
  if (days.length > 3) return `一共说 ${days.length + xs.length} 次：${soon ? `明天（${md(days[0])}）说要先办的几样，` : ''}${rest.map(md).join('、')}说该办的事${xs.length ? `，最后是${xs.join('和')}` : ''}`;
  return xs.length ? `${xs.join('、')}${rings.length > 1 ? '各' : ''}说一次${soon ? '。明天那次，说要先办的几样' : ''}` : '';
}
/** 理发：问一句下回要不要说一声（N03-4）。定的时候、办完的时候各问一回，答了就不再问。 */
function AskCut({ event, name, at, today }: { event?: EventId; name: string; at: 'pin' | 'done'; today: string }) {
  const r = useRemind();
  const [st, setSt] = useState<'ask' | 'on' | 'no' | ''>(() => {
    const was = asked().cut ?? '', key = `${at}|${today}`;
    return event === 'titou' && hasNativeBridge() && !readRemind().cut && (!was || was === key || (at === 'done' && was.startsWith('pin|'))) ? 'ask' : '';
  });
  useEffect(() => { if (st === 'ask') setAsked('cut', `${at}|${today}`); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (!st || (at === 'pin' && !r.picked)) return null;
  if (st === 'ask') return (
    <div className="next-ask" role="group" aria-label="下回理发提醒">
      <p>{tidy(/[染烫]/.test(name) ? '过三四周，挑个合适的日子说一声该打理头发了，要不要？' : '剪完三四周，挑个合适的日子说一声该理发了，要不要？')}</p>
      <div className="home-acts"><button type="button" onClick={() => { setAsked('cut', 'on'); void turnOn({ cut: true }).then((ok) => setSt(ok ? 'on' : 'no')); }}>好</button><button type="button" className="is-quiet" onClick={() => { setAsked('cut', 'x'); setSt(''); }}>不用</button></div>
    </div>
  );
  return <p role="status">{tidy(st === 'on' ? '好，满三周起，头一个合适的日子提前三天说，过年前会早点说。' : NO_NOTIFY)}{st === 'no' && <SettingsLink />}<a href="#/tixing?to=cut">改<span className="go" aria-hidden="true"> ›</span></a></p>;
}

/** 立完碑、忌日过后七天里问一次：清明、中元这些到日子要不要说（19-G）。答过、开过就不再问。 */
export function AskFest({ today }: { today: string }) {
  const [st, setSt] = useState<'ask' | 'on' | 'no' | ''>(() => {
    const was = asked().fest ?? '', from = plus(today, -7);
    const past = () => comingDates(from).some((x) => x.sang && !x.guest && x.date < today && answerOf(x) !== 'moved') || readFamily().some((x) => x.kind === 'ji' && occurrences(x, from)[0].date < today);
    return hasNativeBridge() && !readRemind().fest && again2(was, today, today) && past() && !mournYear(today, 49) && !((d) => d && daysTo(today, d) < 49)(zuoqiDay()) && !comingDates(today).some((x) => x.sang && !x.guest && daysTo(x.date, today) <= 7) /* 出殡前后、做七没完先不问（盲审五 w51m-9） */ ? 'ask' : '';
  });
  useEffect(() => { if (st === 'ask') setAsked('fest', mark2(asked().fest ?? '', today)); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (!st) return null;
  if (st === 'ask') return (
    <div className="next-ask" role="group" aria-label="清明、中元提醒">
      <p>{tidy('清明、中元这些节，提前几天说一声，要不要？')}</p>
      <div className="home-acts"><button type="button" onClick={() => { setAsked('fest', 'on'); void turnOn({ fest: true }).then((ok) => setSt(ok ? 'on' : 'no')); }}>好</button><button type="button" className="is-quiet" onClick={() => { setAsked('fest', 'x'); setSt(''); }}>不用</button></div>
    </div>
  );
  return <p role="status">{tidy(st === 'on' ? '好，过节提前 3 天说一声。' : NO_NOTIFY)}{st === 'no' && <SettingsLink />}<a href="#/tixing?to=fest">改<span className="go" aria-hidden="true"> ›</span></a></p>;
}

/**
 * 定好、办完以后给下一条（网页的人办完就没下文，r02、N01、L01）：理发问下回哪天剪（和「该理发了」同一天），考试、面试问哪天出成绩，入职后问试用期、发工资，记下来首页倒数、能加到日历。
 * 办完的那张卡上，没记的一直在，记一样少一样，去掉了又能重记，点了「不用」才收（N30-5、D2）；定的时候只在头一天问。理发只问一回，App 里由提醒那句管（AskCut）。
 */
type AskOf = { again?: boolean; name: string; event?: EventId; date: string; at: 'pin' | 'done'; today: string };
/** 这一件眼下要不要问。 */
function askState({ name, event, date, at, today, again }: AskOf): 'ask' | 'off' | 'wait' {
    const was = readAsk()[`${name}|${date}`];
    if (event === 'kaoshi' && was?.startsWith('wait|') && was.slice(5) > today && !scoreDay({ name, date }) /* 后来填了哪天出的，不再问（L01j-5） */) return 'wait'; // 说过还不知道的，再进来还看得到哪天问、还能放日历（r06-32-1）
    if (again) return 'ask'; // 「办过的事」里自己点开补记的
    if (event === 'kaoshi' && moreAfter({ name, date, event })) return 'off'; // 后面还有几门的，考完最后一场才问（L01h-1）
    return (event === 'titou' ? !hasNativeBridge() && !openDates(today).some((x) => x.event === event && x.date > date) : (event === 'kaoshi' || at === 'done') && nextDays(name, event, today, date).length > 0) && !(was?.startsWith('wait|') && was.slice(5) > today) && (!was || was === `${at}|${today}` || (event === 'titou' ? was.startsWith('pin|') /* 没放过就一直留着（N16-19） */ : at === 'done' && was !== 'x')) ? 'ask' : 'off';
}
/** 记下以后说的那句：照真的说（r26h-4、r31h-7）。三个月以外的首页不倒数（lineItems），「我的」里才有。 */
export function keptSay(xs: KeptDate[], today: string): string {
  const far = (x: KeptDate) => !!memoOf(x) && daysTo(x.date, today) > 90, one = (x: KeptDate) => `${x.name} ${when(x.date, today)}${x.every ? '，每月都记' : ''}`;
  const near = xs.filter((x) => !far(x)), at = (x: KeptDate) => memoOf(x)!.at[0];
  return `记下了，${[near.length > 0 && `${near.map(one).join('，')}，首页会倒数`, ...xs.filter(far).map((x) => `${one(x)}，在「我的」里倒数${at(x) > 1 ? `，${hasNativeBridge() ? '' : '加到日历，'}${/到期$/.test(x.name) ? '到期前' : '提前'} ${at(x)} 天说一声` : ''}`)].filter(Boolean).join('；')}。`;
}
export function NextAsk(p: AskOf) {
  const { name, event, date, at, today, again } = p, id = `${name}|${date}`;
  const [st, setSt] = useState(() => askState(p));
  const put = (v: string) => putAsk(id, v);
  const [inCal] = useState(() => (event === 'titou' && !again && /^历\|(.+)/.exec(readAsk()[id] ?? '')?.[1]) || ''); // 下回那天放过日历的，做完了说一声（38i-8）
  const [jia] = useJia();
  const cut = useRemote(event === 'titou' && st === 'ask' ? `cut:${date}|${today}|${JSON.stringify(jia)}` : null, async () => (await nextCut(date, today)) ?? null).data;
  // 半年的先列出来是哪几天，再点（N16i-1）；还没取到的，点的时候再取
  const [inAll, setInAll] = useState(false), all = useRemote(cut ? `cuts:${(cut.later ?? cut).date}|${JSON.stringify(jia)}` : null, () => cutMonths((cut!.later ?? cut!).date, 5)).data;
  const [more, setMore] = useState(false); // 同一天还借给了别人
  const qs = more ? [{ what: DEBT, ask: '说好哪天还' } as NextDay] : ((xs) => (p.again ? [...xs.filter((q) => q.what.startsWith(name)), ...xs.filter((q) => !q.what.startsWith(name))] /* 从哪门点进来，哪门排第一（L01i-6） */ : event === 'kaoshi' && at === 'pin' ? xs.filter((q) => q.what.startsWith(name)) /* 还没考的只问这一门 */ : xs))(nextDays(name, event, today, date)), waitN = /考研|初试/.test(name) ? 56 /* 二月下旬才出分 */ : 14;
  const [on, setOn] = useState<Record<string, string>>({});
  const [mon, setMon] = useState<Record<string, boolean>>({});
  const [owe, setOwe] = useState<Owe>({});
  const [said, setSaid] = useState<KeptDate[]>([]);
  // 日历链接总在 Safari 里开，存的要是在主屏幕图标那边，填在这里图标里看不到（N01g-1）；这里没存着的，上面那张卡已经说了
  const [icon] = useState(() => /[?&]from=cal/.test(location.hash) && iosSafari() && comingDates('').some((x) => x.name === name && x.date === date));
  const show = st === 'ask' && (event !== 'titou' || !!cut); // 理发：没取到哪天合适就不问，不拿随便一天充数
  useEffect(() => { if (show && !readAsk()[id]?.startsWith('wait|') /* 说过还不知道的，看一眼不算答了 */) put(`${at}|${today}`); }, [show]); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  // 网页 7 天没开就清掉，光说「再问」问不到人（r06-31-1）：给一条加到日历的
  if (st === 'wait') { const w = readAsk()[id] ?? '', d = skipNian(w.startsWith('wait|') ? w.slice(5) : plus(today, waitN)); return <><p role="status">{tidy(`好，${when(d, today)}再问一声。`)}<button type="button" className="dj-inline" onClick={() => setSt('ask')}>现在就记</button></p><AskLater of={name} date={date} d={d} today={today} /></>; }
  if (inCal) return <p role="status">{tidy(`下回 ${inCal}，已经在手机日历里了。`)}</p>;
  if (!show) return null;
  // 当天晚上先记了成绩、点了不用的，这件就算办完了
  const over = () => { if (at === 'done' && !answerOf({ name, date }) && comingDates('').some((x) => x.event === event && x.name === name && x.date === date)) setAnswer({ name, date }, 'seen'); };
  const no = <button type="button" className="is-quiet" onClick={() => { put('x'); over(); setSt('off'); }}>不用</button>;
  const cal = (title: string, xs: KeptDate[], label = cut ? `${mdOf(xs[0].date)}加到日历` /* 上面那颗是这一回的，写清是哪天（N16-19） */ : '加到日历') => <CalendarButton label={label} name={title} days={async () => { const note = cut ? [await calNote('titou', '理发', xs[0].date), ...(xs[0].date === cut.date ? [cut.work, cut.rush, cut.dark, cut.zheng] : [])].filter(Boolean).join('。') : ''; return xs.map((x) => (x.hash?.startsWith('#/pick') ? { title: x.name, date: x.date, url: `${shareBase()}${x.hash}`, ...(note ? { note } : {}), ...(cut && daysTo(x.date, today) > (cut.rush ? 7 : 3) ? { ahead: cut.rush ? 7 : 3 } : {}) /* 要先约的（r02、N16） */ } : memoIcs(x))); }} done={cut ? () => put(`历|${xs[0].date === cut.date ? cut.say : cut.later!.say}`) : () => xs.forEach((x) => putAsk(`历|${x.name}|${x.date}`, today)) /* 「我的」那边写「已放进」（N01f-4） */} />;
  const cutHash = (d: string, say: string) => `#/pick?e=titou&m=${d.slice(0, 7)}&d=${d}&n=${encodeURIComponent('该理发了')}&from=cal${/\d 点/.test(say) ? `&at=${encodeURIComponent(say.replace(/^.*[）一二三四五六日]\s*/, ''))}` : ''}`; // 日历里写的是几点，资料清掉了也说得出（38h-7）
  const half = async () => { const x = cut!.later ?? cut!, xs = [{ date: x.date, say: x.say }, ...all ?? await cutMonths(x.date, 5)]; return xs.map((y) => ({ title: `该理发了：${y.say.replace('） ', '）')}合适`, date: y.date, url: `${shareBase()}${cutHash(y.date, y.say)}`, ahead: 7 })); };
  if (cut) {
    const x = cut.later ?? cut, whys = (all ?? []).flatMap((y) => y.why ?? []).map((t) => [t.slice(0, t.indexOf('月') + 1), t.slice(t.indexOf('月') + 1)]), why = [...new Set(whys.map(([, t]) => t))].map((t) => `${whys.filter(([, v]) => v === t).map(([m]) => m).join('、')}${t}`) /* 「4月、8月没有合适的周末」 */, one = (y: { date: string; say: string }) => cal('该理发了', [{ name: `该理发了：${y.say.replace('） ', '）')}合适`, date: y.date, hash: cutHash(y.date, y.say) }], cut.later && `${mdOf(y.date)}加到日历`);
    // 一件事一行，各配一颗按钮（N16i-4）
    return <div className="next-ask" role="group" aria-label="下回哪天剪">
      <p>{tidy(`下回 ${[`${cut.say}剪合适`, cut.work].filter(Boolean).join('，')}。${[cut.dark, cut.rush, cut.skip, !cut.later && cut.zheng].filter(Boolean).map((t) => `${t}。`).join('')}`)}</p><div className="home-acts">{one(cut)}</div>
      {cut.later && <><p>{tidy(`${cut.zheng.replace(/，[^，]*$/, '')}：${cut.later.say}。`)}</p><div className="home-acts">{one(cut.later)}</div></>}
      <p>{tidy(`往后半年每月一次，提前一周说${all?.length ? `：${[{ date: x.date }, ...all].map((y) => `${mdOf(y.date)}（${weekOf(y.date)}）`).join('、')}。${why.map((t) => `${t}。`).join('')}` : '。'}`)}</p><div className="home-acts"><CalendarButton label="半年的一起放" name="往后半年理发" days={half} done={() => { put(`历|${x.say}`); setInAll(true); }} /></div>
      {!inAll && no /* 都放好了，不再问「不用」（N16i-P1） */}
    </div>;
  }
  const got = said.length > 0 && <><p role="status">{tidyUser(keptSay(said, today))}</p>{hasNativeBridge() ? <RemindMe kind="picked" how="到日子说一声" /> : <div className="home-acts">{cal(said[0].name, said)}</div>}<YueAgain key={said[0].date} date={said[0].date} today={today} /></>;
  if (!qs.length) return got ? <div className="next-ask">{got}{said[0].name === DEBT && <button type="button" className="is-quiet" onClick={() => { setOwe({}); setMore(true); }}>还借给了别人？再记一笔</button>}</div> : null;
  const save = () => {
    const xs = qs.flatMap(({ what, every }): KeptDate[] => { const d = on[what] ?? ''; return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= today ? [{ name: what, date: d, hash: `#/today?d=${d}`, ...(mon[what] ?? every ? { every: true as const } : {}), ...(what === DEBT ? { ...oweOf(owe), from: date } : {}) }] : []; });
    // 入职那天有自己的一套准备，记成那件事，不当随手一条
    if (qs[0].what === '入职') { if (xs.length && fixDay('shangren', xs[0].date)) { over(); setSaid(xs.map((x) => ({ ...x, hash: `#/pick?e=shangren&m=${x.date.slice(0, 7)}&d=${x.date}&from=cal` }))); } return; }
    if (xs.length && keepDates('next', [...(readKept().next ?? []).filter((k) => fresh(k, today) && !xs.some((x) => x.name === k.name && k.name !== DEBT /* 一人一行，不顶掉上一笔（32i-1） */)), ...xs])) { over(); setOn({}); setMore(false); setSaid([...said, ...xs]); }
  };
  return (
    <div className="next-ask home-form" role="group" aria-label={qs.map((q) => q.ask).join('、')}>
      {icon && <p>{tidy('加过主屏幕的，从图标打开再记，都在那边。')}</p>}
      {got}
      {qs.map((q) => <Fragment key={q.what}>{q.what === DEBT && <OweBoxes v={owe} set={setOwe} />}<label><span>{`${q.ask}？${qs.length > 1 ? '' : '记一下'}`}</span><DateBox type="date" min={date > today ? date : today} value={on[q.what] ?? ''} onChange={(e) => setOn({ ...on, [q.what]: e.target.value })} /></label>
        {q.every !== undefined && <label className="next-tick"><input type="checkbox" checked={mon[q.what] ?? q.every} onChange={(e) => setMon({ ...mon, [q.what]: e.target.checked })} /><span>每月都记</span></label>}</Fragment>)}
      <div className="home-acts"><button type="button" disabled={!Object.values(on).some(Boolean)} onClick={save}>记下</button>{event === 'kaoshi' && at === 'done' && <button type="button" onClick={() => { put(`wait|${plus(today, waitN)}`); over(); setSt('wait'); }}>还不知道</button> /* 考研要到二月才出分（r06-N2） */}{no}</div>
    </div>
  );
}
type Owe = { who?: string; n?: string };
const oweOf = ({ who, n }: Owe): Pick<KeptDate, 'who' | 'n'> => { const w = cleanName(who ?? ''), m = Number((n ?? '').normalize('NFKC').replace(/[,\s元块]/g, '').replace(/万$/, 'e4')); return { ...(w ? { who: w } : {}), ...(m > 0 && m < 1e8 ? { n: Math.round(m) } : {}) }; };
/** 借给谁、多少：都可以空着（N32-21）。 */
const OweBoxes = ({ v, set, left }: { v: Owe; set: (v: Owe) => void; left?: boolean }) => <>
  {!left && <Say who max={NAME_MAX} value={v.who ?? ''} onValue={(who) => set({ ...v, who })}>{(box, help) => <><label><span>{tidy('借给谁（可以不填）')}</span><input {...box} placeholder="如：阿强" /></label>{help}</>}</Say>}
  <label><span>{tidy(left ? '还剩多少元（可以不填）' : '多少元（可以不填）')}</span><input value={v.n ?? ''} inputMode="numeric" maxLength={30} onChange={(e) => set({ ...v, n: e.target.value })} /></label><Heard text={v.n ?? ''} />
</>;
const MIAN = `#/pick?e=kaoshi&huan=1&n=${encodeURIComponent('面试')}`;
/** 考完一场：下一场哪天（L01）。 */
const NextExam = ({ name }: { name: string }) => <p><a href={/面试/.test(name) ? MIAN : '#/pick?e=kaoshi&huan=1'}>{withGo(`还有下一场${/面试/.test(name) ? '' : '考试'}？记一下哪天`)}</a></p>;

/**
 * 办完那张卡，只此一张（L01-M、N01-17）：提前点「已经办完了」、答完顺不顺利、从日历或「我的」点回过去那天、首页点「考过了」，都是它。
 * 一句收尾，问一句，给下一件。say 不给就写是哪天；away：这台设备上没存着这一天（从日历点回来的），不说「记在我的里」。children 排在头一句下面（记成纪念日）。
 */
const LOVE = /表白|告白|求婚|复合/;
/** 考完那天就问哪天回家、开学哪天（r06h）：原来压在填完成绩后面。高考、中考问志愿哪天填；NO_TERM 的不问。 */
function AfterExam({ name, today, late, home }: { /** 到家那天问的：没答的留到第二天（homeLine.ts termAsk） */ home?: string; name: string; today: string; /** 成绩都出来了：考研二月才出分，寒假早回过家了（06i-3） */ late?: boolean }) {
  const [jia] = useJia(), grown = meBirth(jia), kept = readKept().next ?? [], [on, setOn] = useState<Record<string, string>>({}), [said, setSaid] = useState(''), [put, setPut] = useState<Coming[]>([]);
  const [qs] = useState((): [string, string][] => {
    if (NO_TERM.test(name) || (grown && Number(today.slice(0, 4)) - Number(grown.slice(0, 4)) > 26)) return [];
    const xs: [string, string][] = /高考|中考/.test(name) ? [['填志愿', '哪天填志愿？']] : [...((late && /考研|初试/.test(name)) || comingDates('').some((x) => x.event === 'chuxing' && (x.date >= today || (HOMING.test(x.name) && daysTo(today, x.date) <= 60)) /* 要出门的、刚回过家的 */) ? [] : [['回家', '哪天回家？'] as [string, string]]), ['开学', '开学哪天？']];
    return xs.filter(([w]) => !kept.some((k) => k.name === w && k.date >= today) && readAsk()[`考完${w}`] !== 'x');
  });
  useEffect(() => { if (home && qs.length && !readAsk()[home]) putAsk(home, today); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (said) return <div className="next-ask"><p role="status">{tidy(said)}</p>{put.length > 0 && (hasNativeBridge() ? <RemindMe kind="picked" how="前一晚、当天说一声" /> : <CalendarButton label="加到日历" name={put[0].name} days={() => import('../services/pickedIcs').then((m) => m.pickedIcs(put, jia))} />)}</div>;
  if (!qs.length) return null;
  const save = () => {
    const xs = qs.filter(([w]) => (on[w] ?? '') >= today), ks = xs.filter(([w]) => w !== '回家').map(([w]): KeptDate => ({ name: w, date: on[w], hash: `#/today?d=${on[w]}` }));
    if ((on['回家'] ?? '') >= today && !fixDay('chuxing', on['回家'], '回家')) return setSaid(NO_SAVE);
    if (ks.length && !keepDates('next', [...(readKept().next ?? []).filter((k) => !ks.some((x) => x.name === k.name)), ...ks])) return setSaid(NO_SAVE);
    setPut(comingDates(today).filter((x) => on[x.name] === x.date));
    setSaid(`记下了，${xs.map(([w]) => `${w} ${when(on[w], today)}`).join('，')}，首页会倒数。`);
  };
  return (
    <div className="next-ask home-form" role="group" aria-label="考完以后">
      {qs.map(([w, q]) => <label key={w}><span>{q}</span><DateBox type="date" min={today} value={on[w] ?? ''} onChange={(e) => setOn({ ...on, [w]: e.target.value })} /></label>)}
      <div className="home-acts"><button type="button" disabled={!Object.values(on).some((d) => d >= today)} onClick={save}>记下</button><button type="button" className="is-quiet" onClick={() => { qs.forEach(([w]) => putAsk(`考完${w}`, 'x')); setSaid('好，不问了。'); }}>不用</button></div>
    </div>
  );
}
/** 满月酒、剃胎头、百日宴是给哪个宝宝办的：出生那天。办完接着百日、周岁（N27-4）。 */
const kidOf = (name: string, date: string) => { const s = loadStore(); return /满月酒|剃胎头|百日宴/.test(name) ? (s.sets[s.cur]?.kids ?? []).map((k) => k.birth).find((b) => /^\d{4}-\d{2}-\d{2}$/.test(b) && b <= date && daysTo(date, b) < 180) : undefined; };
function DoneCard({ item: { name, date, event, sang }, today, say, away, focus, bare, jot, children }: { /** 从日历「成绩哪天出？记一下」点进来的：要记的那几格直接摊开，排在最前（01i-2） */ jot?: boolean; focus?: boolean; /** 同一张单子里后面还有一件办完的，收尾的话留给它说（16g-H） */ bare?: boolean; item: Pick<LineItem, 'name' | 'date' | 'event' | 'sang'>; today: string; say?: string; away?: boolean; children?: ReactNode }) {
  const kid = kidOf(name, date), said = useRef<HTMLHeadingElement>(null);
  // 自家办的酒席，办完头一条先记谁随了多少，事由、日期替他填好（N19f-1）
  const gift = giftOf(name, sang), temple = TEMPLE.has(event), again = isAgain({ name, event, sang });
  const [baby] = useState(() => !!kid && babyOn());
  const [busy] = useState(() => temple || askState({ name, event, date, at: 'done', today }) === 'ask'); // 正问着付款、成绩的，过年、生日下回再问
  const [term] = useState(() => termOf({ name, date, event }));
  const [score] = useState(() => isScoreDue({ name, date, event }, today) || (event === 'kaoshi' && !examRun(name).length && isOut({ name, date }, today))), [run] = useState(() => (event === 'kaoshi' ? examRun(name) : []));
  const mian = event === 'kaoshi' && !/面试|见工/.test(name) ? openDates(today).find((x) => x.event === 'kaoshi' && /面试/.test(x.name) && x.date > date) : undefined; // 从考研那条日历点回来，复试已经定了的写在头里（06j-1）
  const fill = score ? <Pass item={{ name, date, of: name }} today={today} /> : <><NextAsk name={name} event={event} date={date} at="done" today={today} again={jot} />{run.length > 0 && <Scores run={run} today={today} />}</>;
  useEffect(() => { if (focus) said.current?.focus({ preventScroll: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 按了「顺利」，按钮没了，读屏停到这一句（r29-新2）
  return (
    <div className={`next-thing${sang ? ' is-sang' : ''}`}>
      <h3 tabIndex={-1} ref={said}>{tidyUser((score ? undefined : say) /* 两个月后来问成绩的，不再说「考完就好」（06i-3） */ ?? `${name}，${dayOf(date, today)}（${weekOf(date)}）${isCare(name, event) ? `。${doneSay(name, sang, event)}` : ''}。`)}</h3>
      {children}
      {away && mian && <p><a href={mian.hash}>{withGo(`${mian.name}已定 ${mdOf(mian.date)}（${weekOf(mian.date)}）`)}</a></p>}
      {!sang && (SEEN.test(name) || (isFish({ event }) && answerOf({ name, date }) === 'ok')) && <SeenNote x={{ name, date, event }} today={today} />}
      {(jot || event === 'kaoshi' /* 标题问的是成绩，头一格就是成绩：回家、开学在后（L01j-1） */) && fill}
      {gift && <p><a href={giftHash(name, date)}><b>{tidy('谁随了多少，记一笔')}</b><span className="go" aria-hidden="true"> ›</span></a> <small>{tidy('下次好还')}</small></p>}
      {again && <TempleNext event={event!} name={name} date={date} today={today} />}
      <AskCut event={event} name={name} at="done" today={today} />
      {event === 'kaoshi' && !score /* 两个月后先问成绩，出了再问回家、开学 */ && !moreAfter({ name, date, event }) && <AfterExam name={name} today={today} late={daysTo(today, date) > 40} />}
      {!jot && event !== 'kaoshi' && fill}
      {event === 'kaoshi' && !SCHOOL.test(name) && !score && !moreAfter({ name, date, event }) /* 下一场早记好了 */ && <NextExam name={name} />}
      {term && <AfterExam home={termKey({ name, date })} name={term.name} today={today} /* 考完放假回家的，到家那天接着问哪天开学：一直到出成绩，中间没有一样叫他回来（06i） */ />}
      {event === 'chuxing' && name !== '返程' && <TripNext date={date} today={today} />}
      {event === 'chuxing' && name === '返程' && <TripNext date={trips().filter((x) => x.date <= date).at(-1)?.date ?? date} today={today} />}
      {(/约会|相亲/.test(name) ? !!closeTa() : LOVE.test(name) && answerOf({ name, date }) === 'ok' /* 「再等等」的不问哪天在一起 */) && <Together name={closeTa()?.name ?? 'TA'} today={today} since={LOVE.test(name) ? date : undefined} />}
      {kid ? <NextSteps name={name} date={kid} today={today} chain="baby" /> : <NextSteps name={name} date={date} today={today} event={event} />}
      {baby && <BabyAsk />}
      {!sang && !kid && !temple && event !== 'qiyue' /* 签完约接的是付款、交房，不接理发、约人（N30-5） */ && (VAX.test(name) || !isCare(name, event)) && <NextFew today={today} event={event} />}
      {sang && <AskFest today={today} />}
      {away ? !hasNativeBridge() && <KeepNote /> : !bare && <>{!sang && !baby && !LOVE.test(name) /* 刚在一起的，接「哪天在一起的」，不接小年（05d-4） */ && !isCare(name, event) && (awayNian(today) /* 人在国外的，除夕几点打电话一直留着，不等下回（32h-3） */ || (!busy /* 一回只问一件 */ && !quickOk(name, date, today, event, sang))) && <NianNext today={today} />}{!busy && !baby && <QuickFamily name={name} date={date} today={today} event={event} sang={sang} />}<InMine /></>}
    </div>
  );
}

/** 把领证、搬家那天记成纪念日；离开首页以后「我的」里办过的事还能记（r15-N3）。 */
export function Anniv({ name, date, event, mine }: { name: string; date: string; event?: string; mine?: boolean }) {
  const chain = chainOf(name, event), kind = chain && ANNIV[chain], [saved, setSaved] = useState(false);
  const had = !!kind && readFamily().some((x) => x.kind === kind && x.from === date);
  if (!kind || (mine && had && !saved)) return null;
  return saved || had ? <p role="status">{tidy('记下了，每年快到这天告诉你。')}{!mine && <a href="#/wode">家里的日子<span className="go" aria-hidden="true"> ›</span></a>}</p>
    : <div className="home-acts"><button type="button" className={mine ? undefined : 'is-main'} onClick={() => setSaved(addFamily([{ kind, name: '', m: Number(date.slice(5, 7)), d: Number(date.slice(8)), from: date }]))}>{`把${name}这天记成纪念日`}</button></div>;
}
const QUICK = 'huangli.askfamily.v1';
/** 没点「不用」的，隔三天跟着下一件再问一次，一共两次（D-0047 第 126 条）。was 是上回哪天、跟着哪件问的；第二回的前面带「2|」。 */
const again2 = (was: string | null, key: string, today: string) => !was || was === key || was === `2|${key}` || (/^\d{4}-/.test(was) && daysTo(today, was.slice(0, 10)) >= 3);
const mark2 = (was: string | null, key: string) => (!was || was === key ? key : `2|${key}`);
/**
 * 「顺手记一个」（D-0042 X-1）：定好日子、办完一件以后，请他留一样每年用得上的。只出一次：头一回跟着哪件事出来，就只在当天、那件事下面；点了「不用」就再不出。
 * 已经记过家里日子的、看病手术、丧事不出。
 */
export function quickOk(name: string, date: string, today: string, event?: EventId, sang = false): boolean {
  if (sang || isCare(name, event)) return false;
  try {
    const was = localStorage.getItem(QUICK), s = loadStore();
    return again2(was, `${today}|${name}|${date}`, today) && !readFamily().length && !(s.sets[s.cur]?.elders ?? []).some((e) => e.lunar);
  } catch { return false; }
}
/** row：上面已经有一样在问的，这一件只写成一行，不再摆一个问框（定个理发，底下两个灰框）。 */
export function QuickFamily({ name, date, today, event, sang, onSaved, row }: { row?: boolean; name: string; date: string; today: string; event?: EventId; sang?: boolean; onSaved?: () => void }) {
  const [st, setSt] = useState<'ask' | 'form' | 'off'>(() => (quickOk(name, date, today, event, sang) ? 'ask' : 'off'));
  const [who, setWho] = useState('');
  const [[m, d], setMd] = useState(['', '']);
  const [err, setErr] = useState('');
  const [said, setSaid] = useState('');
  const keep = (v: string) => { try { localStorage.setItem(QUICK, v); } catch { /* 记不下，下次再出一回 */ } };
  useEffect(() => { if (st === 'ask') keep(mark2(localStorage.getItem(QUICK), `${today}|${name}|${date}`)); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在头一次出来时记
  if (said) return (
    <div className="next-quick">
      <p role="status">{tidyUser(said)}</p>
      {hasNativeBridge() ? <RemindMe kind="birth" /> : <KeepNote cal={{ label: '加到日历，往后 5 年', name: '家里的日子', days: () => familyIcs(readFamily(), today) }} />}
      <a href="#/wode">再记一个，或发给家人<span className="go" aria-hidden="true"> ›</span></a>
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
    <div className={`next-quick${row && st === 'ask' ? ' is-row' : ''}`}>
      <button type="button" className="next-link" aria-expanded={st === 'form'} onClick={() => setSt(st === 'form' ? 'ask' : 'form')}>{withGo(`${event === 'chuxing' && date <= today ? '见着爸妈了？问一声农历生日' : '顺手记一个：爸妈的农历生日'}，每年是公历几号替你算好`)}</button>
      {st === 'form' && <div className="home-form">
        <Say who max={NAME_MAX} value={who} onValue={setWho}>{(box, help) => <><label><span>谁的生日</span><input {...box} placeholder="如：妈妈" /></label>{help}</>}</Say>
        <LunarMd m={m} d={d} set={(a, b) => setMd([a, b])} />
        {err && <p role="alert">{tidy(err)}</p>}
        <div className="home-acts"><button type="button" className="is-main" onClick={save}>记下</button></div>
      </div>}
      {!row && <button type="button" className="is-quiet" onClick={() => { keep('x'); setSt('off'); }}>不用了</button>}
    </div>
  );
}

/** 不想让旁人看见是什么事的，自己勾（r15-N2：领证的提醒在单位响）。看病、辞职、表白这类本来就不写：说一声，不怕人看见的能改（r10h-7）。 */
function HushIt({ name, event }: { name: string; event?: EventId }) {
  const [on, setOn] = useState(() => hushed(name));
  if (isLockWord(name, event)) return !hasNativeBridge() || readRemind().full ? null : <p><small>{tidy('锁屏上不写是什么事')}</small> <a href="#/tixing?to=picked">{withGo('要写明')}</a></p>;
  return <label className="next-hush remind-switch">{/* 开关，不是待办的方框（007-1） */}<span>{tidy(hasNativeBridge() ? '锁屏和桌面上只写日期，不写是什么事' : '手机日历里不写是什么事，点开才看得到')}</span><input type="checkbox" role="switch" checked={on} onChange={() => { if (setHushed(name, !on)) { setOn(!on); window.dispatchEvent(new Event(AFTER_EVT)); } }} /></label>;
}

/** 换过日子的，手机日历里旧的那条（r12-N1）。 */
function OldCal(x: { name: string; event?: EventId; date: string }) {
  const [o, setO] = useState(() => oldDay(x));
  return o ? <p role="alert">{tidy(`手机日历里还有原来${dayOf(o, nowClock().day)}那条，会照响，记得删掉。`)}<button type="button" className="dj-inline" onClick={() => { clearOld(x); setO(undefined); }}>删好了</button></p> : null;
}

/** 「就定这天」下面这一块：几点好、冲谁、到时提醒、准备、接下来。 */
export function NextThing({ name, date, today, event, sang = false, hash = '', remind, noCal = false, acts }: { /** 换一天、取消定日那排：放在「挑几点」下面、清单上面 */ acts?: ReactNode; name: string; date: string; today: string; event?: EventId; sang?: boolean; hash?: string; /** App 里「到时提醒」那块：不在「定好的日子」里的，自己给 */ remind?: ReactNode; /** 家里的日子里已经能加到日历的（忌日）：这里不再给一颗，免得日历里两条 */ noCal?: boolean }) {
  const [jia] = useJia();
  const facts = factKey(event, jia); // 改了「我家」、换了哪一处房子，几点好当场重算（盲审七 y01f-1）
  const [quick, setQuick] = useState(false);
  const [redo, setRedo] = useState(false);
  const [here, setHere] = useState(false); // 日历是在这张卡上加的，那颗钮自己有回话
  // 放过了（或从日历点回来的）、就是今天的，不再给「加到日历」（r02-M）；刚在这里点完的，那颗按钮和它说的话留着
  const mark = `历|${name}|${date}`, had = useMemo(() => calIn({ name, date, event }) /* 年后开工这类没有事项的，也记着放过了（34d-5） */, [event, date]) && !redo;
  // 加到日历以后又填了生日、改了家里的，钟点变了：日历里那条不会自己改（r36-A：日历叫他 11 点搬，正好冲他）
  const was = had && event && date !== today ? calHour(event, date) : undefined;
  const now = useRemote<string>(was !== undefined ? `calhour:${event}|${date}|${name}|${facts}` : null, () => import('../services/pickedIcs').then((m) => m.pickedIcs([{ name, date, event, hash }], jia)).then(async (x) => x[0]?.hours ?? (await whyOf(event!, date, jia) /* 网断了这里会报错，不当成「没有钟点」 */, ''))).data;
  const stale = was !== undefined && now !== null /* 还没取回来：不比（r28j-1） */ && now !== was;
  const car = useDrive(), { daily, picked } = useRemind();
  const bed = useMemo(() => (chainOf(name, event) === 'bed' && date > today && !comingDates(today).some((x) => x.event === 'jiaqu') ? bedSoon(today) : undefined), [name, event, date, today]);
  const redBox = usePickChanges().some((x) => x.worse && x.event === event && x.date === date); // 红框已说冲谁、最好换，这里不再说「不用赶」（N32-6）
  const onSheet = event ? undefined : comingDates(date).find((x) => x.sheet && x.date === date && x.name === name); // 自己家的日课单上定的
  const hour = useRemote<string>(event || onSheet || OWN_AT[name] ? `picked:${event}|${date}|${name}|${onSheet?.hour ?? ''}|${facts}` : null, () => (onSheet ? sheetHour(onSheet) : hourAll({ event, name, date }).then((h) => h || (date === today ? hourLeft({ event, name, date }) : '')) /* 当天过了好钟点，还剩哪段和首页一样写（盲审六 x06f-7） */));
  const am = useRemote<string>(event === 'jiaqu' && hour.data ? `am:${date}|${name}|${hour.data}|${facts}` : null, () => amSay({ event, name, date }, hour.data!));
  const clash = useRemote<string>(event && !sang ? `same:${event}|${date}|${name}|${comingDates(today).filter((x) => x.date === date).map((x) => x.name)}|${facts}` : null, () => sameHour({ event, name, date }, today)).data;
  const [tick, setTick] = useState(0); // 勾掉了早办的几样，后面少响几次：那句跟着变
  const rings = useRemote<string>(hasNativeBridge() ? `rings:${event}|${date}|${name}|${today}|${daily}|${tick}|${event === 'chuxing' ? JSON.stringify(car) : ''}` : null, () => whenSay({ name, date, event }));
  const says = [event === 'chuxing' && goAt(date, car) ? '' : hour.data /* 填了几点走的，下面那格说（N12-G） */, clash, am.data ?? amLocal(event, name, hour.data ?? ''), event && !redBox && chongSay(date, today, sang, false, event)].filter(Boolean).join('。');
  // 同一件定了几天的（考两天、去程返程），一次全放进去（r06-N1）
  const nian = useMemo(() => !sang && !calFrom.size && !isCare(name, event) && event !== 'kaoshi' /* 考前不拿过年分心 */ && nianOn(today) && (awayNian(today) || !quickOk(name, date, today, event, sang)), [name, date, today]); // eslint-disable-line react-hooks/exhaustive-deps -- 打开时定下问哪一件，记完了不换
  const asked = useMemo(() => askState({ name, event, date, at: 'pin', today }) === 'ask', [name, date, today]); // eslint-disable-line react-hooks/exhaustive-deps -- 打开时定下
  const calRow = <p role={stale ? 'alert' : 'status'}>{tidy(stale ? `手机日历里那条${was ? `写的还是${was.split('（')[1]?.replace(/，.*$|）.*$/, '') ?? was}` : '没写钟点'}，${now ? '现在算的不一样了' : '那段现在不合适了'}：` : calSaid.get(`${event}|${date}`) ?? '已加到日历。')}<button type="button" className="dj-inline" onClick={() => setRedo(true)}>{stale ? '点这里换掉' : '再加一次'}</button>{stale && tidy('。换好看一眼日历，要是有两条，删掉旧的。') /* 有的日历不认是同一条（r36d-1） */}</p>;
  const calLine = here ? undefined : calSaid.get(`${event}|${date}`), inC = had || !!calLine;
  const mind = remind !== undefined ? remind : date === today && (!picked || !rings.data) /* 当天的不问要不要提醒（r21-30-5）；都响完了也收起（r35e-2） */ ? null : <RemindMe kind="picked" cal={calLine || here || stale ? '' : inC ? '已经放进手机日历了。' : undefined} how={rings.data ?? '\u00a0' /* 还在问排了哪几条，先占一行 */} />;
  const same = event ? openDates(today).filter((x) => x.event === event) : [], put = same.some((x) => x.date === date) && same.length > 1 ? same : [{ name, date, event, hash }];
  const hush = (!sang || isLockWord(name, event)) && (isLockWord(name, event) ? !!picked : hasNativeBridge() || date > today) /* 当天没有放日历的按钮，这个勾管不着什么（r02f-6）；紧跟着提醒那行（r15-N10） */ && <HushIt name={name} event={event} />;
  const unit = new Set(put.map((x) => x.date)).size < put.length ? '件' : '天'; // 领证、婚礼同一天的
  const cal = { label: put.length > 1 ? `${put.length} ${unit}都加到日历，到时提醒` : '加到日历，到时提醒', name, says: calSays(put, true /* 定了几天的，上面列着 */, !!hush && !isLockWord(name, event)), days: () => import('../services/pickedIcs').then((m) => m.pickedIcs(put, jia)), auto: redo, ...(event ? {} : { done: () => putAsk(mark, today) }) };
  return (
    <div className={`next-thing${sang ? ' is-sang' : ''}`}>
      {says ? <p className="next-says">{tidyUser(`${says}。`)}</p> : hour.loading && <p className="next-says" aria-hidden="true">&nbsp;</p> /* 几点好还在取，先占一行 */}
      {bed && date < bed.from && <p>{tidyUser(bed.say)}</p>}
      {event === 'chuxing' && date >= today && !isOver({ name, date, event }) /* 晚上早出了门，不再问几点走（r35e-2） */ && <GoClock date={date} />}
      {hasNativeBridge() && (stale ? calRow /* 上面红框说「下面点一下就换」，App 里原来没有这一行 */ : calLine && <p role="status">{tidy(calLine)}</p>)}
      {hasNativeBridge() ? <><div className="next-two">{!inC && !here && mind}{!inC && !noCal && date !== today && <div className="home-acts"><CalendarButton {...cal} label={put.length > 1 ? `${put.length} ${unit}都加到日历` : '加到日历'} once done={() => { cal.done?.(); setHere(true); }} /></div> /* 原来只在一屏多以下的月历底下有（盲审七 y01f-9） */}</div>{(inC || here) && mind}{acts /* 主按钮在前，换一天这几颗小字跟在后面（盲审六 x23f-5） */}<AskCut event={event} name={name} at="pin" today={today} />{hush}{!sang && !isCare(name, event) && <TearGo />}</> : date === today || noCal ? <>{acts}</> : had ? <>{acts}{calRow}{hush}<KeepNote /></> : quick ? <><CalendarButton {...cal} />{acts}{hush}</> : <><KeepNote cal={cal} under={hush} />{acts}</>}
      {redo && <p>{tidy('换好看一眼日历，要是有两条，删掉旧的。') /* 正要换的时候这句不能没了（r36e-2） */}</p>}
      {!sang && <YueAgain key={`yue${name}${date}`} date={date} today={today} />}
      <OldCal key={`old${name}${date}`} name={name} event={event} date={date} />{/* App 也只有写入权限，删不了旧的那条（盲审六 x58f-1） */}
      <NextAsk key={`ask${name}${date}`} name={name} event={event} date={date} at="pin" today={today} />
      <PrepList key={name + date} name={name} event={event} date={date} today={today} onTick={() => setTick((n) => n + 1)} />
      <NextSteps name={name} date={date} today={today} event={event} />
      {!event && /^(年后开工|放假收工)$/.test(name) && <p><a href="#/wode?to=year">{withGo('店里、厂里一年还有这几件，一次加到日历')}</a></p> /* 藏在「我的」里，定好这一件时才想得到（r34i） */}
      {/* 别的事放后面，一回只问一件（r12c-4、r02-W：剪个头问了四回） */}
      {nian ? !asked && <NianNext today={today} /> : <QuickFamily name={name} date={date} today={today} event={event} sang={sang} onSaved={() => setQuick(true)} row={asked} />}
      {/* 立碑这类：过世那天多半就在手边，告诉他忌日也能记（19-A）；丧事本身的上面已有 */}
      {sang && !/^(shoumu|shengji|caishouyi)$/.test(event ?? '') /* 给健在的人做的，不提忌日 */ && chainOf(name, event) !== 'sang' && !readFamily().some((x) => x.kind === 'ji') && <p><a href="#/wode?ji=1">{withGo('老人的忌日也能记，每年阴历那天替你算好')}</a></p>}
    </div>
  );
}

/** 「已经办完了」（30 天验收 r16-1）：选哪天办的，记进「办过的事」；成串的接着问顺不顺利、给下一件，看病、手术、丧事只说一句收尾。 */
export function DoneEarly({ item, today, close, top }: { item: Pick<LineItem, 'key' | 'name' | 'date' | 'event' | 'sang' | 'hash'>; today: string; close: () => void; /** 首页那一行眼下写的问话：一样的卡里不再写 */ top?: string }) {
  const [on, setOn] = useState(item.date < today ? item.date : today);
  const [ok, setOk] = useState(item.date === today); // 就是今天的，点一下就记，不再问哪天（N16-8）
  const [err, setErr] = useState('');
  const { name, sang, event } = item;
  const care = isCare(name, event) || VAX.test(name); // 刚点了「打完了」的，不再问「打了吗」
  const mark = () => markDone(item, on, !sang && !care && asks(name, event) ? `done:${today}` : 'seen') || (setErr(NO_SAVE), setOk(false), false);
  useEffect(() => { if (ok) mark(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在点开那一下记
  // 上面那几行收走了，问的那句可能跑到屏幕外面（r20c-8）
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = box.current?.firstElementChild, r = b?.getBoundingClientRect(); if (r && (r.top < 80 || r.top > innerHeight - 120)) b!.scrollIntoView?.({ behavior: scrollBehavior(), block: 'center' }); }, []);
  const undo = <p className="pick-small"><button type="button" className="dj-inline" onClick={() => { undoDone(item, on); close(); }}>点错了，还没办</button></p>;
  if (ok) {
    if (sang || (!care && asks(name, event))) { const q = askSay(name, on === today ? '今天' : on === plus(today, -1) ? '昨天' : dayOf(on, today), sang, event); return <div ref={box} style={{ display: 'contents' }}><AfterAsk item={{ ...item, date: on, of: name, name: q }} today={today} solo={!sang && q === top} />{undo}</div>; }
    return <div ref={box} style={{ display: 'contents' }}><DoneCard item={{ ...item, date: on }} today={today} say={`${doneSay(name, sang, event)}。`} />{undo}</div>;
  }
  const save = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(on) || on > today || daysTo(today, on) > 366) return setErr('选一下是哪天办的。');
    if (mark()) setOk(true);
  };
  return (
    <div ref={box} className="next-thing">{/* 第三十批：问「哪天办的」这一屏原来没挂 box，卡片从两屏长收成一行后，问句留在屏幕上方八百多像素外 */}
      <div className="home-form">
        <label><span>{tidyUser(`${name}，哪天办的`)}</span><DateBox type="date" max={today} value={on} onChange={(e) => setOn(e.target.value)} /></label>
        {err && <p role="alert">{tidy(err)}</p>}
        <div className="home-acts"><button type="button" className="is-main" onClick={save}>记下</button><button type="button" onClick={close}>取消</button></div>
      </div>
    </div>
  );
}
const InMine = () => <p><small>{tidy(location.hash.startsWith('#/wode') ? '记在下面「办过的事」里了，以后想看，翻得到。' /* 人就在「我的」（盲审二 s22m-10） */ : '记在「我的」里了，以后想看，翻得到。')}</small>{!location.hash.startsWith('#/wode') && <> <a href="#/wode?done=1">去看<span className="go" aria-hidden="true"> ›</span></a></>}</p>;

/** 选日子里打开一件办过的：还没答顺不顺利的接着问（16-G），答了留在原处；别的直接给办完那张卡。 */
export function DoneAsk({ item, today, jot, no }: { item: Coming; today: string; /** 点了「没办」：这张卡跟着收起，由外面回一句 */ no?: () => void; /** 从日历「哪天付款？记一下」点进来的：不问顺不顺利，直接给要记的那几格（34d-4） */ jot?: boolean }) {
  const [ask] = useState(() => askList(today).some((v) => v.key === item.key));
  const once = doneOnce(item.name, item.sang, item.event);
  const day = `${item.date.slice(0, 4) === today.slice(0, 4) ? '' : `${item.date.slice(0, 4)}年`}${mdOf(item.date)}`; // 去年的写年份（盲审六 x19m-2）
  const [old] = useState(() => !!once && !item.sang && !answerOf(item)); // 过了好久、一直没答办没办的，不替他说「搬完了」（盲审六 x19m-1）
  return ask ? <AfterAsk item={askItem(item, today)} today={today} jot={jot} /> : old ? <AfterAsk item={{ ...askItem(item, today), of: item.name, name: `原定${day}${shown(item.name)}，办了吗？` }} today={today} jot={jot} no={no ?? (() => {})} /> : <DoneCard item={item} today={today} jot={jot} say={once && `${day}${once[1]}。`} />;
}
/** 办完第二天问一句；丧事不问，只轻轻说一句、给下一个要记的日子。 */
export function AfterAsk({ item, today, onAns, jot, bare, solo, no }: { item: LineItem; today: string; /** 问的是「办了吗」：多一颗「没办」 */ no?: () => void; onAns?: () => void; jot?: boolean; bare?: boolean; solo?: boolean }) {
  const real = item.of ?? item.name;
  const [a, setA] = useState<'' | 'ok' | 'bumpy' | 'moved' | 'seen'>(''), [not, setNot] = useState(false);
  const vax = VAX.test(real), e = errandOf(real, item.event), odd = e.btn[2] !== '改期了'; // 出去玩、见人的：没去成也没关系
  const ans = (x: 'ok' | 'bumpy' | 'moved' | 'seen') => { setAnswer({ name: real, date: item.date }, x); setA(x); onAns?.(); };
  useEffect(() => { if (jot) ans('seen'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (item.sang) return (
    <div className="next-thing is-sang">
      <h3>{tidy(`${item.name}。`)}</h3>
      {nextSangSay(today) && <p>{tidy(`${nextSangSay(today)}。`)}</p>}
      <NextSteps name={real} date={item.date} today={today} />
      {a ? null : <p><button type="button" className="is-quiet" onClick={() => ans('seen')}>知道了</button></p>}
    </div>
  );
  if (not) return <div className="next-thing"><p role="status">{tidy('好，记下没办。')}<button type="button" className="dj-inline" onClick={() => { clearAnswer({ name: real, date: item.date }); setNot(false); }}>撤回</button></p></div>;
  if (!a) return (
    <div className="next-thing">
      <h3 className={solo ? 'sr' : undefined}>{tidy(item.name)}</h3>
      <div className="home-acts">{vax ? <><button type="button" onClick={() => ans('seen')}>打了</button><button type="button" onClick={() => ans('moved')}>改天打</button></> : (['ok', 'bumpy', 'moved'] as const).map((k, i) => <button key={k} type="button" onClick={() => ans(k)}>{e.btn[i]}</button>)}{no && !vax && <button type="button" onClick={() => { setAnswer({ name: real, date: item.date }, 'moved'); setNot(true); no(); }}>没办</button> /* 盲审七 y19f-6 */}</div>
    </div>
  );
  if (a === 'moved') {
    const go = item.event ? `#/pick?e=${item.event}&m=${today.slice(0, 7)}` : item.hash;
    const more = isAgain({ name: real, event: item.event });
    return <div className="next-thing"><p>{tidyUser(vax ? '改天打也行，重新定一天。' : odd ? '没关系，想去了再定一天。' : `${shown(real)}改期了，没关系，重新定一天。`)}<a href={go} onClick={() => {
      if (!item.event) return;
      dropPicked(item.event, item.date, real);
      if (real === '领证') try { localStorage.setItem('huangli.lingzheng', 'true'); } catch { /* 记不下就算了 */ }
    }}>{tidyUser(item.event ? `再挑一天${shown(real)}` : '去改')}<span className="go" aria-hidden="true"> ›</span></a></p>{more && <TempleNext event={item.event!} name={real} date={item.date} today={today} /> /* 没去成的更要下回哪天（39i-3） */}</div>;
  }
  return (
    <DoneCard focus bare={bare} jot={jot} item={{ ...item, name: real }} today={today} say={`${a === 'seen' ? doneSay(real, false, item.event) : e[a === 'ok' ? 'ok' : 'meh'] /* 每件事一句，都在 domain/errand.ts */}。`}>
      <Anniv name={real} date={item.date} event={item.event} />
      {a === 'ok' && /^(cert|wed)$/.test(chainOf(real, item.event) ?? '') && <BeMate today={today} />}
    </DoneCard>
  );
}

/** 「已经生了」（30 天验收 L05-1、L05-7）：选哪天生的，预产期换成真实生日、去掉「家有孕妇」，满月、百日跟着改。 */
export function Born({ due, today, label = '已经生了', done }: { due: string; today: string; label?: string; done?: (said: string) => void }) {
  const [jia, setJia] = useJia();
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(due <= today ? due : today);
  const [err, setErr] = useState('');
  const mine = open ? [] : yunDates(today, due);
  if (!open) return <><button type="button" onClick={() => setOpen(true)}>{label}</button><button type="button" className="is-quiet" data-off={`好，都收起来了${mine.length ? `，${mine[0].name}也不提醒了${mine.some((x) => x.event && inCal(x.event, x.date)) ? '。手机日历里的要自己删' : ''}` : ''}`} onClick={() => { stopYun(mine); setJia(noDue(jia, due)); done?.(''); }}>不用再提了</button> {/* 没留住的，有一个安静的出口，不追问（盲审六 x56m-2）。产检这些一起停，记的不删；点错了有「撤回」（ui/Feel.tsx 认 data-off，盲审七 y56f-11） */}</>;
  const save = () => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d > today) return setErr('这天还没到，选今天或以前的。');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || daysTo(today, d) > 366) return setErr('选一下是哪天生的。');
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
const bornSay = (d: string) => { const [man, bai] = kidMarks(d); return `恭喜！${mdOf(d)}出生，记好了。满月是${mdOf(man[1])}（${weekOf(man[1])}），百日是${mdOf(bai[1])}（${weekOf(bai[1])}）。${((x) => (x ? `满月酒定在${mdOf(x)}，${x < man[1] ? '还没满月，想等满月就换一天' : '是按预产期挑的，不合适就换一天'}。` : ''))(readPicked().manyue?.find((x) => x > d)) /* 按预产期定的酒，生晚了要说一声（盲审六 x18m-3） */}`; };
/** 宝宝从怀着到周岁：满月、剃胎头、百日、周岁串成一条。还没生的按预产期估，不加到日历。 */
export function BabyDays({ today }: { today: string }) {
  const [jia] = useJia();
  const xs = twinsOne((jia.kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && daysTo(k.birth, today) > -366));
  return <>{xs.map((k) => {
    const who = k.name;
    const born = !unborn(jia, k, today), late = !born && k.birth <= today;
    const marks = kidMarks(k.birth).filter(([, d]) => d >= today);
    return (
      <section key={who + k.birth} className="home-days is-card" data-at={kidMarks(k.birth).map(([, d]) => d).join(' ')}>
        <h2>{tidy(`${who}的日子`)}</h2>
        <p><small>{tidy(born ? `${mdOf(k.birth)}出生。` : late ? `预产期${mdOf(k.birth)}，过了 ${daysTo(today, k.birth)} 天。${lateSay(daysTo(today, k.birth))}下面是按预产期估的。` : `预产期${when(k.birth, today)}，还有 ${daysTo(k.birth, today)} 天。`)}</small></p>
        {!born && <div className="home-acts"><Born due={k.birth} today={today} /></div>}
        <NextSteps name={who} date={k.birth} today={today} chain="baby" late={late} />
        {born && babyOn() && <BabyAsk /> /* 办完那会儿没点的，这里还能开（r23f-3） */}
        {born && marks.length > 0 && <CalendarButton label={`${marks.length > 1 ? `${marks.length} 个日子` : marks[0][0]}加到日历`} name={`${who}的日子`} days={() => marks.map(([n, date]) => ({ title: `${who}${n}`, date, ahead: 3, mark: `历|${who}${n}|${date}` }))} />}
      </section>
    );
  })}</>;
}

/** 过了预产期：生日改没改。 */
function BornAsk({ item, today, done, solo }: { item: LineItem; today: string; done: (said: string) => void; solo: boolean }) {
  const [jia, setJia] = useJia();
  const seen = () => setAnswer({ name: item.of!, date: item.date }, 'seen');
  return (
    <div className="next-thing">
      <h3 className={solo ? 'sr' : undefined}>宝宝出生了吗？</h3>
      <p><small>{tidy(`现在记的是预产期${dayOf(item.date, today)}。换成真实的生日，满月、百日才算得准。`)}</small></p>
      <div className="home-acts"><button type="button" onClick={() => { seen(); setJia(bornOn(jia, item.date, item.date)); done(bornSay(item.date)); }}>就是这天生的</button><button type="button" onClick={() => { seen(); done(`好，记着还没生。${lateSay(daysTo(today, item.date))}生了到「我的」，点「已经生了」。`); }}>还没生</button><Born due={item.date} today={today} label="别的日子生的" done={done} /></div>
    </div>
  );
}

/** 定好的那件：明天、今天的说钟点和冲谁；7 天以内的给准备清单。 */
function PickMore({ item, today }: { item: LineItem; today: string }) {
  const [jia] = useJia();
  const n = daysTo(item.date, today);
  const hour = useRemote<string>((n <= 1 || !prepOf(item.name, item.event) /* 没有要备的（理发、染发），先说几点去，不剩一张只有「看那一天」的空卡（38i-排4） */) && (item.event || OWN_AT[item.name]) ? `eve:${item.key}|${factKey(item.event, jia)}` : null, () => hourLine(item));
  const say = [hour.data, n <= 1 && chongSay(item.date, today, item.sang, !item.event && !item.sang && !jotBig({ name: item.name, mine: true }) /* 周年、到期不是办大事 */, item.event)].filter(Boolean).join('。');
  return <><LateNote name={item.name} date={item.date} event={item.event} today={today} />{say && <p>{tidy(`${say}。`)}</p>}<PrepList key={item.key} name={item.name} event={item.event} date={item.date} today={today} brief /></>;
}

/** 出成绩、出结果以后：考过了多半还有面试，面过了等入职（N29-10）。 */
const NextMian = ({ name }: { name: string }) => SCHOOL.test(name) ? null : !/结果/.test(name) && comingDates(nowClock().day).some((x) => /面试/.test(x.name)) ? null /* 下一场已经记了（N29e-1） */ : <p>{/结果/.test(name) ? <a href="#/pick?e=shangren">过了？哪天开始，记一下<span className="go" aria-hidden="true"> ›</span></a> : <a href={MIAN}>后面还有面试的，记一下哪天<span className="go" aria-hidden="true"> ›</span></a>}</p>;
/** 出完成绩，接着的是哪一件（L01-Y：点完「准」就没有下一步，这个网页跟我没关系了）。 */
/** 除夕到初三不去问成绩（N07d-3）：推到初四。 */
const skipNian = (d: string) => { const { eve } = guonian(d); return d >= eve && d < plus(eve, 4) ? plus(eve, 4) : d; };
export function NextOn({ of = '' }: { of?: string }) {
  const mian = /面试|见工/.test(of); // 找工作的不问开学、下一场考试（r30b-4）
  return (
    <div className="next-steps">
      <h3>接下来有哪件？记下来，到时说一声</h3>
      <ul>{([mian ? ['下一场面试', MIAN] : ['下一场考试', '#/pick?e=kaoshi&huan=1'], ...(NO_TERM.test(of) ? [['回家、出去玩', '#/pick?e=chuxing']] : [])]).map(([t, h]) => <li key={t}><a href={h}><b>{t}</b><span className="go" aria-hidden="true"> ›</span></a></li>)}</ul>
      {/* 票多半早买好了：回家和开学一样当场填，不先去挑日子（L01h-2） */}
      <AfterExam name={/高考|中考/.test(of) ? '' : of} today={nowClock().day} late />
    </div>
  );
}
/** 说了哪天再问的，网页给一条加到日历：7 天没开就清掉，光说「再问」问不到人（r06-31-1、06i-2）。 */
function AskLater({ of, date, d, today }: { of: string; /** 考试那天 */ date: string; /** 哪天再问 */ d: string; today: string }) {
  const what = scoreOf(of), mark = `历|${what}|${d}`, [had, setHad] = useState(() => !!readAsk()[mark]); // 刚放好的，按钮和它说的话留着
  if (hasNativeBridge()) return null;
  if (had) return <p role="status">{tidy('已加到日历。')}<button type="button" className="dj-inline" onClick={() => setHad(false)}>再加一次</button></p>; // 放过了还是一颗黑底大钮，像没放上（r06h-3）
  return <div style={{ marginTop: 10 }}>{/* 不贴着上一行的「现在出了」 */}<CalendarButton label="加到日历，到时提醒" name={what} done={() => putAsk(mark, today)} days={() => [{ title: `${what}出了没有？记一下`, date: d, url: `${shareBase()}${RESULT.test(of) ? `#/today?d=${d}` : `#/pick?e=kaoshi&m=${date.slice(0, 7)}&d=${date}`}&n=${encodeURIComponent(of)}&from=cal`, morning: true }]} /></div>;
}
/** 成绩、结果到日子了：先问出了没有（r06h：成绩还没出，它问「成绩哪天出？」）。出了给下一件，没出过三天再问。 */
function PassAsk({ item, today, onWait }: { item: Pick<LineItem, 'name' | 'date' | 'of'>; today: string; /** 从日历点回来、这里没存着的：答了「还没出」就记回来，三天后才真问得到 */ onWait?: () => void }) {
  const [st, setSt] = useState<'' | 'out' | '过了' | '没过' | 'not' | 'seen'>(() => ((x) => (waiting(x, today) ? 'not' : isOut(x, today) || readAsk()[`${item.of}|${item.date}`] === 'x' ? 'seen' : ''))({ name: item.of!, date: item.date })); // 答过「还没出」的，换一处、重开都不再问一遍
  const not = () => { putAsk(`${item.of}|${item.date}`, `wait|${skipNian(plus(today, 3))}`); putAsk(outKey({ name: item.of!, date: item.date }), ''); onWait?.(); setSt('not'); };
  if (st === 'not') { const d = (readAsk()[`${item.of}|${item.date}`] ?? '').slice(5) || plus(today, 3); return <><p role="status">{tidy(`好，${when(d, today)}再问一声。`)}<button type="button" className="dj-inline" onClick={() => setSt('')}>现在出了</button></p><AskLater of={item.of!} date={item.date} d={d} today={today} /></>; }
  if (st) return <><p role="status">{tidy(st === 'seen' ? `${scoreOf(item.of!)}出了。` : st === 'out' ? '好，看过就先歇一歇。' : `${st}，先歇一歇。`)}{st === 'out' ? <button type="button" className="dj-inline" onClick={not}>点错了，还没出</button> : <button type="button" className="dj-inline" onClick={() => setSt('')}>改</button>}</p>{st === '没过' ? <Makeup x={{ name: item.of!, date: item.date }} today={today} /> : <NextMian name={item.of!} />}{/高考|中考/.test(item.of!) && <AfterExam name={item.of!} today={today} /> /* 填志愿；回家、开学下面那块有，不问两遍 */}<NextOn of={item.of} /></>;
  return (
    <div className="next-thing">
      <p>{tidyUser(`${scoreOf(item.of!)}出了没有？`)}</p>
      <div className="home-acts">{(graded(item.of!) ? ['过了', '没过'] as const : ['out'] as const).map((k) => <button key={k} type="button" onClick={() => { if (!CALENDAR_ONLY) void import('../domain/asks').then((m) => m.quietExam(item.date)); /* App 首版没有小六壬，不带这一块 */ putAsk(`${item.of}|${item.date}`, 'x'); putAsk(outKey({ name: item.of!, date: item.date }), today); for (const x of comingDates('')) if (x.event === 'kaoshi' && x.date <= item.date && daysTo(item.date, x.date) <= 90) { putAsk(dayKey(x), 'x'); putAsk(outKey(x), today); if (!answerOf(x)) setAnswer(x, 'seen'); } /* 选日子那页别再问结果（r30-新1） */ setSt(k); }}>{k === 'out' ? '出了' : k}</button>)}<button type="button" onClick={not}>还没出</button></div>
      {/出(成绩|结果)$/.test(item.of!) && <NextOn of={item.of} /> /* 自己记的那天：不点就看得到接下来有哪件（L01-Y） */}
    </div>
  );
}

/** 说好还钱的那天过了（N32-14）：还了就了，没还改个日子接着提醒。 */
export function DebtAsk({ item, today, mine }: { item: Pick<LineItem, 'date'> | KeptDate; today: string; /** 「我的」里点开的，上面那一行已经写了是哪天 */ mine?: () => void }) {
  const [d, setD] = useState(''), [say, setSay] = useState(''), [part, setPart] = useState(false), [owe, setOwe] = useState<Owe>({});
  const [due] = useState(() => (mine ? [item as KeptDate] : owing().filter((k) => k.date === item.date)));
  if (say) return <p role="status">{tidy(say)}</p>;
  // 首页不写是谁（N32-21）：那天有几笔的，去「我的」一笔一笔点
  if (due.length > 1) return <p><a href="#/wode">{withGo(`那天说好的有 ${due.length} 笔，去「我的」一笔一笔点`)}</a></p>;
  const end = (back: string | undefined, t: string) => { if (due[0] && settle(due[0], back)) setSay(t); };
  const save = () => {
    const xs = readKept().next ?? [], was = xs.find((k) => k.name === DEBT && !!due[0] && sameDebt(k, due[0])), { n, ...rest } = was ?? { n: undefined }, left = part ? oweOf(owe).n : n;
    if (!keepDates('next', [...xs.filter((k) => k !== was), { ...rest, name: DEBT, date: d, hash: `#/today?d=${d}`, ...(left ? { n: left } : {}), ...(part && n && left !== n ? { all: was?.all ?? n } : {}) }])) return;
    mine?.(); setSay('记下了，到时再提醒。'); // 哪天，上面那一行写着（N32i-P4）
  };
  return (
    <div className="next-thing">
      {!mine && <h3>{tidy(`说好${item.date === today ? '今天' : ` ${when(item.date, today)}`}还钱，还了没有？`)}</h3>}
      <div className="home-acts">{!mine && <button type="button" onClick={() => end(today, '好，这件事了了。')}>还了</button>}<button type="button" aria-pressed={part} onClick={() => setPart(!part)}>还了一部分</button>{!mine && <button type="button" onClick={() => end(undefined, '好，不再问了。')}>不用再问</button>}</div>
      <div className="next-ask home-form">{part && <OweBoxes v={owe} set={setOwe} left />}<label><span>{part ? '剩下的哪天还？' : '还没还，改到哪天？'}</span><DateBox type="date" min={today} value={d} onChange={(e) => setD(e.target.value)} /></label><div className="home-acts"><button type="button" disabled={!d || d < today} onClick={save}>记下</button></div></div>
    </div>
  );
}
/** 看过没定、放下的那天：定，还是再放放、不去了（r14-C、14g-A）。 */
function HoldAsk({ item, today, solo }: { item: LineItem; today: string; solo: boolean }) {
  const [say, setSay] = useState('');
  if (say) return <p role="status">{tidyUser(say)}</p>;
  const x = { event: item.event!, date: item.date };
  return (
    <div className="next-thing">
      <h3 className={solo ? 'sr' : undefined}>{tidyUser(item.name)}</h3>
      <div className="home-acts"><button type="button" className="is-main" onClick={() => { location.hash = item.hash; }}>去定</button><button type="button" onClick={() => { const d = holdLater(x, today); setSay(d ? `好，${when(d, today)}再问你。` : '好，不催你了，日子还给你留着。'); }}>再放放</button><button type="button" onClick={() => { dropHold(x); setSay('好，不再问了。'); }}>{/^(jiaqu|dinghun|banjia|zhuangxiu|maifang|kaiye)$/.test(item.event!) ? '不要这天了' : '不去了'}</button></div>
    </div>
  );
}

/** 网页版的日历链接总在 Safari 里开；加过主屏幕的，存的都在图标那边，别说清掉了（L06f-2、N01-29）。 */
const away = () => hasNativeBridge() ? '这台手机上没存着这一天，可能清掉了；日历里的还在。' : '这个网页里没存着这一天。加过主屏幕的，从图标打开，都在那边；没加过的，可能清掉了，日历里的还在。';
/** 从手机日历里那条点回来，这台设备上没有这一天了（L01-B、N01-1）：照定好的样子说，能再定一次。 */
const JieMore = lazyRetry(() => import('./JieMore').then((m) => m.JieMore), '古书原话', <></>);
const BirthAgain = lazyRetry(() => import('./ForMe').then((m) => m.AskBirth), '填生日');
export function FromCal({ c, told, wait, name, event, date, today, fix, born }: { c: CalBack; /** 日历那条带来的等级、钟点，核过签名 */ told: Told | null; /** 带来的那几样还在核 */ wait?: boolean; name: string; event: EventId; date: string; today: string; fix: () => void; /** 两个人的事，去「我家」填两个人的生日 */ born: () => void }) {
  const n = daysTo(date, today), pair = event === 'jiaqu' || event === 'dinghun', [t, s] = calNow(c, today);
  // 属相是日历里带来的（calBits.ts）：婚礼、订婚照着算，别的事等级还是大家通用的，只说冲不冲
  const sx = (z: string) => `属${animalOf(`?${z}`)}`, by = c.two ?? (c.sx ? [c.sx] : []), hit = by.find((z) => z && CHONG(dayGz(date)[1]) === z);
  const look = pair ? '算' : c.two ? `看，这天${hit ? `冲${sx(hit)}的那位` : '不冲你们俩'}` : `看，这天${hit ? '' : '不'}冲${c.ren || '你'}（${sx(c.sx)}）`;
  const [fin, setFin] = useState(n < 0), [jia] = useJia();
  const hour = useRemote<string>(n >= 0 && !/\d 点/.test(s) /* 日历里写了几点的不说两遍 */ ? `cal:${event}|${date}|${name}` : null, () => hourLine({ event, name, date }).then((h) => (h ? `${h}。` : ''))); // 事和日子链接里都有，几点好当场就写（34h-2）
  if (fin) return <DoneCard item={{ name, event, date, sang: false }} today={today} say={n < 0 ? undefined : `${doneSay(name, false, event)}。`} away>{n < 0 && <p>{tidy(hasNativeBridge() ? '这台手机上没存着这件事，可能清掉了。' : '这个网页里没存着这件事。加过主屏幕的，从图标打开再记，都在那边。') /* L06g-2：直接给空格，填了图标里没有 */}</p>}</DoneCard>;
  return (
    <>
      <h3>{tidyUser(n <= 1 ? leftSay(name, n) : `${name}定在${dayOf(date, today)}（${weekOf(date)}）` /* 年份和已定那张卡同一个写法 */)}</h3>
      {(s || (t && t !== name)) && <p>{tidyUser(`日历里写的：${[t !== name && t, s].filter(Boolean).join('，')}。`)}</p>}
      {told ? <p><b>{tidy(`${toldSay({ ...told, hour: /\d 点/.test(s) ? '' : told.hour }, workOffset(date))}。`)}</b></p> : wait ? <p aria-hidden="true">{'\u00a0'}</p> /* 核好以前先空着，不先说「按属相算，补上生日更准」再改口（r12j-4） */ : by.length > 0 && !meBirth(jia) && <p>{tidyUser(`按日历里带来的${c.two?.every(Boolean) ? '两个' : ''}属相${look}，补上生日更准。`)}</p>}
      {!told?.hour && (hour.loading || hour.data) && <p className="next-says">{hour.data ? tidyUser(hour.data) : '\u00a0'}</p>}
      <p>{tidyUser(`${n > 1 ? `还有 ${n} 天。` : ''}${goAnyway(event, '', name) ? '照常去。' : ''}${away()}`)}</p>
      <div className="next-thing">
        <div className="home-acts"><button type="button" className="is-main" onClick={() => { if (pair) setTicksLost({ name, date }, true); fix(); }}>再定一次</button>{n === 0 && <button type="button" onClick={() => setFin(true)}>{tidyUser(`${name}：已经${finWord(name)}`)}</button>}</div>
        <PrepList lost name={name} event={event} date={date} today={today} />
        {!hasNativeBridge() && <KeepNote />}
      </div>
      {c.two && !meBirth(jia) ? <button type="button" className="next-link" onClick={born}>{withGo('补上两个人的生日')}</button> : <CalBirth />}
    </>
  );
}
/** 存新的一笔时顺手清掉旧的；刚过一个月内的留着，还要问「付了吗」。 */
const fresh = (k: KeptDate, today: string) => !!k.every || k.name === DEBT /* 没还的一直留着，还了那一下就收走了 */ || daysTo(today, k.date) <= 30;
/** 生日也清掉的，一起填回来（N07-L：考试请回来了，每天看的四格没有）。 */
export function CalBirth() {
  const [jia] = useJia(), [had] = useState(() => !!meBirth(jia)), [open, setOpen] = useState(false);
  if (had) return null;
  return meBirth(jia) ? <p role="status">{tidy('生日记下了，今日页又能看今天对你怎样。')}</p> : !open ? <button type="button" className="next-link" onClick={() => setOpen(true)}>{withGo('以前填过生日的，也填回来')}</button> : <><Suspense fallback={null}><BirthAgain onDone={() => {}} /></Suspense></>;
}

/** 「每天一句」从手机日历点回来，这个网页里没存着生日的：日历里写着的先原样看得到（p05h），再说是怎么来的，给填（N06g-2、N11g-3、N34g-2、L06g-2）。「周末约小林」在 CalTa.tsx。 */
/** plain：和生日没关系的（清明、中秋送礼这些），只摆日历那句和哪天。 */
export function CalMine({ c, today, plain }: { c: CalBack; today: string; plain?: boolean }) {
  const [t, s] = calNow(c, today);
  return (
    <section className="home-days is-card" aria-label="日历里的那句">
      {t && <><h2>{tidyUser(t)}</h2>{s && <p>{tidyUser(s)}</p>}</>}
      {plain ? <p>{tidy(when(c.d, today))}</p> : <><p><small>{tidy(`${t ? '这句' : '日历里那句'}是按你的生日算的，${hasNativeBridge() ? '这台手机上没存着，可能清掉了。' : '这个网页里没存着。加过主屏幕的，从图标打开，都在那边。'}`)}</small></p>
      <CalBirth /></>}
    </section>
  );
}

/** 记一下的那天（出成绩、下一针）从手机日历点回来，这台手机上没有了：先说是哪件事，当场能记回去（N29-3）。 */
/** 生日、忌日、周年这类记回「家里的日子」，每年都来（32h-2：妈妈的农历生日记成了一件要办的事，过后还问谁随了多少）。 */
export function CalMemo({ c, name, date, today, back }: { c: CalBack; name: string; date: string; today: string; back?: () => void }) {
  const n = daysTo(date, today), own = dayFrom(name, date, c.s, /[?&]yr=1/.test(location.hash)), s = calNow(c, today)[1];
  const put = () => keepDates('next', [...(readKept().next ?? []).filter((k) => fresh(k, today)), { name, date, hash: `#/today?d=${date}` }]);
  const keep = () => { moreBack(); back?.(); if (own) addFamily([own]); else put(); };
  return (
    <section className="home-days is-card" aria-label="日历里的日子">
      <h2>{tidyUser((n < 0 ? `${name}是${when(date, today)}` : leftSay(name, n, !!own)).replace('我的生日', '你的生日'))}</h2>
      {n > 1 && <p>{tidy(when(date, today))}</p>}
      {s && n >= 0 && <p>{tidyUser(s)}</p>}
      <p><small>{tidy(n < 0 && !own ? '已经过了。' : `${n < 0 ? '今年的过了。' : ''}${away()}`)}</small></p>
      {RESULT.test(name) && n <= 0 && <Pass item={{ name, date, of: name }} today={today} onWait={put} />}
      {(n >= 0 || own) && !(n === 0 && RESULT.test(name)) && <div className="home-acts"><button type="button" className="is-main" onClick={keep}>{own ? '记回来，每年都有' : '记回来'}</button></div>}
    </section>
  );
}

/** 一个考期考几门的，成绩一门一行：哪天出、过了没有（L01i）。没记哪天出的在上面那几格里填，这里只列记过的。due：考完两个星期了，没记的也问。 */
function Scores({ run, today, due, next }: { run: Coming[]; today: string; due?: boolean; /** 都出来了给下一件；now 是不等出来就给 */ next?: boolean | 'now' }) {
  useOpen(today); // 上面刚记下的，这里跟着多一行
  const [out, setOut] = useState('');
  const rows = run.filter((x) => x.date <= today).map((x) => ({ x, k: scoreDay(x), a: answerOf(x) === 'ok' ? '过了' : answerOf(x) === 'bumpy' ? '没过' : '' })).filter((r) => due || r.k || r.a);
  if (!rows.length) return null;
  const last = run[run.length - 1];
  const ans = (r: (typeof rows)[number], a: 'ok' | 'bumpy') => {
    setAnswer(r.x, a); setOut('');
    if (run.length === 1) putAsk(`${r.x.name}|${r.x.date}`, 'x');
    if (r.k && (r.k.name !== '考试出成绩' || rows.every((y) => y.a || y.x === r.x))) putAsk(`${r.k.name}|${r.k.date}`, 'x');
    if (!CALENDAR_ONLY) void import('../domain/asks').then((m) => m.quietExam(r.k?.date ?? today));
  };
  const not = (r: (typeof rows)[number]) => { putAsk(r.k ? `${r.k.name}|${r.k.date}` : `${last.name}|${last.date}`, `wait|${skipNian(plus(today, 3))}`); setOut(''); };
  return (
    <div className="next-steps">
      <h3>{run.length > 1 ? '各门成绩' : '成绩'}</h3>
      <ul>{rows.map((r) => {
        const late = r.k ? waiting(r.k, today) : waiting(last, today), ask = out === r.x.name || (!r.a && !late && (!r.k || r.k.date <= today));
        return (
          <li key={r.x.name}>
            <span><b>{tidyUser(r.x.name)}</b><small>{tidy(r.a || (late && !ask ? '还没出，过三天再问' : !r.k ? '过了没有？' : r.k.date > today ? `${when(r.k.date, today)}出` : `${dayOf(r.k.date, today)}出，过了没有？`))}</small></span>
            {ask ? <div className="home-acts"><button type="button" onClick={() => ans(r, 'ok')}>过了</button><button type="button" onClick={() => ans(r, 'bumpy')}>没过</button><button type="button" onClick={() => not(r)}>还没出</button></div>
              : <button type="button" className="is-quiet" aria-label={`${r.x.name}${r.a ? '，改一下' : '成绩已经出了'}`} onClick={() => setOut(r.x.name)}>{r.a ? '改' : '已经出了'}</button>}
            {!ask && r.a === '没过' && <Makeup x={r.x} today={today} />}
          </li>
        );
      })}</ul>
      {next && run.length === 1 && rows[0].a === '过了' && (NO_TERM.test(last.name) || /考研|初试/.test(last.name)) /* 学校里的一门课没有面试 */ && <NextMian name={last.name} />}
      {next && (next === 'now' || run.every((x) => rows.some((r) => r.x === x && r.a))) && <NextOn of={last.name} />}
    </div>
  );
}
/** 到日子了问出了没有：记着的考试一门一行，过了、没过都留得下、能改（只考一门的也一样，L01j-4）；面试、期末考、没存着的照旧问一句。 */
const Pass = (p: { item: Pick<LineItem, 'name' | 'date' | 'of'>; today: string; onWait?: () => void }) => {
  const of = p.item.of!, out = /出成绩$/.test(of);
  const [run] = useState(() => {
    const xs = out ? runOfScore(of) : /成绩|结果/.test(of) ? [] : examRun(of), n = of.replace(/出成绩$/, '');
    return xs.length || !graded(of) ? xs : comingDates('').filter((x) => x.event === 'kaoshi' && x.name === n && x.date <= p.today && answerOf(x) !== 'moved').slice(-1);
  });
  return run.length ? <Scores run={run} today={p.today} due={!out} next={run.length === 1 && out ? 'now' : true} /> : <PassAsk {...p} />;
};
/** 上面收走了一大块，那句话还得在眼前。 */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: 'center' });
/** 首页倒数那一行点开看到的：每件一行，家里的日子带农历和「周末提前过」，应景的带老习俗。 */
export function LineMore({ items, today, done = '' }: { items: LineItem[]; today: string; /** 首句旁边点了「剪完了」的那件（r02e-1） */ done?: string }) {
  // 答过的问话还要接着给下一件，不能一答就收走
  const [asked] = useState(() => items.filter((x) => x.ask && !x.reno /* 整条线里就有「验过了」 */));
  const [one] = useState(items.length === 1), top = items[0]?.ask ? items[0].name : '', solo = (x: LineItem) => one || x.name === top; // 上面那一行就是这句问话的，卡片里不再写一遍，只留给读屏（D-0046 三.10；有别的事排在后面的也一样，g29）
  // 点了「已经办完了」「已经生了」，那一件就不在单子里了，要说的话留在这儿
  const [fin, setFin] = useState<LineItem | null>(null);
  useEffect(() => { const x = done && items.find((v) => `${v.name}|${v.date}` === done); if (x) setFin(x); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps -- 点一下记一回
  const [said, setSaid] = useState(''), [bye, setBye] = useState(''), [undo, setUndo] = useState<LineItem | null>(null), car = useDrive();
  // 刚答完一件，底下别的事先不放「已经办完了」，免得点错（N02-5）
  const [ans, setAns] = useState('');
  const holds = asked.filter((x) => x.ask === 'hold' && items.some((v) => v.key === x.key)); // 先放着的有几件，答完一件再问下一件
  const last = fin?.key ?? (ans || asked.filter((x) => x.ask === 'next').at(-1)?.key);
  // 装修那几步合成一条线，装门、安灶、搬家也在线上，还远的不另列（N24 要什么）；点了「验过了」，那条线还留着
  const [renoAt] = useState(() => items.findIndex((x) => x.reno));
  const [reno] = useState(() => (renoAt < 0 ? undefined : renoNow(today)));
  const rest0 = items.filter((x) => !x.ask && x.key !== fin?.key && !(x.name === DEBT && x.date > today && asked.some((v) => v.ask === 'debt')) /* 刚改的日子上面那一行写着，不再列一遍（N32i-P4） */ && !(reno && (x.reno || (/^(anmen|anzao|banjia|kaiye)$/.test(x.event ?? '') && daysTo(x.date, today) > 7))));
  // 同一考期几门的成绩合在一张单子里，两门同一天出、前一天刚出过的，只列头一回（01i：别重复三遍）
  const exam = (x: LineItem) => (x.ask === 'pass' || (!x.ask && x.date <= today) ? runOfScore(x.of ?? x.name)[0]?.key : undefined), scored = [...asked, ...rest0].filter(exam), again = (x: LineItem) => !!exam(x) && scored.find((v) => exam(v) === exam(x)) !== x, rest = rest0.filter((x) => !again(x));
  const due = items.some((x) => x.date === today && !x.fest), brief = (x: LineItem) => due && !!x.fest && x.date > today && !(/拜天公$/.test(x.name) && daysTo(x.date, today) === 1) /* 今晚就要摆供 */; // 当天有事的，往后的节只留一行（32i-5）
  const noteOf = (x: LineItem, i: number) => { const t = x.note && !brief(x) ? (rest.slice(0, i).some((y) => y.date === x.date && /这天冲/.test(y.note ?? '')) ? x.note.replace(/。?这天冲[^。]*。?/, '') : x.note) : ''; return t && !/。$/.test(t) ? `${t}。` : t; }; // 同一天冲谁只写一遍（盲审四 v26m-L4）
  const line = reno && <li key="reno" className="next-thing"><RenoLine x={reno} today={today} /></li>;
  return (
    <ul className="next-more">
      {asked.filter((x) => !(holds.indexOf(x) > 0) && !again(x) && !(x.ask === 'born' && said) /* 答过了不留空格子（盲审 s12） */).map((x) => <li key={x.key} className={x.ask === 'pass' ? 'next-thing' : undefined /* 成绩、接下来有哪件：照别的卡片排，不缩进（L01i-P1） */}>{x.ask === 'born' ? <BornAsk item={x} today={today} done={setSaid} solo={solo(x)} /> : x.ask === 'hold' ? <HoldAsk item={x} today={today} solo={solo(x)} /> : x.ask === 'pass' ? <Pass item={x} today={today} /> : x.ask === 'debt' ? <DebtAsk item={x} today={today} /> : x.ask === 'next' ? <DoneCard bare={x.key !== last} item={{ ...x, name: x.of! }} today={today} say={`${doneSay(x.of!, false, x.event)}。`} /> : <AfterAsk item={x} today={today} bare={x.key !== last} solo={solo(x)} onAns={() => setAns(x.key)} />}</li>)}
      {said && <li role="status">{tidyUser(said)}<a href="#/wode">{withGo('看宝宝的日子')}</a></li>}
      {bye && <li role="status" ref={intoView}>{tidy(bye) /* 那一行收走了，留句话，不剩一条空框（N12g-5） */}{undo && <button type="button" className="dj-inline" onClick={() => { clearAnswer(undo); setBye(''); setUndo(null); }}>撤回</button> /* 点错了找得回来（盲审四 v26m-L2） */}</li>}
      {fin && <li key={fin.key}><DoneEarly item={fin} today={today} close={() => setFin(null)} top={top} /></li>}
      {renoAt === 0 && line}
      {rest.map((x, i) => (
        <li key={x.key} className={`next-thing${x.sang ? ' is-sang' : ''}${x.guest ? ' is-guest' : ''}`}>
          {/* 只有一件的，上面那一行已经说了名字和日期 */}
          {!((items.length + asked.length === 1 || (x.key === items[0]?.key && RESULT.test(x.name)) /* 出结果那天上面一行就是它，别把大字挤到第二屏（32i-5） */) && x.date === today && x.hash.startsWith('#/today')) /* 就在那一天，点了不动（N29e-2） */ && <a href={x.hash}>{items.length + asked.length > 1 ? <><b style={{ marginRight: 8 /* 空格放在这儿会被下划线带上（盲审七 y31m-11） */ }}>{tidyUser(x.run || (x.say && ((x.event && farZone(x.event, x.date)) || homeFar(x, today))) ? x.say! : x.name === '返程' && items.some((v) => v.event === 'chuxing' && v.name !== '返程' && v.date >= today && v.date < x.date) ? '返程' /* 人还没出发，不倒数回来 */ : leftSay(x.name, daysTo(x.date, today), x.sang || x.is))}</b><wbr /><span className="nobr">{' '}{!x.run && <small>{endR(when(x.date, today))}</small>}<span className="go" aria-hidden="true"> ›</span></span></> : <>{x.hash.startsWith('#/wode?fu') ? '约了哪天，记一下' : x.hash.startsWith('#/wode') ? '看家里的日子' : x.date === today ? '看今天' : '看那一天'}<span className="go" aria-hidden="true"> ›</span></>}</a>}
          {noteOf(x, i) ? <p>{tidyUser(noteOf(x, i))}</p> : x.date === today && /在一起/.test(x.name) && <p>{tidy('一起吃顿饭，拍张照。发给 TA 的图在下面「今天对你」那块里。') /* 点开是空的（r04f-4） */}</p>}
          {RESULT.test(x.name) && !x.event && x.date <= today && <Pass item={{ ...x, of: x.name }} today={today} />}
          {x.name === DEBT && x.date <= today && <DebtAsk item={x} today={today} /> /* 当天白天首页只说有这件事，点开就能勾（32i-6） */}
          {x.todo && !brief(x) && <p>{tidy(`${x.todo}。整张单子在过年安排里。`)}</p>}
          {!x.event && !x.sang && !x.guest && !brief(x) && <JieMore name={x.name} date={x.date} /> /* 过节前三天点开，书里那一句递到手上（r26、h5） */}
          {/* 订了婚、还没定过大礼的，婚礼这一行里一直留着（r11c-1） */}
          {x.event === 'jiaqu' && !/领证/.test(x.name) && doneDates(today).some((v) => /^(订婚|定亲|文定|提亲)/.test(v.name)) && !comingDates('').some((v) => /过大礼|下聘|聘礼|彩礼|纳采/.test(v.name)) && <p><a href={`#/pick?e=dinghun&m=${today.slice(0, 7)}&n=${encodeURIComponent('过大礼')}`}>{withGo('过大礼还没定：订婚以后、婚礼以前，去挑')}</a></p>}
          {(x.key.startsWith('drive|') || (x.event === 'chuxing' && car.on)) && <Trips today={today} date={x.date} />}
          {TEMPLE.has(x.event) && x.date === today && nowClock().h >= 15 ? <TempleNext lead event={x.event!} name={x.name} date={x.date} today={today} /> /* 从庙里回来了，不再说几点去好（N23 要什么） */ : x.key.startsWith('drive|') ? <DriveAsk date={x.date} onQuit={setBye} /> : (x.event || prepOf(x.name)) && (!x.note || /这回没有2月29日/.test(x.note) /* 平年也给单子（盲审四 v29m-4） */) && !x.guest && !(x.event === 'kaoshi' && rest.some((y) => y.event === 'kaoshi' && y.date < x.date)) /* 一样的清单只在最近那门底下列（L01i-7） */ && <PickMore item={x} today={today} />}
          {x.due && !said && <div className="home-acts"><Born due={x.date} today={today} done={setSaid} /></div>}
          {!x.event && !x.sang && x.date === today && memoDone(x.name) && <button type="button" className="is-quiet" onClick={() => { if (setAnswer(x, 'seen')) { setBye(`${x.name}，${memoDone(x.name)}。`); setUndo(x); } }}>{memoDone(x.name)}</button> /* 交完了不用去「去掉」（N38f-2） */}
          {x.event && !ans && x.date <= today /* 还没到的不摆（N23h-6）；提前办了的，点进那天、「我的」里都有 */ && <button type="button" className="is-quiet" onClick={() => setFin(x)}>{tidyUser(`${x.name}：已经${finWord(x.name)}`)}</button>}
          {x.event && !ans && !x.sang && !x.guest && x.date === today && <a href={`#/pick?e=${x.event}&m=${x.date.slice(0, 7)}&huan=${x.date}${((n) => (n ? `&n=${encodeURIComponent(n)}` : ''))(infos()[`${x.event}|${x.date}`]?.n && x.name)}`}>{withGo('今天办不成，换一天')}</a> /* 当天下雨最想点的（盲审七 y05f-10） */}
        </li>
      ))}
      {renoAt > 0 && line}
    </ul>
  );
}
