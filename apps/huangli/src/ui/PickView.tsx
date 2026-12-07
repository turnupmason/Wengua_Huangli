/**
 * 按事选日（迁自 Wengua_Meihua@1549c7c apps/mobile/src/ui/AlmanacSheet.tsx 的 AlmanacPage，排版与配色沿用）。
 *
 * 与旧版的差别（2026-12-06）：
 * 1. 跨月详情错位：切月后选中新月第一个候选日；无候选时清空详情，可手动点日（domain/selection.ts）。
 * 2. 会员状态分四种（services/entitlement.ts）：查询中可以先选事项，确认会员后自动生效；不再一点就弹开通页。
 * 3. 选完事项，当前屏幕底部常驻「本月 N 个候选 · 看候选」条，点了跳到候选列表。
 * 4. 详情先说「这一天对你选的事如何」，展开再看建除、二十八宿、九星等；通用日评与专项判断分开写依据。
 * 5. 日历上吉凶兼用文字（上吉／次吉／平／✕；诸书合看的综合等级），不只靠颜色；可分享给家人。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ZODIAC, compareZonghe, isGood, tierOf, ymd, type AlmanacBasisAnswer, type AlmanacDuizhao, type AlmanacCellData, type AlmanacEventAnswer, type AlmanacJudgedData, type Couple, type EventId, type Zhu, menXiang, zhuKey } from '../domain/almanacShared';
import { keepsSelection, selectionForMonth, shiftMonth } from '../domain/selection';
import { shareText } from '../domain/share';
import { isInternal, plainCaution, plainVotes, plainYxj, plainZonghe } from '../domain/plain';
const shown = (c: string) => !isInternal(c);
import { rankMonth } from '../domain/rank';
import { AlmanacLocked, fetchBasis, fetchEvent, fetchMonth } from '../services/api';
import type { EntitlementState } from '../services/entitlement';
import { JiaCard } from './JiaCard';
import { useJia, zhuOf } from '../services/jia';
import { AlmanacLeaf, AlmanacLock, EventPicker, HourClock, HourList, RankCard, WEEK, eventLabel, levelText, useRemote, weekday } from './common';

type Judged = AlmanacJudgedData;

export interface PickRoute {
  event: EventId | 'all';
  month: string;
  date: string | null;
  bride: string;
  groom: string;
}

interface Cell extends AlmanacCellData {
  inMonth: boolean;
  day: number;
  weekend: boolean;
  judged: Judged | null;
}

const animalOf = (zhi: string) => ZODIAC.find((z) => z.zhi === zhi)?.animal ?? '';

export function PickView({ entitlement, onRetryEntitlement, initial, onRoute }: { entitlement: EntitlementState; onRetryEntitlement: () => void; initial: PickRoute; onRoute: (r: PickRoute) => void }) {
  const todayStr = ymd(new Date());
  const [month, setMonth] = useState(initial.month);
  const [selected, setSelected] = useState<string | null>(initial.date);
  // 等这个月的结果到了再自动选日：'month' 切了月（旧选中日已清空），'event' 换了事项（已选日是候选就保留）。
  const [autoPick, setAutoPick] = useState<null | 'month' | 'event'>(initial.date === null ? 'month' : null);
  const [event, setEvent] = useState<EventId | 'all'>(initial.event);
  const [bride, setBride] = useState(initial.bride);
  const [groom, setGroom] = useState(initial.groom);
  const member = entitlement === 'member';
  const couple: Couple | undefined = bride && groom ? { bride, groom } : undefined;
  const [jia] = useJia();
  const zhu = zhuOf(jia);
  const needCouple = event === 'jiaqu' && !couple;
  const marking = event !== 'all' && !needCouple;
  const [y, m] = month.split('-').map(Number);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => onRoute({ event, month, date: selected, bride, groom }), [event, month, selected, bride, groom]); // eslint-disable-line react-hooks/exhaustive-deps

  // 月历（免费）与所选之事的吉凶（会员），都从服务器取。查询中或免费时不取会员内容。
  const monthData = useRemote<AlmanacCellData[]>(`month:${month}`, () => fetchMonth(month));
  const eventKey = marking && member ? `${month}:${event}:${couple ? couple.bride + couple.groom : ''}:${zhuKey(zhu)}` : null;
  const eventData = useRemote<AlmanacEventAnswer>(eventKey, () => fetchEvent(month, event as EventId, couple, zhu));
  const eventReady = marking && member && eventData.dataKey === eventKey && !!eventData.data;
  const byDate = useMemo(() => new Map((eventReady ? eventData.data!.days : []).map((d) => [d.date, d])), [eventReady, eventData.data]);
  const cells: Cell[] = (monthData.data ?? []).map((c) => {
    const wd = weekday(c.date);
    return { ...c, inMonth: c.date.slice(0, 7) === month, day: Number(c.date.slice(8)), weekend: wd === 0 || wd === 6, judged: marking ? byDate.get(c.date) ?? null : null };
  });
  const sameMonth = (monthData.data?.[10]?.date ?? '').slice(0, 7) === month;
  // 综合评级（1.13.0 起）：上吉、次吉、平为候选，好的在前。
  const good = eventReady ? eventData.data!.days.filter(isGood).sort(compareZonghe) : [];
  const nextGood = eventReady && !good.length ? eventData.data!.nextGood : null;
  const rank = useMemo(() => rankMonth(eventReady ? eventData.data!.days : []), [eventReady, eventData.data]);
  const bestDates = new Set(rank.best.map((d) => d.date));
  const selJudged = selected && marking ? byDate.get(selected) ?? null : null;
  const yearWarn = eventReady ? eventData.data!.yearWarn : [];
  const waitingMember = marking && entitlement === 'checking';

  // 切月（或换事项）后：等这个月的结果到了再选日，保证月历、列表、详情、分享指向同一天。
  useEffect(() => {
    if (!autoPick) return;
    if (marking && member && !eventReady) return; // 候选未到
    if (marking && !member && entitlement === 'checking') return;
    const candidates = good.map((d) => d.date);
    if (autoPick === 'event') {
      // 已选日是候选、或本月没有候选（让人看清为什么不宜）时保留。
      if (!(selected && selected.startsWith(month) && (candidates.includes(selected) || !candidates.length))) setSelected(selectionForMonth(month, { marking: true, candidates, today: todayStr }) ?? selected);
    } else setSelected(selectionForMonth(month, { marking: marking && member, candidates, today: todayStr }));
    setAutoPick(null);
  }, [autoPick, marking, member, eventReady, month, entitlement]); // eslint-disable-line react-hooks/exhaustive-deps

  const goMonth = (target: string) => {
    if (target === month) return;
    setMonth(target);
    if (!keepsSelection(selected, target)) {
      setSelected(null);
      setAutoPick('month');
    }
  };
  const goDate = (date: string) => {
    setMonth(date.slice(0, 7));
    setSelected(date);
    setAutoPick(null);
  };
  const pick = (id: EventId | 'all') => {
    setEvent(id);
    // 换了事项：若已选日不在候选里，等新候选到了自动选第一个；已选日仍保留到那时。
    if (id !== 'all') setAutoPick((a) => a ?? 'event');
  };
  const years = Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 3 + i);
  if (!years.includes(y)) years.push(y);

  const showBar = marking && (eventReady || waitingMember);

  return (
    <div className="alm-page">
      <header className="alm-pagehead">
        <div>
          <p className="alm-kicker">按事选日</p>
          <h2>要看什么事？</h2>
        </div>
      </header>

      <div className="alm-pick">
        <p className="alm-label">
          <b>选一件要办的事{entitlement !== 'member' && <span className="alm-member-tag">会员</span>}</b>
          日历上会标出宜办的日子，每个候选日都写明理由；只看黄历，就看每天的宜忌（免费）。
        </p>
        <EventPicker
          value={event}
          onPick={pick}
          radio
          locked={!member}
          lead={<button type="button" role="radio" aria-checked={event === 'all'} className={event === 'all' ? 'on' : ''} onClick={() => pick('all')}>只看黄历</button>}
        />
        <JiaCard />
        {event === 'jiaqu' && (
          <div className="alm-couple">
            <label>
              <span>女方生肖</span>
              <select value={bride} onChange={(e) => setBride(e.target.value)} aria-label="女方生肖">
                <option value="">请选择</option>
                {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
              </select>
            </label>
            <label>
              <span>男方生肖</span>
              <select value={groom} onChange={(e) => setGroom(e.target.value)} aria-label="男方生肖">
                <option value="">请选择</option>
                {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
              </select>
            </label>
            <p className="alm-src">会查女方出嫁的吉利月份、按女方生肖不宜嫁娶的日子、亥日不嫁娶、今天和双方生肖是否相冲相害，以及当天的九星。这几项只有《玉匣记》按双方生肖逐条查，所以婚嫁时《玉匣记》说不宜的日子，别的书再说可以也不算好日子。</p>
          </div>
        )}
        {event !== 'all' && entitlement === 'checking' && <p className="alm-state" role="status">正在确认会员资格…确认后自动标出{eventLabel(event)}的日子，不用重新选。</p>}
        {event !== 'all' && entitlement === 'error' && (
          <p className="alm-state is-error" role="alert">
            会员资格暂时查不到，免费内容照常可看。<button type="button" onClick={onRetryEntitlement}>重试</button>
          </p>
        )}
        {event !== 'all' && entitlement === 'free' && (
          <AlmanacLock title={`为${eventLabel(event)}选日子`} text="会员可以按事选日：本月每天对这件事的吉凶、入选理由、不宜的原因，以及每一条所依的原文。每日宜忌、冲煞与月历照常免费。" />
        )}
        {yearWarn.map((w) => <p key={w} className="alm-warnline">⚠ {w}</p>)}
      </div>

      <div className="alm-calwrap">
        <div className="alm-cal">
          <div className="alm-calhead">
            <button type="button" className="alm-nav" onClick={() => goMonth(shiftMonth(month, -1))} aria-label="上个月">‹</button>
            <div className="alm-ym">
              <select value={y} onChange={(e) => goMonth(`${e.target.value}-${String(m).padStart(2, '0')}`)} aria-label="年">
                {years.map((yy) => <option key={yy} value={yy}>{yy}年</option>)}
              </select>
              <select value={m} onChange={(e) => goMonth(`${y}-${String(Number(e.target.value)).padStart(2, '0')}`)} aria-label="月">
                {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}月</option>)}
              </select>
            </div>
            <button type="button" className="alm-nav" onClick={() => goMonth(shiftMonth(month, 1))} aria-label="下个月">›</button>
            <button type="button" className="alm-today-btn" onClick={() => goDate(todayStr)} disabled={selected === todayStr}>今天</button>
          </div>
          <p className={`alm-calnote ${eventReady && !good.length ? 'is-empty' : ''}`} role="status">
            {!marking ? (
              needCouple ? '选好双方生肖，日历上就标出婚嫁吉日' : '绿点为黄道日，红点为百事忌日'
            ) : !member ? (
              entitlement === 'checking' ? '正在确认会员资格…' : '每日宜忌免费；为这件事选日需要会员'
            ) : !eventReady ? (
              eventData.error ? '择日暂时连不上，稍后再试' : <>正在为{eventLabel(event)}择日…</>
            ) : good.length ? (
              <>本月宜{eventLabel(event)} <b>{good.length}</b> 天，印章为吉</>
            ) : (
              <>
                本月没有宜{eventLabel(event)}的日子
                {nextGood ? <button type="button" onClick={() => goDate(nextGood)}>最近是{Number(nextGood.slice(0, 4)) !== y ? `${nextGood.slice(0, 4)}年` : ''}{Number(nextGood.slice(5, 7))}月{Number(nextGood.slice(8))}日 ›</button> : '，往后三年也没有合适的日子'}
                <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月 ›</button>
              </>
            )}
          </p>
          {eventReady && eventData.data!.shanBlock && zhu?.shan && (
            <p className="alm-why-note alm-shan-block">
              你家大门朝{menXiang(zhu.shan).dir}。按古法，房子这个朝向今年逢{eventData.data!.shanBlock.map((x) => `「${x}」（${SHA_PLAIN[x] ?? '当年凶神占了这个方向'}）`).join('、')}，一整年都不宜动土、装修、盖房这类事{nextGood ? '，上面已列出往后最近的好日子' : ''}。急着动工的，请择日师到现场看。
            </p>
          )}
          <div className={`alm-grid ${marking ? 'is-marking' : ''} ${sameMonth && (!marking || !member || eventReady) ? '' : 'is-loading'}`} role="grid" aria-busy={!sameMonth}>
            {!monthData.data && <p className="alm-wait alm-grid-wait">{monthData.error ? '日历暂时连不上，稍后再试' : '正在排这个月…'}</p>}
            {'一二三四五六日'.split('').map((w, i) => <span key={w} className={`alm-wk ${i >= 5 ? 'is-weekend' : ''}`}>{w}</span>)}
            {cells.map((c) => {
              const lv = c.judged ? tierOf(c.judged) : undefined;
              const ok = !!c.judged && isGood(c.judged);
              const cls = [
                'alm-cell',
                c.inMonth ? '' : 'is-out',
                c.weekend ? 'is-weekend' : '',
                c.date === todayStr ? 'is-today' : '',
                c.date === selected ? 'is-sel' : '',
                lv === '上吉' ? 'lv-top' : ok ? 'lv-yi' : lv ? 'lv-ji' : '',
              ].join(' ');
              return (
                <button key={c.date} type="button" className={cls} onClick={() => goDate(c.date)} aria-label={`${c.date}${lv ? ` ${lv}` : ''}${c.date === todayStr ? ' 今天' : ''}`} aria-pressed={c.date === selected}>
                  <b>{c.day}</b>
                  <small className={c.subKind ? `is-${c.subKind}` : ''}>{c.sub}</small>
                  {marking && lv ? ok ? <em className="seal">{lv}</em> : <em className="seal-x" aria-hidden="true">✕</em> : !marking && <i className={c.baishi ? 'dot is-ji' : c.huangdao ? 'dot is-yi' : 'dot'} />}
                </button>
              );
            })}
          </div>
          <div className="alm-legend">
            {marking && member ? (
              <>
                <span><em className="seal-key is-top">上吉</em>最好</span>
                <span><em className="seal-key">次吉</em>可用</span>
                <span><em className="seal-key">平</em>诸书有分歧</span>
                <span><em className="seal-x-key">✕</em>凶</span>
              </>
            ) : (
              <>
                <span><i className="dot is-yi" />黄道</span>
                <span><i className="dot is-ji" />百事忌</span>
                <span><i className="sq-today" />今天</span>
              </>
            )}
          </div>
        </div>

        {eventReady && <RankCard rank={rank} label={eventLabel(event)} scope="本月" onPick={goDate} />}

        {eventReady && good.length > 0 && (
          <div className="alm-list" ref={listRef} id="candidates">
            <h3>{y}年{m}月宜{eventLabel(event)}的日子（{good.length}，好的在前）</h3>
            <ul>
              {good.map((f) => (
                <li key={f.date}>
                  <button type="button" className={f.date === selected ? 'on' : ''} aria-pressed={f.date === selected} onClick={() => goDate(f.date)}>
                    <span className="d"><b>{Number(f.date.slice(8))}</b><small>周{WEEK[weekday(f.date)]}</small></span>
                    <span className="t">
                      <b>农历{f.lunarLabel} · {f.ganzhi}日</b>
                      {f.zonghe && <small>{plainVotes(f.zonghe)}</small>}
                      <small>{f.reasons.map(plainYxj).join('；') || `${f.jianchu}日`}</small>
                      {f.cautions.some(shown) && <small className="c">留意：{f.cautions.filter(shown).map(plainCaution).join('；')}</small>}
                    </span>
                    <span className="seals">
                      {bestDates.has(f.date) && <em className="seal is-best">最吉</em>}
                      <em className={`seal ${tierOf(f) === '上吉' ? 'is-top' : ''}`}>{tierOf(f)}</em>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="alm-side">
        {selected ? (
          <>
            <AlmanacLeaf date={selected} judged={selJudged} event={event} member={member} />
            <DayDetail date={selected} event={event} couple={couple} zhu={zhu} member={member} judged={selJudged} />
          </>
        ) : autoPick ? (
          <p className="alm-wait">正在找这个月的候选日…</p>
        ) : (
          <p className="alm-empty-detail">本月没有为{eventLabel(event)}标出的候选日。可以点日历上任意一天查看它的宜忌与不宜的原因，或看相邻月份。</p>
        )}
      </div>

      <p className="alm-foot">
        宜忌是把《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》五部古书的说法合起来看的。月份以节气为界（过了立春才算正月）。择日是传统民俗，只供参考。
      </p>

      {showBar && (
        <div className="alm-bar" role="region" aria-label="候选日">
          {waitingMember ? (
            <span>正在确认会员资格…</span>
          ) : (
            <>
              <span>
                {m}月宜{eventLabel(event)}：<b>{good.length}</b> 天
              </span>
              {good.length > 0 ? (
                <button type="button" onClick={() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>看候选 ↓</button>
              ) : (
                <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月 ›</button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** 所选那天：先说对所选的事如何，再展开看依据（会员；服务器查会员资格）。 */
function DayDetail({ date, event, couple, zhu, member, judged }: { date: string; event: EventId | 'all'; couple?: Couple; zhu?: Zhu; member: boolean; judged: Judged | null }) {
  const ev = event === 'all' || (event === 'jiaqu' && !couple) ? undefined : event;
  const key = member ? `${date}:${ev ?? ''}:${couple ? couple.bride + couple.groom : ''}:${zhuKey(zhu)}` : null;
  const remote = useRemote<AlmanacBasisAnswer>(key, () => fetchBasis(date, ev, couple, zhu));
  const { error, loading } = remote;
  // 不显示上一天的依据：换日期时，取到之前只显示「正在查」。
  const data = loading ? null : remote.data;
  const [copied, setCopied] = useState(false);
  const j = judged ?? data?.judged ?? null;
  const plain = j?.zonghe ? plainZonghe(j.zonghe) : null;
  const coupleLine = couple ? `女方属${animalOf(couple.bride)}，男方属${animalOf(couple.groom)}` : undefined;
  const share = async () => {
    const url = typeof location !== 'undefined' ? location.href : undefined;
    const text = shareText({ date, eventLabel: ev ? eventLabel(ev) : undefined, judged: j, coupleLine, url });
    try {
      if (navigator.share) await navigator.share({ title: '问卦•黄历', text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      /* 用户取消 */
    }
  };
  if (!member || error instanceof AlmanacLocked)
    return (
      <section className="alm-basis">
        <h3 className="alm-basis-title">这一天的依据</h3>
        <AlmanacLock title="为什么宜、为什么忌" text="建除、二十八宿、九星值日、彭祖百忌、吉神与百事忌日，这一天每一条宜忌所依的原文，逐条列出。" />
        <button type="button" className="alm-share" onClick={share}>{copied ? '已复制，可以粘贴给家人' : '把这一天告诉家人'}</button>
      </section>
    );
  const general = data?.rows.find((r) => r.k === '建除');
  const warns = data?.rows.filter((r) => r.k === '百事忌') ?? [];
  return (
    <section className={`alm-basis ${loading ? 'is-loading' : ''}`} aria-busy={loading}>
      {j && ev && (
        <div className={`alm-verdict ${isGood(j) ? 'is-yi' : 'is-ji'}`}>
          <p className="alm-verdict-head">
            这一天对「{eventLabel(ev)}」：{levelText(j)}
          </p>
          {plain && <p className="alm-verdict-sum">{plain.summary}。</p>}
          {j.zonghe?.xz && <XzBlock xz={j.zonghe.xz} />}
          <p className="alm-why-note"><b>《玉匣记》{j.level === '忌' ? '说不宜的原因' : '说可以的原因'}</b></p>
          {(j.level === '忌' ? j.ji : j.reasons).map((r) => (
            <p key={r}>{j.level === '忌' ? '✕' : '✓'} {plainYxj(r)}</p>
          ))}
          {j.level !== '忌' && j.ji.length === 0 && <p className="alm-why-note">· 没有犯这件事所忌，也没有碰上诸事不宜的日子</p>}
          {plain && plain.lines.length > 0 && (
            <>
              <p className="alm-why-note"><b>其他依据</b></p>
              {plain.lines.map((r) => <p key={r} className="alm-why-note">· {r}</p>)}
            </>
          )}
          {j.cautions.filter(shown).map((r) => (
            <p key={r} className="alm-why-note">· 留意：{plainCaution(r)}</p>
          ))}
          <details className="alm-orig">
            <summary>点击看原文与原始依据</summary>
            {j.zonghe?.why.map((r) => <p key={r}>{r}</p>)}
            {[...j.reasons, ...j.ji, ...j.cautions].map((r) => <p key={r}>{r}</p>)}
          </details>
        </div>
      )}
      {ev && general && (
        <div className="alm-scope">
          <p><b>不分什么事的一般吉凶</b>：今天是「{general.v.replace(/日$/, '')}」日，按传统的黄道黑道算{general.tag?.[0] === '黄道' ? '是黄道吉日' : general.tag?.[0] === '黑道' ? '是黑道日（不太吉利）' : `属于「${general.tag?.[0]}」的日子`}；{warns.length ? `碰上了${warns.map((w) => plainYxj(w.v).replace(/^今天是/, '')).join('、')}` : '没有碰上诸事不宜的凶日'}。</p>
          <p>上面的结论是把七部古书对「{eventLabel(ev)}」的说法合起来看的（《诹吉便览》依《协纪辨方书》编成，两书合算一票，共六票），其中《玉匣记》查的是它的「{sectionOf(ev)}」。</p>
          <p>古书神煞说法有宽有严，不必因一部书说凶就过分担心。择日传统上无论什么事，都要结合事主的八字与住宅房屋的坐向，以五行生克为主来定；这里看的只是日子本身。</p>
        </div>
      )}
      {ev && data?.xzHours && <XzHours hours={data.xzHours} />}
      {data?.duizhao && <Duizhao d={data.duizhao} ev={ev} />}
      {ev && data?.hours && (
        <div className="alm-hours">
          <HourClock hours={data.hours} caption={<>办「{eventLabel(ev)}」的十二时辰<b>综合</b>吉凶<small>按这件事重算；只作挑时辰参考，不改这一天的判定</small></>} />
          <details className="zl-item">
            <summary><b>时辰</b>点击看每个时辰为什么吉、为什么凶</summary>
            <div className="zl-body">
              {data.hoursNote && <p className="zl-explain">{data.hoursNote}</p>}
              <HourList hours={data.hours} />
            </div>
          </details>
        </div>
      )}
      <details className="alm-more">
        <summary>点击看建除、二十八宿、九星、彭祖百忌等细节</summary>
        {data ? (
          <dl className="alm-rows">
            {data.rows.map((r) => (
              <div key={r.k + r.v} className={r.k === '百事忌' ? 'is-warn' : ''}>
                <dt>{r.k}</dt>
                <dd>
                  <p className="alm-row-head">
                    {r.v && <b>{r.v}</b>}
                    {r.tag && <span className={`alm-tag ${r.tag[1] ? 'is-yi' : 'is-ji'}`}>{r.tag[0]}</span>}
                  </p>
                  {r.q && <p className="alm-quote">{r.q}</p>}
                  {r.src && <p className="alm-src">{r.src}</p>}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="alm-wait">{error ? '依据暂时连不上，稍后再试' : '正在查这一天的依据…'}</p>
        )}
      </details>
      <button type="button" className="alm-share" onClick={share}>{copied ? '已复制，可以粘贴给家人' : '把这一天告诉家人'}</button>
    </section>
  );
}

/** 诸书对照（ZHENGLI 11.4）：协纪、诹吉便览、鳌头、臞仙、董公、历学会通对这一天怎么说；都计入综合等级（D-0010）。 */
function Duizhao({ d, ev }: { d: AlmanacDuizhao; ev?: EventId }) {
  const lbl = ev ? eventLabel(ev) : '';
  const say = (v: string | null) => (v === '宜' ? `说可以${lbl}` : v === '忌' ? `说不宜${lbl}` : `没有提到${lbl}`);
  return (
    <section className="alm-duizhao">
      <h3 className="alm-basis-title">每部书怎么说</h3>
      {ev && !d.mapped && <p className="alm-why-note">「{lbl}」在这几部书的逐日表里找不到对应的说法，下面只列各书这天说宜做、忌做的事。</p>}
      <ul className="alm-books">
        {d.books.map((b) => (
          <li key={b.id}>
            <p className="alm-row-head">
              <b>《{b.short}》</b>
              {b.grade && <span className={`alm-tag ${/凶/.test(b.grade) ? 'is-ji' : 'is-yi'}`}>这天的等级：{b.grade}</span>}
              {ev && b.verdict && <span className={`alm-tag ${b.verdict === '忌' ? 'is-ji' : b.verdict === '宜' ? 'is-yi' : ''}`}>{say(b.verdict)}</span>}
            </p>
            {(b.yi.length > 0 || b.ji.length > 0 || b.jishen.length > 0 || b.xiongshen.length > 0) && (
              <details className="alm-orig">
                <summary>点击看这部书当天还说了什么</summary>
                {b.yi.length > 0 && <p>宜做的事：{b.yi.join('、')}</p>}
                {b.ji.length > 0 && <p>忌做的事：{b.ji.join('、')}</p>}
                {(b.jishen.length > 0 || b.xiongshen.length > 0) && <p>当天的吉神：{b.jishen.join('、') || '无'}；凶神：{b.xiongshen.join('、') || '无'}（神煞名照原书）</p>}
              </details>
            )}
          </li>
        ))}
      </ul>
      <p className="alm-src">按节气算，今天是{['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][d.monthNo]}月、{d.ganzhi}日；各书内容照原书抄录。《臞仙肘后神枢》只给日子分等级：天和、地和、人和最好，天宁、地宁、人宁次之，其余为凶。《董公选择日要览》当天总断为凶的，写作「百事（凶）」。</p>
    </section>
  );
}

/** 各事项在现行规则里所据的篇名（与 server/yuxiaji.ts 的 section 一致）。 */
const SECTIONS: Record<EventId, string> = {
  chuxing: '出行通用吉日',
  kaiye: '开张店肆吉日',
  qiyue: '立契交易吉日',
  banjia: '入宅移居吉日',
  maifang: '买田地房产吉日',
  dongtu: '动土开基吉日',
  shangren: '上官赴任吉日',
  ruxue: '入学吉日',
  kaoshi: '应试赴举吉日',
  shoucai: '纳财收债吉日',
  anchuang: '安床吉日',
  caiyi: '合帐裁衣吉日',
  qifu: '祈福还愿逐日吉凶',
  jiaqu: '女命行嫁月与嫁娶诸忌',
  dinghun: '纳婿定亲吉日',
  shangliang: '上梁吉日',
  xiuzao: '起造吉日',
  anzao: '作灶吉日',
  anmen: '门光星吉日',
  jizao: '祈祀灶神吉日',
  qiuyi: '求医治病吉日',
  titou: '小儿剃头吉日',
  anzang: '安葬吉日',
  chuling: '除灵罢服吉日',
  guanji: '冠筓吉日',
  qiusi: '许真君《玉匣记》日期（求男乞女）',
  fenjia: '分家产吉日',
  jiechu: '出财放债吉日',
  namao: '纳猫吉日',
  naquan: '纳犬吉日',
  zaizhong: '耕种吉日',
  maima: '买马吉日',
  maoniu: '买牛吉日',
  xingchuan: '行船吉日',
  xiuchu: '修作厨房吉日',
  cangku: '造仓库吉日',
  zuoce: '作厕吉日',
  chuanjing: '穿井修井吉日',
  kaitang: '开凿池塘吉日',
  famu: '入山伐木吉日',
  gaiwu: '盖屋吉日',
  pingji: '平基吉日（筑墙附）',
  zhuqiang: '平基吉日（筑墙）',
  jiama: '起工架马吉日',
  dingsang: '定磉扇架吉日',
  shuzhu: '竖柱吉日',
  kaigou: '开沟吉日',
  xietu: '谢土吉日',
  andui: '安碓磨吉日',
  anji: '安机经络吉日',
  caihua: '彩画绳墨吉日',
  xiezhen: '写真画像吉日',
  ranbu: '起缸作染吉日',
  xueyi: '学技艺吉日',
  duanru: '小儿断乳吉日',
  chuaner: '女子穿耳吉日',
  zaochuan: '修造舟楫吉日',
  diaoyu: '畋猎网鱼吉日',
  gemi: '收蜂割蜜吉日',
  zaojiu: '造曲造酒吉日',
  hejiang: '合酱吉日',
  shangshu: '进表上疏吉日',
  shoufeng: '袭爵受封吉日',
  xingfan: '商贾兴贩吉日',
  jingu: '浸谷吉日',
  xiayang: '下秧吉日',
  zaihe: '栽禾吉日',
  gehe: '割禾吉日',
  rucang: '五谷入仓吉日',
  yangcan: '养浴蚕吉日（附出蚕）',
  majiu: '作马枋吉日',
  niulan: '作牛栏吉日',
  maizhu: '买猪吉日',
  zhujuan: '作猪圈吉日',
  maiqin: '买鸡鹅鸭吉日',
  qinshe: '作鸡鹅鸭栖吉日',
  baochu: '抱鸡鹅鸭吉日',
  pochou: '逐月斩草破土吉日',
  shoumu: '合寿木开生坟吉日',
  suxiang: '雕塑神像吉日',
  kaiguang: '神像开光吉日',
  chuchong: '修治白蚁塞鼠穴（《选择求真》）',
  jisi: '祭祀鬼神通用日（《鳌头通书》）',
  saomu: '祭墓吉日（《鳌头通书》）',
  chuhuo: '逐月避宅出火吉日（《鳌头通书》）',
  chaiwu: '拆屋吉日（《鳌头通书》）',
  muyu: '洗头沐浴（《鳌头通书》）',
  yanke: '铺筵设席（《鳌头通书》）',
  chengfu: '逐月成服吉日（《鳌头通书》）',
  gaizang: '会同改墓吉日（《鳌头通书》）',
  yangzi: '养子纳婿（《鳌头通书》）',
  jiebai: '兄弟结义（《鳌头通书》）',
  susong: '公庭诉讼（《鳌头通书》）',
  xiuqiao: '逐月竖桥行桥吉日（《鳌头通书》）',
  nibi: '泥壁吉日（《鳌头通书》）',
  zhuanglian: '逐月造作妆奁吉日（《鳌头通书》）',
  kezhang: '雕刻印板牌坊（《鳌头通书》）',
  zuolan: '小儿坐栏（《鳌头通书》）',
  zaochuang: '逐月造床吉日（《鳌头通书》）',
  shezhai: '逐月设斋建醮吉日（《鳌头通书》）',
  jiaoniu: '逐月教牛吉日（《鳌头通书》）',
  chuanniu: '逐月穿牛吉日（《鳌头通书》）',
  jiaomaju: '逐月教马驹吉日（《鳌头通书》）',
  yangzhan: '逐月作羊栈吉日（《鳌头通书》）',
  shixin: '逐月试新吉日（《鳌头通书》）',
  zaihua: '栽接移花果吉日（《鳌头通书》）',
};
const sectionOf = (id: EventId) => SECTIONS[id];

/** 坐向年神的白话。 */
const SHA_PLAIN: Record<string, string> = {
  岁破: '当年太岁正好冲着这个方向',
  三煞: '当年三煞占了这个方向',
  年克山家: '当年的五行克这个朝向',
  阴府太岁: '当年天干与这个朝向的卦气相克',
};

/** 相主扶山（1.15.0，D-0011）：这一天与事主生年、住宅坐向的配合。 */
function XzBlock({ xz }: { xz: NonNullable<NonNullable<Judged['zonghe']>['xz']> }) {
  const head = xz.cls === '山重' ? '这件事以住宅坐向为主，兼看事主' : xz.cls === '命重' ? '这件事以事主本命为主' : xz.cls === '葬事' ? '丧葬之事，只看祭主是否天克地冲' : '这件事只排除冲犯事主的日子';
  return (
    <div className="alm-xz">
      <p className="alm-why-note"><b>与你家八字、坐向的配合</b>（{head}）</p>
      {xz.veto.map((r) => <p key={r}>✕ 不宜：{r}</p>)}
      {xz.minor.map((r) => <p key={r}>△ 稍有不利：{r}</p>)}
      {xz.good.map((r) => <p key={r}>✓ 有利：{r}</p>)}
      {xz.notes.map((r) => <p key={r} className="alm-why-note">· 留意：{r}</p>)}
      {!xz.veto.length && !xz.minor.length && !xz.good.length && <p className="alm-why-note">· 不冲不克，也没有特别相合</p>}
    </div>
  );
}

/** 推荐时辰（D-0011 Y7）：只推荐时辰，不改这一天的吉凶。 */
function XzHours({ hours }: { hours: NonNullable<AlmanacBasisAnswer['xzHours']> }) {
  const good = hours.filter((h) => h.ok && h.why.length);
  const bad = hours.filter((h) => !h.ok);
  return (
    <div className="alm-xz-hours">
      <h3 className="alm-basis-title">按你家八字、坐向挑时辰</h3>
      {good.length ? good.map((h) => <p key={h.zhi}><b>{h.gz}时</b>：{h.why.join('；')}</p>) : <p className="alm-why-note">这一天没有特别相合的时辰。</p>}
      {bad.length > 0 && <p className="alm-why-note">避开：{bad.map((h) => `${h.zhi}时（${h.why.filter((w) => /时破|时刑|五不遇|冲/.test(w)).join('、')}）`).join('；')}</p>}
      <p className="alm-src">时破、时刑、五不遇据《协纪辨方书》卷三十四用时法，时冲月建、太岁据《造命宗镜集》；合解冲据《地理正义铅弹子砂水要诀》，天克地冲不能用时辰化解；对坐山的通关、化泄据同书九宫吊替（日柱、时柱各飞到坐山宫的干支相比）；对事主的通关据《滴天髓》通关之理推论。时辰只作挑选参考，不影响这一天的吉凶判断。</p>
    </div>
  );
}
