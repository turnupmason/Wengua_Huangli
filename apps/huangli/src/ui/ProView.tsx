/**
 * 出日课（职业择日师）：承接委托 → 各用事分别筛日 → 比较两个候选 → 定日定时 → 定稿 → 打印 A4 日课表。
 * 家庭用户不必经过这里：「选日子」里直接选婚嫁即可。
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MAX_DAY, SHAN_RING, TIME_BASIS, ZODIAC, menXiang, ymd, compareZonghe, isGood, tierOf, coupleKey, zhuKey, type AlmanacBasisAnswer, type Zhu, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacShanAnswer, type Couple, type EventId } from '../domain/almanacShared';
import { KE_TYPES, SHAN_24, SHAN_JIAN, chongAnimal, hourSpan, orderWarnings, sortHours, coupleText, shanText, deleteCommission, finalize, finalizeProblems, loadCommissions, neededInputs, newCommission, reprintNote, saveCommission, type Commission, type FinalVersion, type ItemChoice, type KeItemDef, type KeTypeId } from '../domain/pro';
import { shiftMonth } from '../domain/selection';
import { dateLabel } from '../domain/share';
import { fetchBasis, fetchEvent, fetchShan } from '../services/api';
import { yearGz } from '../services/jia';
import type { EntitlementState } from '../services/entitlement';
import { AlmanacLock, RankCard, levelText, useRemote } from './common';
import { rankMonth } from '../domain/rank';
import { jiaojieOf } from '../domain/jiaojie';
import { isInternal, plainCaution, plainVotes, plainXz, plainYxj } from '../domain/plain';
const shown = (c: string) => !isInternal(c);
/** 玉匣记专项：判「忌」时只列不宜的原因，不列名单理由（免得「说不宜」又「在名单里」）。 */
const yxjLines = (d: Pick<Judged, 'level' | 'reasons' | 'ji'>) => (d.level === '忌' ? d.ji : d.reasons);
/** 接口 400 是日期超出可查范围，不是连不上。 */
const errText = (e: unknown, what: string) => (/ 400$/.test(String((e as Error)?.message ?? e)) ? '超出可查范围（可查到 2099 年 12 月）' : `${what}暂时连不上，稍后再试`);
const LAST_MONTH = MAX_DAY.slice(0, 7);
const FIRST_MONTH = '1901-01';
const clampMonth = (m: string) => (m > LAST_MONTH ? LAST_MONTH : m < FIRST_MONTH ? FIRST_MONTH : m);
/** 安葬看的是坟：白话里的「房子朝向」改说坟。 */
const forFen = (it: KeItemDef, s: string) => (it.ruleEvent === 'anzang' ? s.replace(/房子(这个)?朝向/g, '坟的朝向（坐山）') : s);

type Judged = AlmanacJudgedData;

/** 一项用事在整个日期范围内每一天的判语（会员）。 */
/** 每个生肖对应的五个生年干支（地支同、天干隔二）。 */
const GZ_OF: Record<string, string[]> = Object.fromEntries(ZODIAC.map((z, i) => [z.zhi, [0, 1, 2, 3, 4].map((k) => '甲乙丙丁戊己庚辛壬癸'[(i % 2) + 2 * k] + z.zhi)]));

function useRange(event: EventId | null, months: string[], couple: Couple | null, enabled: boolean, zhu?: Zhu) {
  const key = enabled && event && (event !== 'jiaqu' || couple) ? `${event}:${months.join(',')}:${coupleKey(couple)}:${zhuKey(zhu)}` : null;
  const [state, setState] = useState<{ key: string | null; days: Judged[] | null; error: unknown }>({ key: null, days: null, error: null });
  useEffect(() => {
    if (!key) return;
    let live = true;
    Promise.all(months.map((m) => fetchEvent(m, event!, couple ?? undefined, zhu))).then(
      (all: AlmanacEventAnswer[]) => live && setState({ key, days: all.flatMap((a) => a.days), error: null }),
      (error) => live && setState({ key, days: null, error: error ?? true }),
    );
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state : { key, days: null, error: null };
}

/** 坐山资料（会员）。 */
function useShan(shan: string, jian: string, months: string[], enabled: boolean) {
  const key = enabled && shan && (!SHAN_JIAN[shan] || jian) ? `${shan}:${jian}:${months.join(',')}` : null;
  const [state, setState] = useState<{ key: string | null; data: AlmanacShanAnswer | null; error: unknown }>({ key: null, data: null, error: null });
  useEffect(() => {
    if (!key) return;
    let live = true;
    fetchShan(shan, jian, months).then((data) => live && setState({ key, data, error: null }), (error) => live && setState({ key, data: null, error: error ?? true }));
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state : { key, data: null, error: null };
}

type PrintKind = 'client' | 'master';
/** 出日课的地址：#/pro（委托列表）→ #/pro?c=委托号 → #/pro?c=委托号&print=client&v=版次。 */
export function proHash(c?: string, print?: { kind: PrintKind; v: number }): string {
  if (!c) return '#/pro';
  const q = new URLSearchParams({ c });
  if (print) q.set('print', print.kind), q.set('v', String(print.v));
  return `#/pro?${q}`;
}
export function parseProQuery(query: string): { c: string | null; print: { kind: PrintKind; v: number } | null } {
  const q = new URLSearchParams(query);
  const kind = q.get('print');
  const v = Number(q.get('v'));
  return { c: q.get('c'), print: (kind === 'client' || kind === 'master') && v > 0 ? { kind, v } : null };
}
/** 往下一层：新增一条历史，并在这条记录上记下上一层，浏览器「返回」即回上一层。 */
function down(hash: string) {
  const up = location.hash || '#/pro';
  location.hash = hash;
  history.replaceState({ proUp: up }, '', hash);
  window.scrollTo(0, 0);
}
/** 页面里的「返回」：是从上一层进来的就退一步（与浏览器返回一致），否则（直接打开的链接）换成上一层。 */
function up(hash: string) {
  if ((history.state as { proUp?: string } | null)?.proUp === hash) history.back();
  else location.replace(hash);
}

export function ProView({ query, entitlement, onRetryEntitlement }: { query: string; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const [list, setList] = useState<Commission[]>(() => loadCommissions());
  const route = parseProQuery(query);
  const open = list.find((c) => c.id === route.c) ?? null;
  const update = (c: Commission) => {
    saveCommission(c);
    setList(loadCommissions());
  };
  const start = (type: KeTypeId) => {
    const now = new Date();
    const c = newCommission(type, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, now);
    update(c);
    down(proHash(c.id));
  };
  if (open)
    return (
      <CommissionView
        key={open.id}
        c={open}
        onChange={update}
        onBack={() => {
          setList(loadCommissions());
          up(proHash());
        }}
        printing={route.print}
        onPrint={(p) => (p ? down(proHash(open.id, p)) : up(proHash(open.id)))}
        entitlement={entitlement}
        onRetryEntitlement={onRetryEntitlement}
      />
    );
  return (
    <div className="pro-page">
      <header className="alm-pagehead">
        <div>
          <p className="alm-kicker">职业择日师 · 委托与日课</p>
          <h2>出日课</h2>
        </div>
      </header>
      <p className="pro-intro">为客户承接一份委托：分别为每项用事筛日、比较候选、定日定时、定稿，打印带馆号与署名的日课表。家庭自用不必建委托，直接在「选日子」里选事项即可。</p>
      <div className="pro-start">
        <button type="button" onClick={() => start('marriage')}>新建婚嫁日课<small>纳采 · 安床 · 嫁娶</small></button>
        <button type="button" onClick={() => start('ruzhai')}>新建入宅日课<small>入宅 · 安床</small></button>
        <button type="button" onClick={() => start('zaozang')}>新建造葬日课<small>竖造 · 安葬 · 坐山资料</small></button>
        <button type="button" onClick={() => start('kaiye')}>新建开业日课<small>开业 · 签约 · 安门</small></button>
      </div>
      {list.length > 0 && (
        <section className="pro-list">
          <h3>本机保存的委托（{list.length}）</h3>
          <ul>
            {list.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => down(proHash(c.id))}>
                  <b>{KE_TYPES[c.type].label} · {c.id}</b>
                  <small>{c.client ? `${c.client} · ` : ''}{c.finals.length ? `已定稿 第${c.finals.length}版` : '未定稿'}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="alm-src">委托资料只存在这台设备上，不上传。</p>
    </div>
  );
}

function CommissionView({ c, onChange, onBack, printing: printRoute, onPrint, entitlement, onRetryEntitlement }: { c: Commission; onChange: (c: Commission) => void; onBack: () => void; printing: { kind: PrintKind; v: number } | null; onPrint: (p: { kind: PrintKind; v: number } | null) => void; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const type = KE_TYPES[c.type];
  // 可查到 2099-12：起始月截到范围内，往后超出的月份不查（AI 用户 u5）
  const from = clampMonth(c.from);
  const months = useMemo(() => Array.from({ length: c.months }, (_, i) => shiftMonth(from, i)).filter((m) => m <= LAST_MONTH), [from, c.months]);
  const cut = months.length < c.months;
  const needs = neededInputs(c);
  const member = entitlement === 'member';
  const printV = printRoute && c.finals.find((v) => v.version === printRoute.v);
  const set = (patch: Partial<Commission>) => onChange({ ...c, ...patch });
  const setChoice = (id: string, patch: Partial<Commission['choices'][string]>) => set({ choices: { ...c.choices, [id]: { ...c.choices[id], ...patch } } });
  // 每项用事的范围判语（hooks 次序固定：按类型的全部项目各调一次）。
  const couple: Couple | null = c.couple?.bride && c.couple?.groom ? c.couple : null;
  // 坐山与主命（1.20.0，D-0018）：与选日子「我家」同一套规则；安葬用坟的坐山（fen），其余用房子、店门的坐山
  const zhuOfItem = (it: KeItemDef): Zhu | undefined => {
    if (it.ruleEvent === 'jiaqu') return undefined;
    const gz = yearGz(c.zhuBirth);
    const sh = c.shan?.shan || undefined;
    const z: Zhu = { gz, ...(it.ruleEvent === 'anzang' ? { fen: sh } : { shan: sh }) };
    return z.gz || z.shan || z.fen ? z : undefined;
  };
  const ranges = type.items.map((it) => ({ it, zhu: zhuOfItem(it), r: useRange(it.ruleEvent, months, couple, member && c.items.includes(it.id), zhuOfItem(it)) })); // eslint-disable-line react-hooks/rules-of-hooks
  const shanState = useShan(c.shan?.shan ?? '', c.shan?.jian ?? '', months, member && needs.has('shan'));
  const judgedOf = (itemId: string, date: string) => ranges.find((x) => x.it.id === itemId)?.r.days?.find((d) => d.date === date) ?? null;
  const problems = finalizeProblems(c);
  const warns = orderWarnings(c.type, (id) => (c.items.includes(id) ? c.choices[id]?.date : undefined));
  const allLoaded = ranges.every(({ it, r }) => !c.items.includes(it.id) || !it.ruleEvent || !!r.days);
  const doFinal = () => {
    try {
      onChange(finalize(c, judgedOf));
    } catch {
      /* 有问题时按钮本就是灰的 */
    }
  };
  if (printRoute && printV) return <PrintSheet c={c} v={printV} kind={printRoute.kind} onClose={() => onPrint(null)} />;
  return (
    <div className="pro-page">
      <header className="alm-pagehead">
        <div>
          <p className="alm-kicker">{type.label} · 委托 {c.id}</p>
          <h2>{c.client || '新委托'}</h2>
        </div>
        <button type="button" className="pro-back" onClick={onBack}>‹ 全部委托</button>
      </header>

      <section className="pro-card">
        <h3>一、委托资料</h3>
        <div className="pro-form">
          <label><span>馆号</span><input value={c.office} onChange={(e) => set({ office: e.target.value })} placeholder="例：某某堂" /></label>
          <label><span>师傅署名</span><input value={c.master} onChange={(e) => set({ master: e.target.value })} placeholder="例：某师傅" /></label>
          <label><span>客户称呼</span><input value={c.client} onChange={(e) => set({ client: e.target.value })} placeholder="可留空" /></label>
          <label className="pro-check"><input type="checkbox" checked={c.print.client} onChange={(e) => set({ print: { ...c.print, client: e.target.checked } })} />打印客户称呼</label>
          {needs.has('couple') && (
            <>
              {(['bride', 'groom'] as const).map((k) => {
                const who = k === 'bride' ? '女方' : '男方';
                const z = c.couple?.[k] ?? '';
                const gzKey = k === 'bride' ? 'brideGz' : 'groomGz';
                const cp = c.couple ?? { bride: '', groom: '' };
                return (
                  <div key={k} className="pro-pair">
                    <label>
                      <span>{who}生肖</span>
                      <select value={z} onChange={(e) => set({ couple: { ...cp, [k]: e.target.value, [gzKey]: '' } })}>
                        <option value="">请选择</option>
                        {ZODIAC.map((x) => <option key={x.zhi} value={x.zhi}>属{x.animal}</option>)}
                      </select>
                    </label>
                    <label>
                      <span>{who}生年（选填）</span>
                      <select value={c.couple?.[gzKey] ?? ''} disabled={!z} onChange={(e) => set({ couple: { ...cp, [gzKey]: e.target.value } })}>
                        <option value="">不填</option>
                        {z && GZ_OF[z].map((gz) => <option key={gz} value={gz}>{gz}年</option>)}
                      </select>
                    </label>
                  </div>
                );
              })}
              <label className="pro-check"><input type="checkbox" checked={c.print.couple} onChange={(e) => set({ print: { ...c.print, couple: e.target.checked } })} />打印双方生肖</label>
              <p className="pro-why">生肖只用于「嫁娶」一项（女命行嫁月、当梁勾绞、本命冲穿）；纳采、安床不用。生年干支（立春为界）选填：填了加看《剋择讲义》六十女逐日判语、本命羊刃与禄贵马空亡等提示，只提醒、不改吉凶。</p>
            </>
          )}
          {needs.has('shan') && (
            <>
              <label>
                <span>坐山</span>
                <select value={c.shan?.shan ?? ''} onChange={(e) => set({ shan: { shan: e.target.value, jian: '' } })}>
                  <option value="">请选择</option>
                  {SHAN_24.map((x) => <option key={x} value={x}>{x}山</option>)}
                </select>
              </label>
              {c.shan?.shan && SHAN_JIAN[c.shan.shan] && (
                <label>
                  <span>兼向</span>
                  <select value={c.shan.jian} onChange={(e) => set({ shan: { shan: c.shan!.shan, jian: e.target.value } })}>
                    <option value="">请选择</option>
                    {SHAN_JIAN[c.shan.shan].map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </label>
              )}
              <p className="pro-why">候选日按坐山筛（与选日子「我家」同一套规则）；另照录两部通书的坐山表（《永吉通书》卷八、《剋择讲义》二十四山总局）供师傅对照。</p>
            </>
          )}
          {(c.type === 'ruzhai' || c.type === 'kaiye') && (
            <label>
              <span>{c.type === 'kaiye' ? '店门' : '大门'}朝向（选填）</span>
              <select value={c.shan?.shan ?? ''} onChange={(e) => set({ shan: e.target.value ? { shan: e.target.value, jian: '' } : null })}>
                <option value="">不看朝向</option>
                {SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]).map((x) => <option key={x} value={x}>大门朝{menXiang(x).dir}（坐{x}山）</option>)}
              </select>
            </label>
          )}
          {c.type !== 'marriage' && (
            <label>
              <span>{c.type === 'zaozang' ? '主事人生日（安葬填亡者或主祭的人，起房填宅主；选填）' : c.type === 'kaiye' ? '店主生日（选填）' : '宅主生日（选填）'}</span>
              <input type="date" value={c.zhuBirth ?? ''} onChange={(e) => set({ zhuBirth: e.target.value || undefined })} />
            </label>
          )}
          <label>
            <span>从哪个月起</span>
            <input type="month" min={FIRST_MONTH} max={LAST_MONTH} value={c.from} onChange={(e) => e.target.value && set({ from: clampMonth(e.target.value) })} />
          </label>
          <label>
            <span>看几个月</span>
            <select value={c.months} onChange={(e) => set({ months: Number(e.target.value) })}>
              {[1, 2, 3].map((n) => <option key={n} value={n}>{n} 个月</option>)}
            </select>
          </label>
          {cut && <p className="pro-why">可查到 2099 年 12 月，再往后的月份不列。</p>}
        </div>
        <fieldset className="pro-items">
          <legend>这次要择的用事</legend>
          {type.items.map((it) => (
            <label key={it.id} className="pro-check">
              <input type="checkbox" checked={c.items.includes(it.id)} onChange={(e) => set({ items: e.target.checked ? [...c.items, it.id] : c.items.filter((x) => x !== it.id) })} />
              {it.label}
              {!it.ruleEvent && <em className="pro-pending">待考证</em>}
            </label>
          ))}
        </fieldset>
      </section>

      {entitlement !== 'member' && (
        <section className="pro-card">
          {entitlement === 'checking' && <p className="alm-state" role="status">正在确认会员资格…</p>}
          {entitlement === 'error' && <p className="alm-state is-error">会员资格暂时查不到。<button type="button" onClick={onRetryEntitlement}>重试</button></p>}
          {entitlement === 'free' && <AlmanacLock title="按用事筛日" text="筛日、比较候选和依据需要会员；委托资料、自定日期、定稿与打印照常可用。" />}
        </section>
      )}

      {needs.has('shan') && member && <ShanPanel state={shanState} />}

      {type.items.filter((it) => c.items.includes(it.id)).map((it, i) => {
        const r = ranges.find((x) => x.it.id === it.id)!.r;
        return <ItemPanel key={it.id} n={i + 2} it={it} c={c} months={months} warns={warns.filter((w) => w.ids.includes(it.id))} onLater={() => set({ from: clampMonth(shiftMonth(months[months.length - 1], 1)), months: 3 })} days={r.days} error={r.error} member={member} zhu={ranges.find((x) => x.it.id === it.id)?.zhu} couple={couple} choice={c.choices[it.id] ?? {}} onChoice={(p) => setChoice(it.id, p)} others={ranges.filter((x) => x.it.id !== it.id && c.items.includes(x.it.id) && x.it.ruleEvent).map((x) => ({ it: x.it, days: x.r.days }))} shanDays={it.needs.includes('shan') ? shanState.data : null} />;
      })}

      <section className="pro-card">
        <h3>定稿与打印</h3>
        {problems.length > 0 ? (
          <ul className="pro-problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
        ) : (
          <p className="pro-why">资料齐全。定稿会记下各用事的日期、时辰、时间基准与师傅意见；以后规则更新，旧单仍按定稿重印。</p>
        )}
        <button type="button" className="pro-final" disabled={problems.length > 0 || !allLoaded} onClick={doFinal}>
          {c.finals.length ? `再定稿（第 ${c.finals.length + 1} 版）` : '定稿'}
        </button>
        {c.finals.length > 0 && (
          <ul className="pro-versions">
            {[...c.finals].reverse().map((v) => (
              <li key={v.version}>
                <b>第 {v.version} 版</b> · {new Date(v.at).toLocaleString('zh-CN')}
                {reprintNote(v) && <small className="pro-warn">{reprintNote(v)}</small>}
                <span>
                  <button type="button" onClick={() => onPrint({ kind: 'client', v: v.version })}>客户日课表</button>
                  <button type="button" onClick={() => onPrint({ kind: 'master', v: v.version })}>师傅核对单</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="pro-delete" onClick={() => { deleteCommission(c.id); onBack(); }}>删除这份委托</button>
      </section>
    </div>
  );
}

function ItemPanel({ n, it, c, months, warns, onLater, days, error, member, zhu, couple, choice, onChoice, others, shanDays }: { n: number; it: KeItemDef; c: Commission; months: string[]; warns: { text: string }[]; onLater: () => void; days: Judged[] | null; error: unknown; member: boolean; zhu?: Zhu; couple: Couple | null; choice: ItemChoice; onChoice: (p: Partial<ItemChoice>) => void; others: { it: KeItemDef; days: Judged[] | null }[]; shanDays?: AlmanacShanAnswer | null }) {
  const cn = ['', '', '二', '三', '四', '五'][n] ?? String(n);
  const [cmp, setCmp] = useState<string[]>([]);
  // 已经过去的日子不当候选（AI 用户 u2）
  const today = ymd(new Date());
  const good = (days ?? []).filter((d) => d.date >= today && isGood(d)).sort(compareZonghe);
  const needCouple = it.needs.includes('couple') && !(c.couple?.bride && c.couple?.groom);
  const toggleCmp = (d: string) => setCmp((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].slice(-2)));
  const byDate = new Map((days ?? []).map((d) => [d.date, d]));
  const rank = useMemo(() => rankMonth((days ?? []).filter((d) => d.date >= today)), [days, today]);
  const bestDates = new Set(rank.best.map((d) => d.date));
  // 候选为 0 时说原因：坐山整年逢岁破、三煞等（接口已给的否决项）；没有就说通用的一句
  const yearBlock = good.length ? [] : [...new Set((days ?? []).flatMap((d) => d.zonghe?.xz?.veto ?? []).filter((x) => x.includes('今年逢')).map((x) => forFen(it, plainXz(x))))];
  const later = shiftMonth(months[months.length - 1] ?? c.from, 1) <= LAST_MONTH;
  return (
    <section className="pro-card">
      <h3>{cn}、{it.label}</h3>
      <p className="pro-why">{it.note}</p>
      {!it.ruleEvent ? (
        <div className="pro-form">
          <label><span>师傅自定日期</span><input type="date" value={choice.date ?? ''} onChange={(e) => onChoice({ date: e.target.value || undefined })} /></label>
          <label className="pro-wide"><span>师傅意见（必填，署名印在日课表上）</span><textarea value={choice.note ?? ''} onChange={(e) => onChoice({ note: e.target.value })} rows={2} placeholder="写明所据何书何法" /></label>
        </div>
      ) : needCouple ? (
        <p className="alm-state">先在委托资料里选好女方、男方生肖。</p>
      ) : !member ? null : !days ? (
        <p className="alm-wait">{error ? errText(error, '择日') : '正在筛日…'}</p>
      ) : (
        <>
          <p className="pro-count">
            {months[0]} 起 {months.length} 个月内：候选 <b>{good.length}</b> 天{good.length > 1 ? '，好的在前' : ''}
            {good.length === 0 && (yearBlock.length ? `。这几个月${yearBlock.join('；')}，没有合适的日子，可以再往后看。` : '。这几个月诸书合看没有合适的日子，可以再往后看。')}
          </p>
          {good.length === 0 && later && <button type="button" className="pro-later" onClick={onLater}>往后看三个月</button>}
          <RankCard rank={rank} label={it.label} scope={`${months.length} 个月内`} onPick={(d) => document.getElementById(`cand-${it.id}-${d}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} />
          {good.length > 0 && (
            <ul className="pro-cands">
              {good.map((d) => (
                <li key={d.date} id={`cand-${it.id}-${d.date}`} className={choice.date === d.date ? 'on' : ''}>
                  <span className="pro-d">
                    <b>{dateLabel(d.date)}</b>
                    <small>农历{d.lunarLabel} · {d.ganzhi}日 · {d.jianchu}日</small>
                    {jiaojieOf(d.date) && <small>{jiaojieOf(d.date)}</small>}
                    {d.zonghe && <small>{plainVotes(d.zonghe)}</small>}
                    {d.level === '忌' ? <small className="c">《玉匣记》说不宜的原因：{d.ji.map(plainYxj).join('；')}</small> : d.reasons.length > 0 && <small>{d.reasons.map(plainYxj).join('；')}</small>}
                    {d.cautions.some(shown) && <small className="c">留意：{d.cautions.filter(shown).map(plainCaution).join('；')}</small>}
                    {d.zonghe?.xz && [...d.zonghe.xz.veto, ...d.zonghe.xz.minor].map((x) => <small key={x} className="c">坐山、主命：{forFen(it, plainXz(x))}</small>)}
                    {shanDays?.days[d.date] && (
                      <small className={shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? 'pro-shan is-on' : 'pro-shan'}>
                        《永吉通书》卷八{shanText(shanDays)}本月{it.id === 'anzang' ? '安葬' : '竖造'}吉日：{shanDays.days[d.date][it.id === 'anzang' ? 'anzang' : 'shuzao'] ? '列入' : '未列'}
                      </small>
                    )}
                  </span>
                  <span className="seals">
                    {bestDates.has(d.date) && <em className="seal is-best">最吉</em>}
                    <em className={`seal ${tierOf(d) === '上吉' ? 'is-top' : ''}`}>{tierOf(d)}</em>
                  </span>
                  <span className="pro-acts">
                    <button type="button" aria-pressed={cmp.includes(d.date)} onClick={() => toggleCmp(d.date)}>{cmp.includes(d.date) ? '取消比较' : '比较'}</button>
                    <button type="button" aria-pressed={choice.date === d.date} onClick={() => onChoice({ date: d.date })}>{choice.date === d.date ? '已定此日' : '定为此日'}</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {cmp.length === 2 && <Compare a={byDate.get(cmp[0])!} b={byDate.get(cmp[1])!} others={others} />}
        </>
      )}
      {warns.map((w) => <p key={w.text} className="pro-warn" role="note">先后次序：{w.text}</p>)}
      <div className="pro-form">
        <label>
          <span>时辰（可留空）</span>
          <input value={choice.hour ?? ''} onChange={(e) => onChoice({ hour: e.target.value, hourFrom: 'hand' })} placeholder="例：巳时（9–11 点）" />
        </label>
        {choice.date && it.ruleEvent && member && <HourPick date={choice.date} event={it.ruleEvent} couple={couple ?? undefined} zhu={zhu} onPick={(h) => onChoice({ hour: h, hourFrom: 'pick' })} />}
        <p className="pro-why">时辰可点上面推荐的，也可自己填；空着的日课表上印「师傅另定」。</p>
        {it.ruleEvent && (
          <label className="pro-wide"><span>师傅补充意见（可留空）</span><textarea value={choice.note ?? ''} onChange={(e) => onChoice({ note: e.target.value })} rows={2} /></label>
        )}
      </div>
    </section>
  );
}

/** 两个候选并排：本事的判语，以及同一天对其他用事的结论（同一日对两个用事可能不同）。 */
function Compare({ a, b, others }: { a: Judged; b: Judged; others: { it: KeItemDef; days: Judged[] | null }[] }) {
  const only = (x: string[], y: string[]) => x.filter((r) => !y.includes(r));
  const col = (d: Judged, o: Judged) => (
    <td>
      <b>{dateLabel(d.date)}</b>
      <p>农历{d.lunarLabel} · {d.ganzhi}日 · {d.jianchu}日</p>
      <p className={`seal-inline ${tierOf(d) === '上吉' ? 'is-top' : ''}`}>{tierOf(d)}</p>
      {d.zonghe && <p className="c">{plainVotes(d.zonghe)}</p>}
      {only(yxjLines(d), yxjLines(o)).map((r) => <p key={r} className={d.level === '忌' ? 'c' : undefined}>{d.level === '忌' ? '－' : '＋'} {plainYxj(r)}</p>)}
      {only(d.cautions, o.cautions).filter(shown).map((r) => <p key={r} className="c">· {plainCaution(r)}</p>)}
      {others.map(({ it, days }) => {
        const j = days?.find((x) => x.date === d.date);
        return (
          <p key={it.id} className="pro-other">
            同日对「{it.label}」：{j ? levelText(j) : '…'}
            {j && j.level === '忌' && <small>（{j.ji.map(plainYxj).join('；')}）</small>}
          </p>
        );
      })}
    </td>
  );
  return (
    <table className="pro-cmp">
      <caption>两日比较（只列出各自独有的理由；共同理由：{yxjLines(a).filter((r) => yxjLines(b).includes(r)).map(plainYxj).join('；') || '无'}）</caption>
      <tbody>
        <tr>
          {col(a, b)}
          {col(b, a)}
        </tr>
      </tbody>
    </table>
  );
}

/** 客户单只印有利的一句：玉匣记不忌时用它的名单理由，否则说几部古书说可以。 */
function goodLine(j: NonNullable<FinalVersion['items'][number]['judged']>): string {
  if (j.level !== '忌' && j.reasons[0]) return plainYxj(j.reasons[0]);
  const n = j.zonghe?.yes.length ?? 0;
  return n ? `古书里有 ${n} 部说这天可以` : `${j.jianchu}日`;
}

/** A4 日课表：客户版（白话）与师傅核对单（详细依据）。预览即打印内容。 */
function PrintSheet({ c, v, kind, onClose }: { c: Commission; v: FinalVersion; kind: PrintKind; onClose: () => void }) {
  const note = reprintNote(v);
  // 按日期先后排（同日保持用事次序）
  const items = [...v.items].sort((a, b) => a.date.localeCompare(b.date));
  const warns = orderWarnings(c.type, (id) => v.items.find((x) => x.itemId === id)?.date);
  const meta = [v.print.client && v.client && `致 ${v.client}`, v.print.couple && v.couple && coupleText(v.couple), v.shan && shanText(v.shan)].filter(Boolean).join(' · ');
  // 屏幕预览按可用宽度等比缩小整张 A4（--ps-zoom 只在屏幕样式里用，打印不受影响）。
  const wrap = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = wrap.current!;
    const fit = () => el.style.setProperty('--ps-zoom', String(Math.min(1, el.clientWidth / 794)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="print-wrap pro-print" ref={wrap}>
      <div className="print-tools no-print">
        <button type="button" onClick={onClose}>‹ 返回</button>
        <button type="button" onClick={() => window.print()}>打印 / 存为 PDF</button>
        <span>预览即打印内容（A4）</span>
      </div>
      <article className="print-sheet" aria-label={kind === 'client' ? '客户日课表' : '师傅核对单'}>
        <header>
          <p className="ps-office">{v.office}</p>
          <h1>{kind === 'client' ? KE_TYPES[c.type].label : `${KE_TYPES[c.type].label} · 核对单`}</h1>
          {meta && <p className="ps-meta">{meta}</p>}
        </header>
        <table className="ps-table">
          <thead>
            {/* 表头在每一页重复：委托号与版次只印在这里（馆号在抬头，署名在末尾，各印一次）。 */}
            <tr className="ps-running">
              <td colSpan={5}>委托 {c.id} · 第 {v.version} 版定稿 · {new Date(v.at).toLocaleDateString('zh-CN')}</td>
            </tr>
            <tr>
              <th>用事</th>
              <th>公历</th>
              <th>农历</th>
              <th>时辰</th>
              <th>{kind === 'client' ? '简要理由' : '依据与所忌'}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.itemId}>
                <td>{it.label}</td>
                <td>{dateLabel(it.date)}</td>
                <td>
                  {it.judged ? `${it.judged.lunarLabel}（${it.judged.ganzhi}日）` : '—'}
                  {it.judged && chongAnimal(it.judged.ganzhi) && <p>属{chongAnimal(it.judged.ganzhi)}者回避</p>}
                  {jiaojieOf(it.date) && <p>{jiaojieOf(it.date)}</p>}
                </td>
                <td>{it.hour ? (kind === 'master' && it.hourSource === '推荐' ? `${it.hour}（推荐）` : it.hour) : '师傅另定'}</td>
                <td>
                  {it.judged ? (
                    kind === 'client' ? (
                      <>{levelText(it.judged)}：{goodLine(it.judged)}</>
                    ) : (
                      <>
                        <p>{levelText(it.judged)} · {it.judged.jianchu}日</p>
                        {it.judged.zonghe && <p>{plainVotes(it.judged.zonghe)}</p>}
                        {it.judged.level !== '忌' && it.judged.reasons.map((r) => <p key={r}>✓ {plainYxj(r)}</p>)}
                        {it.judged.cautions.map((r) => <p key={r}>· {plainCaution(r)}</p>)}
                        {it.judged.ji.map((r) => <p key={r}>✕ {plainYxj(r)}</p>)}
                      </>
                    )
                  ) : (
                    <>师傅自定</>
                  )}
                  {it.note && <p className="ps-note">师傅意见：{it.note}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {kind === 'master' && warns.length > 0 && (
          <div className="ps-small">
            <p>先后次序提醒（只提醒，不改日子）：</p>
            {warns.map((w) => <p key={w.text}>· {w.text}</p>)}
          </div>
        )}
        <footer>
          <p>择日师：{v.master}</p>
          <p className="ps-small">
            依据：{Number(v.ruleset.split('.')[1] ?? 0) >= 14 ? '《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》《董公选择日要览》《历学会通》七部古书综合' : Number(v.ruleset.split('.')[1] ?? 0) >= 13 ? '《玉匣记》《协纪辨方书》《诹吉便览》《鳌头通书》《臞仙肘后神枢》五部古书综合' : '许真君《玉匣记》'}。{kind === 'client' ? '择日为传统民俗参考。' : v.timeBasis.replace(TIME_BASIS.civilDate, '')}
          </p>
          {note && <p className="ps-small">{note}</p>}
        </footer>

      </article>
    </div>
  );
}

/** 坐山资料：两部通书照录，并列显示，不判吉凶（ZHENGLI R35）。 */
function ShanPanel({ state }: { state: { data: AlmanacShanAnswer | null; error: unknown; key: string | null } }) {
  const d = state.data;
  if (!state.key) return <section className="pro-card"><h3>坐山资料</h3><p className="alm-state">先选坐山（四维山并选兼向）。</p></section>;
  if (!d) return <section className="pro-card"><h3>坐山资料</h3><p className="alm-wait">{state.error ? errText(state.error, '坐山资料') : '正在调坐山资料…'}</p></section>;
  const y = d.yongji;
  const k = d.kezhe;
  const MON = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  return (
    <section className="pro-card pro-shanpanel">
      <h3>坐山资料 · {shanText(d)}</h3>
      <p className="pro-why">两部通书照录，只供对照，不改候选日吉凶。两书口径不同处并列，由师傅取舍。</p>
      <div className="pro-scroll">
        <table className="pro-shantable">
          <thead><tr><th>年</th><th>《永吉通书》卷八</th><th>《剋择讲义》六十年吉凶神</th></tr></thead>
          <tbody>
            {Object.keys(y.years).map((gz) => (
              <tr key={gz}>
                <td>{gz}年</td>
                <td>{y.years[gz].grade ?? '（未标）'}{y.years[gz].sha.length ? `：${y.years[gz].sha.join(' ')}` : ''}</td>
                <td>{k.years[gz]?.join(' ') ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="pro-shantable">
          <thead><tr><th>节气月</th><th>竖造吉日（《永吉》）</th><th>安葬吉日（《永吉》）</th></tr></thead>
          <tbody>
            {Object.keys(y.shuzao).map((m) => (
              <tr key={m}><td>{MON[Number(m)]}月</td><td>{y.shuzao[m]}</td><td>{y.anzang[m] ?? '（原书缺）'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>点击看《永吉通书》{y.title}：山论与避忌（{y.pages}）</summary>
        {y.text.map((t) => <p key={t}>{t}</p>)}
        {y.notes.map((t) => <p key={t} className="c">注：{t}</p>)}
      </details>
      <details>
        <summary>点击看《永吉通书》造命名课</summary>
        {y.ke.map((t) => <p key={t}>{t}</p>)}
      </details>
      <details>
        <summary>点击看《剋择讲义》{d.shan}山总局（{k.pages}）</summary>
        <p>{k.basic.join('；')}</p>
        <p>山运：{k.shanyun.join('；')}</p>
        <p>龙运：{k.longyun.join('；')}</p>
        <p>{k.zhengti.join('；')}；{k.liuqi.join('；')}</p>
        <p>{k.tiandi.join('；')}</p>
        <ul>{Object.entries(k.sha).map(([n, v]) => <li key={n}><b>{n}</b> {v}</li>)}</ul>
      </details>
      <details>
        <summary>点击看《剋择讲义》{d.shan}山：时宪度、透地、三元、开禧、七政、剋择</summary>
        <ul>{Object.entries(k.more).map(([n, v]) => <li key={n}><b>{n}</b> {v.join('；')}</li>)}</ul>
      </details>
    </section>
  );
}

/** 推荐时辰（1.20.0，D-0018）：取这一天对这件事的十二时辰诸书合看（含新人、主事人生年与坐山），点一下带进时辰栏。 */
function HourPick({ date, event, couple, zhu, onPick }: { date: string; event: EventId; couple?: Couple; zhu?: Zhu; onPick: (h: string) => void }) {
  const { data, error } = useRemote<AlmanacBasisAnswer>(`pro-hours:${date}:${event}:${coupleKey(couple ?? null)}:${zhuKey(zhu)}`, () => fetchBasis(date, event, couple, zhu));
  const hours = sortHours(data?.hours?.filter((h) => ['大吉', '吉', '次吉'].includes(h.verdict)) ?? [], event);
  if (!data) return <p className="pro-why">{error ? errText(error, '时辰') : '正在排这一天的时辰…'}</p>;
  return (
    <div className="pro-hours">
      <span>推荐时辰（点一下带入）：</span>
      {hours.length ? hours.map((h) => {
        const { span, night } = hourSpan(h.zhi, h.range);
        return <button key={h.zhi} type="button" onClick={() => onPick(`${h.zhi}时（${span}${night ? '，夜间' : ''}）`)}>{h.zhi}时 {span}{night ? '（夜间）' : ''}<em>{h.verdict}</em></button>;
      }) : <span>这一天没有特别好的时辰，请师傅自定。</span>}
    </div>
  );
}
