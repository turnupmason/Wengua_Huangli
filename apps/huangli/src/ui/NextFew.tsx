/** 办完一件，「接下来的几件排给你看」（N18-4）：往后七天里跟他有关的两三件，先是自己定的、家里的日子，再是常办的事挑哪天。放在办完那张卡里；都从「这一周」取，不另挑。 */
import { plus } from '../domain/familyDays';
import { trips, useDrive } from '../services/drive';
import { useJia } from '../services/jia';
import { weekOfDays, weekOwn } from '../services/week';
import { useRemote } from './common';
import { DriveAsk } from './DriveAsk';
import { dayOf, weekOf } from '../domain/familyDays';
import { LITTLE } from '../domain/homeSay';
import { openDates } from '../services/homeLine';
import { endR, tidyUser } from './tidy';
import './next.css';

export interface Few { name: string; date: string; hash: string; /** 后面还有更好的一天 */ more?: string }
export async function fewOf(today: string, jia: Parameters<typeof weekOfDays>[1], event?: string): Promise<Few[]> {
  const own = weekOwn(plus(today, 1), jia).filter((x) => (x.name !== '尾牙' || event === 'kaiye' || event === 'shoucai') /* 尾牙是老板请员工，考完试的不推（N07-O） */ && x.date > today && x.date <= plus(today, 7)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2);
  const w = await weekOfDays(today, jia).catch(() => null);
  const often = localStorage.getItem('huangli.often') ?? '', far = event === 'chuxing' && trips().length > 1; // 常出门的：下一趟哪天
  const busy = new Set(openDates(today).filter((x) => !(x.event && LITTLE.has(x.event))).map((x) => x.date));
  const things = (w?.things ?? []).flatMap((t): Few[] => {
    const next = t.days.filter((x) => x.date > today), d = next[0]?.date, more = next.find((x) => x.date !== d && /^更好/.test(x.note ?? ''))?.date; // 和首页一样，最近的、更好的都写（r25d-4、N01f-1）
    if (!d || (t.event === event && !far) || (t.state && !(far && t.event === event && t.state.startsWith('last'))) || !(far && t.event === event) && !['titou', 'yanke'].includes(t.event) && !often.includes(`"${t.event}"`)) return [];
    return [{ name: t.name, date: d, ...(more ? { more } : {}), hash: t.own ? `#/today?d=${d}` : `#/pick?e=${t.event}&m=${d.slice(0, 7)}&d=${d}` }];
  }).filter((x) => !busy.has(x.date) /* 那天定了返程，不推去理发（r07-N6） */).sort((a, b) => Number(b.hash.includes('=chuxing&')) - Number(a.hash.includes('=chuxing&')));
  return [...own.map(({ name, date, hash }) => ({ name, date, hash })), ...things].slice(0, 3).sort((a, b) => a.date.localeCompare(b.date));
}
/** event 是刚办完的那件，不再推同一件（常出门的给下一趟）。丧事、看病的卡里不放。 */
export function NextFew({ today, event }: { today: string; event?: string }) {
  const [jia] = useJia();
  const car = useDrive().on;
  const xs = useRemote<Few[]>(`few:${today}|${event}|${JSON.stringify(jia)}`, () => fewOf(today, jia, event)).data;
  return (
    <>
      {event === 'chuxing' && <DriveAsk />}
      {!!xs?.length && <div className="next-steps">
        <div className="next-few"><h3>往后几天</h3><a href="#/zhou">看这一周<span className="go" aria-hidden="true"> ›</span></a></div>
        <ul>{xs.map((x) => <li key={x.name + x.date}><a className="few-go" href={x.hash}><b>{tidyUser(x.hash.includes('=chuxing&') && car ? '出车' : x.name)}</b><time dateTime={x.date}>{endR(`${dayOf(x.date, today)}（${weekOf(x.date)}）${x.more ? `，更好的 ${dayOf(x.more, today)}` : ''}`)}<span className="go" aria-hidden="true"> ›</span></time></a></li>)}</ul>
      </div>}
    </>
  );
}
