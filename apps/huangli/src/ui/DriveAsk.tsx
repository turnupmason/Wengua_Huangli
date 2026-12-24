/** 常出门的人（N12-3、N12-6）：两趟以上问一次「常跑车？」；答是的选每周几出车；定好的那趟填几点走，说那个钟点怎样。 */
import { useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { clockOf, ringAt } from '../domain/drive';
import { eveningAt } from '../domain/remind';
import { askDrive, goAt, putDrive, useDrive } from '../services/drive';
import { putAsk, readAsk } from '../services/homeLine';
import { tripHour } from '../services/homePlan';
import { useJia } from '../services/jia';
import { saidOf } from '../services/pickArgs';
import { hasNativeBridge } from '../services/platform';
import { useRemind } from '../services/remind';
import { useRemote } from './common';
import { tidy } from './tidy';
import './next.css';
import './remind.css';

const NO_SAVE = '没能存下来，请检查浏览器是否开了无痕模式。';
/** date 给了：这一天定了出远门，能填几点走。 */
export function DriveAsk({ date }: { date?: string }) {
  const x = useDrive();
  const [jia] = useJia();
  const [quit, setQuit] = useState(false);
  const [ask] = useState(askDrive); // 答完那句话留在原处
  const [err, setErr] = useState(''), [no, setNo] = useState(false), [yes, setYes] = useState(false);
  const put = (p: Parameters<typeof putDrive>[0]) => setErr(putDrive(p) ? '' : NO_SAVE);
  const r = useRemind();
  const at = date && date >= nowClock().day ? goAt(date, x) ?? '' : '';
  // 晚上听「明天怎么样」的，没填几点走的出车日前一晚就说了
  const day = r.daily && !eveningAt(r.daily) ? r.daily : undefined, rings = hasNativeBridge() && (r.picked || !!r.daily);
  const say = useRemote<string>(at ? `go:${date}|${at}|${JSON.stringify(jia)}` : null, () => tripHour(date!, at)).data;
  return (
    <>
      {ask && x.on === undefined && <div className="next-ask" role="group" aria-label="常跑车吗">
        <p>{tidy('常跑车、常带团吗？答「是」，再加一天就记成「出车」，过了自己算办完，不用一趟趟登记。')}</p>
        <div className="home-acts"><button type="button" onClick={() => put({ on: true })}>是</button><button type="button" className="is-quiet" onClick={() => put({ on: false })}>不是</button></div>
      </div>}
      {/* 点错了「不跑车了」、搜「出车」进来的，都有地方加回来（N12f-4、N12f-8） */}
      {!x.on && !(ask && x.on === undefined) && (x.on === false || /车|货|长途|带团/.test(saidOf('chuxing'))) && <p><button type="button" className="next-link" onClick={() => put({ on: true })}>常跑车的，选每周哪几天出车<span className="go" aria-hidden="true"> ›</span></button></p>}
      {x.on && <div className="next-prep">
        <h3>每周哪几天出车</h3>
        <div className="remind-chips is-week" role="group" aria-label="每周哪几天出车">{[...'一二三四五六日'].map((w, i) => {
          const k = String(i + 1), has = !!x.wd?.includes(k);
          return <button key={w} type="button" aria-label={`周${w}`} aria-pressed={has} onClick={() => put({ wd: [...'1234567'].filter((v) => (v === k ? !has : x.wd?.includes(v))).join('') })}>{w}</button>;
        })}</div>
      </div>}
      {x.on && <div className="home-form">
        <label><span>平常几点出家门（选填）</span><input type="time" value={x.t ?? ''} onChange={(e) => put({ t: e.target.value || undefined })} /></label>
        <p><small>{tidy(!x.wd ? '不固定的不用选，哪天出车哪天加。' : rings ? `这几天${!x.t && r.daily && !day ? '前一晚' : '早上'} ${clockOf(x.t ? ringAt(x.t, day) : r.daily ?? '08:00')}说一声：出远门行不行，避开几点。` : '这几天早上先说今天出远门行不行，再说避开几点。')}</small> {!quit && <button type="button" className="is-quiet" onClick={() => setQuit(true)}>不跑车了</button>}</p>
        {quit && <div className="next-ask" role="group" aria-label="不跑车了"><p>{tidy('以后不再按出车提醒，每周那几天也清掉，对吗？')}</p><div className="home-acts"><button type="button" onClick={() => { put({ on: false, wd: '' }); setQuit(false); }}>对，不跑了</button><button type="button" className="is-quiet" onClick={() => setQuit(false)}>还跑</button></div></div>}
      </div>}
      {/* 定了出远门、每天那句开着的，问一回要不要顺带说好不好走（N18-T：头一趟定好就问）；答过不再问 */}
      {date && date >= nowClock().day && !x.on && x.far === undefined && hasNativeBridge() && !!r.daily && !(ask && x.on === undefined) && readAsk().far !== 'x' && !no && <div className="next-ask" role="group" aria-label="每天带上好不好走">
        <p>{tidy('每天那句话里，顺带说这天出远门好不好走，要不要？')}</p>
        <div className="home-acts"><button type="button" onClick={() => { put({ far: true }); setYes(true); }}>要</button><button type="button" className="is-quiet" onClick={() => { putAsk('far', 'x'); setNo(true); }}>不用</button></div>
      </div>}
      {yes && x.far && !err && <p role="status">{tidy(`好，${eveningAt(r.daily || '08:00') ? '每晚' : '每早'}那句会顺带说。`)}</p>}
      {date && date >= nowClock().day && <div className="home-form">
        <label><span>{x.on ? '这天几点出家门（选填）' : '我几点出家门（选填）' /* 出家门还是起飞说清楚（r08-N5） */}</span><input type="time" value={at} onChange={(e) => { const { [date]: _, ...rest } = x.go ?? {}; put({ go: { ...rest, ...(e.target.value ? { [date]: e.target.value } : {}) } }); }} /></label>
        {at && say && <p role="status">{tidy(`${say}。`)}</p>}
      </div>}
      {err && <p role="alert">{tidy(err)}</p>}
    </>
  );
}
