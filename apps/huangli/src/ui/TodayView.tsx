/**
 * 今日黄历：打开就看到所选日期（默认今天）的公历、农历、干支、宜忌、冲煞，以及时间基准与依据入口（免费）。
 */
import { Fragment, useState } from 'react';
import { RULESET, TIME_BASIS, ymd, type AlmanacZiliao, type EventId } from '../domain/almanacShared';
import { fetchZiliao } from '../services/api';
import { AlmanacLeaf, EventPicker, useRemote } from './common';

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
      <Ziliao date={date} />
      <section className="today-ask">
        <h3>要办什么事？</h3>
        <p>选一件事，看这个月哪几天合适、为什么。</p>
        <EventPicker value={null} onPick={onPick} />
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

/** 古籍资料（ZHENGLI 11.5 T1，免费）：各书所载，只作参考，不改上面的宜忌。展开时才向服务器取。 */
function Ziliao({ date }: { date: string }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useRemote<AlmanacZiliao>(open ? `ziliao:${date}` : null, () => fetchZiliao(date));
  const z = data?.date === date ? data : null;
  return (
    <details className="today-ziliao" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>古籍资料：紫白、禽星、吉时、方位、地母经等</summary>
      <p className="zl-lead">以下照录各部古籍所载，诸书说法不同的并列。只作参考，不改变上面的宜忌（宜忌按《玉匣记》口径）。AI 录入整理；创始人 2026-12-06 授权默认审定。</p>
      {!z && <p className="zl-lead">{error ? '古籍资料暂时连不上，稍后再试' : '正在排这一天的古籍资料…'}</p>}
      {z?.sections.map((s) => (
        <Fragment key={s.id}>
          <section className="zl-sec">
            <h4>{s.title}</h4>
            <dl>
              {s.rows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {s.note && <p className="zl-note">{s.note}</p>}
            <p className="zl-src">出处：{s.src}</p>
          </section>
          {s.id === 'jielu' && (
            <section className="zl-sec">
              <h4>十二时辰逐时</h4>
              <ol className="zl-hours">
                {z.hours.map((h) => (
                  <li key={h.zhi} className={h.huang ? 'is-huang' : ''}>
                    <p>
                      <b>{h.zhi}时</b> <span>{h.range}</span> <em>{h.dao}</em>
                    </p>
                    <p>{h.shen.join('、')}</p>
                    {h.tags.length > 0 && <p className="zl-tags">{h.tags.map((t) => <span key={t}>{t}</span>)}</p>}
                  </li>
                ))}
              </ol>
              <p className="zl-src">出处：黄黑道据《协纪辨方书》卷七；逐时神煞照录《选择》（古今图书集成·艺术典）卷三「天运星煞直时傍图」；标签各注书名（协纪＝《协纪辨方书》，臞仙＝《臞仙肘后神枢》，乌兔经＝《天元乌兔经》）。</p>
            </section>
          )}
        </Fragment>
      ))}
    </details>
  );
}
