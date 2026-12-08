/**
 * 今日黄历：打开就看到所选日期（默认今天）的公历、农历、干支、宜忌、冲煞，以及时间基准与依据入口（免费）。
 */
import { useState } from 'react';
import { MAX_DAY, MIN_DAY, TIME_BASIS, ymd, type AlmanacZiliao, type EventId } from '../domain/almanacShared';
import { errText, fetchZiliao } from '../services/api';
import { AlmanacLeaf, EventPicker, HourClock, HourList, WEEK, useRemote } from './common';

const RANGE = '可以查 1901 年 2 月 19 日到 2099 年 12 月 31 日。';
const cnDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${y}年${m}月${d}日 星期${WEEK[new Date(y, m - 1, d).getDay()]}`;
};
const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
};

/** onDate：翻日记进浏览器历史，按返回键能退回前一天（AI 用户 u5）。bad：地址里不能查的日期。 */
export function TodayView({ date: initial, onDate, onPick, member = false, bad }: { date: string; onDate: (d: string) => void; onPick: (e: EventId) => void; member?: boolean; bad?: string }) {
  const today = ymd(new Date());
  const [date, setDate] = useState(initial);
  const [note, setNote] = useState(bad ? `「${bad}」查不到，已回到今天。${RANGE}` : '');
  const go = (d: string) => {
    // 手输的日期超出范围：不跳过去（AI 用户 u5：跳过去显示「连不上」，像服务器坏了）
    if (d < MIN_DAY || d > MAX_DAY) return setNote(RANGE);
    setNote('');
    setDate(d);
    onDate(d);
  };
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '本机时区';
  return (
    <div className="today-page">
      {/* 第一屏讲清用途（AI 用户 u3：30 秒内看不出它是干嘛的） */}
      <section className="today-hero">
        <p><b>按要办的事挑日子</b>：好日子按七部择日古书合看排好，每一天都写明为什么。</p>
        <div>
          {(['jiaqu', 'banjia', 'kaiye', 'dongtu'] as EventId[]).map((e) => (
            <button key={e} type="button" onClick={() => onPick(e)}>{({ jiaqu: '结婚', banjia: '搬家', kaiye: '开业', dongtu: '装修' } as Record<string, string>)[e]}</button>
          ))}
          <button type="button" className="more" onClick={() => document.querySelector('.today-ask')?.scrollIntoView({ behavior: 'smooth' })}>更多 ›</button>
        </div>
      </section>
      <div className="today-nav">
        <button type="button" className="today-step" onClick={() => go(addDays(date, -1))} disabled={date <= MIN_DAY} aria-label="前一天">‹</button>
        {/* 日期用中文显示；点开是系统日期选择（各浏览器的日期框格式不一，不直接露出） */}
        <label className="today-date" onClick={(e) => (e.currentTarget.querySelector('input') as (HTMLInputElement & { showPicker?: () => void }) | null)?.showPicker?.()}>
          <span aria-hidden="true">{cnDate(date)}</span>
          <input type="date" aria-label="选择日期" value={date} min={MIN_DAY} max={MAX_DAY} onChange={(e) => e.target.value && go(e.target.value)} />
        </label>
        <button type="button" className="today-step" onClick={() => go(addDays(date, 1))} disabled={date >= MAX_DAY} aria-label="后一天">›</button>
        {date !== today && <button type="button" className="today-back" onClick={() => go(today)}>回到今天</button>}
      </div>
      {note && <p className="today-note" role="status">{note}</p>}
      <AlmanacLeaf date={date} member={member} />
      <Ziliao date={date} />
      <section className="today-ask">
        <h3>要办什么事？</h3>
        <p>选一件事，看这个月哪几天合适、为什么。</p>
        <EventPicker value={null} onPick={onPick} />
      </section>
      <details className="today-basis">
        <summary>点击看时间基准与出处</summary>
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
const SHORT: Record<string, string> = { zibai: '九星（紫白）', qinxing: '值日星宿', huangdao: '吉时', tianmen: '最好的时辰', wubuyu: '不顺的时辰', jielu: '出门忌的时辰', fangwei: '方位', zhuyue: '臞仙吉凶日', suiming: '古年名', dimu: '年景诗（地母经）', yunqi: '今年气候（五运六气）' };
const HOUR_HELP = [
  '大吉：黄道吉时，有吉神、没有凶神。吉：黄道。次吉：黄道但碰上凶神。平：黑道但有吉神。凶：其余，宜避开。',
  '贵人登天门的时辰最好，即使是黑道也算吉。',
  '「出门注意」只管走陆路出门；「嫁娶、上任、修造注意」只管这几件事，办别的事可以不管。',
];

/** 一个资料项：标题、一句今天的情况；点开看白话说明、逐项与出处。 */
function ZlItem({ s }: { s: AlmanacZiliao['sections'][number] }) {
  return (
    <details className="zl-item">
      <summary><b>{SHORT[s.id]}</b>{s.now}</summary>
      <div className="zl-body">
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

/**
 * 古籍里的今天（ZHENGLI 11.5 T1，免费）。创始人 2026-12-07「太长太乱」：先给一句话结论（哪个时辰最好、可以、避开；方位），
 * 其余收进两个折叠：今天的其他老说法（紫白、禽星、臞仙）、这一年（古年名、地母经、五运六气）。只作参考，不改上面的宜忌。
 */
function Ziliao({ date }: { date: string }) {
  const { data, error } = useRemote<AlmanacZiliao>(`ziliao:${date}`, () => fetchZiliao(date));
  const z = data?.date === date ? data : null;
  const isToday = date === ymd(new Date());
  const by = (id: string) => z?.sections.find((s) => s.id === id);
  // 上面的时辰盘已标钟点，这里只列时辰名
  const hrs = (vs: string[]) => z?.hours.filter((h) => vs.includes(h.verdict)).map((h) => h.zhi) ?? [];
  const best = hrs(['大吉']);
  const ok = hrs(['吉', '次吉']);
  const bad = hrs(['凶', '大凶']);
  const jielu = by('jielu');
  const fang = by('fangwei');
  return (
    <section className="today-ziliao">
      <h3>{isToday ? '今天' : '这天'}哪个时辰好</h3>
      {!z && <p className="zl-lead">{error ? errText(error, '古籍资料') : '正在排这一天的时辰…'}</p>}
      {z && (
        <>
          <HourClock hours={z.hours} caption={<small>办事挑标「吉」的时辰，标「凶」的避开（几部古书合看）</small>} />
          <dl className="zl-sum">
            {best.length > 0 && <div className="is-ji"><dt>最好</dt><dd>{best.join('、')}时</dd></div>}
            {ok.length > 0 && <div><dt>也可以</dt><dd>{ok.join('、')}时</dd></div>}
            {bad.length > 0 && <div className="is-xiong"><dt>避开</dt><dd>{bad.join('、')}时</dd></div>}
            {jielu && <div><dt>出远门</dt><dd>{jielu.now.replace(/^走陆路出门/, '走陆路的再')}</dd></div>}
            {fang && <div><dt>方位</dt><dd>{fang.now}</dd></div>}
          </dl>
          <details className="zl-item">
            <summary><b>为什么</b>点击看每个时辰的吉凶和理由</summary>
            <div className="zl-body">
              <ul className="zl-explain">{HOUR_HELP.map((t) => <li key={t}>{t}</li>)}</ul>
              {['tianmen', 'wubuyu', 'jielu', 'fangwei'].map((id) => by(id)).filter(Boolean).map((s) => <ZlItem key={s!.id} s={s!} />)}
              <HourList hours={z.hours} />
              <p className="zl-src">出处：黄黑道据《协纪辨方书》卷七；各时宜忌据《选择》卷四「择时断例」；逐时神煞照录《选择》卷三「天运星煞直时傍图」；时建、时破、八禄等吉凶据《协纪辨方书》卷七。</p>
            </div>
          </details>
          <details className="zl-item zl-group">
            <summary><b>{isToday ? '今天' : '这天'}的其他老说法</b>九星、值日星宿、臞仙吉凶日</summary>
            <div className="zl-body">{['zibai', 'qinxing', 'zhuyue'].map((id) => by(id)).filter(Boolean).map((s) => <ZlItem key={s!.id} s={s!} />)}</div>
          </details>
          <details className="zl-item zl-group">
            <summary><b>今年</b>年景诗、气候、古年名</summary>
            <div className="zl-body">{['dimu', 'yunqi', 'suiming'].map((id) => by(id)).filter(Boolean).map((s) => <ZlItem key={s!.id} s={s!} />)}</div>
          </details>
        </>
      )}
    </section>
  );
}
