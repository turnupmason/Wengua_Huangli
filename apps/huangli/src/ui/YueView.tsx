/** 「每月一条」点开的那个月（#/yue?m=2027-02&sx=丑&from=cal）：哪天冲你、想办事挑哪天、这个月的节和自己的事。手机里什么都没存也看得到；按需加载。 */
import { useState, type ReactNode } from 'react';
import { nowClock, ZODIAC } from '../domain/almanacShared';
import { mdOf, weekOf } from '../domain/familyDays';
import { calSx, gzFor, meBirth, useJia } from '../services/jia';
import { dayHours } from '../services/homePlan';
import { haoOf, keepHao, yueJia, yueOf } from '../services/yue';
import { comingDates } from '../services/picked';
import { useRemote } from './common';
import { MonthlyCal } from './MonthlyCal';
import { CalBirth } from './NextThing';
import { KeepNote } from './KeepLine';
import { HUSH } from '../domain/secret';
import { endR, tidy, tidyUser } from './tidy';
import './next.css';

const step = (ym: string, n: number) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7);
export function YueView() {
  const today = nowClock().day, now = today.slice(0, 7);
  const [jia] = useJia(), [cal] = useState(() => (/[?&]sx=/.test(location.hash) ? calSx() : undefined));
  const [ym, setYm] = useState(() => { const m = /[?&]m=(\d{4}-(?:0[1-9]|1[0-2]))/.exec(location.hash)?.[1] ?? now; return m < now ? now : m > step(now, 12) ? step(now, 12) : m; });
  const me = meBirth(jia), [z, setZ] = useState(() => cal?.z ?? gzFor(jia, me)?.[1] ?? '' /* 只填了孩子、长辈，或两位里不知是哪位的：先问属什么，不拿别人的属相说「冲你」（盲审七） */);
  const who = cal?.who ?? '你', an = ZODIAC.find((x) => x.zhi === z)?.animal;
  const [[hao, ji]] = useState(() => (cal ? [haoOf(location.hash, ym), haoOf(location.hash, ym, 'ji')] : [[], []])), mine = hao[0]?.startsWith(ym) ? hao : [];
  const r = useRemote(`yue:${ym}:${z}:${today}:${mine}:${me}`, () => (z ? yueOf(z, [ym], who, today).then(([m]) => { const j = yueJia(z, who); return keepHao(m, mine, today, meBirth(j) ? j : false, who); }).then(async (m) => ({ ...m, hours: await dayHours(m.good ?? []).catch(() => ({} as Record<string, string | undefined>)) })) : Promise.resolve(undefined)));
  const m = r.data, link = (d: string) => `#/today?d=${d}${z ? `&sx=${encodeURIComponent(z)}${who === '你' ? '' : `&ren=${encodeURIComponent(who)}`}&from=cal` : ''}`;
  const day = (d: string) => endR(`${mdOf(d)}（${weekOf(d)}）`), row = (d: string, name: ReactNode, small?: ReactNode) => <li key={d + String(name)}><a className="home-open" href={link(d)}><span>{name}</span><small>{small}<span className="go" aria-hidden="true"> ›</span></small></a></li>;
  // 标题写着「1日你记下的事」，这里却没有：网址里只有几号，不带是什么事，照列出来、说清为什么（r24k-5）
  const lost = ji.filter((d) => d.startsWith(ym) && d >= today && !m?.own.some((x) => x.date === d)), wiped = !me && !comingDates('').length;
  return (
    <div className="home-days">
      <h1>{`${ym.slice(0, 4)}年${Number(ym.slice(5))}月`}</h1>
      {!z ? <section className="home-days is-card">
        <h2>你属什么</h2>
        <label className="home-form"><select aria-label="你的属相" value="" onChange={(e) => setZ(e.target.value)}><option value="">请选择</option>{ZODIAC.map((x) => <option key={x.zhi} value={x.zhi}>{`属${x.animal}`}</option>)}</select></label>
      </section> : !m ? (r.error ? <p className="alm-state is-error" role="alert">{tidy('这个月没取到，可能是网络不好。')}<button type="button" onClick={r.retry}>重试</button></p> : <p role="status">正在排…</p>) : <>
        {m.spring && <p><a href={link(m.spring.date)}>{day(m.spring.date)}</a>{' '}{tidyUser(`立春，${m.spring.say ? `从这天起${m.spring.say}` : `按老黄历从这天起算新的一年，${who}今年不犯太岁`}。`)}</p>}
        <section className="home-days is-card">
          <h2>{tidyUser(`冲${who}的日子（属${an}）`)}</h2>
          {m.chong.length ? <><p>{tidy('搬家、动工、结婚别排这几天。')}</p><ul className="home-rows">{m.chong.map((d) => row(d, day(d)))}</ul></> : <p>{tidy('这个月剩下的日子，没有冲的。')}</p>}
        </section>
        <section className="home-days is-card">
          <h2>想办事，挑这几天</h2>
          {m.was && <p>{tidy(m.was)}</p>}
          {m.good?.length ? <ul className="home-rows">{m.good.map((d) => row(d, day(d), tidy(m.hours[d] ? `${m.hours[d]!.replace(/ ?点$/, '')} 点好` : '点开看几点好')))}</ul>
            : m.good ? <p>{tidy('这个月没有特别突出的日子，要办哪件，按那件事去挑。')}</p> : <><p role="status">{tidy('没连上网，好日子没取到。')}</p><div className="home-acts"><button type="button" onClick={r.retry}>再试一次</button></div></>}
          <p><a href={`#/pick?m=${ym}`}>按要办的事挑<span className="go" aria-hidden="true"> ›</span></a></p>
        </section>
        {m.fests.length + m.own.length + lost.length > 0 && <section className="home-days is-card">
          <h2>这个月还有</h2>
          {lost.length > 0 && <p>{tidy(`${lost.map((d) => `${Number(d.slice(8))}日`).join('、')}那件，${wiped ? '这个网页里记的清掉了' : '这里已经没有了：改了日子、取消了的不用管'}。日历带来的只有日子，不带是什么事。`)}</p>}
          <ul className="home-rows">{[...m.own, ...m.fests, ...lost.map((date) => ({ date, name: HUSH }))].sort((a, b) => a.date.localeCompare(b.date)).map((x) => row(x.date, tidyUser(x.name), day(x.date)))}</ul>
        </section>}
      </>}
      <div className="home-acts">{ym > now && <button type="button" onClick={() => setYm(step(ym, -1))}>上个月</button>}{ym < step(now, 12) && <button type="button" onClick={() => setYm(step(ym, 1))}>下个月</button>}</div>
      {z && <p><MonthlyCal z={z} who={who} label={r.data?.off ? '照生日重放 12 个月' : cal ? '接着放，往后 12 个月' : undefined} says={r.data?.off ? '日历里那条还是旧的。放好要是有两条，删掉旧的。' : undefined} /></p>}
      {!me && z && <><p>{tidy(`按属${an}看的，填了生日更准。`)}</p><CalBirth /></>}
      {cal && <KeepNote />}
    </div>
  );
}
