/**
 * 再加一件（第十轮 p09-8，第十一轮做）：搬家和安床这类想同一天办的，最多放三件，列出几件都合适的日子和每件的等级。
 * 等级都从会员的每月结论取，这里只求交集、排先后；免费的只看得到入口和说明。
 */
import { useState } from 'react';
import { EVENT_GROUPS, HIDDEN_EVENTS, isGood, noHourDay, TIERS, tierOf, type AlmanacJudgedData, type EventId } from '../domain/almanacShared';
import { fetchEvent, errText } from '../services/api';
import { joinLabel } from '../domain/products';
import type { Jia } from '../services/jia';
import { KID_EVENTS, pickDefaults, ZANG_EVENTS } from '../services/pickArgs';
import { openAccount } from './AccountFrame';
import { eventLabel, useRemote, WEEK } from './common';
import { tidy } from './tidy';

const MORE_MAX = 2;
/** 常一起办的，先列出来点（第十轮复测 p03-N3：一百多项的下拉里难找）；按这个次序取前六件。 */
const OFTEN: Partial<Record<EventId, EventId[]>> = { banjia: ['anchuang', 'anzao', 'yanke'], anchuang: ['banjia', 'anzao'], zhuangxiu: ['qiyue', 'anmen', 'anzao'], qiyue: ['banjia', 'zhuangxiu', 'kaiye'], kaiye: ['qiyue', 'yanke', 'jisi'], dinghun: ['yanke', 'titou'] };
const COMMON: EventId[] = ['titou', 'chuxing', 'yanke', 'qiyue', 'anchuang', 'banjia', 'qifu'];
type Day = Pick<AlmanacJudgedData, 'date' | 'level' | 'zonghe' | 'cautions'>;
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${WEEK[new Date(`${d}T12:00:00Z`).getUTCDay()]}）`;
const rank = (d: Day) => TIERS.indexOf(tierOf(d));

/** 几件的同一个月合看：都能办（平以上、白天有能用的时辰）的日子，先比最差的那一件，再比合计，再比早晚；一天都没有时 near 是最接近的一天。 */
export function sameDays(lists: Day[][]): { date: string; days: Day[]; ok: boolean }[] {
  const rest = lists.slice(1).map((l) => new Map(l.map((d) => [d.date, d])));
  const rows = lists[0].flatMap((d) => {
    const days = [d, ...rest.map((m) => m.get(d.date))];
    return days.every((x): x is Day => !!x) ? [{ date: d.date, days, ok: days.every((x) => isGood(x) && !noHourDay(x)) }] : [];
  });
  const key = (r: { days: Day[]; ok: boolean }) => [r.ok ? 0 : 1, r.days.filter((d) => !isGood(d) || noHourDay(d)).length, Math.max(...r.days.map(rank)), r.days.reduce((s, d) => s + rank(d), 0)];
  return rows.sort((a, b) => { const [x, y] = [key(a), key(b)]; const i = x.findIndex((v, n) => v !== y[n]); return i < 0 ? (a.date < b.date ? -1 : 1) : x[i] - y[i]; });
}

export function AlsoEvents({ ready, event, month, ahead, jia, today, member, pick, next }: {
  /** 这个月这件事的结论到了没有；没到时这一块照留着，翻月不丢已加的几件 */ ready: boolean; event: EventId; month: string; ahead: Day[]; jia: Jia; today: string; member: boolean; pick: (d: string) => void; next: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState<EventId[]>([]);
  const ids = more.filter((id) => id !== event);
  // 每件按谁算，和单独打开那一件时一样
  const args = (id: EventId) => pickDefaults(id, jia, today);
  const r = useRemote(member && ids.length ? `also:${month}:${ids.join(',')}:${JSON.stringify(ids.map((id) => ((a) => [a.couple, a.zhu])(args(id))))}` : null,
    () => Promise.all(ids.map((id) => ((a) => fetchEvent(month, id, a.couple, a.zhu))(args(id)))));
  const rows = ready && r.data?.length === ids.length && ids.length ? sameDays([ahead, ...r.data.map((x) => x.days)]) : null;
  const ok = rows?.filter((x) => x.ok) ?? [];
  const names = [event, ...ids];
  const say = names.map((id) => `「${eventLabel(id)}」`).join('');
  // 丧事各有先后，不凑同一天；宝宝的事要按满月、百日起算；婚嫁没选生肖的没有结论
  const can = (id: EventId) => id !== event && !ids.includes(id) && !HIDDEN_EVENTS.includes(id) && !ZANG_EVENTS.has(id) && !KID_EVENTS.has(id) && !(id === 'jiaqu' && !args(id).couple);
  const tiers = (days: Day[]) => <span className="t">{days.map((d, i) => <span key={names[i]} className="alm-nw">{eventLabel(names[i])} <em className="seal" data-lv={tierOf(d)}>{tierOf(d)}</em></span>)}</span>;
  return (
    <section className="pick-mine pick-also" aria-label="再加一件">
      <button type="button" className="pick-mine-go" aria-pressed={open} aria-expanded={open} onClick={() => setOpen(!open)}>{tidy(open ? '收起' : '再加一件事')}{!member && !open && <span className="alm-member-tag">会员</span>}</button>
      {!open && <small>{tidy('几件事想同一天办的，挑几件都合适的日子。')}</small>}
      {open && !member && <p className="alm-why-note">{tidy(`会员可以在「${eventLabel(event)}」之外再加两件，列出这个月几件都合适的日子和每件的等级。`)}<button type="button" className="pick-join" onClick={() => openAccount('join')}>{joinLabel(eventLabel(event))}</button></p>}
      {open && member && <>
        {ids.map((id) => <button key={id} type="button" className="dj-inline pick-also-off" aria-label={`去掉${eventLabel(id)}`} onClick={() => setMore(ids.filter((x) => x !== id))}>{eventLabel(id)}，去掉</button>)}
        {ids.length < MORE_MAX && <p className="pick-also-often">{[...new Set([...(OFTEN[event] ?? []), ...COMMON])].filter(can).slice(0, 6).map((id) => <button key={id} type="button" onClick={() => setMore([...ids, id])}>{eventLabel(id)}</button>)}</p>}
        {ids.length < MORE_MAX && (
          <label>{tidy(ids.length ? '还可以再加一件，别的事在这里找' : `和「${eventLabel(event)}」同一天办，别的事在这里找`)}
            <select value="" onChange={(e) => e.target.value && setMore([...ids, e.target.value as EventId])}>
              <option value="">选一件事</option>
              {EVENT_GROUPS.map((g) => ((l) => l.length > 0 && <optgroup key={g.label} label={g.label}>{l.map((id) => <option key={id} value={id}>{eventLabel(id)}</option>)}</optgroup>)(g.ids.filter(can)))}
            </select>
          </label>
        )}
        {ids.length > 0 && !r.error && !rows && <p className="alm-why-note" role="status">{tidy('正在合看这个月…')}</p>}
        {!!r.error && <p className="alm-why-note" role="alert">{errText(r.error, '择日')}<button type="button" className="dj-inline" onClick={r.retry}>重试</button></p>}
        {rows && <>
          <p className="pick-mine-say" role="status">{tidy(ok.length ? `${Number(month.slice(5))}月${say}都${ok[0].days.some((d) => tierOf(d) === '平') ? '能办' : '合适'}的有 ${ok.length} 天，好的在前：` : rows.length ? `${Number(month.slice(5))}月没有${say}都合适的日子，最接近的是这天：` : `${Number(month.slice(5))}月没有日子可以比了。`)}</p>
          <ol>{(ok.length ? ok : rows.slice(0, 1)).map((x) => <li key={x.date}><button type="button" onClick={() => pick(x.date)}><span className="d"><b>{cn(x.date)}</b></span>{tiers(x.days)}</button></li>)}</ol>
          {!ok.length && <button type="button" className="dj-inline" onClick={next}>看下个月<span className="go" aria-hidden="true"> ›</span></button>}
        </>}
      </>}
    </section>
  );
}
