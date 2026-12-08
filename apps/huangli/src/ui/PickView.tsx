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
import { MAX_DAY, MAX_MONTH, MIN_DAY, MIN_MONTH, ZODIAC, compareZonghe, isGood, tierOf, ymd, type AlmanacBasisAnswer, type AlmanacYearAnswer, type AlmanacDuizhao, type AlmanacCellData, type AlmanacEventAnswer, type AlmanacJudgedData, type Couple, type EventId, type Zhu, menXiang, zhuKey } from '../domain/almanacShared';
import { keepsSelection, selectionForMonth, shiftMonth } from '../domain/selection';
import { shareText } from '../domain/share';
import { shareDayImage, shareImageContent } from '../domain/shareImage';
import { isInternal, plainCaution, plainVotes, plainXz, plainYxj, plainZonghe } from '../domain/plain';
const shown = (c: string) => !isInternal(c);
import { rankMonth } from '../domain/rank';
import { AlmanacLocked, errText, fetchBasis, fetchEvent, fetchMonth, fetchTeaser, fetchYear, type Teaser } from '../services/api';
import { jiaojieOf } from '../domain/jiaojie';
import type { EntitlementState } from '../services/entitlement';
import { JiaCard, jiaReady } from './JiaCard';
import { manyueDay, useJia, zhuOf, type Jia } from '../services/jia';
import { AlmanacLeaf, AlmanacLock, EventPicker, HourClock, HourList, RankCard, WEEK, eventLabel, levelText, useRemote, verdictOf, weekday } from './common';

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
/** 本机小记忆（无痕模式等读写失败就当没有）。 */
function readLocal<T>(k: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null') as T | null;
  } catch {
    return null;
  }
}
function writeLocal(k: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 存不了就算了 */
  }
}

export function PickView({ entitlement, onRetryEntitlement, initial, onRoute }: { entitlement: EntitlementState; onRetryEntitlement: () => void; initial: PickRoute; onRoute: (r: PickRoute) => void }) {
  const todayStr = ymd(new Date());
  const [month, setMonth] = useState(initial.month);
  const [selected, setSelected] = useState<string | null>(initial.date);
  // 等这个月的结果到了再自动选日：'month' 切了月（旧选中日已清空），'event' 换了事项（已选日是候选就保留）。
  const [autoPick, setAutoPick] = useState<null | 'month' | 'event'>(initial.date === null ? 'month' : null);
  const [event, setEvent] = useState<EventId | 'all'>(initial.event);
  // 新人生肖记在本机：刷新、从底栏重进婚嫁都不丢（AI 用户 u3）
  const saved = initial.bride || initial.groom ? null : readLocal<{ bride: string; groom: string }>('huangli.couple');
  const [bride, setBride] = useState(initial.bride || saved?.bride || '');
  const [groom, setGroom] = useState(initial.groom || saved?.groom || '');
  useEffect(() => writeLocal('huangli.couple', bride && groom ? { bride, groom } : null), [bride, groom]);
  // 手机上选定一件事后，选事区收成一行，把屏幕留给日历；点「换一件事」再展开（桌面不受影响，见 almanac.css .alm-pick.is-folded）。
  const [pickerOpen, setPickerOpen] = useState(initial.event === 'all');
  const member = entitlement === 'member';
  const couple: Couple | undefined = bride && groom ? { bride, groom } : undefined;
  const [jia] = useJia();
  // 另外的地方（店铺等）：选按哪一处的大门朝向挑（AI 用户 u5）；选过的记在本机（u5：刷新后回到「家」）
  const [place, setPlaceState] = useState(() => readLocal<number>('huangli.place') ?? 0);
  const setPlace = (i: number) => (setPlaceState(i), writeLocal('huangli.place', i));
  const placeShan = place > 0 ? jia.places?.[place - 1]?.shan : undefined;
  const zhu = placeShan ? { ...zhuOf(jia), shan: placeShan } : zhuOf(jia);
  const needCouple = event === 'jiaqu' && !couple;
  // 会员按事选日，先要有生日（夫妻填丈夫，单身填自己）与大门朝向（创始人 2026-12-07「我家这个要强制填写」）。
  const needJia = member && event !== 'all' && !jiaReady(jia);
  const marking = event !== 'all' && !needCouple && !needJia;
  const [y, m] = month.split('-').map(Number);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => onRoute({ event, month, date: selected, bride, groom }), [event, month, selected, bride, groom]); // eslint-disable-line react-hooks/exhaustive-deps

  // 月历（免费）与所选之事的吉凶（会员），都从服务器取。查询中或免费时不取会员内容。
  const monthData = useRemote<AlmanacCellData[]>(`month:${month}`, () => fetchMonth(month));
  const eventKey = marking && member ? `${month}:${event}:${couple ? couple.bride + couple.groom : ''}:${zhuKey(zhu)}` : null;
  const eventData = useRemote<AlmanacEventAnswer>(eventKey, () => fetchEvent(month, event as EventId, couple, zhu));
  // 免费用户：先告诉他本月有几天、最好的在哪一旬，日期与理由留给会员（第二轮试用第八节）
  const teaserKey = marking && entitlement === 'free' && month >= todayStr.slice(0, 7) ? `${month}:${event}:${couple ? couple.bride + couple.groom : ''}` : null;
  const teaser = useRemote<Teaser>(teaserKey, () => fetchTeaser(month, event, todayStr, couple));
  const teaserData = teaser.dataKey === teaserKey ? teaser.data : null;
  const eventReady = marking && member && eventData.dataKey === eventKey && !!eventData.data;
  const byDate = useMemo(() => new Map((eventReady ? eventData.data!.days : []).map((d) => [d.date, d])), [eventReady, eventData.data]);
  const cells: Cell[] = (monthData.data ?? []).map((c) => {
    const wd = weekday(c.date);
    return { ...c, inMonth: c.date.slice(0, 7) === month, day: Number(c.date.slice(8)), weekend: wd === 0 || wd === 6, judged: marking ? byDate.get(c.date) ?? null : null };
  });
  const sameMonth = (monthData.data?.[10]?.date ?? '').slice(0, 7) === month;
  // 综合评级（1.13.0 起）：上吉、次吉、平为候选，好的在前。已经过去的日子不当候选（AI 用户 n1、n3、n4、n5：12/7 推荐 12/1）。
  const ahead = useMemo(() => (eventReady ? eventData.data!.days.filter((d) => d.date >= todayStr) : []), [eventReady, eventData.data, todayStr]);
  const good = ahead.filter(isGood).sort(compareZonghe);
  // 本月的好日子都已过去：服务器不给「最近」（它只在整月没有好日子时才往后找），请人看下个月
  const goodPast = eventReady && !good.length && eventData.data!.days.some(isGood);
  const nextGood = eventReady && !good.length ? eventData.data!.nextGood : null;
  // 「平」是诸书有分歧的日子，不算进好日子的天数，另说「可考虑」（AI 用户 u1：宜 3 天里有 1 天是平）
  const flat = good.filter((d) => tierOf(d) === '平').length;
  const top = good.length - flat;
  const rank = useMemo(() => rankMonth(ahead), [ahead]);
  const bestDates = new Set(rank.best.map((d) => d.date));
  const selJudged = selected && marking ? byDate.get(selected) ?? null : null;
  const yearWarn = eventReady ? eventData.data!.yearWarn : [];
  const hunNote = eventReady ? eventData.data!.hunNote : undefined;
  // 整月没有可办的日子（连「平」都没有）：给相对最不坏的一天（D-0019 第 10 条；等级不变）
  const least = eventReady && !good.length && !goodPast ? leastBad(ahead) : null;
  const leastKey = least && member ? `${least.d.date}:${event}:${couple ? couple.bride + couple.groom : ''}:${zhuKey(zhu)}` : null;
  const leastBasis = useRemote<AlmanacBasisAnswer>(leastKey, () => fetchBasis(least!.d.date, event as EventId, couple, zhu));
  const leastHour = leastKey && leastBasis.dataKey === leastKey && leastBasis.data?.hours ? dayHour(leastBasis.data.hours) : undefined;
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

  // 刚填好「我家」：候选到了以后照常自动选最好的一天（不停在填之前的那天）。
  const wasNeedJia = useRef(needJia);
  useEffect(() => {
    if (wasNeedJia.current && !needJia && event !== 'all') setAutoPick('month'); // 'month'：直接选最好的一天，不保留填之前停着的那天
    wasNeedJia.current = needJia;
  }, [needJia]); // eslint-disable-line react-hooks/exhaustive-deps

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
  // 点了事项、改了生肖、保存了「我家」：算好后浮出一句「已算好」（创始人 2026-12-07：人不知道到底点没点）。
  const pending = useRef<string | null>(null);
  const [toast, setToast] = useState('');
  const [tick, setTick] = useState(0);
  const notify = (msg: string) => {
    pending.current = msg;
    setTick((t) => t + 1);
  };
  useEffect(() => {
    if (!pending.current) return;
    if (!marking || !member) {
      if (!waitingMember) pending.current = null;
      return;
    }
    if (!eventReady) return;
    setToast(pending.current);
    pending.current = null;
  }, [tick, eventReady, eventKey, marking, member, waitingMember]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const pick = (id: EventId | 'all') => {
    if (id !== 'all') notify(`已为「${eventLabel(id)}」挑好日子，往下看`);
    setEvent(id);
    setPickerOpen(id === 'all');
    // 换了事项：若已选日不在候选里，等新候选到了自动选第一个；已选日仍保留到那时。
    if (id !== 'all') setAutoPick((a) => a ?? 'event');
  };
  // 年份可选 1901–2099 全部（AI 用户 u5：只有 2023–2033）
  const years = Array.from({ length: Number(MAX_MONTH.slice(0, 4)) - Number(MIN_MONTH.slice(0, 4)) + 1 }, (_, i) => Number(MIN_MONTH.slice(0, 4)) + i);

  // 日历或候选列表在屏幕上时收起底部条：它只是给滚开了的人指路，别压住日历（AI 用户 u1、n1、n2、n5、u5）
  const calRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver((es) => {
      for (const e of es) seen.set(e.target, e.isIntersecting);
      setInView([...seen.values()].some(Boolean));
    });
    for (const el of [calRef.current, listRef.current]) if (el) io.observe(el);
    return () => io.disconnect();
  }, [eventReady, good.length]);
  const showBar = marking && (eventReady || waitingMember) && !inView;

  return (
    <div className="alm-page">
      {toast && <p className="alm-toast" role="status">{toast}</p>}
      <header className="alm-pagehead">
        <div>
          <p className="alm-kicker">按事选日</p>
          <h2>要看什么事？</h2>
        </div>
      </header>

      <div className={`alm-pick${event !== 'all' && !pickerOpen ? ' is-folded' : ''}`}>
        {event !== 'all' && (
          <p className="alm-picked">
            <span>要办的事：<b>{eventLabel(event)}</b></span>
            <button type="button" onClick={() => setPickerOpen(!pickerOpen)} aria-expanded={pickerOpen}>{pickerOpen ? '收起' : '换一件事'}</button>
          </p>
        )}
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
        <JiaCard need={needJia} onSaved={() => notify('已按你家重新算好，往下看')} />
        {!!jia.places?.length && event !== 'jiaqu' && event !== 'all' && (
          <p className="alm-place-pick">
            按哪一处的大门朝向挑：
            {[{ name: jia.noHouse ? '不看房子' : '家', shan: '' }, ...jia.places].map((p, i) => (
              <button key={i} type="button" aria-pressed={place === i} onClick={() => { setPlace(i); notify(`已按「${p.name}」重新挑好，往下看`); }}>{p.name}</button>
            ))}
          </p>
        )}
        {event === 'jiaqu' && (
          <div className="alm-couple">
            {(() => {
              // 「我家」已有生日：一键带出生肖（AI 用户 u2、u3：要再选一遍）
              const z = zhuOf(jia);
              const g = jia.single ? (jia.sex === '男' ? z?.gz : undefined) : z?.gz;
              const b = jia.single ? (jia.sex === '女' ? z?.gz : undefined) : z?.nv;
              if (!g && !b) return null;
              return (
                (g && g[1] === groom) && (b && b[1] === bride) ? null : (
                  <button type="button" className="alm-couple-fill" onClick={() => { if (g) setGroom(g[1]); if (b) setBride(b[1]); notify('已按双方生肖挑好日子，往下看'); }}>
                    点这里用「我家」的生日{g ? `：男方属${animalOf(g[1])}` : ''}{b ? `${g ? '、' : '：'}女方属${animalOf(b[1])}` : ''}
                  </button>
                )
              );
            })()}
            <label>
              <span>女方生肖</span>
              <select value={bride} onChange={(e) => { setBride(e.target.value); notify('已按双方生肖挑好日子，往下看'); }} aria-label="女方生肖">
                <option value="">请选择</option>
                {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
              </select>
            </label>
            <label>
              <span>男方生肖</span>
              <select value={groom} onChange={(e) => { setGroom(e.target.value); notify('已按双方生肖挑好日子，往下看'); }} aria-label="男方生肖">
                <option value="">请选择</option>
                {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
              </select>
            </label>
            <p className="alm-src">按双方生肖看：和新人生肖相冲、相刑的日子不选；新郎新娘不宜成婚的年份、对父母公婆不利的月份，降一等。</p>
          </div>
        )}
        {event !== 'all' && entitlement === 'checking' && <p className="alm-state" role="status">正在确认会员资格…确认后自动标出{eventLabel(event)}的日子，不用重新选。</p>}
        {event !== 'all' && entitlement === 'error' && (
          <p className="alm-state is-error" role="alert">
            会员资格暂时查不到，免费内容照常可看。<button type="button" onClick={onRetryEntitlement}>重试</button>
          </p>
        )}
        {event !== 'all' && entitlement === 'free' && (
          <>
            {teaserData && (
              <p className="alm-teaser" role="status">
                {teaserData.top + teaserData.flat > 0 ? (
                  <>按七部古书合看，{y}年{m}月{month === todayStr.slice(0, 7) ? '剩下的日子里' : ''}宜{eventLabel(event)}的好日子 <b>{teaserData.top}</b> 天{teaserData.flat > 0 && `，另有 ${teaserData.flat} 天可以考虑`}；最好的一天在<b>{teaserData.part}</b>。</>
                ) : (
                  <>按七部古书合看，{y}年{m}月没有宜{eventLabel(event)}的好日子，可以看看下个月。</>
                )}
                <small>具体是哪几天、为什么，开通会员就能看；新账号登录送 3 天会员。</small>
              </p>
            )}
            <AlmanacLock title={`为${eventLabel(event)}选日子`} text="会员可以按事选日：本月每天对这件事的吉凶、入选理由、不宜的原因，以及每一条所依的原文。每日宜忌、冲煞与月历照常免费。" />
          </>
        )}
        {/* 婚嫁：合婚的忌年忌月写在顶部（D-0019 第 6 条）；与降等同一套，有它就不再列另一套说法的禁婚年，免得两处年份打架 */}
        {hunNote ? <p className="alm-warnline">⚠ {hunNote}</p> : yearWarn.map((w) => <p key={w} className="alm-warnline">⚠ {w}</p>)}
        {(event === 'titai' || event === 'manyue') && <ManyueLines kids={jia.kids} event={event} zhu={member && !needJia ? zhu : undefined} today={todayStr} onPick={goDate} />}
      </div>

      <div className="alm-calwrap">
        <div className="alm-cal" ref={calRef}>
          <div className="alm-calhead">
            <button type="button" className="alm-nav" onClick={() => goMonth(shiftMonth(month, -1))} disabled={month <= MIN_MONTH} aria-label="上个月">‹</button>
            <div className="alm-ym">
              <select value={y} onChange={(e) => goMonth(`${e.target.value}-${String(m).padStart(2, '0')}`)} aria-label="年">
                {years.map((yy) => <option key={yy} value={yy}>{yy}年</option>)}
              </select>
              <select value={m} onChange={(e) => goMonth(`${y}-${String(Number(e.target.value)).padStart(2, '0')}`)} aria-label="月">
                {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}月</option>)}
              </select>
            </div>
            <button type="button" className="alm-nav" onClick={() => goMonth(shiftMonth(month, 1))} disabled={month >= MAX_MONTH} aria-label="下个月">›</button>
            <button type="button" className="alm-today-btn" onClick={() => goDate(todayStr)} disabled={selected === todayStr}>今天</button>
          </div>
          <p className={`alm-calnote ${eventReady && !good.length ? 'is-empty' : ''}`} role="status">
            {!marking ? (
              needJia ? '填好上面的「我家」，日历上就标出好日子' : needCouple ? '选好双方生肖，日历上就标出婚嫁吉日' : '绿点为黄道日，红点为百事忌日'
            ) : !member ? (
              entitlement === 'checking' ? '正在确认会员资格…' : '每日宜忌免费；为这件事选日需要会员'
            ) : !eventReady ? (
              eventData.error ? errText(eventData.error, '择日') : <>正在为{eventLabel(event)}择日…</>
            ) : good.length ? (
              <>本月宜{eventLabel(event)}的好日子 <b>{top}</b> 天{flat > 0 && <>，另有 {flat} 天可以考虑</>}</>
            ) : goodPast ? (
              <>
                本月宜{eventLabel(event)}的日子都已过去
                {month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月 ›</button>}
              </>
            ) : (
              <>
                本月没有宜{eventLabel(event)}的日子
                {nextGood ? <button type="button" onClick={() => goDate(nextGood)}>最近是{Number(nextGood.slice(0, 4)) !== y ? `${nextGood.slice(0, 4)}年` : ''}{Number(nextGood.slice(5, 7))}月{Number(nextGood.slice(8))}日 ›</button> : '，往后三年也没有合适的日子'}
                {month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月 ›</button>}
              </>
            )}
          </p>
          {least && (
            <p className="alm-why-note alm-least">
              一定要这个月办：相对最不坏的是
              <button type="button" onClick={() => goDate(least.d.date)}>{Number(least.d.date.slice(8))}日（{tierOf(least.d)}）</button>
              {least.why ? `，它犯了：${least.why}` : ''}
              {leastHour ? `；那天较好的时辰是${leastHour.zhi}时（${leastHour.range}，${leastHour.verdict}）` : ''}。
            </p>
          )}
          {eventReady && eventData.data!.shanBlock && zhu?.shan && (
            <p className="alm-why-note alm-shan-block">
              你家大门朝{menXiang(zhu.shan).dir}。按古法，房子这个朝向今年逢{eventData.data!.shanBlock.map((x) => `「${x}」（${SHA_PLAIN[x] ?? '当年凶神占了这个方向'}）`).join('、')}，一整年都不宜动土、装修、盖房这类事{nextGood ? '，上面已列出往后最近的好日子' : ''}。急着动工的，请择日师到现场看。
            </p>
          )}
          <div className={`alm-grid ${marking ? 'is-marking' : ''} ${sameMonth && (!marking || !member || eventReady) ? '' : 'is-loading'}`} role="grid" aria-busy={!sameMonth}>
            {!monthData.data && <p className="alm-wait alm-grid-wait">{monthData.error ? errText(monthData.error, '日历') : '正在排这个月…'}</p>}
            {'一二三四五六日'.split('').map((w, i) => <span key={w} className={`alm-wk ${i >= 5 ? 'is-weekend' : ''}`}>{w}</span>)}
            {cells.map((c) => {
              // 已经过去的日子淡显、不标吉凶（AI 用户 n4：日历看不出哪些日子已过）
              const past = c.date < todayStr;
              const lv = c.judged && !past ? tierOf(c.judged) : undefined;
              const ok = !!c.judged && !past && isGood(c.judged);
              const cls = [
                'alm-cell',
                c.inMonth ? '' : 'is-out',
                past && marking ? 'is-past' : '',
                c.weekend ? 'is-weekend' : '',
                c.date === todayStr ? 'is-today' : '',
                c.date === selected ? 'is-sel' : '',
                lv === '上吉' ? 'lv-top' : ok ? 'lv-yi' : lv === '大凶' ? 'lv-ji lv-dx' : lv ? 'lv-ji' : '',
              ].join(' ');
              return (
                <button key={c.date} type="button" className={cls} disabled={c.date > MAX_DAY || c.date < MIN_DAY} onClick={() => goDate(c.date)} aria-label={`${c.date}${lv ? ` ${lv}` : ''}${past && marking ? ' 已过' : ''}${c.date === todayStr ? ' 今天' : ''}`} aria-pressed={c.date === selected}>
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
                <span><em className="seal-x-key is-dx">✕</em>大凶</span>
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
            <h3>{top ? `${y}年${m}月宜${eventLabel(event)}的日子（${good.length}，好的在前）` : `${y}年${m}月可以考虑的日子（${good.length}，都有些不足）`}</h3>
            <ul>
              {good.map((f) => (
                <li key={f.date}>
                  <button type="button" className={f.date === selected ? 'on' : ''} aria-pressed={f.date === selected} onClick={() => goDate(f.date)}>
                    <span className="d"><b>{Number(f.date.slice(8))}</b><small>周{WEEK[weekday(f.date)]}</small></span>
                    <span className="t">
                      <b className="v">{verdictOf(f)}</b>
                      <small>农历{f.lunarLabel} · {f.ganzhi}日{f.zonghe ? ` · ${plainVotes(f.zonghe)}` : ''}{f.zonghe?.why.some((w) => w.startsWith('杨公忌日')) && <b className="is-ygj"> · 杨公忌日，已降一等</b>}</small>
                      {jiaojieOf(f.date) && <small className="is-jj">{jiaojieOf(f.date)}</small>}
                    </span>
                    <span className="seals">
                      {bestDates.has(f.date) && tierOf(f) !== '平' && <em className="seal is-best">最吉</em>}
                      <em className={`seal ${tierOf(f) === '上吉' ? 'is-top' : ''}`}>{tierOf(f)}</em>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {eventReady && <YearList start={month > todayStr.slice(0, 7) ? month : todayStr.slice(0, 7)} event={event as EventId} label={eventLabel(event)} couple={couple} zhu={zhu} today={todayStr} onPick={goDate} />}
      </div>

      <div className="alm-side">
        {selected ? (
          <>
            <AlmanacLeaf date={selected} judged={selJudged} event={event} member={member} zhu={event === 'jiaqu' ? null : zhu} />
            <DayDetail date={selected} event={event} couple={couple} zhu={zhu} member={member} judged={selJudged} />
          </>
        ) : autoPick ? (
          <p className="alm-wait">正在找这个月的候选日…</p>
        ) : (
          <p className="alm-empty-detail">本月没有为{eventLabel(event)}标出的候选日。可以点日历上任意一天查看它的宜忌与不宜的原因，或看相邻月份。</p>
        )}
      </div>

      <p className="alm-foot">
        宜忌是把《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》（收在《选择》卷五）七部古书的说法合起来看的。月份以节气为界（过了立春才算正月）。择日是传统民俗，只供参考。
      </p>

      {showBar && (
        <div className="alm-bar" role="region" aria-label="候选日">
          {waitingMember ? (
            <span>正在确认会员资格…</span>
          ) : (
            <>
              <span>
                {m}月宜{eventLabel(event)}：<b>{top}</b> 天{flat > 0 && <small>（另 {flat} 天可考虑）</small>}
              </span>
              {good.length > 0 ? (
                <button type="button" onClick={() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>看候选 ↓</button>
              ) : (
                month < MAX_MONTH && <button type="button" onClick={() => goMonth(shiftMonth(month, 1))}>看下个月 ›</button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export interface WhyLine { mark: string; text: string; note?: boolean }
/** 详情理由分组（AI 用户 n4）：「✓ 有利」「✕ 不利」各先列 first 条，其余收进「展开全部」；能办的日子先说有利，不能办的先说不利。文字照原样。 */
export function splitWhy(pros: string[], cons: WhyLine[], goodFirst: boolean, first = 2) {
  const groups = [{ head: '✓ 有利', items: pros.map((text): WhyLine => ({ mark: '✓', text })) }, { head: '✕ 不利', items: cons }];
  if (!goodFirst) groups.reverse();
  return {
    shown: groups.filter((g) => g.items.length).map((g) => ({ head: g.head, items: g.items.slice(0, first) })),
    rest: groups.flatMap((g) => g.items.slice(first)),
  };
}

/** 整月没有可办的日子时，相对最不坏的一天（未过去的日子按综合排序取第一）与它犯的第一条不利。 */
export function leastBad(ahead: Judged[]): { d: Judged; why: string } | null {
  const d = [...ahead].sort(compareZonghe)[0];
  if (!d) return null;
  const bad = [...(d.zonghe ? plainZonghe(d.zonghe).bad : []), ...d.ji.filter((j) => !j.includes('不在《')).map(plainYxj), ...[...(d.zonghe?.xz?.veto ?? []), ...(d.zonghe?.xz?.minor ?? [])].map((x) => plainXz(x))];
  return { d, why: (bad[0] ?? '').replace(/，降一等$/, '') };
}
const HOUR_RANK = ['大吉', '吉', '次吉', '平', '凶', '大凶'];
/** 白天（卯到酉时，约 5–19 点）里等级最高的时辰；同级取辰到申（上午到下午）的早者。 */
export function dayHour<H extends { zhi: string; verdict: string }>(hours: H[]): H | undefined {
  const DAY = '辰巳午未申卯酉';
  return hours.filter((h) => DAY.includes(h.zhi)).sort((a, b) => HOUR_RANK.indexOf(a.verdict) - HOUR_RANK.indexOf(b.verdict) || DAY.indexOf(a.zhi) - DAY.indexOf(b.zhi))[0];
}

/** 全年可办的日子（D-0019 第 6 条）：从这个月起 12 个月，按日期列出；可只看周末，点一天跳到那个月。展开时才去取。 */
function YearList({ start, event, label, couple, zhu, today, onPick }: { start: string; event: EventId; label: string; couple?: Couple; zhu?: Zhu; today: string; onPick: (d: string) => void }) {
  const [open, setOpen] = useState(false);
  const [weekend, setWeekend] = useState(false);
  const key = open ? `${start}:${event}:${couple ? couple.bride + couple.groom : ''}:${zhuKey(zhu)}` : null;
  const r = useRemote<AlmanacYearAnswer>(key, () => fetchYear(start, event, couple, zhu));
  const all = r.dataKey === key && r.data ? r.data.days.filter((d) => d.date >= today) : null;
  const days = all?.filter((d) => !weekend || weekday(d.date) === 0 || weekday(d.date) === 6) ?? [];
  const row = (d: Judged) => (
    <li key={d.date}>
      <button type="button" onClick={() => onPick(d.date)}>
        <span className="d"><b>{Number(d.date.slice(5, 7))}/{Number(d.date.slice(8))}</b><small>周{WEEK[weekday(d.date)]}</small></span>
        <span className="t">
          <b className="v">{verdictOf(d)}</b>
          <small>{d.date.slice(0, 4)}年 · 农历{d.lunarLabel}</small>
        </span>
        <span className="seals"><em className={`seal ${tierOf(d) === '上吉' ? 'is-top' : ''}`}>{tierOf(d)}</em></span>
      </button>
    </li>
  );
  const top = days.filter((d) => tierOf(d) !== '平');
  const flat = days.filter((d) => tierOf(d) === '平');
  return (
    <details className="alm-list alm-year" onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>全年可办{label}的日子<small>从{Number(start.slice(0, 4))}年{Number(start.slice(5))}月起 12 个月</small></summary>
      <label className="alm-year-wk"><input type="checkbox" checked={weekend} onChange={(e) => setWeekend(e.target.checked)} />只看周末</label>
      {!all ? (
        <p className="alm-wait">{r.error ? errText(r.error, '全年的日子') : '正在算这 12 个月…'}</p>
      ) : (
        <>
          <h3>宜{label}的日子（{top.length}）</h3>
          {top.length ? <ul>{top.map(row)}</ul> : <p className="alm-why-note">这 12 个月里{weekend ? '周末' : ''}没有次吉以上的日子。</p>}
          {flat.length > 0 && (
            <>
              <h3>可以考虑（{flat.length}，都有些不足）</h3>
              <ul>{flat.map(row)}</ul>
            </>
          )}
        </>
      )}
    </details>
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
  const [shareFail, setShareFail] = useState(false);
  const j = judged ?? data?.judged ?? null;
  const plain = j?.zonghe ? plainZonghe(j.zonghe) : null;
  // 「留意」里已有黑道日（带化解办法）时，其他依据不再说一遍（AI 用户 n2、n5、u5）
  const otherLines = (plain?.lines ?? []).filter((r) => !(r.startsWith('这天是黑道日') && j?.cautions.some((c) => c.startsWith('黑道日'))));
  const coupleLine = couple ? `女方属${animalOf(couple.bride)}，男方属${animalOf(couple.groom)}` : undefined;
  const share = async () => {
    const url = typeof location !== 'undefined' ? location.href : undefined;
    const text = shareText({ date, eventLabel: ev ? eventLabel(ev) : undefined, judged: j, coupleLine, url, hours: data?.hours });
    try {
      if (navigator.share) await navigator.share({ title: '问卦•黄历', text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch (e) {
      // 用户自己取消不提示；复制被浏览器拒绝时要说（AI 用户 u5：按钮毫无反应）
      if ((e as Error)?.name !== 'AbortError') {
        setShareFail(true);
        setTimeout(() => setShareFail(false), 4000);
      }
    }
  };
  const imgBtn = j && ev && (
    <button type="button" className="alm-share" onClick={() => shareDayImage(shareImageContent({ date, eventLabel: eventLabel(ev), judged: j, coupleLine, hours: data?.hours }))}>
      生成图片
    </button>
  );
  if (!member || error instanceof AlmanacLocked)
    return (
      <section className="alm-basis">
        <h3 className="alm-basis-title">这一天的依据</h3>
        <AlmanacLock title="为什么宜、为什么忌" text="建除、二十八宿、九星值日、彭祖百忌、吉神与百事忌日，这一天每一条宜忌所依的原文，逐条列出。" />
        <button type="button" className="alm-share" onClick={share}>{copied ? '已复制，可以粘贴给家人' : shareFail ? '没能复制：请截图发给家人' : '把这一天告诉家人'}</button>
        {imgBtn}
      </section>
    );
  const general = data?.rows.find((r) => r.k === '建除');
  const warns = data?.rows.filter((r) => r.k === '百事忌') ?? [];
  return (
    <section className={`alm-basis ${loading ? 'is-loading' : ''}`} aria-busy={loading}>
      {j && ev && (
        <div className={`alm-verdict ${isGood(j) ? 'is-yi' : 'is-ji'}`}>
          <p className="alm-verdict-head">
            这一天对「{eventLabel(ev)}」：{levelText(j)} · {verdictOf(j)}
          </p>
          {plain && <p className="alm-verdict-sum">{plain.summary}。</p>}
          {j.zonghe?.xz && <XzBlock xz={j.zonghe.xz} />}
          {(() => {
            const why = splitWhy(
              [...j.reasons.map(plainYxj), ...(plain?.good ?? [])],
              [...j.ji.map((r) => ({ mark: '✕', text: plainYxj(r) })), ...(plain?.bad ?? []).filter((r) => otherLines.includes(r)).map((r) => ({ mark: '✕', text: r })), ...j.cautions.filter(shown).map((r) => ({ mark: '·', text: `留意：${plainCaution(r)}`, note: true }))],
              isGood(j),
            );
            const tail = j.level !== '忌' && j.ji.length === 0 ? '· 《玉匣记》对这件事没有别的忌讳' : '';
            const line = (w: WhyLine, i: number) => <p key={i} className={w.note ? 'alm-why-note' : w.mark === '✕' ? 'is-bad' : 'is-good'}>{w.mark} {w.text}</p>;
            return (
              <>
                {why.shown.map((g) => (
                  <div key={g.head}>
                    <p className="alm-why-head">{g.head}</p>
                    {g.items.map(line)}
                  </div>
                ))}
                {why.rest.length > 0 ? (
                  <details className="alm-why-all">
                    <summary>展开全部（另 {why.rest.length} 条）</summary>
                    {why.rest.map(line)}
                    {tail && <p className="alm-why-note">{tail}</p>}
                  </details>
                ) : (
                  tail && <p className="alm-why-note">{tail}</p>
                )}
              </>
            );
          })()}
          <details className="alm-orig">
            <summary>点击看原文与原始依据</summary>
            {j.zonghe?.why.map((r) => <p key={r}>{r}</p>)}
            {[...j.reasons, ...j.ji, ...j.cautions].map((r) => <p key={r}>{r}</p>)}
          </details>
        </div>
      )}
      {ev && general && (
        <div className="alm-scope">
          {/* 不再说「没有碰上诸事不宜的凶日」：这里只看《玉匣记》百事忌，协纪另有「诸事不宜」时两句打架（AI 用户 u3、u5） */}
          <p><b>这一天本身怎么样</b>（不论办什么事）：这天是「{general.v.replace(/日$/, '')}」日，按传统的黄道黑道算{general.tag?.[0] === '黄道' ? '是黄道吉日' : general.tag?.[0] === '黑道' ? '是黑道日（不太吉利）' : `属于「${general.tag?.[0]}」的日子`}{warns.length ? `；碰上了${warns.map((w) => plainYxj(w.v).replace(/^今天是/, '')).join('、')}` : ''}。</p>
          <p>上面的结论是把七部古书对「{eventLabel(ev)}」的说法合起来看的。</p>
          {/* 只有一部书说凶、结论仍可办时才宽慰；四部都说凶还说「不必担心」不对（AI 用户 u1、n5） */}
          {j && isGood(j) && j.zonghe?.no.length === 1 && <p>古书说法有宽有严，只有一部书说不宜的，不必太担心。</p>}
          {!zhu && <p>填了「我家」，还会配合家里人的出生年和房子朝向来看。</p>}
        </div>
      )}
      {ev && data?.xzHours && data.hours && <XzHours hours={data.hours} gz={data.xzHours} />}
      {data?.duizhao && <Duizhao d={data.duizhao} ev={ev} />}
      {ev && data?.hours && (
        <div className="alm-hours">
          <HourClock hours={data.hours} caption={<>办「{eventLabel(ev)}」挑哪个时辰<small>标「吉」的时辰去办最好，标「凶」的时辰避开；这只帮你挑时辰，不改这一天好不好</small></>} />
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
          <p className="alm-wait">{error ? errText(error, '依据') : '正在查这一天的依据…'}</p>
        )}
      </details>
      <button type="button" className="alm-share" onClick={share}>{copied ? '已复制，可以粘贴给家人' : shareFail ? '没能复制：请截图发给家人' : '把这一天告诉家人'}</button>
      {imgBtn}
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
      <p className="alm-src">按节气算，这天是{['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][d.monthNo]}月、{d.ganzhi}日；各书内容照原书抄录。《臞仙肘后神枢》只给日子分等级：天和、地和、人和最好，天宁、地宁、人宁次之，其余为凶。《董公选择日要览》当天总断为凶的，写作「百事（凶）」。</p>
    </section>
  );
}


/**
 * 「我家」的孩子各列一行满月日（D-0019 追加确认：满三十天），已过去的不列；点了跳到那天。
 * 会员（且「我家」已填好）才带那天的结论，与点进去看到的同一个接口。
 */
function ManyueLines({ kids, event, zhu, today, onPick }: { kids: Jia['kids']; event: 'titai' | 'manyue'; zhu?: Zhu; today: string; onPick: (d: string) => void }) {
  const list = (kids ?? []).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth)).map((k) => ({ name: k.name || '孩子', date: manyueDay(k.birth) })).filter((k) => k.date >= today && k.date <= MAX_DAY);
  return <>{list.map((k) => <ManyueLine key={k.name + k.date} {...k} event={event} zhu={zhu} onPick={onPick} />)}</>;
}
function ManyueLine({ name, date, event, zhu, onPick }: { name: string; date: string; event: 'titai' | 'manyue'; zhu?: Zhu; onPick: (d: string) => void }) {
  const key = zhu ? `${date}:${event}:${zhuKey(zhu)}` : null;
  const basis = useRemote<AlmanacBasisAnswer>(key, () => fetchBasis(date, event, undefined, zhu));
  const j = basis.dataKey === key ? basis.data?.judged : null;
  const [y, m, d] = date.split('-').map(Number);
  return (
    <button type="button" className="alm-manyue" onClick={() => onPick(date)}>
      {name}满月是 {y}年{m}月{d}日（满三十天）{j && <>，这天{event === 'manyue' ? '办满月酒' : '剃胎头'}：<b>{levelText(j)}</b> · {verdictOf(j)}</>} ›
    </button>
  );
}

/** 坐向年神的白话。 */
const SHA_PLAIN: Record<string, string> = {
  岁破: '当年太岁正好冲着这个方向',
  三煞: '当年三煞占了这个方向',
  年克山家: '当年的五行克这个朝向',
  阴府太岁: '当年天干与这个朝向的卦气相克',
};

/** 相主扶山（1.15.0，D-0011）：这一天与事主生年、住宅坐向的配合。 */
function XzBlock({ xz }: { xz: NonNullable<NonNullable<Judged['zonghe']>['xz']> }) {
  const [jia] = useJia();
  const head = xz.cls === '山重' ? '这件事主要看房子朝向，也看家里人的出生年' : xz.cls === '命重' ? '这件事主要看人的出生年' : xz.cls === '葬事' ? '丧葬只看这天和主祭的人是否正面相冲' : '这件事只避开和家里人相冲的日子';
  return (
    <div className="alm-xz">
      <p className="alm-why-note"><b>和你家的配合</b>（{head}）</p>
      {xz.veto.map((r) => <p key={r}>✕ 不宜：{plainXz(r, jia.single, xz.cls === '葬事')}</p>)}
      {xz.minor.map((r) => <p key={r}>△ 稍有不利：{plainXz(r, jia.single, xz.cls === '葬事')}</p>)}
      {xz.good.map((r) => <p key={r}>✓ 有利：{plainXz(r, jia.single, xz.cls === '葬事')}</p>)}
      {xz.notes.map((r) => <p key={r} className="alm-why-note">· 留意：{plainXz(r, jia.single, xz.cls === '葬事')}</p>)}
      {!xz.veto.length && !xz.minor.length && !xz.good.length && <p className="alm-why-note">· 不冲不克，也没有特别相合</p>}
    </div>
  );
}

/** 按你家挑时辰：直接取自上面的时辰盘（已合入你家的冲合与化解），不另算。 */
function XzHours({ hours, gz }: { hours: NonNullable<AlmanacBasisAnswer['hours']>; gz: NonNullable<AlmanacBasisAnswer['xzHours']> }) {
  const [jia] = useJia();
  const gzOf = (z: string) => gz.find((h) => h.zhi === z)?.gz ?? z;
  const mine = (l: string[]) => l.filter((w) => w.startsWith('你家：')).map((w) => plainXz(w.slice(3), jia.single));
  const xiong = (h: (typeof hours)[number]) => h.verdict === '凶' || h.verdict === '大凶';
  const good = hours.filter((h) => !xiong(h) && mine(h.good).length);
  const bad = hours.filter((h) => xiong(h) && mine(h.bad).length);
  return (
    <div className="alm-xz-hours">
      <h3 className="alm-basis-title">按你家挑时辰</h3>
      {good.length ? good.map((h) => <p key={h.zhi}><b>{gzOf(h.zhi)}时（{h.verdict}）</b>：{mine(h.good).join('；')}</p>) : <p className="alm-why-note">这一天没有特别合你家的时辰，可按上面的时辰盘挑。</p>}
      {bad.length > 0 && <p className="alm-why-note">避开：{bad.map((h) => `${h.zhi}时（${mine(h.bad).join('、')}）`).join('；')}</p>}
      <p className="alm-src">已和上面的时辰盘合在一起看。出处：《协纪辨方书》《造命宗镜集》《地理正义铅弹子砂水要诀》《滴天髓》《剋择讲义》。</p>
    </div>
  );
}
