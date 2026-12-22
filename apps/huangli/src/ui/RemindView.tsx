/**
 * 提醒与小组件（D-0038 第四节，第十轮 p36-6、p20-3）。App 里：四种提醒各自开关、小组件怎么放；网页版：订一份日历，或把定好的日子、家人生日加进手机日历。
 * 全部默认关；打开第一个开关时才向系统要通知权限。
 */
import { useEffect, useRef, useState } from 'react';
import { nowClock, ymd } from '../domain/almanacShared';
import type { DigestDay } from '../domain/digest';
import { currentLang } from '../domain/fanti';
import type { IcsDay } from '../domain/ics';
import type { LunarDay, RemindSet } from '../domain/remind';
import { apiBase, tzName } from '../services/api';
import { useJia } from '../services/jia';
import { hasNativeBridge } from '../services/platform';
import { usePicked } from '../services/picked';
import { digest } from '../services/digest';
import { familyBirths, permission, pickedList, planned, saveRemind, useRemind } from '../services/remind';
import { CalendarButton } from './AddToCalendar';
import { dateLabel } from '../domain/calendarShare';
import { copyWords } from './dianji/toolShare';
import { tidy } from './tidy';
import './remind.css';

const short = (d: string) => dateLabel(d).replace(/^\d{4}年/, '');

export function RemindView() {
  const today = nowClock().day;
  usePicked();
  const picks = pickedList(today);
  const [jia] = useJia();
  const births = familyBirths(jia);
  const [bdays, setBdays] = useState<LunarDay[]>([]);
  const [shen, setShen] = useState<string[]>([]);
  const key = births.map((b) => b.join('')).join();
  useEffect(() => {
    let live = true;
    import('../domain/lunarNext').then((m) => { if (live) { setBdays(m.lunarBirthdays(births, today)); setShen(m.SHEN.map(([n]) => n)); } }, () => {});
    return () => { live = false; };
  }, [key, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const bdayLine = bdays.map((b) => `${b.name}：${short(b.date)}，农历${b.lunar}`);
  const pickLine = picks.map((p) => `${p.name}：${short(p.date)}`);
  return (
    <div className="remind-page">
      <h1>{hasNativeBridge() ? '提醒与小组件' : '提醒'}</h1>
      {hasNativeBridge()
        ? <AppRemind pickLine={pickLine} bdayLine={bdayLine} shen={shen} />
        : <WebRemind picks={picks.map((p) => ({ title: p.name, date: p.date }))} pickLine={pickLine} bdays={bdays.map((b) => ({ title: `${b.name}农历生日`, date: b.date, note: `农历${b.lunar}` }))} bdayLine={bdayLine} />}
    </div>
  );
}

const Lines = ({ xs, empty }: { xs: string[]; empty: React.ReactNode }) => xs.length ? <ul className="remind-lines">{xs.map((x) => <li key={x}>{tidy(x)}</li>)}</ul> : <p className="remind-note">{empty}</p>;
const NO_PICK = <>{tidy('还没有定下的日子。')}<a href="#/pick">去选日子 ›</a></>;
const NO_BIRTH = <>{tidy('还没填家里人的生日。')}<a href="#/today?jia=1">去填 ›</a></>;

function Row({ on, set, title, children }: { on: boolean; set: (v: boolean) => void; title: string; children: React.ReactNode }) {
  return (
    <section className="remind-card">
      <label className="remind-switch"><span>{tidy(title)}</span><input type="checkbox" role="switch" checked={on} onChange={(e) => set(e.target.checked)} /></label>
      {children}
    </section>
  );
}

function AppRemind({ pickLine, bdayLine, shen }: { pickLine: string[]; bdayLine: string[]; shen: string[] }) {
  const r = useRemind();
  const [perm, setPerm] = useState<'granted' | 'denied' | 'prompt'>('prompt');
  const [days, setDays] = useState<DigestDay[]>([]);
  const [next, setNext] = useState('');
  useEffect(() => {
    const see = () => { if (!document.hidden) void permission().then(setPerm, () => {}); };
    see();
    document.addEventListener('visibilitychange', see); // 去系统设置里打开回来，提示自己消失
    void digest().then(setDays, () => {});
    return () => document.removeEventListener('visibilitychange', see);
  }, []);
  // 给看一眼真会收到的那条，不另写示例
  useEffect(() => { void planned({ daily: r.daily ?? '08:00' }, days).then((xs) => setNext(xs[0] ? `${xs[0].title}。${xs[0].body}` : '')); }, [days, r.daily]);
  const change = async (p: Partial<RemindSet>, on: boolean) => {
    saveRemind(Object.fromEntries(Object.entries({ ...r, ...p }).filter(([, v]) => v && (!Array.isArray(v) || v.length))));
    if (on) { setPerm(await permission(true)); saveRemind(JSON.parse(localStorage.getItem('huangli.remind.v1') ?? '{}')); /* 刚允许通知，再排一次 */ }
  };
  const any = Object.keys(r).length > 0;
  return (
    <>
      <p className="remind-note">{tidy('要哪样开哪样，随时能关。一个早上最多一条。')}</p>
      {any && perm === 'denied' && <p className="remind-warn" role="alert">{tidy('手机没允许通知，现在一条都发不出来。到手机「设置」里找到「问卦•黄历」，打开「通知」就好。')}</p>}
      <Row on={!!r.daily} set={(v) => void change({ daily: v ? '08:00' : undefined }, v)} title="每天早上说一句">
        {r.daily && <label className="remind-time">{tidy('几点提醒')}<input type="time" value={r.daily} onChange={(e) => e.target.value && void change({ daily: e.target.value }, false)} /></label>}
        <p className="remind-note">{tidy('今天宜什么、几点好；不好的日子说能照常做什么、最近哪天好。')}</p>
        {next && <blockquote className="remind-peek"><small>下一条会是这样</small>{tidy(next)}</blockquote>}
      </Row>
      <Row on={!!r.picked} set={(v) => void change({ picked: v }, v)} title="定好的日子">
        <p className="remind-note">{tidy('提前 7 天、前一晚 8 点、当天早上各说一次。')}</p>
        <Lines xs={pickLine} empty={NO_PICK} />
      </Row>
      <Row on={!!r.moon} set={(v) => void change({ moon: v }, v)} title="初一、十五">
        <p className="remind-note">{tidy('前一晚 8 点说一声，要拜神、上香、吃斋的好准备。')}</p>
      </Row>
      <Row on={!!r.birth} set={(v) => void change({ birth: v }, v)} title="家里人的农历生日">
        <p className="remind-note">{tidy('提前 3 天和当天早上各说一次。')}</p>
        <Lines xs={bdayLine} empty={NO_BIRTH} />
      </Row>
      {shen.length > 0 && (
        <section className="remind-card">
          <h2>我拜的神</h2>
          <p className="remind-note">{tidy('点选常拜的，神诞前一晚 8 点提醒。')}</p>
          <div className="remind-chips" role="group" aria-label="我拜的神">
            {shen.map((n) => { const on = !!r.gods?.includes(n); return <button key={n} type="button" aria-pressed={on} onClick={() => void change({ gods: on ? r.gods!.filter((x) => x !== n) : [...(r.gods ?? []), n] }, !on)}>{n}</button>; })}
          </div>
        </section>
      )}
      <section className="remind-card">
        <h2>放到桌面和锁屏</h2>
        <p className="remind-note">{tidy('不用打开 App 就看得到今天怎么样；定了日子的，倒数还有几天。')}</p>
        <ol className="remind-steps">
          <li>{tidy('桌面：长按空白处，点左上角「编辑」，再点「添加小组件」，搜「黄历」。')}</li>
          <li>{tidy('锁屏：长按锁屏，点「自定」，选「锁定屏幕」，点时间下面那一栏，找「黄历」。')}</li>
        </ol>
      </section>
    </>
  );
}

const FEEDS: [string, string, string][] = [['moon', '初一、十五', '前一晚提醒'], ['jie', '节气和节日', ''], ['day', '每天一句', '宜什么、几点好']];
function WebRemind({ picks, pickLine, bdays, bdayLine }: { picks: IcsDay[]; pickLine: string[]; bdays: IcsDay[]; bdayLine: string[] }) {
  const [ks, setKs] = useState(['moon', 'jie']);
  const [msg, setMsg] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const base = new URL(`${apiBase()}/api/almanac/cal.ics`, location.href);
  base.searchParams.set('k', FEEDS.map(([k]) => k).filter((k) => ks.includes(k)).join(','));
  const tzn = ks.includes('day') ? tzName(ymd(new Date())) : null;
  if (tzn) base.searchParams.set('tzn', tzn);
  if (currentLang() === 'fan') base.searchParams.set('lang', 'zh-Hant');
  const url = decodeURIComponent(base.href);
  const webcal = base.href.replace(/^https?:/, 'webcal:');
  const copy = async () => { const s = await copyWords(url); setMsg(/^已复制/.test(s) ? '地址复制好了，贴到日历的「添加订阅」里。' : '没能复制，请长按上面的地址自己复制。'); box.current?.select(); };
  return (
    <>
      <section className="remind-card">
        <h2>订到手机日历里</h2>
        <p className="remind-note">{tidy('订一次就行，以后自己更新，不想要了在日历里删掉。')}</p>
        <div className="remind-feeds" role="group" aria-label="要订哪几样">
          {FEEDS.map(([k, t, s]) => <label key={k}><input type="checkbox" checked={ks.includes(k)} onChange={(e) => setKs(e.target.checked ? [...ks, k] : ks.filter((x) => x !== k))} /><span>{t}{s && <small>{s}</small>}</span></label>)}
        </div>
        {ks.length ? (
          <>
            <div className="remind-acts">
              <a className="is-main" href={webcal}>{tidy('苹果手机、电脑：订阅')}</a>
              <a href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noreferrer">{tidy('用 Google 日历：订阅')}</a>
            </div>
            <details className="remind-other">
              <summary>别的日历：复制地址</summary>
              <input ref={box} readOnly aria-label="订阅地址" value={url} />
              <button type="button" onClick={() => void copy()}>复制</button>
              <p role="status">{tidy(msg)}</p>
            </details>
            <p className="remind-note">{tidy('苹果手机订阅时会问「移除提醒」，要到时响一下的，把它关掉。')}</p>
          </>
        ) : <p className="remind-note">{tidy('先勾一样。')}</p>}
      </section>
      <section className="remind-card">
        <h2>定好的日子</h2>
        <Lines xs={pickLine} empty={NO_PICK} />
        {picks.length > 0 && <CalendarButton name="定好的日子" days={() => picks} />}
      </section>
      <section className="remind-card">
        <h2>家里人的农历生日</h2>
        <Lines xs={bdayLine} empty={NO_BIRTH} />
        {bdays.length > 0 && <CalendarButton name="农历生日" days={() => bdays} />}
        {bdays.length > 0 && <p className="remind-note">{tidy('农历生日每年公历日子不同，这里存的是往后一年里的那天。')}</p>}
      </section>
    </>
  );
}
