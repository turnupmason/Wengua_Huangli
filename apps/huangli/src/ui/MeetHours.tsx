/** 搜「表白」「约会」这类（第十轮复测 p05-5）：直接给今天和最近的周末几点合适；时辰就是今日页那一套，按「我家」去掉冲自己的。
 * 第十一轮 p05-N5、r04-5：每一天点得开、加得进日历；加了的今日页也倒数（记在 keepDates，和做七同一处）。 */
import { nowClock } from '../domain/almanacShared';
import { askSpan, inSpan } from '../domain/askSpan';
import { goodHours } from '../domain/goodHours';
import { isOfficeDay, publishedHoliday } from '../domain/holidayTables';
import { zhiRange } from '../domain/hourSay';
import { holidayDefault } from '../services/holidayRegion';
import { fetchZiliao } from '../services/api';
import { forMeDays } from '../services/forMe';
import { meetOf, meetTa } from '../services/meet';
import { meBirth, useJia } from '../services/jia';
import { useRemote, WEEK, weekday } from './common';
import { hoursFor } from './TodayView';
import { tidy } from './tidy';
import { useState } from 'react';
import { hushed, setHushed } from '../domain/secret';
import { readAsk } from '../services/answers';
import { CalendarButton } from './AddToCalendar';
import { loveDays } from '../domain/eventSearch';
import { memoIcs } from '../services/nextAsk';
import { keepDates, readKept } from '../services/picked';

/** 见面多在上午 9 点到晚上 9 点 */
const MEET = '巳午未申酉戌';
const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export function meetDays(today: string): string[] {
  const at = (n: number) => shift(today, n);
  const near = [0, 1, 2, 3, 4, 5, 6, 7].map(at).filter((d, i) => !i || weekday(d) % 6 === 0).slice(0, 3);
  return [...new Set([...near, ...loveDays(today).filter(([d]) => d <= at(10)).map(([d]) => d)])].sort();
}
export default function MeetHours({ name, q = '' }: { name: string; /** 搜的那句：说了哪天的（「情人节求婚」）只列那几天 */ q?: string }) {
  const [jia] = useJia(), [, again] = useState(0);
  const { day, h } = nowClock();
  const said = q ? askSpan(q, day) : null, asked = said ? Array.from({ length: 60 }, (_, i) => shift(said.from, i)).filter((d) => inSpan(said, d)).slice(0, 7) : [];
  // 接客户、见领导是上班的事：列最近几个上班日（盲审七 y57f-13）
  const work = !asked.length && /客户|甲方|领导|供应商/.test(name);
  // 填了生日的，和首页「往后几天」约人挑哪天同一处取；没填的列今天和周末（N14-新2）
  const birth = asked.length || work ? null : meBirth(jia);
  const mine = useRemote(birth ? `meetday:${day}:${JSON.stringify(jia)}` : null, async () => (await meetOf(await forMeDays(birth!, day, 8, jia))).days.filter((d) => d > day) /* 全列：周日也合适却没写，以为不合适（r04-30-1） */).data;
  const days = asked.length ? asked : work ? Array.from({ length: 21 }, (_, i) => shift(day, i)).filter((d) => isOfficeDay(d, publishedHoliday(d, holidayDefault() || 'cn'))).slice(0, 5) : mine?.length ? [day, ...mine] : meetDays(day);
  const r = useRemote(`meet:${days.join()}`, async () => ({ days, zl: await Promise.all(days.map((d) => fetchZiliao(d))) }));
  if (!r.data || r.data.days.join() !== days.join()) return r.error ? null : <p className="alm-why-note">正在看这几天几点合适…</p>;
  const names = new Map(loveDays(day)), fest = mine?.length || asked.length || work ? [] : days.flatMap((d) => names.get(d) ?? []);
  return (
    <div className="pick-meet">
      <p>{tidy(asked.length ? `只列你说的${said!.say}${inSpan(said!, shift(asked[asked.length - 1], 1)) ? '，先看头七天' : ''}。` : work ? '只列最近几个上班日，别的日子在今日页翻到那天看。' : mine?.length ? `只列今天，和往后七天里适合约人的日子${meetTa() ? `，按你和${meetTa()!.name}两个人算` : ''}。${days.some((d) => weekday(d) % 6 === 0) ? '' : '这个周末不算特别合适，照常见也行。'}` : `只列今天和最近的周末${fest.length ? `，还有${fest.join('、')}` : ''}，别的日子在今日页翻到那天看。`)}</p>
      {days.map((d, i) => {
        // 和首页、时辰盘同一处挑（goodHours.ts），只留上午 9 点以后的
        const x = hoursFor(r.data!.zl[i].hours, jia), g = goodHours(x.hours, new Set(x.off.map((o) => o.zhi)), d === day ? h : undefined);
        const pick = g.good.filter((v) => MEET.includes(v.zhi)).slice(0, 2), lv = pick.length ? g.level : '', left = d !== day || h < 21;
        const hash = `#/today?d=${d}`;
        const i0 = pick[0] ? '子丑寅卯辰巳午未申酉戌亥'.indexOf(pick[0].zhi) : 0;
        const mark = memoIcs({ name, date: d }).mark, put = !!mark && !!readAsk()[mark], hid = hushed(name);
        return <div key={d}><p><a href={hash}>{tidy(`${d === day ? '今天' : `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`}（周${WEEK[weekday(d)]}）${names.get(d) ?? ''}`)}</a>{tidy(`${lv ? `${pick.map((x) => zhiRange(x.zhi)).join('、')}合适（${lv}）` : left ? (g.good.length ? `这天可以见。好时辰是 ${zhiRange(g.good[0].zhi)}，见面不方便，挑两人都有空的钟点就行` /* 首页写着 7–9 点大吉（p05-新3） */ : '白天到晚上 9 点没有特别好的时辰，挑两人方便的就行') : '合适的钟点已经过了'}`)}</p>
          {left && <CalendarButton label={put ? '再加一次' : '加到日历'} name={name} done={() => again((n) => n + 1)} days={() => {
            keepDates('meet', [...(readKept().meet ?? []).filter((k) => k.name !== name && k.date >= day), { name, date: d, hash }]);
            return [{ ...memoIcs({ name, date: d }) /* 放过了「我的」认得；清掉了，点回来说得出是哪件（05h-10） */, ...(lv ? { hours: pick.map((x) => zhiRange(x.zhi)).join('、'), at: [2 * i0 - 1, 2 * i0 + 1] as [number, number] } : {}) }];
          }} />}
          {put && d >= day && <p role="status">{tidy(hid ? '「今日」页会倒数，不写是什么事。' : `「今日」页会倒数，写着「${name}」。`)}<button type="button" className="dj-inline" onClick={() => { setHushed(name, !hid); again((n) => n + 1); }}>{hid ? '要写明' : '别写出来'}</button></p> /* 锁屏瞒了，首页大字还写着「告白」（盲审七 y14f-2） */}
        </div>;
      })}
    </div>
  );
}
