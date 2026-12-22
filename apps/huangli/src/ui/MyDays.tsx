/**
 * 日子有限制时用的两块（第十轮）：
 * MyDays——「我只有这几天能办」（p06-2、p06-8、p07-4、p12-1、p16-2、p29-5、p16-4）：在月历上圈几天，凶的也列，排出先后、最好的钟点、定等级的那一条。
 * WhichDay——考试、签约、出行这类日子由别人定的（p06-1、p28-6、p28-7、p35-5、p07-2）：先问哪天，再给前后几天里相对好的一天和钟点。
 * 等级、时辰都从服务器给的那一天取，这里只排先后、换说法。
 */
import type { ReactNode } from 'react';
import { noHourDay, tierOf, TIERS, type AlmanacBasisAnswer, type AlmanacJudgedData } from '../domain/almanacShared';
import { dayReason, orderMine } from '../domain/decisive';
import { useRemote, WEEK } from './common';
import { tidy } from './tidy';

export const MINE_MAX = 12;
type Hour = (b: AlmanacBasisAnswer) => string;
type Opts = { single?: boolean; owners?: Record<string, string>; jiaWord?: string; grave?: boolean };
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const wk = (d: string) => `周${WEEK[new Date(`${d}T12:00:00Z`).getUTCDay()]}`;

export function MyDays({ days, on, setOn, clear, remove, pick, loadKey, load, hour, opts, doWhat, note, banquet, retryText, out }: { /** 圈的都不好时，另给最近的好日子（第十一轮，D-0038 第五节） */ out?: ReactNode;
  days: string[]; on: boolean; setOn: (v: boolean) => void; clear: () => void; remove: (d: string) => void; pick: (d: string) => void;
  loadKey: string; load: (d: string) => Promise<AlmanacBasisAnswer>; hour: Hour; opts: Opts; doWhat: string; note?: (d: string) => string; banquet?: boolean; retryText: (e: unknown) => string;
}) {
  const key = days.length ? `mine:${loadKey}:${days.join(',')}` : null;
  const r = useRemote(key, () => Promise.all(days.map(load)));
  const got = (r.data ?? []).filter((x): x is AlmanacBasisAnswer & { judged: AlmanacJudgedData } => !!x.judged && days.includes(x.judged.date));
  const at = new Map(got.map((x) => [x.judged.date, x]));
  const list = orderMine(got.map((x) => x.judged));
  const top = list[0];
  const bad = top && /凶/.test(tierOf(top));
  return (
    <section className="pick-mine" aria-label="我只有这几天能办">
      <button type="button" className="pick-mine-go" aria-pressed={on} onClick={() => setOn(!on)}>{on ? '圈好了' : days.length ? '改圈的日子' : '我只有这几天能办'}</button>
      {!days.length && !on && <small>{tidy('把能办的几天圈出来，替你排先后，凶的也排。')}</small>}
      {on && <p className="alm-why-note" role="status">{tidy(days.length >= MINE_MAX ? `已圈 ${MINE_MAX} 天，最多圈这么多。` : '点月历上能办的日子，再点一下就取消；可以翻到别的月份接着圈。')}</p>}
      {days.length > 0 && (
        <>
          <h3>我只有这几天能办{list.length > 1 && <small>{tidy('好的在前')}</small>}</h3>
          {r.loading && <p className="alm-why-note" role="status">正在比这几天…</p>}
          {!!r.error && <p className="alm-why-note" role="alert">{retryText(r.error)}<button type="button" className="dj-inline" onClick={r.retry}>重试</button></p>}
          {list.length > 1 && <p className="pick-mine-say">{tidy(bad
            ? opts.grave ? `这几天都不算好，${cn(top.date)}相对好一点；丧事不能等的，请和师傅商量。` : `这几天都不算好日子，${cn(top.date)}相对好一点。日子改不了的照常${doWhat}，挑下面写的钟点就行。`
            : /凶/.test(tierOf(list[1])) ? `选${cn(top.date)}，其余的都不算好日子。` : `先选${cn(top.date)}，再选${cn(list[1].date)}。`)}</p>}
          {list.length === 1 && bad && <p className="pick-mine-say">{tidy(opts.grave ? `${cn(top.date)}不算好；丧事不能等的，请和师傅商量。` : `${cn(top.date)}不算好日子。日子改不了的照常${doWhat}，挑下面写的钟点就行。`)}</p>}
          {bad && out && <p className="pick-mine-say">{out}</p>}
          <ol>
            {list.map((j) => {
              const t = hour(at.get(j.date)!);
              const n = note?.(j.date);
              return (
                <li key={j.date}>
                  <button type="button" onClick={() => pick(j.date)}>
                    <span className="d"><b>{cn(j.date)}</b><small>{wk(j.date)}{n}</small></span>
                    <em className="seal" data-lv={tierOf(j)}>{tierOf(j)}</em>
                    <span className="t">
                      <span>{tidy(banquet ? '开席不用挑时辰' : t && !noHourDay(j) ? `钟点挑${t}` : '白天没有好时辰')}</span>
                      <small>{tidy(dayReason(j, opts), 6)}</small>
                    </span>
                  </button>
                  <button type="button" className="dj-inline" aria-label={`去掉${cn(j.date)}`} onClick={() => remove(j.date)}>去掉</button>
                </li>
              );
            })}
          </ol>
          {list.length === 1 && !r.loading && <p className="alm-why-note">{tidy('再圈一两天，就能排先后。')}</p>}
          <button type="button" className="dj-inline" onClick={clear}>全部清掉</button>
        </>
      )}
    </section>
  );
}

/** 相对好的一天：能用的钟点优先，要对方上班的事先挑工作日，再照同一套先后。 */
export function nearBest(days: AlmanacJudgedData[], office?: (d: string) => boolean): AlmanacJudgedData | undefined {
  const work = office ? days.filter((d) => office(d.date)) : days;
  const pool = work.length ? work : days;
  const timed = pool.filter((d) => !noHourDay(d));
  return orderMine(timed.length ? timed : pool)[0];
}

export function WhichDay({ ask, value, min, max, go, near, picked, loadKey, load, hour, act, extra }: {
  ask: string; value: string; min: string; max: string; go: (d: string) => void; near?: AlmanacJudgedData; picked?: AlmanacJudgedData;
  loadKey: string; load: (d: string) => Promise<AlmanacBasisAnswer>; hour: Hour; act: string; extra?: ReactNode;
}) {
  // 定了哪天的：前后有更好的才说那一天，没有就给定的这天的钟点
  const better = !!near && (!picked || TIERS.indexOf(tierOf(near)) < TIERS.indexOf(tierOf(picked)));
  const show = better ? near : picked;
  const q = useRemote(show ? `near:${loadKey}:${show.date}` : null, () => load(show!.date));
  const t = show && q.dataKey === `near:${loadKey}:${show.date}` && q.data ? hour(q.data) : '';
  return (
    <div className="pick-which">
      <label>{ask}<input type="date" value={value} min={min} max={max} onChange={(e) => { const v = e.target.value; if (v >= min && v <= max) go(v); }} />{!value && <small>{tidy('点框选日期，也可以直接点月历')}</small>}</label>
      {show && <p>{tidy(!better ? `${cn(show.date)}前后三天没有更好的，照常去${t ? `，${act}挑${t}` : ''}。` : [picked ? `能挪一两天的，${cn(picked.date)}前后${/凶/.test(tierOf(show)) ? '相对轻一点' : '更好'}的是` : /凶/.test(tierOf(show)) ? '往后 7 天都不算好，相对轻一点的是' : '往后 7 天里相对好的是', <button key="b" type="button" className="dj-inline" onClick={() => go(show.date)}>{`${cn(show.date)}（${wk(show.date)}，${tierOf(show)}）`}</button>, t ? `，${act}挑${t}。` : '。'])}</p>}
      {extra}
    </div>
  );
}
