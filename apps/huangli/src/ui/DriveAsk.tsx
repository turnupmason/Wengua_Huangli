/** 常出门的人（N12-3、N12-6）：两趟以上问一次「常跑车？」；答是的选每周几出车；定好的那趟填几点走，说那个钟点怎样。 */
import { useState } from 'react';
import { nowClock } from '../domain/almanacShared';
import { askDrive, putDrive, useDrive } from '../services/drive';
import { tripHour } from '../services/homePlan';
import { useJia } from '../services/jia';
import { useRemote } from './common';
import { tidy } from './tidy';
import './next.css';
import './remind.css';

const NO_SAVE = '没能存下来，请检查浏览器是否开了无痕模式。';
/** date 给了：这一天定了出远门，能填几点走。 */
export function DriveAsk({ date }: { date?: string }) {
  const x = useDrive();
  const [jia] = useJia();
  const [ask] = useState(askDrive); // 答完那句话留在原处
  const [err, setErr] = useState('');
  const put = (p: Parameters<typeof putDrive>[0]) => setErr(putDrive(p) ? '' : NO_SAVE);
  const at = date && date >= nowClock().day ? x.go?.[date] ?? '' : '';
  const say = useRemote<string>(at ? `go:${date}|${at}|${JSON.stringify(jia)}` : null, () => tripHour(date!, at)).data;
  return (
    <>
      {ask && x.on === undefined && <div className="next-ask" role="group" aria-label="常跑车吗">
        <p>{tidy('常跑车、常带团吗？答「是」，再加一天就记成「出车」，过了自己算办完，不用一趟趟登记。')}</p>
        <div className="home-acts"><button type="button" onClick={() => put({ on: true })}>是</button><button type="button" className="is-quiet" onClick={() => put({ on: false })}>不是</button></div>
      </div>}
      {x.on && <div className="next-prep">
        <h3>每周哪几天出车</h3>
        <div className="remind-chips is-week" role="group" aria-label="每周哪几天出车">{[...'一二三四五六日'].map((w, i) => {
          const k = String(i + 1), has = !!x.wd?.includes(k);
          return <button key={w} type="button" aria-label={`周${w}`} aria-pressed={has} onClick={() => put({ wd: [...'1234567'].filter((v) => (v === k ? !has : x.wd?.includes(v))).join('') })}>{w}</button>;
        })}</div>
        <p><small>{tidy(x.wd ? '这几天早上先说今天出远门行不行，再说避开几点。' : '不固定的不用选，哪天出车哪天加。')}</small> <button type="button" className="is-quiet" onClick={() => put({ on: false, wd: '' })}>不跑车了</button></p>
      </div>}
      {date && date >= nowClock().day && <div className="home-form">
        <label><span>我几点走（选填）</span><input type="time" value={at} onChange={(e) => { const { [date]: _, ...rest } = x.go ?? {}; put({ go: { ...rest, ...(e.target.value ? { [date]: e.target.value } : {}) } }); }} /></label>
        {at && say && <p role="status">{tidy(`${say}。`)}</p>}
      </div>}
      {err && <p role="alert">{tidy(err)}</p>}
    </>
  );
}
