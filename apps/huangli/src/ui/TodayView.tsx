/**
 * 今日黄历：打开就看到所选日期（默认今天）的公历、农历、干支、宜忌、冲煞，以及时间基准与依据入口（免费）。
 */
import { useState } from 'react';
import { EVENT_LIST, RULESET, TIME_BASIS, ymd, type EventId } from '../domain/almanacShared';
import { AlmanacLeaf } from './common';

const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
};

export function TodayView({ date: initial, onDate, onPick }: { date: string; onDate: (d: string) => void; onPick: (e: EventId) => void }) {
  const today = ymd(new Date());
  const [date, setDate] = useState(initial);
  const go = (d: string) => {
    setDate(d);
    onDate(d);
  };
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '本机时区';
  return (
    <div className="today-page">
      <div className="today-nav">
        <button type="button" onClick={() => go(addDays(date, -1))} aria-label="前一天">‹ 前一天</button>
        <label className="today-date">
          <span className="sr">选择日期</span>
          <input type="date" value={date} min="1901-02-19" max="2099-12-31" onChange={(e) => e.target.value && go(e.target.value)} />
        </label>
        <button type="button" onClick={() => go(addDays(date, 1))} aria-label="后一天">后一天 ›</button>
        <button type="button" className="today-back" onClick={() => go(today)} disabled={date === today}>回到今天</button>
      </div>
      <AlmanacLeaf date={date} />
      <section className="today-ask">
        <h3>要办什么事？</h3>
        <p>选一件事，看这个月哪几天合适、为什么。</p>
        <div className="alm-events">
          {EVENT_LIST.map((e) => (
            <button key={e.id} type="button" onClick={() => onPick(e.id)}>{e.label}</button>
          ))}
        </div>
      </section>
      <details className="today-basis">
        <summary>时间基准与出处</summary>
        <ul>
          <li>{TIME_BASIS.civilDate}（你的设备：{tz}）</li>
          <li>{TIME_BASIS.lunar}</li>
          <li>{TIME_BASIS.monthBuild}</li>
          <li>{TIME_BASIS.lunarDayRules}</li>
          <li>{TIME_BASIS.supported}</li>
          <li>宜忌规则集：{RULESET.label}（{RULESET.id}@{RULESET.version}），{RULESET.status}。区分：上面的干支、农历、节气是历法数据；宜忌、冲煞是传统择日说法。</li>
        </ul>
      </details>
    </div>
  );
}
