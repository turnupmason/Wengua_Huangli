/** 常出门的人（N12-3、N12-6）：两趟以上问一次「常跑车？」；答是的选每周几出车；定好的那趟填几点走，说那个钟点怎样。 */
import { useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { cutAfter } from '../domain/cutAfter';
import { clockOf, ringAt } from '../domain/drive';
import { mdOf, weekOf } from '../domain/familyDays';
import { farZone, placeName } from '../domain/placeClock';
import { eveningAt } from '../domain/hourLabels';
import { askDrive, driveDays, goAt, putDrive, useDrive } from '../services/drive';
import { putAsk, readAsk } from '../services/homeLine';
import { comingDates } from '../services/picked';
import { tripHour, tripLines } from '../services/homePlan';
import { useJia } from '../services/jia';
import { saidOf } from '../services/pickArgs';
import { hasNativeBridge, NO_SAVE } from '../services/platform';
import { turnOn, useRemind } from '../services/remind';
import { NoNotify } from './NoNotify';
import { useRemote } from './common';
import { DateBox } from './DateBox';
import { tidy } from './tidy';
import './next.css';
import './remind.css';

/** 那天几点出家门。定了出远门的紧跟在「钟点挑…」下面（r03g-5：原来压在两张清单底下）。 */
export function GoClock({ date }: { date: string }) {
  const x = useDrive(), [jia] = useJia(), [err, setErr] = useState('');
  const at = goAt(date, x) ?? '', say = useRemote<string>(at ? `go:${date}|${at}|${JSON.stringify(jia)}` : null, () => tripHour(date, at)).data;
  const z = farZone('chuxing', date); // 按国内时间的，填的是国内几点（v18m-2）
  return (
    <div className="home-form">
      <label><span>{z ? `${placeName(z)}几点出门（填${placeName(z)}的钟点，选填）` : comingDates('').some((t) => t.event === 'chuxing' && t.date === date && /返程|回程/.test(t.name)) ? '我几点往回走（选填）' /* 返程是从外地走（r25h-7） */ : x.on ? '这天几点出家门（选填）' : '我几点出家门（选填）' /* 出家门还是起飞说清楚（r08-N5） */}</span><DateBox type="time" value={at} onChange={(e) => { const { [date]: _, ...rest } = x.go ?? {}; setErr(putDrive({ go: { ...rest, ...(e.target.value ? { [date]: e.target.value } : {}) } }) ? '' : NO_SAVE); }} /></label>
      {(err || (at && say)) && <p role={err ? 'alert' : 'status'}>{tidy(err || `${say}。`)}</p>}
    </div>
  );
}
/** 只在逗号后面折行，「15–19 点歇」不拆成两半。 */
export const Phrases = ({ s }: { s: string }) => <>{cutAfter(s, '，；').reduce<string[]>((out, x) => { const p = out[out.length - 1] ?? ''; if (p.lastIndexOf('（') > p.lastIndexOf('）')) out[out.length - 1] += x; /* 括号里的逗号不断：「（9–11 点，上午）」 */ else out.push(x); return out; }, []).map((x) => <span key={x} className="nobr">{tidy(x)}</span>)}</>;
/** 首页点开「今天出车」：再往后八趟，一趟一行，好不好走、几点歇（N12 要什么）。date 那一趟上面已经说了。 */
export function Trips({ today, date }: { today: string; date: string }) {
  const x = useDrive();
  const xs = useRemote<{ date: string; say: string }[]>(`trips:${today}|${date}|${JSON.stringify(x)}`, () => tripLines(today, driveDays(today, 35).filter((d) => d > date).slice(0, 8))).data ?? [];
  const at = goAt(xs[0]?.date ?? today, x), same = !!at && xs.every((v) => goAt(v.date, x) === at); // 都是一个钟点走的，只在上头写一回
  return !xs.length ? null : <div className="next-steps is-trips">
    <h3>{tidy(`往后 ${xs.length} 趟${same ? `，都是 ${clockOf(at)}走` : ''}`)}</h3>
    <ul>{xs.map((v) => <li key={v.date}><a href={`#/pick?e=chuxing&m=${v.date.slice(0, 7)}&d=${v.date}`}><b>{`${mdOf(v.date)}（${weekOf(v.date)}）`}</b><span className="go" aria-hidden="true"> ›</span></a><span><Phrases s={(same ? v.say.replace(/^[^，]*走，?/, '') : v.say) || '照常走'} /></span></li>)}</ul>
  </div>;
}
/** date 给了：这一天定了出远门，能填几点走；clocked：那一格上面已经有了；up：每周哪几天那一块顶上已经有了。onQuit：说了不跑车，外面那一行要收走的，这句话交给外面说。 */
export function DriveAsk({ date, clocked, up, onQuit }: { date?: string; clocked?: boolean; up?: boolean; onQuit?: (say: string) => void }) {
  const x = useDrive();
  const [quit, setQuit] = useState(false), [bye, setBye] = useState(''), [deny, setDeny] = useState(false);
  const [ask] = useState(askDrive); // 答完那句话留在原处
  const [err, setErr] = useState(''), [no, setNo] = useState(false), [yes, setYes] = useState(false);
  const put = (p: Parameters<typeof putDrive>[0]) => setErr(putDrive(p) ? '' : NO_SAVE);
  const r = useRemind();
  // 晚上听「明天怎么样」的，没填几点走的出车日前一晚就说了
  const day = r.daily && !eveningAt(r.daily) ? r.daily : undefined, rings = hasNativeBridge() && !deny /* 刚点了不允许的：开关存下了，可一条发不出来，不写「早上说一声」，照实说（2026-12-24 走查） */ && (r.picked || !!r.daily);
  return (
    <>
      {!up && bye && !x.on && <p role="status">{tidy(bye)}</p>}
      {!up && ask && x.on === undefined && <div className="next-ask" role="group" aria-label="常跑车吗">
        <p>{tidy('常跑车、常带团吗？答「是」，再加一天就记成「出车」，过了自己算办完，不用一趟趟登记。')}</p>
        <div className="home-acts"><button type="button" onClick={() => put({ on: true })}>是</button><button type="button" className="is-quiet" onClick={() => put({ on: false })}>不是</button></div>
      </div>}
      {/* 点错了「不跑车了」、搜「出车」进来的，都有地方加回来（N12f-4、N12f-8） */}
      {!up && !x.on && !(ask && x.on === undefined) && (x.on === false || /车|货|长途|带团/.test(saidOf('chuxing'))) && <p><button type="button" className="next-link" onClick={() => put({ on: true })}>常跑车的，选每周哪几天出车<span className="go" aria-hidden="true"> ›</span></button></p>}
      {!up && x.on && <div className="next-prep">
        <h3>每周哪几天出车</h3>
        <div className="remind-chips is-week" role="group" aria-label="每周哪几天出车">{[...'一二三四五六日'].map((w, i) => {
          const k = String(i + 1), has = !!x.wd?.includes(k);
          return <button key={w} type="button" aria-label={`周${w}`} aria-pressed={has} onClick={() => put({ wd: [...'1234567'].filter((v) => (v === k ? !has : x.wd?.includes(v))).join('') })}>{w}</button>;
        })}</div>
        {/* 选完周几就能开，不写「早上先说」却一声不响（N12g-1） */}
        {x.wd && !rings && hasNativeBridge() && (deny ? <p role="alert"><NoNotify /></p> : <div className="home-acts"><button type="button" className="is-main" onClick={() => void turnOn({ picked: true }).then((ok) => setDeny(!ok))}>每趟早上叫我</button></div>)}
      </div>}
      {!up && x.on && <div className="home-form">
        <label><span>平常几点出家门（选填）</span><DateBox type="time" value={x.t ?? ''} onChange={(e) => put({ t: e.target.value || undefined })} /></label>
        <p><small>{tidy(!x.wd ? '不固定的不用选，哪天出车哪天加。' : rings ? `这几天${!x.t && r.daily && !day ? '前一晚' : '早上'} ${clockOf(x.t ? ringAt(x.t, day) : r.daily ?? '08:00')}说一声：跑长途避开几点。` : '那几天打开「今日」，头一句就说跑长途避开几点。')}</small></p>
        {!quit && <button type="button" className="is-quiet" onClick={() => setQuit(true)}>不跑车了</button>}
        {quit && <div className="next-ask" role="group" aria-label="不跑车了"><p>{tidy('以后不再按出车提醒，每周那几天也清掉，对吗？')}</p><div className="home-acts"><button type="button" onClick={() => { const say = `好，不再提醒出车。${x.far ? '每天那句也不带跑长途了。' : ''}`; /* 不跑了，每天打头那句「跑长途避开几点」跟着停，不再问（N12g-5 复查） */ if (x.far) putAsk('far', 'x'); put({ on: false, wd: '', far: undefined }); setQuit(false); setBye(say); onQuit?.(say); }}>对，不跑了</button><button type="button" className="is-quiet" onClick={() => setQuit(false)}>还跑</button></div></div>}
      </div>}
      {/* 定了出远门、每天那句开着的，问一回要不要带上跑长途避开几点（N18-T：头一趟定好就问；r03g-1）；答过、自己关过的不再问 */}
      {date && date >= nowClock().day && !x.on && x.far === undefined && hasNativeBridge() && !!r.daily && !(ask && x.on === undefined) && readAsk().far !== 'x' && !no && <div className="next-ask" role="group" aria-label="每天带上避开几点">
        <p>{tidy('每天那句话里，顺带说跑长途避开几点，要不要？')}</p>
        <div className="home-acts"><button type="button" onClick={() => { put({ far: true }); setYes(true); }}>要</button><button type="button" className="is-quiet" onClick={() => { putAsk('far', 'x'); setNo(true); }}>不用</button></div>
      </div>}
      {yes && x.far && !err && <p role="status">{tidy(`好，${eveningAt(r.daily) ? '每晚' : `每早 ${clockOf(r.daily || '08:00')}`}那句，打头就说避开几点。`)}</p>}
      {date && date >= nowClock().day && !clocked && <GoClock date={date} />}
      {err && <p role="alert">{tidy(err)}</p>}
    </>
  );
}
