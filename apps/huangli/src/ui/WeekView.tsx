/** 「这一周」（#/zhou，D-0043 第四节）：常办的几件挑哪天，往后 7 天每天一行。7 天以内免费，按需加载。 */
import { useEffect, useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { holidayLine, publishedHoliday } from '../domain/holidayTables';
import { holidayDefault } from '../services/holidayRegion';
import { mdOf, weekOf } from '../domain/familyDays';
import { useJia } from '../services/jia';
import { permission, turnOn, useRemind } from '../services/remind';
import { NoNotify } from './NoNotify';
import { hasNativeBridge } from '../services/platform';
import { weekFrom, weekOfDays, type Week, type WeekThing } from '../services/week';
import { noteSay } from '../services/goodDays';
import { useRemote } from './common';
import { Phrases } from './DriveAsk';
import { endR, tidy, tidyUser, withGo } from './tidy';
import './next.css';
import './shun.css';

/** 「7–11」不从中间折行。 */
const whole = (s: string) => s.replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2');
export function WeekView() {
  const today = nowClock().day;
  const [jia] = useJia();
  const r = useRemote<Week>(`week:${today}:${nowClock().h}:${JSON.stringify(jia)}`, () => weekOfDays(today, jia));
  const next = weekFrom(today) !== today, region = holidayDefault(), off = (d: string) => { const h = region && publishedHoliday(d, region); return h && region ? holidayLine(h, region) : ''; };
  const w = r.data;
  const things = !!w?.things.length && <section className="home-days is-card">
    <h2 className="shun-head">常办的事挑哪天{w.things.some((t) => t.days.length === 3) && <small>{tidy('每件最多列三天')}</small> /* 下面「每天」里第四天也写着宜，不说就像漏了 */}</h2>
    <ul className="home-rows">{w.things.map((t) => <Thing key={t.event} t={t} />)}</ul>
  </section>;
  return (
    <div className="home-days shun-page">
      <h1>{next ? '下周怎么安排' : '这一周怎么安排'}</h1>
      {!w ? (r.error ? <p className="alm-state is-error" role="alert">{tidy('这几天没取到，可能是网络不好。')}<button type="button" onClick={r.retry}>重试</button></p> : <p role="status">正在排…</p>) : <>
        {!w.sad && things}
        <section className="home-days is-card">
          <h2 className="shun-head">每天<small>{['钟点是平常办事用的', w.rows.some((d) => d.chong) && '写着冲谁的，平常事照常', w.rows.some((d) => d.say.startsWith('适合')) && '写「适合」的是生活小事，不是书上排的' /* 盲审六 x59m-7 */].filter((x): x is string => !!x).map((x, i, a) => <span key={x} style={{ display: 'inline-block' }}>{tidy(`${x}${i < a.length - 1 ? '；' : '。'}`)}</span>)}</small></h2>
          <ul className="home-rows">{w.rows.map((d) => (
            <li key={d.date}><span>
              <span className="shun-day"><a href={`#/today?d=${d.date}`}>{endR(`${mdOf(d.date)}（${weekOf(d.date)}）`)}</a>{off(d.date) && <small style={{ marginRight: 'auto' }}>{tidy(off(d.date))}</small> /* 排事情先看放不放假（盲审六 x31m-17） */}{d.hour && !d.own.some((x) => /七$|百日|忌日|周年/.test(x.name) && !/(在一起|结婚|领证|搬家|开业).*周年/.test(x.name)) /* 上香另有钟点，点进去看（盲审 s11） */ && <small>{tidy(whole(/^\d/.test(d.hour) ? `好钟点 ${d.hour}` /* 只有数字的看不出是什么（盲审三 t23f-14）；一律这一个叫法，不和「要办事就挑」轮着出（盲审五 w25f） */ : d.hour))}</small>}{!d.hour && d.say && !d.own.length && !/点/.test(d.say) && <small>{tidy('没有特别好的钟点')}</small> /* 只空着，不知是没有还是漏了（盲审三 t22m） */}</span>
              {d.own.map((x) => <span key={x.name}><b><a href={x.hash}>{tidyUser(x.name)}</a></b>{x.say && <>　<Phrases s={whole(x.say)} /></>}</span>)}
              {d.say && <span>{tidy(d.say)}</span>}
              {d.chong && <small>{tidyUser(d.chong)}</small>}
              {!d.say && !d.hour && !d.own.length && <span>{tidy('没有特别好的钟点，平常事照办。')}</span>}
            </span></li>
          ))}</ul>
        </section>
        {hasNativeBridge() && <WeekRemind />}
      </>}
    </div>
  );
}
/** 点了就开，不用到提醒页再点一下（N22-9）。 */
function WeekRemind() {
  const r = useRemind(), [no, setNo] = useState(false);
  // turnOn 是先存开关再问权限：点了不允许（或以后在系统里关了通知）的，开关是开的却一条发不出来——照实说，不写「好，每周日晚上…」（2026-12-24 走查）
  useEffect(() => { if (r.week) void permission().then((p) => setNo(p === 'denied'), () => {}); }, [r.week]);
  if (no) return <p role="alert"><NoNotify /></p>;
  if (r.week) return <p role="status">{tidy('好，每周日晚上 7 点说一声下周。')}<a href="#/tixing?to=week">改<span className="go" aria-hidden="true"> ›</span></a></p>;
  return <p><button type="button" className="dj-inline" onClick={() => void turnOn({ week: true }).then((ok) => setNo(!ok))}>{withGo('每周日晚上提醒我看下周')}</button></p>;
}
function Thing({ t }: { t: WeekThing }) {
  const [k, d, did] = t.state?.split(':') ?? [];
  return (
    <li><span className="shun-thing"><b>{t.name}</b>
      {k ? <span>{tidy(k === 'next' ? `已经定了${mdOf(d)}（${weekOf(d)}）` : k === 'was' ? `上回定的是${mdOf(d)}（${weekOf(d)}）` : `${mdOf(d)}${did}`)}</span>
        : t.days.length ? <span className="shun-picks">{t.days.slice(0, 3).map((x) => <span key={x.date}><a href={t.own ? `#/today?d=${x.date}` : `#/pick?e=${t.event}&m=${x.date.slice(0, 7)}&d=${x.date}`}>{endR(`${mdOf(x.date)}（${weekOf(x.date)}）`)}</a>{x.note && <small>{tidy(whole(noteSay(x.note)))}</small>}</span>)}{t.slow && <span className="shun-slow">{tidy(t.slow)}</span>}</span>
          : t.event === 'yanke' ? <span>{tidy(t.slow === '这几天不急着约' ? `${t.slow}。` : `哪天都行，${t.slow || '大家有空就好'}。`)}</span> /* 吃顿饭不用等日子（r02-F） */
          : <span>{tidyUser(t.heal ? `${t.heal}后先养着，这几天没排；哪天能洗头问医院。` /* 不说「没有合适的」：选日子那天写着上吉（盲审五 w10f-6） */ : t.nian ? '除夕到初三先不排，' /* 盲审三 t19m-M3 */ : t.hit ? `${mdOf(t.hit)}（${weekOf(t.hit)}）书上合适，只是冲你，不介意就去，` /* 和今日页对得上（盲审六 x50m-1） */ : t.busy ? `${mdOf(t.busy.date)}（${weekOf(t.busy.date)}）合适，只是${t.busy.why}，` : '这几天没有特别合适的，')}<a href={`#/pick?e=${t.event}`}>往后看看<span className="go" aria-hidden="true"> ›</span></a></span>}
    </span></li>
  );
}
