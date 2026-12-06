/**
 * 出日课（职业择日师）：承接委托 → 各用事分别筛日 → 比较两个候选 → 定日定时 → 定稿 → 打印 A4 日课表。
 * 家庭用户不必经过这里：「选日子」里直接选婚嫁即可。
 */
import { useEffect, useMemo, useState } from 'react';
import { RULESET, RULESET_TAG, ZODIAC, type AlmanacEventAnswer, type AlmanacJudgedData, type Couple, type EventId } from '../domain/almanacShared';
import { KE_TYPES, coupleText, deleteCommission, finalize, finalizeProblems, loadCommissions, neededInputs, newCommission, reprintNote, saveCommission, type Commission, type FinalVersion, type KeItemDef, type KeTypeId } from '../domain/pro';
import { shiftMonth } from '../domain/selection';
import { dateLabel } from '../domain/share';
import { fetchEvent } from '../services/api';
import type { EntitlementState } from '../services/entitlement';
import { AlmanacLock, levelText } from './common';

type Judged = AlmanacJudgedData;

/** 一项用事在整个日期范围内每一天的判语（会员）。 */
function useRange(event: EventId | null, months: string[], couple: Couple | null, enabled: boolean) {
  const key = enabled && event && (event !== 'jiaqu' || couple) ? `${event}:${months.join(',')}:${couple ? couple.bride + couple.groom : ''}` : null;
  const [state, setState] = useState<{ key: string | null; days: Judged[] | null; error: boolean }>({ key: null, days: null, error: false });
  useEffect(() => {
    if (!key) return;
    let live = true;
    Promise.all(months.map((m) => fetchEvent(m, event!, couple ?? undefined))).then(
      (all: AlmanacEventAnswer[]) => live && setState({ key, days: all.flatMap((a) => a.days), error: false }),
      () => live && setState({ key, days: null, error: true }),
    );
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state : { key, days: null, error: false };
}

export function ProView({ entitlement, onRetryEntitlement }: { entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const [list, setList] = useState<Commission[]>(() => loadCommissions());
  const [openId, setOpenId] = useState<string | null>(null);
  const open = list.find((c) => c.id === openId) ?? null;
  const update = (c: Commission) => {
    saveCommission(c);
    setList(loadCommissions());
  };
  const start = (type: KeTypeId) => {
    const now = new Date();
    const c = newCommission(type, `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, now);
    update(c);
    setOpenId(c.id);
  };
  if (open) return <CommissionView key={open.id} c={open} onChange={update} onBack={() => setOpenId(null)} entitlement={entitlement} onRetryEntitlement={onRetryEntitlement} />;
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
      </div>
      {list.length > 0 && (
        <section className="pro-list">
          <h3>本机保存的委托（{list.length}）</h3>
          <ul>
            {list.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setOpenId(c.id)}>
                  <b>{KE_TYPES[c.type].label} · {c.id}</b>
                  <small>{c.client ? `${c.client} · ` : ''}{c.finals.length ? `已定稿 第${c.finals.length}版` : '未定稿'}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="alm-src">委托资料只存在这台设备上，不上传。规则集 {RULESET.label}（{RULESET_TAG}）。</p>
    </div>
  );
}

function CommissionView({ c, onChange, onBack, entitlement, onRetryEntitlement }: { c: Commission; onChange: (c: Commission) => void; onBack: () => void; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const type = KE_TYPES[c.type];
  const months = useMemo(() => Array.from({ length: c.months }, (_, i) => shiftMonth(c.from, i)), [c.from, c.months]);
  const needs = neededInputs(c);
  const member = entitlement === 'member';
  const [printing, setPrinting] = useState<{ v: FinalVersion; kind: 'client' | 'master' } | null>(null);
  const set = (patch: Partial<Commission>) => onChange({ ...c, ...patch });
  const setChoice = (id: string, patch: Partial<Commission['choices'][string]>) => set({ choices: { ...c.choices, [id]: { ...c.choices[id], ...patch } } });
  // 每项用事的范围判语（hooks 次序固定：按类型的全部项目各调一次）。
  const couple: Couple | null = c.couple?.bride && c.couple?.groom ? c.couple : null;
  const ranges = type.items.map((it) => ({ it, r: useRange(it.ruleEvent, months, couple, member && c.items.includes(it.id)) })); // eslint-disable-line react-hooks/rules-of-hooks
  const judgedOf = (itemId: string, date: string) => ranges.find((x) => x.it.id === itemId)?.r.days?.find((d) => d.date === date) ?? null;
  const problems = finalizeProblems(c);
  const allLoaded = ranges.every(({ it, r }) => !c.items.includes(it.id) || !it.ruleEvent || !!r.days);
  const doFinal = () => {
    try {
      onChange(finalize(c, judgedOf));
    } catch {
      /* 有问题时按钮本就是灰的 */
    }
  };
  if (printing) return <PrintSheet c={c} v={printing.v} kind={printing.kind} onClose={() => setPrinting(null)} />;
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
              <label>
                <span>女方生肖</span>
                <select value={c.couple?.bride ?? ''} onChange={(e) => set({ couple: { bride: e.target.value, groom: c.couple?.groom ?? '' } })}>
                  <option value="">请选择</option>
                  {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
                </select>
              </label>
              <label>
                <span>男方生肖</span>
                <select value={c.couple?.groom ?? ''} onChange={(e) => set({ couple: { bride: c.couple?.bride ?? '', groom: e.target.value } })}>
                  <option value="">请选择</option>
                  {ZODIAC.map((z) => <option key={z.zhi} value={z.zhi}>属{z.animal}</option>)}
                </select>
              </label>
              <label className="pro-check"><input type="checkbox" checked={c.print.couple} onChange={(e) => set({ print: { ...c.print, couple: e.target.checked } })} />打印双方生肖</label>
              <p className="pro-why">生肖只用于「嫁娶」一项（女命行嫁月、当梁勾绞、本命冲穿）；纳采、安床不用。</p>
            </>
          )}
          <label>
            <span>从哪个月起</span>
            <input type="month" value={c.from} onChange={(e) => e.target.value && set({ from: e.target.value })} />
          </label>
          <label>
            <span>看几个月</span>
            <select value={c.months} onChange={(e) => set({ months: Number(e.target.value) })}>
              {[1, 2, 3].map((n) => <option key={n} value={n}>{n} 个月</option>)}
            </select>
          </label>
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

      {type.items.filter((it) => c.items.includes(it.id)).map((it, i) => {
        const r = ranges.find((x) => x.it.id === it.id)!.r;
        return <ItemPanel key={it.id} n={i + 2} it={it} c={c} days={r.days} error={r.error} member={member} choice={c.choices[it.id] ?? {}} onChoice={(p) => setChoice(it.id, p)} others={ranges.filter((x) => x.it.id !== it.id && c.items.includes(x.it.id) && x.it.ruleEvent).map((x) => ({ it: x.it, days: x.r.days }))} />;
      })}

      <section className="pro-card">
        <h3>定稿与打印</h3>
        {problems.length > 0 ? (
          <ul className="pro-problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
        ) : (
          <p className="pro-why">资料齐全。定稿会记下各用事的日期、时辰、时间基准、规则集 {RULESET_TAG} 与师傅意见；以后规则更新，旧单仍按定稿重印。</p>
        )}
        <button type="button" className="pro-final" disabled={problems.length > 0 || !allLoaded} onClick={doFinal}>
          {c.finals.length ? `再定稿（第 ${c.finals.length + 1} 版）` : '定稿'}
        </button>
        {c.finals.length > 0 && (
          <ul className="pro-versions">
            {[...c.finals].reverse().map((v) => (
              <li key={v.version}>
                <b>第 {v.version} 版</b> · {new Date(v.at).toLocaleString('zh-CN')} · {v.ruleset}
                {reprintNote(v) && <small className="pro-warn">{reprintNote(v)}</small>}
                <span>
                  <button type="button" onClick={() => setPrinting({ v, kind: 'client' })}>客户日课表</button>
                  <button type="button" onClick={() => setPrinting({ v, kind: 'master' })}>师傅核对单</button>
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

function ItemPanel({ n, it, c, days, error, member, choice, onChoice, others }: { n: number; it: KeItemDef; c: Commission; days: Judged[] | null; error: boolean; member: boolean; choice: { date?: string; hour?: string; note?: string }; onChoice: (p: { date?: string; hour?: string; note?: string }) => void; others: { it: KeItemDef; days: Judged[] | null }[] }) {
  const cn = ['', '', '二', '三', '四', '五'][n] ?? String(n);
  const [cmp, setCmp] = useState<string[]>([]);
  const good = (days ?? []).filter((d) => d.level !== '忌');
  const needCouple = it.needs.includes('couple') && !(c.couple?.bride && c.couple?.groom);
  const toggleCmp = (d: string) => setCmp((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].slice(-2)));
  const byDate = new Map((days ?? []).map((d) => [d.date, d]));
  return (
    <section className="pro-card">
      <h3>{cn}、{it.label}<small>（原名：{it.ancient}）</small></h3>
      <p className="pro-why">{it.note}</p>
      {!it.ruleEvent ? (
        <div className="pro-form">
          <label><span>师傅自定日期</span><input type="date" value={choice.date ?? ''} onChange={(e) => onChoice({ date: e.target.value || undefined })} /></label>
          <label className="pro-wide"><span>师傅意见（必填，署名印在日课表上）</span><textarea value={choice.note ?? ''} onChange={(e) => onChoice({ note: e.target.value })} rows={2} placeholder="写明所据何书何法" /></label>
        </div>
      ) : needCouple ? (
        <p className="alm-state">先在委托资料里选好女方、男方生肖。</p>
      ) : !member ? null : !days ? (
        <p className="alm-wait">{error ? '择日暂时连不上，稍后再试' : '正在筛日…'}</p>
      ) : (
        <>
          <p className="pro-count">
            {c.from} 起 {c.months} 个月内：候选 <b>{good.length}</b> 天{good.length === 1 ? '（只有一个候选：其余日子都犯了本事所忌，见下）' : ''}
            {good.length === 0 && '。这段时间没有符合本事条文的日子，可以放宽月份范围。'}
          </p>
          {good.length > 0 && (
            <ul className="pro-cands">
              {good.map((d) => (
                <li key={d.date} className={choice.date === d.date ? 'on' : ''}>
                  <span className="pro-d">
                    <b>{dateLabel(d.date)}</b>
                    <small>农历{d.lunarLabel} · {d.ganzhi}日 · {d.jianchu}日</small>
                    <small>{d.reasons.join('；')}</small>
                    {d.cautions.length > 0 && <small className="c">留意：{d.cautions.join('；')}</small>}
                  </span>
                  <em className={`seal ${d.level === '上吉' ? 'is-top' : ''}`}>{d.level}</em>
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
      <div className="pro-form">
        <label>
          <span>时辰（可留空）</span>
          <input value={choice.hour ?? ''} onChange={(e) => onChoice({ hour: e.target.value })} placeholder="例：巳时（9–11 点）" />
        </label>
        <p className="pro-why">现行规则集没有经核实的择时规则，不自动给时辰；填写即为师傅意见，日课表上注明「师傅自填」。</p>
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
      <p className={`seal-inline ${d.level === '上吉' ? 'is-top' : ''}`}>{d.level}</p>
      {only(d.reasons, o.reasons).map((r) => <p key={r}>＋ {r}</p>)}
      {only(d.cautions, o.cautions).map((r) => <p key={r} className="c">· {r}</p>)}
      {others.map(({ it, days }) => {
        const j = days?.find((x) => x.date === d.date);
        return (
          <p key={it.id} className="pro-other">
            同日对「{it.label}」：{j ? levelText(j.level) : '…'}
            {j && j.level === '忌' && <small>（{j.ji.join('；')}）</small>}
          </p>
        );
      })}
    </td>
  );
  return (
    <table className="pro-cmp">
      <caption>两日比较（只列出各自独有的理由；共同理由：{a.reasons.filter((r) => b.reasons.includes(r)).join('；') || '无'}）</caption>
      <tbody>
        <tr>
          {col(a, b)}
          {col(b, a)}
        </tr>
      </tbody>
    </table>
  );
}

/** A4 日课表：客户版（白话）与师傅核对单（详细依据）。预览即打印内容。 */
function PrintSheet({ c, v, kind, onClose }: { c: Commission; v: FinalVersion; kind: 'client' | 'master'; onClose: () => void }) {
  const note = reprintNote(v);
  return (
    <div className="print-wrap">
      <div className="print-tools no-print">
        <button type="button" onClick={onClose}>‹ 返回</button>
        <button type="button" onClick={() => window.print()}>打印 / 存为 PDF</button>
        <span>预览即打印内容（A4）</span>
      </div>
      <article className="print-sheet" aria-label={kind === 'client' ? '客户日课表' : '师傅核对单'}>
        <header>
          <p className="ps-office">{v.office}</p>
          <h1>{kind === 'client' ? KE_TYPES[c.type].label : `${KE_TYPES[c.type].label} · 核对单`}</h1>
          <p className="ps-meta">
            委托 {c.id} · 第 {v.version} 版定稿 · {new Date(v.at).toLocaleDateString('zh-CN')}
            {v.print.client && v.client ? ` · 致 ${v.client}` : ''}
            {v.print.couple && v.couple ? ` · ${coupleText(v.couple)}` : ''}
          </p>
        </header>
        <table className="ps-table">
          <thead>
            {/* 表头与表尾在每一页重复：换页后也看得到馆号、署名与版次。 */}
            <tr className="ps-running">
              <td colSpan={5}>{v.office} · {KE_TYPES[c.type].label} · 委托 {c.id} · 第 {v.version} 版</td>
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
            {v.items.map((it) => (
              <tr key={it.itemId}>
                <td>{it.label}</td>
                <td>{dateLabel(it.date)}</td>
                <td>{it.judged ? `${it.judged.lunarLabel}（${it.judged.ganzhi}日）` : '—'}</td>
                <td>{it.hour ? `${it.hour}（师傅自填）` : '未选'}</td>
                <td>
                  {it.judged ? (
                    kind === 'client' ? (
                      <>{levelText(it.judged.level)}：{it.judged.reasons[0] ?? `${it.judged.jianchu}日`}</>
                    ) : (
                      <>
                        <p>{levelText(it.judged.level)} · {it.judged.jianchu}日</p>
                        {it.judged.reasons.map((r) => <p key={r}>✓ {r}</p>)}
                        {it.judged.cautions.map((r) => <p key={r}>· {r}</p>)}
                        {it.judged.ji.map((r) => <p key={r}>✕ {r}</p>)}
                      </>
                    )
                  ) : (
                    <>师傅自定（产品现行规则集无此项条文）</>
                  )}
                  {it.note && <p className="ps-note">师傅意见：{it.note}</p>}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="ps-running">
              <td colSpan={5}>择日师 {v.master} · 馆号 {v.office}</td>
            </tr>
          </tfoot>
        </table>
        <footer>
          <p>择日师：{v.master}　　馆号：{v.office}</p>
          <p className="ps-small">
            依据：{v.ruleset}（{RULESET.label}，{RULESET.status}）。{v.timeBasis}
            {kind === 'client' ? '择日为传统民俗参考。' : ` 日期来源：规则候选／师傅自定；时辰均为师傅自填。`}
          </p>
          {note && <p className="ps-small">{note}</p>}
          <p className="ps-small">问卦•黄历 出具</p>
        </footer>

      </article>
    </div>
  );
}
