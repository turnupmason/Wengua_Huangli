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


/** 每一项先用白话说明是什么、怎么看（创始人 2026-12-06：「要解释，人都看不懂」）。 */
const EXPLAIN: Record<string, string> = {
  zibai: '「紫白」是九颗星：一白、二黑、三碧、四绿、五黄、六白、七赤、八白、九紫。它们按年、按月、按日轮流排到正中（叫「入中」），旧说一白、六白、八白、九紫是吉星，二黑、三碧、五黄、七赤是凶星，五黄最凶。老辈人修房子、动方位时会参考。',
  qinxing: '古人把天上二十八个星宿各配一种动物，例如「星日马」「虚日鼠」，每天轮一个当值，叫「值日禽星」。每个禽星又按日、月、火、水、木、金、土分成七类，各有宜忌。每六十天算一「元」，七元轮完一圈（四百二十天）。',
  huangdao: '一天分十二个时辰，每个两小时。每个时辰轮到一位神当值：青龙、明堂、金匮、天德、玉堂、司命这六位叫「黄道」，是吉时；其余六位叫「黑道」，不太吉利。再加上贵人、空亡等吉神凶神，就能看出每个时辰的好坏。想挑个时间办事，挑「大吉」「吉」的时辰。',
  tianmen: '古书说一天里最好的时辰叫「贵人登天门」：贵人星正好落到西北方的「天门」，据说各路凶神都会躲开。白天看「阳贵人」，夜里看「阴贵人」，所以可能有两个时辰。清代官修的《协纪辨方书》只取白天的阳贵、夜里的阴贵，不合的写「不取」；按原来的算法两个都列出来，供对照。',
  wubuyu: '「五不遇时」是古书说的不顺的时辰，办事、出门尽量避开。多数书按「时辰的天干克今天的天干」来算，《协纪辨方书》采用这个；另一种按地支算，《协纪辨方书》认为不对，这里也列出来对照。',
  jielu: '「截路空亡」是出门最忌的时辰，旧说走陆路会受阻、办事落空；坐船、修造、安葬不忌。两本书的算法大体一样，只在戊日、癸日有出入，所以都列出来。',
  fangwei: '旧俗认为每天的喜神、财神、贵神在不同方向。结婚迎亲、出门、开张时，常朝喜神或财神的方向出发、落座。贵神就是「天乙贵人」，白天看阳贵、夜里看阴贵。各本书说的方向不完全一样，财神尤其多，所以几种说法都列出来。',
  zhuyue: '明代朱权（号臞仙）编过一张表，按月份和日子给每天定一个等级：「天和、地和、人和」最好，「天宁、地宁、人宁」次之，碰上「建、破、天罡、河魁、受死」等就要避开。这是另一本书的看法，和上面按《玉匣记》排的宜忌不一定一样。',
  suiming: '古人给年份起的雅称：十个天干各有一个「岁阳」名，十二个地支各有一个「岁阴」名，合起来就是这一年的古称。旧时写文章、题字落款常用。',
  dimu: '《地母经》是旧时每本通书都附的一首诗，六十年一轮、每年一首，预言这一年庄稼、蚕桑、雨水、牲畜的好坏。诗里的鲁、楚、吴、燕等是古代地名（大致是今天的山东、湖北湖南、江浙、河北一带）；「蚕娘」「蚕姑」是养蚕的妇女，「天虫」就是蚕，「桑叶贵」说明养蚕的人多、叶子不够。',
  yunqi: '「五运六气」出自中医经典《黄帝内经》，按年份的干支推这一年整体的气候特点。「大运」看全年偏哪种气（木风、火热、土湿、金燥、水寒；太过是偏盛，不及是偏弱）；「司天」管上半年，「在泉」管下半年；全年再分六段（六之气），每段有每年固定的「主气」和每年轮换的「客气」。主运、客运用五音（角徵宫商羽）代表木火土金水，「太」是太过、「少」是不及。这是古籍养生记载，不作医疗建议。',
};
const SHORT: Record<string, string> = { zibai: '紫白', qinxing: '禽星', huangdao: '吉时', tianmen: '贵人登天门', wubuyu: '五不遇', jielu: '截路空亡', fangwei: '方位', zhuyue: '臞仙吉凶日', suiming: '古年名', dimu: '地母经', yunqi: '五运六气' };
const HOUR_HELP = [
  '「大吉、吉、次吉、平、凶」是本 App 按《协纪辨方书》（清代官修）的时辰吉凶合算的「综合」结果，不是哪本古书的原话。',
  '算进综合的：黄道吉、黑道凶；贵人登天门最吉（协纪说这是「选时第一义」，凶神都躲开，所以即使是黑道也算吉）；时辰与日支相同（时建）或六合（时合）为吉，相冲（时破）、相刑（时刑）、相害（时害）为凶；五不遇（时干克日干）为凶；喜神、天乙贵人、八禄为吉。',
  '大吉：黄道（或贵人登天门），有吉神、没有凶神。吉：黄道，没有特别的吉神凶神。次吉：黄道（或贵人登天门），但碰上凶神。平：黑道，有吉神、没有凶神。凶：其余，宜避开。',
  '单独提示、不算进综合的：截路空亡只忌走陆路出门，标「出门注意」；旬中空亡只忌嫁娶、上任、修造等，标「嫁娶、上任、修造注意」。办的不是这些事，可以不管。',
  '参考、不算进综合的：《天元乌兔经》的太阳时、太阴时（这一派只看日月，不讲神煞），《选择》表里的孤辰、寡宿、天罡、河魁、驿马等，各注书名。',
  '括号里是书名：协纪＝《协纪辨方书》，臞仙＝《臞仙肘后神枢》，乌兔经＝《天元乌兔经》，《选择》＝《古今图书集成·选择》。',
];
const verdictClass = (v: string) => (v === '凶' ? 'is-xiong' : v === '平' ? 'is-ping' : v === '次吉' ? 'is-mixed' : 'is-ji');

/** 古籍里的今天（ZHENGLI 11.5 T1，免费）：先列今天的情况，再展开看每一项的说明、逐时吉凶与出处。只作参考，不改上面的宜忌。 */
function Ziliao({ date }: { date: string }) {
  const { data, error } = useRemote<AlmanacZiliao>(`ziliao:${date}`, () => fetchZiliao(date));
  const z = data?.date === date ? data : null;
  return (
    <section className="today-ziliao">
      <h3>古籍里的今天</h3>
      <p className="zl-lead">各本老黄历、古书对今天的说法。只供参考，不改变上面的宜忌（上面的宜忌按《玉匣记》）。</p>
      {!z && <p className="zl-lead">{error ? '古籍资料暂时连不上，稍后再试' : '正在排这一天的古籍资料…'}</p>}
      {z && (
        <>
          <p className="zl-cap">十二时辰<b>综合</b>吉凶<small>（本 App 按《协纪辨方书》合算，不是古书原话；展开看规则和各书说法）</small></p>
          <ol className="zl-clock" aria-label="十二时辰综合吉凶（本 App 合算）">
            {z.hours.map((h) => (
              <li key={h.zhi} className={verdictClass(h.verdict)}>
                <b>{h.zhi}时</b>
                <span>{h.range.replace('点', '')}</span>
                <em>{h.verdict}</em>
              </li>
            ))}
          </ol>
          <ul className="zl-now">
            {z.sections.map((s) => (
              <li key={s.id}>
                <b>{SHORT[s.id]}</b>
                {s.now}
              </li>
            ))}
          </ul>
          <details className="zl-more">
            <summary>展开：每一项是什么意思、每个时辰为什么吉凶、原书说法与出处</summary>
            {z.sections.map((s) => (
              <Fragment key={s.id}>
                <section className="zl-sec">
                  <h4>{s.title}</h4>
                  <p className="zl-explain">{EXPLAIN[s.id]}</p>
                  <p className="zl-nowline">{s.now}</p>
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
                    <h4>十二时辰逐时吉凶（综合）</h4>
                    <ul className="zl-explain">{HOUR_HELP.map((t) => <li key={t}>{t}</li>)}</ul>
                    <ol className="zl-hours">
                      {z.hours.map((h) => (
                        <li key={h.zhi}>
                          <p className="zl-hhead">
                            <b>{h.zhi}时</b> <span>{h.range}</span> <em className={verdictClass(h.verdict)}>综合{h.verdict}</em> <span>{h.dao}</span>
                          </p>
                          <p>{h.dao.slice(0, 2)}：{h.yi}</p>
                          {h.good.length > 0 && <p className="zl-good">吉神：{h.good.join('；')}</p>}
                          {h.bad.length > 0 && <p className="zl-bad">凶神：{h.bad.join('；')}</p>}
                          {h.notes.map((n) => <p key={n} className="zl-notice">{n}</p>)}
                          {h.ref.length > 0 && <p className="zl-ref">参考（别家之说，不计入综合）：{h.ref.join('；')}</p>}
                          {h.other.length > 0 && <p className="zl-other">另说：{h.other.join('；')}</p>}
                        </li>
                      ))}
                    </ol>
                    <p className="zl-src">出处：黄黑道据《协纪辨方书》卷七；各时宜忌据《选择》卷四「择时断例」；逐时神煞照录《选择》卷三「天运星煞直时傍图」；时建、时破、八禄等吉凶据《协纪辨方书》卷七。</p>
                  </section>
                )}
              </Fragment>
            ))}
          </details>
        </>
      )}
    </section>
  );
}
