/**
 * 「我的」（D-0040 第六节）：定好的日子、家里的日子、我们家的一年、问过的事、我的梦、起名收藏、提醒、存一份。
 * 不登录也能用：账号只占第一行。东西都读这台设备上记着的，这里不另存。
 */
import { PrintButton } from './PrintButton';
import { Fragment, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { nowClock } from '../domain/almanacShared';
import { askFrom, askLater, askScore, LATER_DAYS, markAsk, readAsks, sameAsk, type Ask } from '../domain/asks';
import { chainOf, finWord, giftHash, giftOf, memoDone, memoOf, OWN } from '../domain/after';
import { joinLabel, PAD } from '../domain/products';
import { dateLabel } from '../domain/calendarShare';
import { dayOf, dropLabel, mdOf, plus, yearOf, yearsIn } from '../domain/familyDays';
import { animalOf } from '../domain/animalOf';
import { CHONG, dayGz } from '../domain/ganzhi';
import { withShu } from '../domain/plain';
import { moonDays } from '../domain/lunarNext';
import { readDreams } from '../domain/myDreams';
import { monthRows } from '../domain/recap';
import { displayName, type CloudUser } from '../services/accounts';
import { usePayWaits } from '../services/checkout';
import { looksMember, type EntitlementState } from '../services/entitlement';
import { mournYear, useFamily } from '../services/family';
import { giftsOn } from '../services/gifts';
import { useShuns } from '../services/shun';
import { weekFrom } from '../services/week';
import { myDigest } from '../services/digest';
import { answerOf, clearAnswer, DEBT, debtsOf, doneDates, dropHold, fixDay, heldDates, lentOn, monthRows as monthly, unsaidDates, type MonthRow, nextDays, outOf, oweSay, owing, paid, scoreDay, setAnswer, settle, useOpen, waiting, whatSay, type DoneItem, type LineItem } from '../services/homeLine';
import { driveDay, driveRuns, putDrive, useDrive } from '../services/drive';
import { FOLLOW_EVT, putFollow } from '../services/follow';
import { followRows, homeAll, notTwice, shopRows } from '../services/homePlan';
import { renoNow } from '../services/reno';
import { shopPlan, type ShopPlan } from '../services/ahead';
import { useRemote } from './common';
import { isLockWord } from '../domain/secret';
import { dueSay, homeYear, leftDays, monthName, rowDate, taisuiSay, yearEnd, yearHours, type YearMonth } from '../services/homeYear';
import { gzFor, jiaNames, familyGz, jiaReady, meBirth, unborn, useJia, type Jia } from '../services/jia';
import { putTa, useTa } from '../services/ta';
import { hasMine } from '../services/keep';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { calIn, memoIcs } from '../services/nextAsk';
import { fieldHelp } from '../domain/fieldHelp';
import { daysTo, examDays, folkPick, infos, readKept, resultDays, useComing, useTick, type Coming, type KeptDate } from '../services/picked';
import { openAccount } from './AccountFrame';
import { CalendarButton } from './AddToCalendar';
import { CALENDAR_ONLY } from '../domain/flags';
import { DateBox } from './DateBox';
import { AddForm, FamilyDays, KEPT_DRAFT } from './FamilyDays';
import { drafts } from './dianji/toolKit';
import { DoneSheet } from './DoneSheet';
import { FromNote } from './FromNote';
import { CLEARED, iosSafari, keepSay, LostLine } from './KeepLine';
import { Anniv, BeMate, DebtAsk, DoneEarly, NextAsk } from './NextThing';
import { GuonianGo } from './WeekGo';
import { PickChanges } from './PickedDays';
import { FAR_BED, behindSay, farBed, lateNow, wineEarly } from '../services/order';
import { useBadPicks } from '../services/pickedCheck';
import { RenoLine } from './RenoLine';
import { cutAfter } from '../domain/cutAfter';
import { Say } from './Say';
import { Nw, tidy, tidyUser, Zw, withGo } from './tidy';
import './remind.css';
import './next.css';
import './shun.css';
import './review-jia.css'; // PickChanges 那张卡的样式在里面（38h-排1）
import { land } from './stay';
import './mine.css';

const YearRound = lazy(() => import('./YearRound').then((m) => ({ default: m.YearRound })));
const go = (t: string) => <>{t}<span className="go" aria-hidden="true"> ›</span></>;
/** 一行一个去处，整行都能点。 */
const Line = ({ href, name, say, cls }: { cls?: string; href: string; name: string; say: string }) => <li className={cls}><a href={href}><b>{go(name)}</b><span className="sr">，</span><small>{tidyUser(say)}</small></a></li>;
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const favNames = (): string[] => {
  try {
    const l: unknown = JSON.parse(localStorage.getItem('huangli.qiming.fav.v1') ?? '[]');
    return Array.isArray(l) ? l.flatMap((x) => (typeof x?.name === 'string' && x.name ? [x.name] : [])) : [];
  } catch { return []; }
};

/** 要办的日课单（N39-6），最近的在前：存过单子的才去取，那一份模块大。 */
function Sheets() {
  const [{ all, rows: xs }, setXs] = useState<{ all: number; rows: { id: string; title: string; small: string; hash: string }[] }>({ all: 0, rows: [] });
  useEffect(() => {
    let on = true;
    try { if (localStorage.getItem('huangli.pro.v1')) void import('../domain/pro').then((m) => { if (on) setXs(m.recentSheets()); }, () => {}); } catch { /* 存不了东西的窗口：没有单子 */ }
    return () => { on = false; };
  }, []);
  return xs.length ? <section className="remind-card"><h2>日课单</h2><ul className="mine-list">{xs.map((x) => <Line key={x.id} href={x.hash} name={x.title} say={x.small} />)}{all > xs.length && <li><a href="#/pro"><b>{go(`全部 ${all} 张`)}</b></a></li> /* N39g-3 */}</ul></section> : null;
}

export function MineView({ user, state, retry }: { user: CloudUser | null | undefined; state: EntitlementState; /** 会员状态没取到时再问一次（services/entitlement.ts refresh） */ retry?: () => unknown }) {
  const today = nowClock().day;
  useTick(FOLLOW_EVT); // 开业一周的日子改了、去掉了，那家店跟着变
  const open = useOpen(today), months = monthly(today), picks: MonthRow[] = [...notTwice(open, homeAll(today)).filter((x) => x.name !== DEBT && !x.every), ...months].sort((a, b) => a.date.localeCompare(b.date)), late = unsaidDates(today), held = heldDates(today), debts = owing(); // 借出去还没还的，过了那天也留着（N32-17、21）
  // 点了「办完了」，那一行没有了，要说的话留在原处
  const [fin, setFin] = useState<LineItem | null>(null);
  const shops = shopRows(today), inShop = new Set(shops.flatMap((s) => [...s.steps.flatMap((v) => v.xs), ...s.memos, ...s.follows].map((x) => x.key)));
  // 先露最近三件，其余的、「去掉」、装修进度点开再看（226～230：一页八九屏，同一个搬家出现三次）
  const [open1, setAll] = useState(() => /[?&](d|reno)=/.test(location.hash));
  const mine = picks.filter((x) => !inShop.has(x.key)), follows = followRows(today).filter((x) => !x.reno && !inShop.has(x.key)), n = shops.length + mine.length + held.length, one = n + follows.length <= 3 && !shops.length && !renoNow(today) /* 三件以内全摆着，「去掉」也在，不用先点开再收起（App 实拍 73、盲审四 v03m-13） */, all = open1 || one, cap = all ? undefined : 3;
  const firm = mine.slice(0, all ? undefined : Math.max(0, 3 - shops.length)), kept = held.slice(0, all ? undefined : Math.max(0, 3 - shops.length - mine.length));
  const yr = yearsIn([...picks, ...late, ...held, ...shops.flatMap((s) => s.memos), ...followRows(today).filter((x) => !x.reno)].map((x) => x.date), today);
  // 自己定了几件写几件，和首页数得一样；跟着排的另写（盲审六 x19m-4）
  const more = follows.length === 1 ? `另有${follows[0].name}` : follows.length ? `另有 ${follows.length} 件跟着办的` : '', rest = [n > 3 && `看全部 ${n} 件`, more].filter(Boolean).join('，') || '去掉哪一件';
  const past = doneDates(today).find((x) => x.late);
  const [sure, setSure] = useState(''); // 每月都记的，去掉前问一声（N38f-2）
  // 点了「交了」「办了」、改好了：留一句。那一行还在的写在行下，没有了的写在最上面（盲审三 t26m-2～4）
  const [note, setNote] = useState<{ name: string; say: string; undo?: () => void }>(), [edit, setEdit] = useState(() => (drafts.get(KEPT_DRAFT)?.scope ? `next|${drafts.get(KEPT_DRAFT)!.scope}` : ''));
  const doneSay = (x: Coming) => memoDone(x.name) || (x.mine && !memoOf(x) ? '办好了' : '');
  const answer = (x: Coming, say: string) => { if (setAnswer(x, 'seen')) setNote(x.every ? undefined : { name: '', say: `${x.name}，${say}。`, undo: () => clearAnswer(x) }); };
  const keptOf = (x: Coming) => (x.mine ? readKept().next?.find((k) => x.key === `next|${k.name}|${k.date}`) : undefined);
  // 读屏名字一律以屏上那几个字开头，语音控制照着喊得中（盲审五 w20m-5）
  const fix = (x: Coming, label = '改') => keptOf(x) && <button type="button" aria-expanded={edit === x.key} aria-label={label === '改' ? `改${x.name}` : `${label}，${x.name}`} onClick={() => { drafts.delete(KEPT_DRAFT); setNote(undefined); setEdit(edit === x.key ? '' : x.key); }}>{label}</button>;
  const form = (x: Coming) => ((k) => edit === x.key && k && <AddForm key={x.key} today={today} kept={k} done={(say, _p, _x, name) => { drafts.delete(KEPT_DRAFT); setEdit(''); setNote(say && name ? { name, say } : undefined); }} />)(keptOf(x));
  const noteAt = (name: string) => note?.name === name && <p className="home-said" role="status">{tidyUser(note.say)}{note.undo && <button type="button" className="dj-inline" onClick={() => { note.undo!(); setNote(undefined); }}>撤回</button>}</p>;
  const acts = (x: Coming) => <span className="mine-acts">{x.event && x.date <= today && <button type="button" aria-label={`${finWord(x.name)}，${x.name}${dayOf(x.date, today)}`} onClick={() => setFin(x)}>{finWord(x.name)}</button>}{x.event && x.date >= today && !folkPick(x) /* 照习俗定的不催换 */ /* 还没到的先给「换一天」；提前办完的，点进那天有「已经办完了」（D-0047 第 158 条）。当天下雨改期的也要换（盲审六 x05m-5） */ && <button type="button" aria-label={`换一天，${x.name}${dayOf(x.date, today)}`} onClick={() => { location.hash = `#/pick?e=${x.event}&m=${x.date.slice(0, 7)}&huan=${x.date}${((n) => (n ? `&n=${encodeURIComponent(n)}` : ''))(infos()[`${x.event}|${x.date}`]?.n && x.name) /* 「搬办公室」点过去还叫搬办公室（盲审六 x57m-7） */}`; }}>换一天</button>}{!x.event && OWN[x.name] && x.date >= today && <button type="button" aria-label={`换一天，${x.name}${dayOf(x.date, today)}`} onClick={() => { location.hash = `#/pick?e=${OWN[x.name]}&n=${encodeURIComponent(x.name)}&huan=1`; }}>换一天</button> /* 放假收工、年后开工只有「去掉」，以为只能删（盲审七 y57f-12） */}{!x.event && !x.every && answerOf(x) && doneSay(x) ? <button type="button" aria-label={`撤回，${x.name}`} onClick={() => clearAnswer(x)}>撤回</button> /* 今日页点错了，这里撤得回（盲审四 v26m-L2） */ : !x.event && !x.sang && doneSay(x) && daysTo(x.date, today) <= Math.min(30, memoOf(x)?.at[0] ?? 0) && <button type="button" aria-label={`${doneSay(x)}，${x.name}${dayOf(x.date, today)}`} onClick={() => answer(x, doneSay(x))}>{doneSay(x)}</button>}{fix(x)}{!x.event && !x.sang && !hasNativeBridge() && outOf(x, today) !== '出了' && <CalendarButton label={calIn(x) ? '已加到日历，再加一次' /* r04f-10；每月都记的放过一回就算（N01g-2） */ : '加到日历'} name={x.name} days={() => [memoIcs(x)]} />}{sure === x.key ? <><button type="button" aria-label={`以后每月都不记了，${x.name}`} onClick={() => { setSure(''); x.drop(); }}>以后每月都不记了</button><button type="button" onClick={() => setSure('')}>留着</button></> : all && <button type="button" className="is-drop" aria-label={dropLabel(x.name, x.date, today)} onClick={x.every ? () => setSure(x.key) : x.drop}>去掉</button>}</span>;
  const [jia] = useJia(), bad = useBadPicks(), waits = usePayWaits(user?.id);
  const asks = CALENDAR_ONLY ? [] : readAsks(); // App 首版没有小六壬、解梦
  const dreams = CALENDAR_ONLY ? [] : readDreams();
  const names = favNames();
  const score = askScore(asks);
  const shuns = Object.keys(useShuns()).length;
  const ready = jiaReady(jia, false), [me, she] = jiaNames(jia);
  const home = <Line href="#/today?jia=1&back=%23%2Fwode" name="我家" say={((s) => (s ? `填好的：${s}${ready ? '' : '；你的生日还没填'}` /* 只填了孩子的，不写得像没存上（盲审七 y02f-7） */ : '填上生日、房子，日子按你家重看一遍'))([jia.birth && withShu(me, animalOf(gzFor(jia, jia.birth) ?? '')) /* 光一个「你」字看不出存了什么（盲审六 x38m-4） */, !jia.single && jia.nvBirth && withShu(she, animalOf(gzFor(jia, jia.nvBirth) ?? '')), ((n) => n > 0 && `${n} 个孩子`)((jia.kids ?? []).filter((k) => !unborn(jia, k, today)).length), (jia.kids ?? []).some((k) => k.birth && unborn(jia, k, today)) && '快出生的宝宝' /* 还没生，不数进孩子（盲审六 x18m-12） */, jia.elders?.length && `${jia.elders.length} 位长辈`, jia.shan && '房子朝向'].filter(Boolean).join('、'))} />;
  return (
    <div className="remind-page mine-page">
      <h1>我的</h1>
      <section className="remind-card"><button type="button" className="mine-acct" onClick={(e) => { e.currentTarget.focus(); openAccount(); }}>
        <span><b>{user ? tidyUser(displayName(user)) : state === 'member' ? '会员' : hasNativeBridge() ? '账号与会员' : '登录'}</b><small>{tidy(waits && state !== 'member' ? '有一笔付款还没确认，点开看看' : user ? { checking: '正在确认会员', free: '免费版', member: '会员', error: '会员状态没取到，点开重试' }[state] : state === 'member' ? '已经开通。取消续费、恢复购买在这里；登录一下，网页上也能用。' /* 页脚写着「现在是会员」，这里不再说「登录一下就接上」 */ : hasNativeBridge() ? '不登录也能用；登录、开通、恢复购买都在这里。' : '不登录也能用；开过会员的，登录一下就接上。')}</small></span><span aria-hidden="true">›</span>
      </button><ul className="mine-list">{home}</ul></section>{/* 填没填都在最上面，写着填了谁：填好就挪到页底，想改的找不着（盲审五 w38m-L1） */}
      <PickChanges />
      {/[?&](fu|ban)=/.test(location.hash) && <FromNote key={location.hash} today={today} top />}
      {!picks.some((x) => x.sang && !x.guest) && !mournYear(today, 49) && <GuonianGo today={today} />}{/* 正在办丧事的，不先看到过年 */}
      <section className="remind-card">
        <h2>定好的日子</h2>
        {fin && <DoneEarly key={fin.key} item={fin} today={today} close={() => setFin(null)} />}
        <Debts today={today} />
        {note && !picks.some((x) => x.mine && x.name === note.name) && noteAt(note.name)}
        {late.length > 0 && <ul className="home-rows">{late.map((x) => ((w) => (
          <li key={x.key}><a href={x.hash}><b>{tidyUser(x.name)}</b><small><Nw>{`${yr(x.date)}${rowDate(x.date)}，`}</Nw>{tidy(`${w}没有？`)}</small></a>
            <span className="mine-acts"><button type="button" aria-label={`${w}，${x.name}`} onClick={() => answer(x, w)}>{w}</button>{fix(x, '还没，改一天')}<button type="button" className="is-drop" aria-label={dropLabel(x.name, x.date, today)} onClick={x.drop}>去掉</button></span>{edit === x.key && <div className="mine-under">{form(x)}</div>}</li>))(memoDone(x.name) || '办了'))}</ul>}
        {shops.length + picks.length + held.length ? (
          <ul className="home-rows">{shops.slice(0, cap).map((s) => (
            <li key={`店|${s.shop}`} className="mine-shop">
              <b>{tidyUser(s.shop)}</b>
              <ul>{[...s.steps.flatMap(({ step, xs, go: to }, i): [string, ReactNode][] => (xs.length ? xs.map((x): [string, ReactNode] => [x.date,
                <li key={x.key}>
                  <a href={x.hash} aria-label={`${step}，${x.name}，${rowDate(x.date)}`}><b>{step}</b><small><Nw>{`${yr(x.date)}${rowDate(x.date)}，`}</Nw>{tidy(x.date < today || answerOf(x) ? '办过了' : leftDays(x.date, today))}</small></a>
                  {x.date >= today && !answerOf(x) && acts(x)}
                </li>]) : [[s.steps.slice(0, i).flatMap((v) => v.xs).at(-1)?.date ?? '' /* 没定的跟在前一步后面 */, <li key={step}><a href={to} aria-label={`${step}还没定，去挑，${s.shop}`}><b>{step}</b><small>还没定</small><span className="mine-go"><u>去挑</u><span className="go" aria-hidden="true"> ›</span></span></a></li>]])),
                ...[...s.memos, ...s.follows].map((x): [string, ReactNode] => [x.date, 'note' in x ? <FollowRow key={x.key} x={x} today={today} yr={yr} name={x.name.slice(s.shop.length)} /> : <li key={x.key}><a href={x.hash} aria-label={`${x.name.slice(s.shop.length)}，${x.name}，${rowDate(x.date)}`}><b>{tidyUser(x.name.slice(s.shop.length))}</b><small><Nw>{`${yr(x.date)}${rowDate(x.date)}，`}</Nw>{tidy(leftDays(x.date, today))}</small></a>{acts(x)}</li>])].sort((a, b) => a[0].localeCompare(b[0])) /* 一律照日子先后（盲审六 x07m-6） */.map((v) => v[1])}</ul>
              <PlanBack s={s} today={today} jia={jia} />
            </li>
          ))}{[...firm.map((x): [string, ReactNode] => [x.date, (
            <li key={x.key} className={x.sang ? 'is-sang' : undefined}>
              <a href={x.hash}><b>{tidyUser(x.name)}</b><small><Nw>{`${yr(x.date)}${rowDate(x.date)}，`}</Nw>{tidy(`${x.event === 'kaoshi' && x.date === today && nowClock().h >= 18 ? '考完了' /* N07d-2 */ : x.mine && !x.every && answerOf(x) && doneSay(x) ? doneSay(x) : dueSay(x, today)}${x.every ? '，每月都记' : ''}`)}</small>{bad.has(`${x.event}|${x.date}`) && <small className="is-heed">{tidy(bad.get(`${x.event}|${x.date}`)!)}</small>}{x.event && lateNow(x, today).slice(0, 1).map((v) => <small key={v.key} className="is-heed">{tidyUser(behindSay(x, v, today))}</small>)}{((w) => w && <small className="is-heed">{tidyUser(w)}</small>)(wineEarly(x, (jia.kids ?? []).map((k) => k.birth)))}{x.event === 'anchuang' && farBed(x, today) && <small className="is-heed">{tidy(FAR_BED)}</small>}</a>
              {acts(x)}
              {x.raw && !fieldHelp(x.raw) && !bad.has(`${x.event}|${x.date}`) && <div className="mine-under"><small>{tidyUser(`你写的：${x.raw}`)}</small></div> /* 不和吉凶写在一起（mang5b）；自己占一行，不把按钮挤到半空（盲审七 y46f-6） */}
              {((x.last && doneSay(x)) || edit === x.key || (x.mine && note?.name === x.name)) && <div className="mine-under">{x.last && doneSay(x) && <small role={x.paid ? 'status' : undefined}>{tidy(`${mdOf(x.last)}的，${x.paid ? doneSay(x) : `${doneSay(x)}没有？`}`)}<button type="button" className="dj-inline" aria-label={`${x.paid ? '撤回' : doneSay(x)}，${mdOf(x.last)}的${x.name}`} onClick={() => (x.paid ? clearAnswer : (v: { name: string; date: string }) => setAnswer(v, 'seen'))({ name: x.name, date: x.last! })}>{x.paid ? '撤回' : doneSay(x)}</button></small>}{x.mine && noteAt(x.name)}{form(x)}</div>}
            </li>
          )]), ...(all ? follows : []).map((x): [string, ReactNode] => [x.date, <FollowRow key={x.key} x={x} today={today} yr={yr} />])].sort((a, b) => a[0].localeCompare(b[0])) /* 两天后的开业一个月排在婚礼前面（盲审六 x19m-5） */.map((v) => v[1])}{/* 先放着的那天也列出来，不然以为没存上（r14-I） */}
          {kept.map((x) => (
            <li key={`hold|${x.event}|${x.date}`}>
              <a href={x.hash}><b>{tidyUser(x.name)}</b><small>{tidy(`${yr(x.date)}${rowDate(x.date)}，还没定${x.now ? '，点开再看一眼' : x.at ? `，${x.at.slice(0, 4) === x.date.slice(0, 4) ? '' : yr(x.at)}${mdOf(x.at)}问你` /* 前面刚写过那一年（盲审七 y33f-30） */ : ''}`)}</small></a>
              {all && <span className="mine-acts"><button type="button" className="is-drop" aria-label={dropLabel(x.name, x.date, today)} onClick={() => dropHold(x)}>去掉</button></span>}
            </li>
          ))}</ul>
        ) : fin || note || late.length || debts.length || renoNow(today) || followRows(today).length ? null : past ? <p className="remind-note">{tidyUser(`${past.name}原定${yearOf(past.date, today)}${rowDate(past.date)}，已经过了，还没说办了没有。`)}<button type="button" className="dj-inline" onClick={() => document.getElementById('ban-guo')?.scrollIntoView({ block: 'start' })}>{withGo('去说一声')}</button></p> /* 只写「还没有」，像定过的丢了（盲审七 y19f-5） */ : <p className="remind-note">{tidy('还没有。挑到合适的一天，点「就定这天」，这里替你倒数。')}<a href="#/pick">{withGo('去选日子')}</a></p>}
        {(all || !n) && <Follows today={today} xs={n ? [] : follows} yr={yr} />}
        {n > 0 && !one && <div className="home-acts"><button type="button" className="is-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? '收起' : withGo(rest)}</button>{!all && renoNow(today) && <button type="button" className="is-more" onClick={() => setAll(true)}>{withGo('装修到哪了')}</button>}</div>}
        {!shops.length && !picks.length && !held.length && !fin && iosSafari() && !hasMine() && <LostLine />}
      </section>

      <FromNote key={`${location.hash}-`} today={today} />
      <FamilyDays />
      <section className="remind-card">
        <ul className="mine-list">
          <Line href="#/zhou" name={weekFrom(today) === today ? '这一周怎么安排' : '下周怎么安排'} say="理发、约人、签约各挑哪天" />
          <Line href="#/renqing" name="人情账" say="红包、随礼，谁送了多少" />
          <Line href="#/shun" name="过得顺不顺" say={shuns ? `记了 ${shuns} 天` : meBirth(jia) ? '每天点一下，满 3 天就能先看一眼' : '每天点一下，填了生日再看准不准'} />
        </ul>
      </section>
      <Suspense fallback={null}><YearRound /></Suspense>
      <MonthCard today={today} jia={jia} asks={asks} dreams={dreams} />
      <Sheets />
      <DoneCard today={today} />
      <YearCard today={today} state={state} retry={retry} />

      {(asks.length > 0 || dreams.length > 0 || names.length > 0) && (
        <section className="remind-card">
          <h2>问过的、记下的</h2>
          {!CALENDAR_ONLY && <AskRows today={today} asks={asks} />}
          <ul className="mine-list">
            {!CALENDAR_ONLY && asks.length > 0 && <Line href="#/tuisuan/xiaoliuren" name="问过的事" say={`${asks.length} 件${score.marked ? `，标过 ${score.marked} 次，准 ${score.hit} 次` : ''}`} />}
            {!CALENDAR_ONLY && dreams.length > 0 && <Line href="#/tuisuan/jiemeng?my=1" name="我的梦" say={`${dreams.length} 个。最近：${dreams[0].q}`} />}
            {names.length > 0 && <Line href="#/tuisuan/qiming?fav=1" name="收藏的名字" say={names.slice(0, 5).join('、')} />}
          </ul>
        </section>
      )}

      <section className="remind-card">
        <ul className="mine-list">
          <CallRow today={today} />
          {jia.shan && <Line href="#/tuisuan/wojia" name="我家九宫格" say="书桌、床头、动工各在哪一边，每个月换" />}
          <Line href="#/tixing" name={hasNativeBridge() ? '提醒与小组件' : '日历提醒'} say={hasNativeBridge() ? '到日子说一声，桌面上看得到倒数' : '加到日历，到日子说一声'} />
          <Line href="#/cunfen" name="存一份资料" cls={keepSay() === CLEARED ? 'is-clears' : undefined /* 上面那几张卡说过的，这行小字收起 */} say={(keepSay() === CLEARED && iosSafari() ? `${CLEARED}，加到主屏幕就不会` : keepSay()) || `换${PAD ? '设备' : '手机'}${hasNativeBridge() ? '' : '、换浏览器'}以前，先存一份`} />
          <Line href="#/fankui" name="哪里不好，告诉我们" say="结论不对、看不懂、想要什么，写一句就行" />
        </ul>
      </section>
    </div>
  );
}

/** 领过证、办过婚礼的，称呼随时能改（r15i-1：「叫老公」只出现一眼，手快关掉就一直是「新郎」）。 */
function CallRow({ today }: { today: string }) {
  const [jia, setJia] = useJia(), ta = useTa(), [on, setOn] = useState(false), [n, setN] = useState(''), [said, setSaid] = useState('');
  const now = ta?.mate ? ta.name : jiaNames(jia).find((x) => x !== '你' && x !== '我'), two = !!jia.birth && !!jia.nvBirth;
  if (jia.single || !now || !(ta?.mate || two) || !doneDates(today).some((x) => /^(cert|wed)$/.test(chainOf(x.name, x.event) ?? ''))) return null;
  // 知道哪一位是对方的，叫什么随他写；不知道的先问叫老公还是老婆
  const his = jia.self ? jia.self === '女' : ta?.mate && two && ta.birth !== jia.nvBirth, birth = two ? (his ? jia.birth : jia.nvBirth) : ta?.birth, sure = !!jia.self || !!ta?.mate;
  const save = () => {
    const name = n.trim();
    if (!name) return setSaid('先写一个称呼。');
    if (two) setJia({ ...jia, engaged: undefined, self: his ? '女' : '男', ...(his ? { nanName: name } : { nvName: name }) });
    const ok = !birth || putTa({ ...(ta?.birth === birth ? ta : {}), name, birth, mate: true });
    setSaid(ok ? `好，往后都叫${name}。` : NO_SAVE); if (ok) { setOn(false); setN(''); }
  };
  return <li><button type="button" className="mine-open" aria-expanded={on} onClick={() => { setOn(!on); setSaid(''); }}><b>{go('改称呼')}</b><small>{tidyUser(`现在叫「${now}」`)}</small></button>
    {on && (sure ? <form className="shun-note" onSubmit={(e) => { e.preventDefault(); save(); }}><Say who max={8} value={n} onValue={setN} note={`还叫「${now}」，这句不存。平常的称呼，换个写法就行。`}>{(box, help) => <><input {...box} aria-label="往后叫什么" placeholder="如：老公、老婆" /><button type="submit">记下</button>{help}</>}</Say></form> : <BeMate today={today} stay />)}
    {said && <p role="status"><small>{tidyUser(said)}</small></p>}</li>;
}

/** 借出去的钱：没还的一笔一行；还清的收在下面，写哪天借、哪天还清（32i-2）。刚点了「还了」的，那几行跟着摊开。 */
function Debts({ today }: { today: string }) {
  const xs = owing(), old = paid(), [on, setOn] = useState(false), yr = yearsIn(xs.map((x) => x.date), today), md = (d: string) => yearOf(d, today) + mdOf(d);
  if (!xs.length && !old.length) return null;
  return <>
    {xs.length > 0 && <ul className="home-rows">{xs.map((x) => <Debt key={`${x.date}|${x.from}|${x.who}|${x.n}`} x={x} today={today} yr={yr} paid={() => setOn(true)} />)}</ul>}
    {old.length > 0 && <div className="home-acts"><button type="button" aria-expanded={on} onClick={() => setOn(!on)}>{`还清的 ${old.length} 笔`}</button></div>}
    {on && old.length > 0 && <ul className="home-rows">{old.map((x, i) => <li key={i}><span><b>{tidyUser(oweSay({ who: x.who, n: x.all ?? x.n }) || '一笔')}</b><small>{tidy([lentOn(x) && `${md(lentOn(x))}借`, `${md(x.back!)}还清`].filter(Boolean).join('、'))}</small></span><span className="mine-acts"><button type="button" className="is-drop" aria-label={`去掉还清的这一笔${x.who ? `，${x.who}` : ''}`} onClick={() => settle(x)}>去掉</button></span></li>)}</ul>}
  </>;
}
/** 「办过的事」里借钱那一行：借给谁、多少、还清没有。没记的给空。 */
const lentSay = (date: string, today: string) => debtsOf(date).map((x) => {
  const md = (d: string) => yearOf(d, today) + mdOf(d), n = x.back ? x.all ?? x.n : x.n;
  return `${x.who ? `借给${x.who}` : '借出去'}${n ? ` ${oweSay({ n })}` : ''}${x.back ? `，${md(x.back)}还清` : `，说好${md(x.date)}还`}`;
}).join('；');
/** 借出去还没还的一笔（N32-21）：还了点掉，没还的改个日子。 */
function Debt({ x, today, yr, paid }: { x: KeptDate; today: string; yr: (d: string) => string; paid: () => void }) {
  const [on, setOn] = useState(false), who = oweSay(x), n = daysTo(x.date, today);
  return <li>
    <span><b>{tidyUser(`还没还的${who ? `：${who}` : '一笔'}`)}</b><small>{tidy(`说好${yr(x.date)}${rowDate(x.date)}，${n < 0 ? `过了 ${-n} 天` : leftDays(x.date, today)}`)}</small></span>
    <span className="mine-acts"><button type="button" aria-label={`还了${x.who ? `，${x.who}` : ''}`} onClick={() => { if (settle(x, today)) paid(); }}>还了</button><button type="button" aria-expanded={on} onClick={() => setOn(!on)}>改日子</button></span>
    {on && <DebtAsk item={x} today={today} mine={() => setOn(false)} />}
  </li>;
}

/** 开业定了，签约、装修还缺着的：照开业那天倒着排，一次给一套（p34j）。 */
function PlanBack({ s, today, jia }: { s: ReturnType<typeof shopRows>[number]; today: string; jia: Jia }) {
  const day = (step: string) => s.steps.find((x) => x.step === step)?.xs.find((x) => !answerOf(x))?.date, had = (step: string) => s.steps.find((x) => x.step === step)?.xs.at(-1)?.date;
  const open = day('开业'), sign = had('签约'), fit = had('装修'), [on, setOn] = useState(false), [bad, setBad] = useState(false);
  const r = useRemote(on && open ? `shop:${s.shop}:${open}:${sign}:${fit}:${today}:${JSON.stringify(jia)}` : null, () => shopPlan(open!, { sign, fit }, jia, today));
  if (!open || open <= today || !s.steps.some((x) => !x.xs.length) /* 单子里没勾装修的，不替他排（盲审六 x07m-7） */ || (sign && fit) || (fit && fit <= plus(today, 1)) /* 都动工了，不再替他排签约 */) return null;
  if (!on) return <button type="button" className="dj-inline" onClick={() => setOn(true)}>{withGo('照开业那天倒着排一套')}</button>;
  if (!r.data) return <p role="status">{r.error ? <>{tidy('没排出来，网络断了或太慢。')}<button type="button" className="dj-inline" onClick={r.retry}>重试</button></> : '正在排…'}</p>;
  const NAME = { qiyue: '签约', zhuangxiu: '装修' }, fix = (xs: ShopPlan['days']) => setBad(!xs.every((d) => fixDay(d.e, d.date, `${s.shop}${NAME[d.e]}`)));
  return <div className="mine-plan" role="status">
    {r.data.days.map((d) => <p key={d.e}><b>{NAME[d.e]}</b> <Nw>{`${rowDate(d.date)}，${d.tier}`}</Nw></p>)}
    {r.data.late && <p>{tidy(r.data.late)}</p>}
    <div className="home-acts">{r.data.days.length > 0 && <button type="button" className="is-main" onClick={() => fix(r.data!.days)}>{r.data.days.length > 1 ? '就定这两天' : '就定这天'}</button>}{r.data.days.length > 1 && <button type="button" onClick={() => fix(r.data!.days.slice(1))}>签过了，只定装修</button>}
      {r.data.late && <a className="dj-inline" href={`#/pick?e=kaiye&m=${open.slice(0, 7)}&huan=${open}`}>{withGo('改开业的日子')}</a>}<button type="button" onClick={() => setOn(false)}>先不排</button></div>
    {bad && <p role="alert">{tidy(NO_SAVE)}</p>}
  </div>;
}

/** 办完一件替他排好的（车险续保、回门）：看得到、改得了日子、去得掉（N02-13）。 */
function Follows({ today, xs, yr }: { today: string; yr: (d: string) => string; xs: ReturnType<typeof followRows> }) {
  const [was] = useState(() => renoNow(today)); // 点了「不用挑了」，那句回话还在原处，离开这页再收
  const reno = renoNow(today) ?? was, box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (/[?&]reno=/.test(location.hash)) land(() => box.current?.scrollIntoView?.({ block: 'start' })); }, []); // 定好装修那张卡点「去看」来的
  return (<>
    {reno && <div className="next-thing" ref={box}><RenoLine x={reno} today={today} /></div>}
    {xs.length > 0 && <ul className="home-rows">{xs.map((x) => <FollowRow key={x.key} x={x} today={today} yr={yr} />)}</ul>}
  </>);
}
function FollowRow({ x, today, yr, name }: { x: ReturnType<typeof followRows>[number]; today: string; yr: (d: string) => string; /** 收在一家店里的，前面已经写着店名 */ name?: string }) {
  const [on, setOn] = useState<string>();
  return <li data-at={x.date}>
    <a href={`#/today?d=${x.date}`} aria-label={name && `${name}，${x.name}，${rowDate(x.date)}`}><b>{tidyUser(name ?? x.name)}</b><small><Nw>{`${yr(x.date)}${rowDate(x.date)}，`}</Nw>{tidy(leftDays(x.date, today))}</small><small>{tidyUser(x.note)}</small></a>
    <span className="mine-acts"><button type="button" aria-expanded={!!on} aria-label={`改日子，${x.name}`} onClick={() => setOn(on ? undefined : x.date)}>改日子</button><button type="button" className="is-drop" aria-label={dropLabel(x.name, x.date, today)} onClick={() => putFollow(x.key, 'x')}>去掉</button></span>
    {on !== undefined && <div className="home-form"><label><span>{tidyUser(`${x.name}是哪天`)}</span><DateBox type="date" min={today} value={on} onChange={(e) => setOn(e.target.value)} /></label>
      <div className="home-acts"><button type="button" className="is-main" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(on) || on < today} onClick={() => { if (putFollow(x.key, on)) setOn(undefined); }}>保存</button></div></div>}
  </li>;
}


/** 这个月：初一十五、吉利的日子、冲自己的日子、问过的；每个月都有内容（D-0042；r16-2、L02-4、L03-5、L06-8）。 */
function MonthCard({ today, jia, asks, dreams }: { today: string; jia: Jia; asks: Ask[]; dreams: ReturnType<typeof readDreams> }) {
  useFamily();
  useOpen(today);
  const [good, setGood] = useState<string[]>([]);
  useEffect(() => { let live = true; void myDigest().then((xs) => { if (live) setGood(xs.filter((x) => x.j).map((x) => x.d)); }, () => { /* 断网：这一行不列 */ }); return () => { live = false; }; }, [today, jia]);
  const gz = familyGz(jia, today), me = gz.find(([n]) => n === '你') ?? gz[0];
  const rows = monthRows(today, {
    asks, dreams, good: good.filter((d) => !me || CHONG(dayGz(d)[1]) !== me[1][1]) /* 冲自己的那天不算吉利（N24-B） */,
    gone: homeAll(`${today.slice(0, 7)}-01`, jia).map((h) => ({ name: h.title, date: h.date })),
    moons: moonDays(today).map((x) => ({ name: x.lunar.endsWith('初一') ? '初一' : '十五', date: x.date })),
    ...(me ? { chong: { who: me[0], days: Array.from({ length: 31 }, (_, i) => plus(today, i)).filter((d) => CHONG(dayGz(d)[1]) === me[1][1]) } } : {}),
  });
  return (
    <section className="remind-card mine-month">
      <h2>最近</h2>
      <dl className="mine-rest">{rows.map(([k, v]) => <Fragment key={k}><dt>{tidyUser(k)}</dt><dd>{cutAfter(v, '、，').map((x) => { const i = x.indexOf('）') + 1; return i > 0 && x.length - i > 1 && x.length - i < 13 ? <span key={x}><Nw>{x.slice(0, i)}</Nw><Zw /><Nw>{x.slice(i)}</Nw></span> : <Fragment key={x}>{x.length < 15 ? <Nw>{x}</Nw> : tidyUser(x)}<Zw /></Fragment>; }) /* 日子和名字各成一块，不拆成「1月15日／腊八」（r03h-3）；放不下时在两块中间折，不拆成「在一起十周｜年」 */}</dd></Fragment>)}</dl>
    </section>
  );
}

/** 办过的事：一直留着，写事名、哪天、顺不顺利（D-0042 第二节第 2 条）。 */
function DoneCard({ today }: { today: string }) {
  useOpen(today);
  // 每周出车的那几天过了就算办完，合成一行；那几天里单独登记过的出远门是同一趟，不另列（N12-J）
  const car = useDrive(), run = driveRuns(today, car), wait = !!car.on && !!car.wd && !run.n; // 还没跑完头一趟：写明从哪天记起，不写「0 趟」也不空着
  useEffect(() => { if (car.on && car.wd && !car.from) putDrive({ from: run.from ?? today }); }, [car, run.from, today]); // 没有起点的旧存档：补一次
  const xs = doneDates(today).filter((x) => !(x.event === 'chuxing' && run.n > 0 /* 一趟都还没数进去的，单独登记的照旧单列 */ && run.from && x.date >= run.from && driveDay(x.date, car)));
  const yr = yearsIn(xs.map((x) => x.date), today), [all, setAll] = useState(false);
  // 「付款是哪天？记一下」点进来的，那张表直接打开、停在表上（31i-2）
  const [jot] = useState(() => (/[?&]jot=1/.test(location.hash) ? xs.find((x) => daysTo(today, x.date) <= 60 && nextDays(x.name, x.event, today).some((v) => v.what.endsWith('付款')))?.key : undefined));
  const [ask, setAsk] = useState(jot ?? ''), [sheet, setSheet] = useState('');
  const box = useRef<HTMLElement & HTMLLIElement>(null);
  useEffect(() => { if (/[?&]done=1/.test(location.hash)) land(() => box.current?.scrollIntoView?.({ block: 'start' })); }, []);
  const [said, setSaid] = useState<DoneItem & { no: boolean }>();
  const tell = (x: DoneItem, a: 'seen' | 'moved', no: boolean) => { if (setAnswer(x, a)) setSaid(a === 'moved' ? { ...x, no } : undefined); };
  if (!xs.length && !run.n && !wait && !said) return null;
  return (
    <section ref={jot ? undefined : box} id="ban-guo" className="remind-card">
      <h2>办过的事</h2>
      {said && <p className="home-said" role="status" style={{ gap: 12 }}>{tidyUser(said.no ? `好，记下${said.name}没办。` : `${said.name}改期了。`)}{said.event && !said.no /* 说了没办的，不催着再挑（盲审七 y19f-6） */ && <a href={`#/pick?e=${said.event}&m=${today.slice(0, 7)}`}>{withGo('改到哪天，去挑')}</a>} <button type="button" className="dj-inline" onClick={() => { clearAnswer(said); setSaid(undefined); }}>撤回</button></p>}
      <ul className="home-rows">{run.n > 0 && run.last ? <li><a href={`#/today?d=${run.last}`}><b>出车</b><small>{tidy(`一共 ${run.n} 趟，最近${rowDate(run.last)}`)}</small></a></li> : wait && <li><a href="#/tixing?to=drive"><b>出车</b><small>{tidy(`从${rowDate(run.from ?? today)}记起，跑完一趟记一趟`)}</small></a></li>}{xs.slice(0, all ? undefined : 6).map((x) => (
        <li key={x.key} ref={x.key === jot ? box : undefined} className={x.sang ? 'is-sang' : undefined}>
          {/* 点开是这件事自己的单子，不再跳到那天的黄历（D-0047 第 132 条） */}
          <a href={`#/today?d=${x.date}`} role="button" aria-expanded={sheet === x.key} onClick={(e) => { e.preventDefault(); setSheet(sheet === x.key ? '' : x.key); }}><b>{tidyUser(x.name)}<span aria-hidden="true"> {sheet === x.key ? '▴' : '▾'}</span></b><small>{tidy(`${yr(x.date)}${rowDate(x.date)}${x.how ? `，${x.how}` : x.late ? '，办了吗？' /* 和选日子那张卡同一问（盲审六 x19m-1） */ : ''}${x.event === 'jiechu' && lentSay(x.date, today) ? `，${lentSay(x.date, today)}` : ''}`)}</small></a>
          <span className="mine-acts"><button type="button" className="is-drop" aria-label={dropLabel(x.name, x.date, today)} onClick={x.drop}>去掉</button></span>
          {x.late && <div className="next-thing"><div className="home-acts is-three">{([['办了', 'seen'], ['改期了', 'moved'], ['没办', 'moved']] as const).map(([t, a]) => <button key={t} type="button" aria-label={`${t}，${x.name}`} onClick={() => tell(x, a, t === '没办')}>{t}</button>)}</div></div> /* 首页那一问过了 7 天就收，在这儿照样能说（盲审五 w19m-2） */}
          {sheet === x.key && <DoneSheet x={x} today={today} />}
          {x.name !== '请客' && giftOf(x.name, x.sang) && <a className="dj-inline" href={giftsOn(x.date) ? '#/renqing' : giftHash(x.name, x.date)}>{tidy(giftsOn(x.date) ? `随礼记了 ${giftsOn(x.date)} 位` : '谁随了多少，记一笔')}<span className="go" aria-hidden="true"> ›</span></a>}
          {!x.sang && /领证|婚|嫁/.test(x.name) && <Anniv name={x.name} date={x.date} mine />}
          {/* 签完当天没填付款、到期的，回头还能补记（r31-30-1） */}
          {(ask === x.key || (x.event === 'kaoshi' && waiting(x, today) && !scoreDay(x)) || x.event !== 'kaoshi' /* 出成绩首页会问 */ && nextDays(x.name, x.event, today, x.date).length > 0 && daysTo(today, x.date) <= 60) && (ask === x.key || x.event === 'kaoshi' ? <div className="next-thing">{/* 占满一行，不和「去掉」挤成两栏（r06h-P1） */}<NextAsk name={x.name} event={x.event} date={x.date} at="done" today={today} again /></div> : <button type="button" className="dj-inline" style={{ justifySelf: 'start', paddingInline: 0 }} onClick={() => setAsk(x.key)}>{tidy(`记${whatSay(nextDays(x.name, x.event, today, x.date), x.name)}的日子`)}</button>)}
        </li>
      ))}</ul>
      {!all && xs.length > 6 && <div className="home-acts"><button type="button" onClick={() => setAll(true)}>{`看全部 ${xs.length} 件`}</button></div>}
    </section>
  );
}

/** 最近问的三件：问的什么、掐到什么、准没准，在这儿就能答（L06-8）。 */
function AskRows({ today, asks }: { today: string; asks: Ask[] }) {
  const [xs, setXs] = useState(() => asks.slice(0, 3));
  if (!xs.length) return null;
  const save = (l: Ask[]) => setXs(xs.map((x) => l.find((y) => sameAsk(x, y)) ?? x));
  return (
    <ul className="home-rows mine-asks">{xs.map((x) => {
      const at = x.at ?? x.date, from = askFrom(x, examDays(), resultDays()), wait = x.hit === undefined && today < from;
      return (
        <li key={at + x.time + x.q}>
          <span><b>{tidyUser(x.q)}</b><small>{tidyUser(`${rowDate(at)}，掐到${x.gong}${x.head ? `：${x.head}` : ''}${x.hit === true ? '。你记的：准' : x.hit === false ? '。你记的：不准' /* 「没准」也听成「说不定」（N06-8） */ : wait ? `。${md(from)}再问你准不准` : ''}`)}</small></span>
          {typeof x.hit !== 'boolean' && !wait && <span className="mine-acts"><button type="button" onClick={() => save(markAsk(x, true))}>准</button><button type="button" onClick={() => save(markAsk(x, false))}>不准</button><button type="button" onClick={() => save(askLater(x, plus(today, LATER_DAYS)))}>还不知道</button></span>}
        </li>
      );
    })}</ul>
  );
}

/** 我们家的一年：最近一两个月全给看，后面的只列名字；全年的日子、钟点、冲谁和打印是会员的（D-0040 第六节）。 */
function YearCard({ today, state, retry }: { today: string; state: EntitlementState; retry?: () => unknown }) {
  useFamily();
  useComing(today);
  const [jia] = useJia();
  const [t, setT] = useState<Awaited<ReturnType<typeof yearHours>> | null>(null);
  const here = /[?&]nian=1/.test(location.hash) /* 搜「打印」点来的，直接打开这张表 */, box = useRef<HTMLElement>(null);
  const [on, setOn] = useState(here);
  useEffect(() => { if (here) land(() => box.current?.scrollIntoView?.({ block: 'start' })); }, []);
  const [tried, setTried] = useState(false); // 点过重试：正在问的时候说正在重试，还是没连上的说一声（原来写着「点开重试」，点了却是开通会员那张，没再问）
  useEffect(() => { if (!on) return; let live = true; void yearHours(today, jia).then((x) => { if (live) setT(x); }, () => { if (live) setT({ hours: {}, picks: {}, incense: {} }); }); return () => { live = false; }; }, [today, jia, on]);
  const months = homeYear(today, jia, t?.hours, t?.picks, t?.incense);
  const member = looksMember(state);
  const ts = taisuiSay(today, jia);
  // 免费看最近一个月；这个月剩下的不到三个，连下个月一起给
  const free = (months[0]?.rows.length ?? 0) < 3 ? 2 : 1;
  const open = state === 'member';
  // 先收着：定好的、家里的近几天上面两张卡已经列了，这里点开看全年（226～230）；会员一点就是全年，十二个月一个排法（C85）
  if (!on) return (
    <section ref={box} className="remind-card mine-year">
      <h2>我们家的一年</h2>
      <p className="remind-note">{tidy(`从今天到${monthName(yearEnd(today).slice(0, 7), today)}，家里的日子、过节、定好的事排在一张表上，一共 ${months.reduce((n, m) => n + m.rows.length, 0)} 件。`)}</p>
      <div className="home-acts"><button type="button" className="is-more" onClick={() => setOn(true)}>{withGo('看这一年')}</button></div>
    </section>
  );
  return (
    <section ref={box} className="remind-card mine-year">
      <h2>我们家的一年</h2>
      <p className="remind-note">{tidy(`从${dateLabel(today)}到${monthName(yearEnd(today).slice(0, 7), today)}，家里的日子、过节、定好的事排在一张表上：哪天过、几点好、冲到家里谁。${monthly(today).length ? '每月都记的，只列下一回。' : ''}${!open && !member && state === 'free' && months.length > free ? '后面几个月先只列名字，写全要会员。' /* 滑到下个月会以为没算出来（盲审七 y42f-14） */ : ''}`)}</p>
      {ts.length > 0 && <p className="mine-ts">{tidyUser(`${ts.join('；')}。`)}<small>{tidy('老说法，做事稳当些就好。')}</small></p>}
      <div className="mine-months">{months.map((m, k) => <Month key={m.ym} bare={!open && k >= free} m={open || k < free ? m : { ...m, rows: m.rows.map((r) => ({ ...r, title: r.title.split('，').pop()!, lunar: '', says: [], hour: undefined })) }} />) /* 没开会员的，后面几个月只列名字，排法和头一个月一样（盲审六 x23f-7） */}</div>
      {!t && <p className="remind-note" role="status">{tidy('正在取每天的好时辰…')}</p>}
      {!open && !member && state === 'free' && months.length > free && <p className="remind-note no-print">{tidy('开通会员后，后面这些月份也像上面这样写全：每天几点好、冲到家里谁；还能打印贴在家里。')}</p>}
      <div className="home-acts no-print">
        {open ? <PrintButton className="is-main" disabled={!t}>打印或存成 PDF</PrintButton>
          : member ? null : <button type="button" className="is-main" disabled={state === 'checking'} onClick={() => { if (state === 'error' && retry) { setTried(true); void retry(); } else openAccount('join'); }}>{state === 'error' ? '刚才没连上，点这里重试' /* 没取到会员状态时不叫会员去「免费试」；320 宽也只一行 */ : state === 'checking' && tried ? '正在重试…' : `${joinLabel()}，看全年`}</button>}
      </div>
      {!open && !member && state === 'error' && <p className="remind-note no-print" role="status">{tidy(tried ? '还是没连上。上面这个月的照常能看，过一会儿再试。' : '开过会员的，连上就能看全年。')}</p>}
    </section>
  );
}

function Month({ m, bare }: { m: YearMonth; bare?: boolean }) {
  return (
    <section className={bare ? 'is-bare' : undefined}>
      <h3>{tidy(`${m.ym.slice(0, 4)}年${Number(m.ym.slice(5))}月`) /* 头一个月也写年份，和下面几个月一样（盲审六 x38m-15） */}</h3>
      <ul>{m.rows.map((r, i) => (
        <li key={r.date + r.title + i} className={r.sang ? 'is-sang' : r.kind === 'fest' ? 'is-fest' : isLockWord(r.title) ? 'is-hush' /* 打印出来贴家里的，不写产检、看病（盲审七 y56f） */ : undefined}>
          <a href={`#/today?d=${r.date}`}>{tidy(rowDate(r.date))}</a>
          <span><b>{tidyUser(r.title)}</b>{r.lunar && <small>{tidy(`农历${r.lunar}`)}</small>}
            {[...r.says, r.hour].filter(Boolean).map((s) => <small key={s}>{s!.split(/(?=（[^）]*点)/ /* 只拆带钟点的括号：「（廿三）」跟着前面的字走（盲审四 v13m-14） */).map((x, k) => <Fragment key={k}>{k ? <Zw /> : null}{k && x.length < 13 ? <Nw>{x}</Nw> : cutAfter(x, '、，。' /* 「广东叫「谢灶」。」整样折行（盲审六 x39f-14、x28m-13） */).map((v, n) => <Fragment key={n}>{n ? <Zw /> : null}{v.length < 9 ? <Nw>{v}</Nw> : tidyUser(v)}</Fragment>) /* 「吃团年饭、」整样折行，不拆成「吃团年｜饭」（盲审五 w38m-L9） */}</Fragment>) /* 「巳时（9–11 点，上午）」整块不拆，窄栏里「钟点挑」后面就空出半行：放不下时在括号前折 */}</small>)}</span>
        </li>
      ))}</ul>
    </section>
  );
}
