/**
 * 日子有限制时用的两块（第十轮）：
 * MyDays——「我只有这几天能办」（p06-2、p06-8、p07-4、p12-1、p16-2、p29-5、p16-4）：在月历上圈几天，凶的也列，排出先后、最好的钟点、定等级的那一条。
 * WhichDay——考试、签约、出行这类日子由别人定的（p06-1、p28-6、p28-7、p35-5、p07-2）：先问哪天，再给前后几天里相对好的一天和钟点。
 * 等级、时辰都从服务器给的那一天取，这里只排先后、换说法。
 */
import { cloneElement, useState, type ReactNode } from 'react';
import { noHourDay, nowClock, tierOf, URGENT_SANG, type AlmanacBasisAnswer, type AlmanacJudgedData, type EventId } from '../domain/almanacShared';
import { dayReason, orderMine, type whichDay } from '../domain/decisive';
import { elseWho, fixedDay, folkGo, graveWait, sayYear } from '../domain/calendarShare';
import { eachWhy, fewCompare, folkLead, folkName, lightest, sharedSpan } from '../domain/fewDays';
import { dayOf, mdOf, yearsIn } from '../domain/familyDays';
import { leadWhy } from '../domain/rank';
import { AddToCalendar } from './AddToCalendar';
import { dayYear, useRemote, WEEK } from './common';
import { DateBox } from './DateBox';
import { ShareButtons } from './ShareButtons';
import { endR, tidy } from './tidy';
import { MINE_MAX } from './pickedBits';

/** 前几名才写钟点（每天要另取时辰），其余收起来只列等级。 */
const TOP6 = 6;
type Hour = (b: AlmanacBasisAnswer) => { t: string; say: string };
type Opts = { single?: boolean; owners?: Record<string, string>; jiaWord?: string; grave?: boolean; cert?: boolean };
const cn = (d: string) => dayOf(d, nowClock().day);
const wk = (d: string) => `周${WEEK[new Date(`${d}T12:00:00Z`).getUTCDay()]}`;

export function MyDays({ ev = '', was, fixed, still, days, on = false, setOn, clear, remove, pick, loadKey, load, judge, addRange, min = '', max = '', hour, opts, doWhat, note, banquet, retryText, out, hint, share, ics }: { /** 哪件事：清明立碑、初一拜神这类照习俗去的日子排在头里 */ ev?: string; /** 圈的时候看的是另一件事：它叫什么 */ was?: string; /** 不用圈的一段：「国庆这 7 天」（N25f-1）；免费的也能看，每天差在哪本来就不收费（D-0039） */ fixed?: string; /** 日子改不了、照常去的那一句（goAnyway，D-0039）；别的事为空 */ still?: string; /** 每一天自己的「加到日历」（第十一轮 r37-5：上面那颗加的是正看着的那天，容易加错） */ ics?: (j: AlmanacJudgedData, /** 只取了前几天的时辰 */ b?: AlmanacBasisAnswer) => Parameters<typeof AddToCalendar>[0]; /** 没填出生年月日时提醒一句（p12-N1） */ hint?: string; /** 发给家里人：称呼照分享的叫法，链接只带这件事（p12-N3） */ share: { opts: Opts; url: string }; /** 圈的都不好时，另给最近的好日子（第十一轮，D-0038 第五节） */ out?: ReactNode;
  days: string[]; on?: boolean; setOn?: (v: boolean) => void; clear?: () => void; remove?: (d: string) => void; pick: (d: string) => void;
  loadKey: string; load: (d: string) => Promise<AlmanacBasisAnswer>; /** 这几天的等级，按月一次取回 */ judge: (ds: string[]) => Promise<AlmanacJudgedData[]>; /** 从哪天到哪天整段圈上 */ addRange?: (a: string, b: string) => void; min?: string; max?: string; hour: Hour; opts: Opts; doWhat: string; note?: (d: string) => string; banquet?: boolean; retryText: (e: unknown) => string;
}) {
  const yr = yearsIn(days, nowClock().day), cn = (d: string) => `${yr(d)}${mdOf(d)}`; // 有一天写了年份，就都写（盲审二 s03m-11）
  const TOP = fixed ? 10 : TOP6; // 一个长假最多九天，全列
  const key = days.length ? `mine:${loadKey}:${days.join(',')}` : null;
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [all, setAll] = useState(false);
  const [none, setNone] = useState(false);
  const r = useRemote(key, () => judge(days));
  const all0 = orderMine((r.data ?? []).filter((d) => days.includes(d.date))), folk = (d: AlmanacJudgedData) => (fixed ? '' : folkName(ev, d)), jie = (d: AlmanacJudgedData) => !!folk(d) && !!fixedDay(d.cautions);
  const list = [...all0.filter(jie), ...all0.filter((d) => folk(d) && !jie(d)), ...all0.filter((d) => !folk(d))];
  const first = list.slice(0, TOP).map((d) => d.date);
  const hrKey = first.length && r.dataKey === key ? `mineh:${loadKey}:${first.join(',')}` : null;
  const hr = useRemote(hrKey, () => Promise.all(first.map(load)));
  const at = new Map((hr.data ?? []).map((x) => [x.judged?.date ?? '', x]));
  const top = list[0];
  const led = folkLead(fixed ? '' : ev, fixed ? [] : list, cn), bad = !led && top && /凶/.test(tierOf(top));
  // 第十轮复测 p12-N1：等级一样的，写明排前的好在哪（填了生日次序会变，也看得出为什么）
  const why = (o: Opts) => (!led && list.length > 1 && tierOf(list[1]) === tierOf(top) ? leadWhy(top, list.filter((d) => noHourDay(d) === noHourDay(top)), undefined, undefined, o.owners).replace(/^另有 \d+ 天也是[^（]*（[^）]*），/, '同等级里，') : '');
  const hourSay = (j: AlmanacJudgedData) => (banquet ? '开席不用挑时辰' : ((x) => (x ? hour(x).say : ''))(at.get(j.date)));
  const shared = fixed ? sharedSpan(list) : '', whyOf = (j: AlmanacJudgedData, o: Opts) => (folk(j) ? `${folk(j)}，${ev === 'kaiye' ? '老店年后开门，' : ''}${folkGo(ev, folk(j))}；${ev === 'kaiye' ? '新店头一次开张的' : elseWho(ev)}：${tierOf(j)}` : fixed ? eachWhy(j, dayReason(j, o), shared) : dayReason(j, o));
  const lead = !top ? '' : led ? led : fixed ? fewCompare(fixed, list, days[0], '', lightest(list) === top ? why(opts).replace(/^同等级里，/, '') : '') : bad
    ? opts.grave ? `${list.length > 1 ? `这几天都不算好，${cn(top.date)}相对好一点` : `${cn(top.date)}不算好`}；${ev && !URGENT_SANG.has(ev as EventId) ? graveWait(ev) /* 扫墓、立碑不急 */ : '丧事不能等的，请和懂行的人、家里长辈商量。'}` : `${list.length > 1 ? `这几天都不算好日子，${cn(top.date)}相对好一点` : `${cn(top.date)}不算好日子`}。${still ? `${still}，挑下面写的钟点就行` : '只能在这几天里办的，挑下面写的钟点'}。`
    : list.length < 2 ? '' : /凶/.test(tierOf(list[1])) ? `选${cn(top.date)}${tierOf(top) === '平' ? '，不好不坏，能用；其余的都不宜。' /* 自己也只是「平」的，不说「其余的不算」（盲审五 w16m-9） */ : '，其余的都不算好日子。'}` : `先选${cn(top.date)}，再选${cn(list[1].date)}。`;
  const text = () => [`${doWhat}，${fixed ? '' : `圈出来的 ${list.length} 天：`}${lead}${!fixed && why(share.opts) ? `${why(share.opts)}。` : ''}`, ...list.slice(0, TOP).map((j) => `${cn(j.date)}（${wk(j.date)}）${jie(j) ? '' : tierOf(j)}：${hourSay(j) && `${hourSay(j)}。`}${sayYear(whyOf(j, share.opts), j.date) /* 发出去的一律写哪一年 */}`), ...(list.length > TOP ? [`其余：${list.slice(TOP).map((j) => `${cn(j.date)}${tierOf(j)}`).join('、')}`] : []), share.url.replace(/&m=.*$/, '') + `&m=${top.date.slice(0, 7)}&d=${top.date}` /* 点开就是排头一天的那天，不是一张没圈过的月历（盲审五 w48m-14） */].join('\n');
  return (
    <section className="pick-mine" aria-label={fixed ?? '我只有这几天能办'}>
      {!fixed && <button type="button" className="pick-mine-go" aria-pressed={on} onClick={() => { setNone(on && !days.length); if (!on || days.length) setOn?.(!on); }}>{on ? '圈好了' : days.length ? '改圈的日子' : '我只有这几天能办'}</button>}
      {!days.length && !on && <small>{tidy('把能办的几天圈出来，替你排先后，不好的也排。')}</small>}
      {on && <p className="alm-why-note" role="status">{tidy(days.length >= MINE_MAX ? `已圈 ${MINE_MAX} 天，最多圈这么多。` : `${days.length ? `已圈 ${days.length} 天。` : none ? '还没圈日子。' : ''}在月历上圈。` /* 怎么圈，月历上头那句说了（盲审六 x24m-21） */)}</p>}
      {on && days.length < MINE_MAX && <div className="pick-range">{/* 第十一轮 r10-4：寒假三十几天，给头尾两天就行 */}
        <label>从<DateBox value={a} min={min} max={max} onChange={(e) => setA(e.target.value)} /></label>
        <label>到<DateBox value={b} min={min} max={max} onChange={(e) => setB(e.target.value)} /></label>
        <button type="button" disabled={!a || !b} onClick={() => { addRange?.(...(a < b ? [a, b] : [b, a]) as [string, string]) /* 填反了替他倒过来（盲审七 y33f-10） */; setA(''); setB(''); }}>整段圈上</button>
      </div>}
      {days.length > 0 && (
        <>
          <h3 aria-level={2}>{fixed ? tidy(fixed) : '我只有这几天能办'}{list.length > 1 && <small>{tidy('好的在前')}</small>}</h3>
          {was && <p className="alm-why-note">{tidy(`这几天是看「${was}」时圈的，这件事也先按它们比；不用了，点下面「全部去掉」。`)}</p> /* 换了事项还带着，不说像冒出来的（盲审五 w33m-2） */}
          {(r.loading || hr.loading) && <p className="alm-why-note" role="status">正在比这几天…</p>}
          {!!(r.error || hr.error) && <p className="alm-why-note" role="alert">{retryText(r.error || hr.error)}<button type="button" className="dj-inline" onClick={r.error ? r.retry : hr.retry}>重试</button></p>}
          {lead && <p className="pick-mine-say">{tidy(`${lead}${!fixed && why(opts) ? `${why(opts)}。` : ''}`)}</p>}
          {hint && list.length > 1 && <p className="alm-why-note">{tidy(hint)}</p>}
          {bad && out && <p className="pick-mine-say">{out}</p>}
          <ol>
            {list.slice(0, all ? undefined : TOP).map((j) => {
              const n = note?.(j.date);
              return (
                <li key={j.date}>
                  <button type="button" onClick={() => pick(j.date)}>
                    <span className="d"><b>{cn(j.date)}</b><small>{wk(j.date)}{n}</small><span className="go" aria-hidden="true"> ›</span></span>
                    <em className="seal" data-lv={jie(j) ? '平' : tierOf(j)}>{jie(j) ? '节令' /* 和月历那格同一枚 */ : tierOf(j)}</em>
                    <span className="t">
                      <span>{tidy(hourSay(j))}</span>
                      <small>{tidy(dayYear(whyOf(j, opts), j.date), 6)}</small>
                    </span>
                  </button>
                  {ics && <span className="pick-mine-acts"><AddToCalendar {...ics(j, at.get(j.date))} label="加到日历" /><button type="button" className="dj-inline" aria-label={`去掉${cn(j.date)}`} onClick={() => remove?.(j.date)}>去掉</button></span>}
                </li>
              );
            })}
          </ol>
          {list.length > TOP && <button type="button" className="dj-inline" aria-expanded={all} onClick={() => setAll(!all)}>{all ? `只看前 ${TOP} 天` : `另外 ${list.length - TOP} 天也看`}</button>}
          {list.length === 1 && !r.loading && <p className="alm-why-note">{tidy('再圈一两天，就能排先后。')}</p>}
          {list.length > 1 && <ShareButtons text={text} />}
          {clear && <p style={{ marginTop: 16 }}><button type="button" className="dj-inline" onClick={clear}>全部去掉</button></p> /* 离「复制文字」远一点，免得点错清空（盲审三 t03m-18） */}
        </>
      )}
    </section>
  );
}

/** found：前后三天（没定的往后 7 天）比下来的结果（decisive.ts whichDay）。 */
export function WhichDay({ ask, value, min, max, go, found, picked, loadKey, load, hour, act, extra, free, still }: { /** 日子改不了、照常去的那一句（goAnyway，D-0039）；签约为空，直接写等级 */ still: string; /** 免费：填了哪天，先回答这件事照常去，不比前后几天 */
  free?: string; ask: string; value: string; min: string; max: string; go: (d: string) => void; found?: ReturnType<typeof whichDay> | { show: AlmanacJudgedData; kind: 'go' }; picked?: AlmanacJudgedData;
  loadKey: string; load: (d: string) => Promise<AlmanacBasisAnswer>; hour?: Hour; act: string; extra?: ReactNode;
}) {
  // 定了哪天的：前后有更好的才说那一天，没有就给定的这天的钟点
  const show = found?.show;
  const q = useRemote(show && hour ? `near:${loadKey}:${show.date}` : null, () => load(show!.date));
  const h = show && hour && q.dataKey === `near:${loadKey}:${show.date}` && q.data ? hour(q.data) : null;
  const at = !h ? '' : h.t ? `，${found?.kind === 'none' ? '' : '那天'}${act}挑${h.t}${act === '出门' ? '（按离开家门的时间算）' : ''}` /* 第十一轮 r29-1：说清是哪天的时辰；r08-7：几点出门按离家算 */ : h.say && `；${h.say}`; // 没有好时辰的，写最能用的那个
  const p3 = picked && `${cn(picked.date)}是${tierOf(picked)}，前后三天`;
  const tail = `${at}。`, btn = show && <button key="b" type="button" className="dj-inline" onClick={() => go(show.date)}>{endR(`${cn(show.date)}（${wk(show.date)}，${tierOf(show)}）`)}</button>;
  // 日子后面的逗号、句号跟着日子走：按钮是一整块，不锁住就掉到下一行行首（003-3）
  const end = [<span key="e" style={{ whiteSpace: 'nowrap' }}>{btn && cloneElement(btn, { style: { whiteSpace: 'normal' } })}{tail[0]}</span>, tail.slice(1)];
  return (
    <div className="pick-which">
      <label>{ask}<DateBox value={value} min={min} max={max} onChange={(e) => { const v = e.target.value; if (v >= min && v <= max) go(v); }} />{!value && <small>{tidy('点框选日期，也可以直接点月历')}</small>}</label>
      {show && found && <p>{tidy(found.kind === 'go' ? `${cn(show.date)}（${wk(show.date)}）：${still}${at}。` /* 考试、看病：不比前后几天（D-0042） */ : !still && p3 && found.kind !== 'week' ? [found.kind === 'none' ? `${p3}${/凶/.test(tierOf(show)) ? '也没有好日子' : '没有更好的'}` : `${p3}${found.kind === 'ahead' ? '等级都不比它高，同级里排前一点的是' : '最好的是'}`, ...(found.kind !== 'none' ? end : [tail])]
        : found.kind === 'none' ? `${cn(show.date)}前后三天${/凶/.test(tierOf(show)) ? '也没有好日子，不用改，照常去' /* r08-3：不指去另一个凶日 */ : '没有更好的，照常去'}${at}。`
        : [found.kind === 'week' ? (/凶/.test(tierOf(show)) ? '往后 7 天都不算好，相对轻一点的是' : '往后 7 天里相对好的是')
          : found.kind === 'ahead' ? `${cn(picked!.date)}前后三天没有等级更高的，照常去就行；能挪的，` : `日子定了的照常去；能挪一两天的，${cn(picked!.date)}前后更好的是`, ...(found.kind === 'ahead' ? [btn, '在同级里排前一点', tail] : end)])}</p>}
      {free && value && !show && <p>{tidy(`${cn(value)}（${wk(value)}）：${free}`)}</p>}
      {extra}
    </div>
  );
}
