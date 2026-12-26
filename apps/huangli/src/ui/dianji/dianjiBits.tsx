/** 典籍各页共用的小件：取不到时怎么说、检索框、篇目地址。 */
import { type Ctx } from './ToolPage';
import { useState } from 'react';
import { heldQ } from '../../domain/held';
import { RISK, term } from '../../domain/askKind';
import { toJian } from '../../domain/fanti';
import { helpScore } from '../../domain/qiuzhuScore';
import { FIELDS,     TOOL_FREE,  type DianjiBook,  type DianjiIndex } from '../../domain/dianji';
import { AlmanacLocked, errText } from '../../services/api';
import { AlmanacLock } from '../shell';

/** 不像书里的名目、又拿不准是不是在说自己的：不写进网址（mang6b：「老人摔倒后叫不醒」留在了浏览记录里）。 */
export const unsaid = (q: string) => q.trim().length > 4 && !term(q) && (helpScore(q) > -1.3 || RISK.test(toJian(q)));
export const fieldOf = (id: string) => FIELDS.find((f) => f.id === id);
export function bookOf(index: DianjiIndex | null, path: string): DianjiBook | undefined {
  for (const f of index?.fields ?? []) for (const b of f.books) if (b.docs.some((d) => d.path === path)) return b;
}
export const docHref = (b: string, d: string, extra = '') => `#/dianji/book?b=${b}&d=${encodeURIComponent(d)}${extra}`;

// 第十轮复测 p26-N1：58 部的第一篇都是白话讲解，都免费；《玉匣记》后来另有一篇要会员，不再说「全书免费」；D-0022 第 30 点：房子朝向配日子也能试 1 次；D-0038 第 1 条：小事几样每天 1 次
export const FREE_DOCS = '每本书的白话讲解都免费';
export const LOCK_TEXT = `书目、摘要与目录免费，${FREE_DOCS}；推算里${TOOL_FREE}；其余篇目、全文检索与推算工具为会员内容。`;
/** 书里第二篇起的锁（第二轮试用：每本第一篇免费试读）。 */
export const TRIAL_LOCK = `${FREE_DOCS}；开通会员可读全部。`;
/** 书目还没取到：断网时直说（第五轮 M-16：断网一直「正在取书目…」）。 */
export function IndexWait({ ctx }: { ctx: Ctx }) {
  if (!ctx.indexError) return <p className="alm-state dj-wait">正在取书目…</p>;
  return (
    <p className="alm-state is-error">
      {errText(ctx.indexError, '书目')}
      <button type="button" onClick={ctx.retryIndex}>重试</button>
    </p>
  );
}

export function Failed({ error, retry }: { error: unknown; retry: () => void }) {
  if (error instanceof AlmanacLocked) return <AlmanacLock title={error.reason === 'sign-in' ? '请先登录' : '会员内容'} text={LOCK_TEXT} />;
  return <p className="alm-state is-error" role="alert">{errText(error, '内容')}<button type="button" onClick={retry}>重试</button></p>;
}

export function SearchBox({ initial = '' }: { initial?: string }) {
  const [q, setQ] = useState(initial);
  return (
    <form
      className="dj-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) location.hash = `#/dianji/search?${heldQ(q.trim(), unsaid(q))}`;
        else e.currentTarget.querySelector('input')?.focus(); // 空着点的，把光标放进去
      }}
    >
      <input type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="如嫁娶、入宅" aria-label="检索全部典籍" maxLength={40} />
      <button type="submit">检索</button>
    </form>
  );
}
