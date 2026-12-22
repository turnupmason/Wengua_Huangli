/**
 * 「我的」（D-0040 第六节）：定好的日子、家里的日子、我们家的一年、问过的事、我的梦、起名收藏、提醒、存一份。
 * 不登录也能用：账号只占第一行。东西都读这台设备上记着的，这里不另存。
 */
import { Fragment, useEffect, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { askScore, readAsks } from '../domain/asks';
import { joinLabel } from '../domain/products';
import { readDreams } from '../domain/myDreams';
import { monthRecap } from '../domain/recap';
import { displayName, type CloudUser } from '../services/accounts';
import type { EntitlementState } from '../services/entitlement';
import { useFamily } from '../services/family';
import { answerOf } from '../services/homeLine';
import { homeYear, leftDays, monthName, rowDate, taisuiSay, yearEnd, yearHours, type YearMonth } from '../services/homeYear';
import { jiaReady, useJia } from '../services/jia';
import { hasNativeBridge } from '../services/platform';
import { comingDates, useComing } from '../services/picked';
import { openAccount } from './AccountFrame';
import { CALENDAR_ONLY } from '../domain/flags';
import { FamilyDays } from './FamilyDays';
import { KeepLine } from './KeepLine';
import { PickChanges } from './PickedDays';
import { tidy, tidyUser } from './tidy';
import './remind.css';
import './next.css';
import './mine.css';

const go = (t: string) => <>{t}<span aria-hidden="true"> ›</span></>;
/** 一行一个去处，整行都能点。 */
const Line = ({ href, name, say }: { href: string; name: string; say: string }) => <li><a href={href}><b>{go(name)}</b><small>{tidyUser(say)}</small></a></li>;
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const favNames = (): string[] => {
  try {
    const l: unknown = JSON.parse(localStorage.getItem('huangli.qiming.fav.v1') ?? '[]');
    return Array.isArray(l) ? l.flatMap((x) => (typeof x?.name === 'string' && x.name ? [x.name] : [])) : [];
  } catch { return []; }
};

export function MineView({ user, state }: { user: CloudUser | null | undefined; state: EntitlementState }) {
  const today = nowClock().day;
  const picks = useComing(today);
  const [jia] = useJia();
  const asks = CALENDAR_ONLY ? [] : readAsks(); // App 首版没有小六壬、解梦
  const dreams = CALENDAR_ONLY ? [] : readDreams();
  const names = favNames();
  const score = askScore(asks);
  const done = comingDates(`${today.slice(0, 7)}-01`).filter((x) => x.date < today && !x.sang && answerOf(x) !== 'moved').map((x) => x.name);
  const recap = monthRecap(today, { done, asks, dreams });
  return (
    <div className="remind-page mine-page">
      <h1>我的</h1>
      <button type="button" className="mine-acct" onClick={(e) => { e.currentTarget.focus(); openAccount(); }}>
        <span><b>{user ? tidyUser(displayName(user)) : '登录'}</b><small>{tidy(user ? { checking: '正在确认会员', free: '免费版', member: '会员', error: '会员状态没取到，点开重试' }[state] : '不登录也能用。开过会员的，登录后就能用。')}</small></span><span aria-hidden="true">›</span>
      </button>

      <PickChanges />
      <section className="remind-card">
        <h2>定好的日子</h2>
        {picks.length ? (
          <ul className="home-rows">{picks.map((x) => (
            <li key={x.key}>
              <a href={x.hash}><b>{tidyUser(x.name)}</b><small>{tidy(`${rowDate(x.date)}，${leftDays(x.date, today)}`)}</small></a>
              <button type="button" aria-label={`去掉${x.name}${md(x.date)}`} onClick={x.drop}>去掉</button>
            </li>
          ))}</ul>
        ) : <p className="remind-note">{tidy('还没有。挑到合适的一天，点「就定这天」，这里替你倒数。')}<a href="#/pick">{go('去选日子')}</a></p>}
        {recap && <p className="mine-recap">{tidyUser(`这个月：${recap}`)}</p>}
      </section>

      <FamilyDays />
      <YearCard today={today} state={state} />

      {(asks.length > 0 || dreams.length > 0 || names.length > 0) && (
        <section className="remind-card">
          <h2>问过的、记下的</h2>
          <ul className="mine-list">
            {asks.length > 0 && <Line href="#/tuisuan/xiaoliuren" name="问过的事" say={`${asks.length} 件${score.marked ? `，标过 ${score.marked} 次，准 ${score.hit} 次` : ''}。最近：${asks[0].q}`} />}
            {dreams.length > 0 && <Line href="#/tuisuan/jiemeng" name="我的梦" say={`${dreams.length} 个。最近：${dreams[0].q}`} />}
            {names.length > 0 && <Line href="#/tuisuan/qiming" name="收藏的名字" say={names.slice(0, 5).join('、')} />}
          </ul>
        </section>
      )}

      <section className="remind-card">
        <ul className="mine-list">
          <Line href="#/today?jia=1" name="我家" say={jiaReady(jia, false) ? '家里人的生日、房子朝向' : '填上生日、房子，日子按你家重看一遍'} />
          <Line href="#/tixing" name={hasNativeBridge() ? '提醒与小组件' : '日历提醒'} say={hasNativeBridge() ? '到日子说一声，桌面上看得到倒数' : '放进手机日历，到日子说一声'} />
        </ul>
        <KeepLine />
      </section>
    </div>
  );
}

/** 我们家的一年：最近一两个月全给看，后面的只列名字；全年的日子、钟点、冲谁和打印是会员的（D-0040 第六节）。 */
function YearCard({ today, state }: { today: string; state: EntitlementState }) {
  useFamily();
  useComing(today);
  const [jia] = useJia();
  const [t, setT] = useState<Awaited<ReturnType<typeof yearHours>> | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => { let live = true; void yearHours(today).then((x) => { if (live) setT(x); }, () => { if (live) setT({ hours: {}, picks: {} }); }); return () => { live = false; }; }, [today]);
  const months = homeYear(today, jia, t?.hours, t?.picks);
  const member = state === 'member';
  const ts = taisuiSay(today, jia);
  // 免费看最近一个月；这个月剩下的不到三个，连下个月一起给
  const free = (months[0]?.rows.length ?? 0) < 3 ? 2 : 1;
  const open = member && all;
  return (
    <section className="remind-card mine-year">
      <h2>我们家的一年</h2>
      <p className="remind-note">{tidy(`从今天到${monthName(yearEnd(today).slice(0, 7), today)}，家里的日子、过节、定好的事排在一张上：哪天过、几点好、冲到家里谁。`)}</p>
      {ts.length > 0 && <p className="mine-ts">{tidyUser(ts.join('；'))}<small>{tidy('。老说法，做事稳当些就好。')}</small></p>}
      <div className="mine-months">{(open ? months : months.slice(0, free)).map((m) => <Month key={m.ym} m={m} today={today} />)}</div>
      {!open && months.length > free && (
        <dl className="mine-rest">{months.slice(free).map((m) => <Fragment key={m.ym}><dt>{tidy(monthName(m.ym, today))}</dt><dd>{tidyUser(m.rows.map((r) => r.title).join('、'))}</dd></Fragment>)}</dl>
      )}
      {!t && <p className="remind-note" role="status">{tidy('正在取每天的好时辰…')}</p>}
      <div className="home-acts no-print">
        {open ? <button type="button" className="is-main" disabled={!t} onClick={() => window.print()}>打印或存成 PDF</button>
          : member ? <button type="button" className="is-main" onClick={() => setAll(true)}>展开全年</button>
            : <button type="button" className="is-main" disabled={state === 'checking'} onClick={() => openAccount('join')}>{joinLabel()}，看全年、能打印</button>}
      </div>
    </section>
  );
}

function Month({ m, today }: { m: YearMonth; today: string }) {
  return (
    <section>
      <h3>{tidy(monthName(m.ym, today))}</h3>
      <ul>{m.rows.map((r, i) => (
        <li key={r.date + r.title + i} className={r.sang ? 'is-sang' : r.kind === 'fest' ? 'is-fest' : undefined}>
          <a href={`#/today?d=${r.date}`}>{tidy(rowDate(r.date))}</a>
          <span><b>{tidyUser(r.title)}</b>{r.lunar && <small>{tidy(`农历${r.lunar}`)}</small>}
            {[...r.says, r.hour].filter(Boolean).map((s) => <small key={s}>{tidyUser(s!)}</small>)}</span>
        </li>
      ))}</ul>
    </section>
  );
}
