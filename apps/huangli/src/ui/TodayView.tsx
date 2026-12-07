/**
 * 今日黄历：打开就看到所选日期（默认今天）的公历、农历、干支、宜忌、冲煞，以及时间基准与依据入口（免费）。
 */
import { useState } from 'react';
import { EVENT_GROUPS, EVENT_LIST, TIME_BASIS, ymd, type AlmanacZiliao, type EventId } from '../domain/almanacShared';
import { fetchZiliao } from '../services/api';
import { AlmanacLeaf, HourClock, HourList, WEEK, eventLabel, useRemote } from './common';

const cnDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${y}年${m}月${d}日 星期${WEEK[new Date(y, m - 1, d).getDay()]}`;
};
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
        <button type="button" className="today-step" onClick={() => go(addDays(date, -1))} aria-label="前一天">‹</button>
        {/* 日期用中文显示；点开是系统日期选择（各浏览器的日期框格式不一，不直接露出） */}
        <label className="today-date" onClick={(e) => (e.currentTarget.querySelector('input') as (HTMLInputElement & { showPicker?: () => void }) | null)?.showPicker?.()}>
          <span aria-hidden="true">{cnDate(date)}</span>
          <input type="date" aria-label="选择日期" value={date} min="1901-02-19" max="2099-12-31" onChange={(e) => e.target.value && go(e.target.value)} />
        </label>
        <button type="button" className="today-step" onClick={() => go(addDays(date, 1))} aria-label="后一天">›</button>
        {date !== today && <button type="button" className="today-back" onClick={() => go(today)}>回到今天</button>}
      </div>
      <AlmanacLeaf date={date} />
      <div className="today-side">
        <section className="today-ask">
          <h3>要办什么事？</h3>
          <p>选一件事，看这个月哪几天合适、为什么。</p>
          <div className="alm-events">
            {EVENT_GROUPS[0].ids.map((id) => (
              <button key={id} type="button" onClick={() => onPick(id)}>{eventLabel(id)}</button>
            ))}
          </div>
          <a className="today-all" href="#/pick">全部 {EVENT_LIST.length} 件事 ›</a>
        </section>
        <Ziliao date={date} />
        <details className="today-basis">
          <summary>时间基准与出处</summary>
          <ul>
            <li>{TIME_BASIS.civilDate}（你的设备：{tz}）</li>
            <li>{TIME_BASIS.lunar}</li>
            <li>{TIME_BASIS.monthBuild}</li>
            <li>{TIME_BASIS.lunarDayRules}</li>
            <li>{TIME_BASIS.supported}</li>
            <li>区分：上面的干支、农历、节气是历法数据；宜忌、冲煞是传统择日说法。</li>
          </ul>
        </details>
      </div>
    </div>
  );
}


/** 每一项先用白话说明是什么、怎么看（创始人 2026-12-06：「要解释，人都看不懂」）。 */
const EXPLAIN: Record<string, string> = {
  zibai: '一白、二黑……九紫九颗星，按年、月、日轮流当值。一白、六白、八白、九紫是吉星，二黑、五黄最凶。修房、动方位时参考。',
  qinxing: '二十八宿各配一种动物，如「星日马」「虚日鼠」，每天轮一个值日，各有宜忌。',
  huangdao: '一天十二个时辰，每个两小时，各有一位神当值：青龙、明堂、金匮、天德、玉堂、司命为「黄道」吉时，其余为「黑道」。办事挑「大吉」「吉」的时辰。',
  tianmen: '「贵人登天门」是一天里最好的时辰，据说凶神都会躲开。白天、夜里各看一位贵人，所以可能有两个时辰。',
  wubuyu: '「五不遇」是不顺的时辰，办事、出门尽量避开。',
  jielu: '「截路空亡」只忌走陆路出门，办事易受阻；坐船、修造、安葬不忌。',
  fangwei: '喜神、财神、贵神每天在不同方向。迎亲、出门、开张时，常朝喜神或财神的方向出发、落座。',
  zhuyue: '明代朱权的逐日吉凶表：「天和、地和、人和」最好，「天宁、地宁、人宁」次之，遇「建、破、天罡、河魁、受死」宜避开。',
  suiming: '古人给年份起的雅称，天干、地支各配一名，旧时题字落款常用。',
  dimu: '旧时通书都附的一首诗，每年一首，说这一年庄稼、蚕桑、雨水、牲畜的好坏。诗里的鲁、楚、吴、燕是古地名（今山东、两湖、江浙、河北一带）；「天虫」就是蚕。',
  yunqi: '出自《黄帝内经》，按年份干支推这一年的气候：大运看全年偏哪种气，「司天」管上半年，「在泉」管下半年；全年再分六段。只作传统文化资料，不作医疗建议。',
};
const SHORT: Record<string, string> = { zibai: '紫白', qinxing: '禽星', huangdao: '吉时', tianmen: '贵人登天门', wubuyu: '五不遇', jielu: '截路空亡', fangwei: '方位', zhuyue: '臞仙吉凶日', suiming: '古年名', dimu: '地母经', yunqi: '五运六气' };
const HOUR_HELP = [
  '大吉：黄道吉时，有吉神、没有凶神。吉：黄道。次吉：黄道但碰上凶神。平：黑道但有吉神。凶：其余，宜避开。',
  '贵人登天门的时辰最好，即使是黑道也算吉。',
  '「出门注意」只管走陆路出门；「嫁娶、上任、修造注意」只管这几件事，办别的事可以不管。',
]

/** 古籍里的今天（ZHENGLI 11.5 T1，免费）：先列今天的情况，再展开看每一项的说明、逐时吉凶与出处。只作参考，不改上面的宜忌。 */
function Ziliao({ date }: { date: string }) {
  const { data, error } = useRemote<AlmanacZiliao>(`ziliao:${date}`, () => fetchZiliao(date));
  const z = data?.date === date ? data : null;
  return (
    <section className="today-ziliao">
      <h3>古籍里的今天</h3>
      <p className="zl-lead">几部古书对今天的说法，点开看详情。</p>
      {!z && <p className="zl-lead">{error ? '古籍资料暂时连不上，稍后再试' : '正在排这一天的古籍资料…'}</p>}
      {z && (
        <>
          <HourClock hours={z.hours} caption={<>十二时辰吉凶</>} />
          <details className="zl-item">
            <summary><b>时辰</b>每个时辰的吉凶和理由</summary>
            <div className="zl-body">
              <ul className="zl-explain">{HOUR_HELP.map((t) => <li key={t}>{t}</li>)}</ul>
              <HourList hours={z.hours} />
              <p className="zl-src">出处：黄黑道据《协纪辨方书》卷七；各时宜忌据《选择》卷四「择时断例」；逐时神煞照录《选择》卷三「天运星煞直时傍图」；时建、时破、八禄等吉凶据《协纪辨方书》卷七。</p>
            </div>
          </details>
          {z.sections.filter((s) => !YEAR.has(s.id)).map(section)}
          {z.sections.some((s) => YEAR.has(s.id)) && (
          <details className="zl-item zl-year">
            <summary><b>今年</b>{z.sections.filter((s) => YEAR.has(s.id)).map((s) => SHORT[s.id]).join('、')}</summary>
            <div className="zl-body">{z.sections.filter((s) => YEAR.has(s.id)).map(section)}</div>
          </details>
          )}
        </>
      )}
    </section>
  );
}

/** 按年份的条目（不随日子变），收进「今年」。 */
const YEAR = new Set(['suiming', 'dimu', 'yunqi']);
function section(s: AlmanacZiliao['sections'][number]) {
  return (
    <details key={s.id} className="zl-item">
      <summary><b>{SHORT[s.id]}</b>{s.now}</summary>
      <div className="zl-body">
        <h4>{s.title}</h4>
        <p className="zl-explain">{EXPLAIN[s.id]}</p>
        <dl>
          {s.rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{s.id === 'dimu' ? v.split(/(?<=。)/).map((line) => <span key={line} className="zl-line">{line}</span>) : v}</dd>
            </div>
          ))}
        </dl>
        {s.note && <p className="zl-note">{s.note}</p>}
        <p className="zl-src">出处：{s.src}</p>
      </div>
    </details>
  );
}
