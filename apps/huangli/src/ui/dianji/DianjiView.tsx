/**
 * 「典籍」频道：古籍要义（docs/knowledge/）放进 App，外加八字合婚、解梦、古书论日论年、房子坐向配日子等工具（六壬起课、奇门起局 2026-12-07 移出，留给以后的软件）。
 * 整块按需加载（App.tsx 用 lazy），内容从 /api/knowledge 取；服务器发来的文字已清理（不含内部语句）。
 *   #/dianji                              领域与书目、检索框、工具
 *   #/dianji/book?b=…&d=…&l=…&h=…          一本书：摘要、目录、全文
 *   #/dianji/search?q=…                   全文检索
 *   #/dianji/tool/hehun|jiemeng|riqi|nianjing|zuoxiang|qiming      工具
 * 页面只写出处书名，不写编号、页码、文件、审定说明（创始人 2026-12-06）。
 */
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { CULTURE_LINE, FIELDS, HEALTH_LINE, dianjiAccess, type DianjiBook, type DianjiFeature, type DianjiIndex, type DianjiSearch } from '../../domain/dianji';
import { AlmanacLocked } from '../../services/api';
import type { EntitlementState } from '../../services/entitlement';
import { fetchDianjiDoc, fetchDianjiIndex, forgetDianji, searchDianji } from '../../services/knowledge';
import { AlmanacLock, useRemote } from '../common';
import { Markdown, type MdLinks } from './Markdown';
import '../../dianji.css';

const Tools = lazy(() => import('./Tools'));

export const TOOLS = [
  { id: 'hehun', label: '八字合婚', text: '填两人生日，看各种合婚法的结论', books: ['《八字合婚》', '《剋择讲义》'] },
  { id: 'jiemeng', label: '解梦', text: '写下梦的内容，逐个解释梦里的象征', books: ['《解梦大全》'] },
  { id: 'riqi', label: '古书论日', text: '选一天，看五部古书各怎么说这一天', books: ['《董公选择日要览》', '《诹吉便览》', '《宿曜经》', '《禽星易见》', '《备急千金要方》'] },
  { id: 'zuoxiang', label: '房子坐向配日子', text: '选大门朝向和一个日子，看这一天对你家房子好不好，再找出本月最合的日子', books: ['《地理正义铅弹子砂水要诀》'] },
  { id: 'qiming', label: '起名', text: '看一个名字的笔画、五格、读音和用字；还没想好名字，也能按姓和生日帮你配', books: ['《五行起名详解》', '《姓名判断术批判》', '《宝宝起名实用宝典》', '《易经与起名》', '《起名指南》'] },
  { id: 'nianjing', label: '古书论年', text: '选一年，看这一年的年景诗与五运六气', books: ['《地母经》', '《黄帝内经·素问》'] },
] as const;
const TOOL_OF_BOOK: Record<string, string> = { B080: 'hehun', B050: 'hehun', B086: 'jiemeng', B015: 'riqi', B066: 'riqi', B056: 'riqi', B043: 'riqi', B052: 'riqi', B064: 'nianjing', B051: 'nianjing', B091: 'zuoxiang' };
const ZUOSHAN_BOOKS = ['B050', 'B078'];

interface Ctx { ent: EntitlementState; retry: () => void; index: DianjiIndex | null }

const fieldOf = (id: string) => FIELDS.find((f) => f.id === id);
function bookOf(index: DianjiIndex | null, path: string): DianjiBook | undefined {
  for (const f of index?.fields ?? []) for (const b of f.books) if (b.docs.some((d) => d.path === path)) return b;
}
const docHref = (b: string, d: string, extra = '') => `#/dianji/book?b=${b}&d=${encodeURIComponent(d)}${extra}`;

/** 出处只写书名；占卜类「仅作文化参考」，医时类加「不作医疗建议」。 */
export function Provenance({ field, books }: { field?: string; books?: ReactNode }) {
  return (
    <p className="dj-prov">
      {books && <span>出处：{books}</span>}
      <span className="dj-warn">{CULTURE_LINE}</span>
      {fieldOf(field ?? '')?.health && <span className="dj-warn">{HEALTH_LINE}</span>}
    </p>
  );
}

const LOCK_TEXT = '书目、摘要与目录免费；全文、全文检索与起课工具为会员内容。';
/** 推算工具的锁说工具本身能做什么（AI 用户 u1：合婚的锁写的是看书）。 */
const TOOL_LOCK = '开通会员后可以用：八字合婚、起名（含帮你配名字）、解梦、古书论日、古书论年、房子坐向配日子，都按书中的方法算，并用白话讲清楚。';
/** 会员内容的门：查询中、免费、查询失败各有说明。分界在 domain/dianji.ts 的 DIANJI_ACCESS。 */
function Gate({ feature, ctx, title, children }: { feature: DianjiFeature; ctx: Ctx; title: string; children: ReactNode }) {
  const a = dianjiAccess(feature, ctx.ent);
  if (a === 'open') return <>{children}</>;
  if (a === 'checking') return <p className="alm-state">正在确认会员…</p>;
  if (a === 'error')
    return (
      <p className="alm-state is-error">
        会员状态未取到。<button type="button" onClick={ctx.retry}>重试</button>
      </p>
    );
  return <AlmanacLock title={title} text={feature === 'tools' ? TOOL_LOCK : LOCK_TEXT} />;
}

function Failed({ error }: { error: unknown }) {
  if (error instanceof AlmanacLocked) return <AlmanacLock title={error.reason === 'sign-in' ? '请先登录' : '会员内容'} text={LOCK_TEXT} />;
  return <p className="alm-state is-error">内容暂时取不到，稍后再试。</p>;
}

function SearchBox({ initial = '' }: { initial?: string }) {
  const [q, setQ] = useState(initial);
  return (
    <form
      className="dj-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) location.hash = `#/dianji/search?q=${encodeURIComponent(q.trim())}`;
      }}
    >
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="检索全部古籍：如 涉害、天乙贵人、孤辰" aria-label="检索全部古籍" maxLength={40} />
      <button type="submit">检索</button>
    </form>
  );
}

function Home({ ctx }: { ctx: Ctx }) {
  const idx = ctx.index;
  return (
    <div className="dj-page">
      <header className="dj-head">
        <h1>典籍</h1>
        <p className="pro-intro">
          历代择日、合婚、风水、天文历算等古籍的要义，按领域分门，每本附摘要、目录与全文。
          {idx && ` 共 ${idx.fields.reduce((n, f) => n + f.books.length, 0)} 部。`}
        </p>
        <SearchBox />
      </header>
      <p className="pro-intro">要动手算，例如合婚、看房子朝向配日子，请到「<a href="#/tuisuan">推算</a>」。</p>
      {!idx && <p className="alm-state">正在取书目…</p>}
      {idx?.fields.map((f) => {
        const def = fieldOf(f.id);
        return (
          <section key={f.id} className="dj-field">
            <h2>
              {def?.label ?? f.id}
              <small>{def?.blurb}</small>
            </h2>
            <ul className="dj-books">
              {f.books.map((b) => (
                <li key={b.id}>
                  <a href={`#/dianji/book?b=${b.id}`}>
                    <b>{b.title}</b>
                    <small className="dj-by">{b.author} · {b.era}</small>
                    <span>{b.about}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <Provenance />
    </div>
  );
}

function Crumbs({ field, book }: { field?: string; book?: DianjiBook }) {
  return (
    <nav className="dj-crumb" aria-label="位置">
      <a href="#/dianji">典籍</a>
      {field && <> › <a href="#/dianji">{fieldOf(field)?.label ?? field}</a></>}
      {book && <> › <a href={`#/dianji/book?b=${book.id}`}>{book.title}</a></>}
    </nav>
  );
}

function Reader({ path, ctx, terms, line }: { path: string; ctx: Ctx; terms: string[]; line: number | null }) {
  const open = dianjiAccess('fulltext', ctx.ent) === 'open';
  const { data, error } = useRemote(open ? `doc:${path}` : null, () => fetchDianjiDoc(path));
  const links: MdLinks = {
    resolve(p) {
      const b = bookOf(ctx.index, p);
      return b ? docHref(b.id, p) : null;
    },
  };
  return (
    <Gate feature="fulltext" ctx={ctx} title="全文">
      {error ? <Failed error={error} /> : !data || data.path !== path ? <p className="alm-state">正在取全文…</p> : <Markdown src={data.text} path={path} links={links} terms={terms} line={line} />}
    </Gate>
  );
}

function BookPage({ ctx, q }: { ctx: Ctx; q: URLSearchParams }) {
  const b = ctx.index?.fields.flatMap((f) => f.books).find((x) => x.id === q.get('b'));
  if (!ctx.index) return <p className="alm-state">正在取书目…</p>;
  if (!b) return <p className="alm-state">书目里没有这本书。<a href="#/dianji">回典籍</a></p>;
  const d = b.docs.find((x) => x.path === q.get('d'))?.path ?? b.docs[0]?.path;
  const terms = (q.get('h') ?? '').split(/\s+/).filter(Boolean);
  const tool = TOOLS.find((t) => t.id === TOOL_OF_BOOK[b.id]);
  return (
    // has-doc：从篇目点进某一篇时，手机上把正文排到篇目表前面（dianji.css）
    <div className={`dj-page${q.get('d') ? ' has-doc' : ''}`}>
      <Crumbs field={b.field} book={b} />
      <header className="dj-head">
        <h1>
          {b.title}
          <small>{fieldOf(b.field)?.label}</small>
        </h1>
        <Provenance field={b.field} books={b.title} />
      </header>
      <section className="pro-card dj-summary">
        <h3>这本书</h3>
        <dl className="dj-intro">
          <dt>作者</dt><dd>{b.author}</dd>
          <dt>年代</dt><dd>{b.era}</dd>
          <dt>讲什么</dt><dd>{b.about}</dd>
          <dt>核心方法</dt><dd>{b.method}</dd>
        </dl>
        {b.toc.length > 0 && (
          <details>
            <summary>目录（{b.toc.length} 节）</summary>
            <ol>{b.toc.map((t, i) => <li key={i}>{t}</li>)}</ol>
          </details>
        )}
        {(tool || ZUOSHAN_BOOKS.includes(b.id)) && (
          <p className="dj-related">
            {tool && <a href={`#/tuisuan/${tool.id}`}>{tool.label}</a>}
            {ZUOSHAN_BOOKS.includes(b.id) && <a href="#/pro">坐山资料（出日课 › 造葬日课）</a>}
          </p>
        )}
      </section>
      {b.docs.length > 1 && (
        <section className="dj-files">
          <div>
            <h3>篇目</h3>
            <ul>{b.docs.map((x) => <li key={x.path}><a href={docHref(b.id, x.path)} aria-current={x.path === d ? 'page' : undefined}>{x.title}</a></li>)}</ul>
          </div>
        </section>
      )}
      {d && (
        <article className="pro-card dj-reader" aria-label="全文">
          <h3>{b.docs.find((x) => x.path === d)?.title}</h3>
          <Reader path={d} ctx={ctx} terms={terms} line={Number(q.get('l')) || null} />
        </article>
      )}
    </div>
  );
}

function SearchPage({ ctx, q }: { ctx: Ctx; q: string }) {
  const open = dianjiAccess('search', ctx.ent) === 'open';
  const { data, error } = useRemote<DianjiSearch>(open && q ? `q:${q}` : null, () => searchDianji(q));
  const terms = q.split(/\s+/).filter(Boolean);
  const mark = (s: string) => {
    const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    return s.split(re).map((x, i) => (i % 2 ? <mark key={i}>{x}</mark> : x));
  };
  const groups = new Map<string, DianjiSearch['hits']>();
  for (const h of data?.hits ?? []) groups.set(h.path, [...(groups.get(h.path) ?? []), h]);
  return (
    <div className="dj-page">
      <Crumbs />
      <header className="dj-head">
        <h1>检索</h1>
        <SearchBox initial={q} />
      </header>
      <Gate feature="search" ctx={ctx} title="全文检索">
        {error ? (
          <Failed error={error} />
        ) : !q ? null : !data || data.q !== q.slice(0, 40) ? (
          <p className="alm-state">正在检索…</p>
        ) : (
          <>
            <p className="pro-intro">「{q}」共 {data.total} 处{data.total > data.hits.length ? `，先列 ${data.hits.length} 处` : ''}。多个词用空格分开，须同在一句。</p>
            {[...groups].map(([path, hits]) => {
              const b = bookOf(ctx.index, path);
              return (
                <section key={path} className="pro-card dj-hits">
                  <h3>{hits[0].book}<small>{hits[0].title}</small></h3>
                  <ul>
                    {hits.map((h) => (
                      <li key={h.line}>
                        <a href={docHref(b?.id ?? '', path, `&l=${h.line}&h=${encodeURIComponent(q)}`)}>
                          {h.heading && <small>{h.heading}</small>}
                          <span>{mark(h.text)}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}
      </Gate>
      <Provenance />
    </div>
  );
}

function ToolPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const t = TOOLS.find((x) => x.id === id);
  if (!t) return <p className="alm-state">没有这个推算。<a href="#/tuisuan">回推算</a></p>;
  return (
    <div className="dj-page">
      <nav className="dj-crumb" aria-label="位置"><a href="#/tuisuan">推算</a></nav>
      <header className="dj-head">
        <h1>
          {t.label}
          <small>{t.text}</small>
        </h1>
        <Provenance books={t.books.join('')} field={t.id === 'riqi' || t.id === 'nianjing' ? 'yunqi' : undefined} />
      </header>
      <Gate feature="tools" ctx={ctx} title={t.label}>
        <Suspense fallback={<p className="alm-state">正在载入工具…</p>}>
          <Tools id={t.id} />
        </Suspense>
      </Gate>
    </div>
  );
}

export default function DianjiView({ hash, entitlement, onRetryEntitlement }: { hash: string; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const { data: index } = useRemote('index', fetchDianjiIndex);
  useEffect(() => {
    if (entitlement !== 'member') forgetDianji();
  }, [entitlement]);
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const q = new URLSearchParams(query);
  const ctx: Ctx = { ent: entitlement, retry: onRetryEntitlement, index };
  const sub = path.replace(/^\/dianji\/?/, '');
  if (sub === 'book') return <BookPage ctx={ctx} q={q} />;
  if (sub === 'search') return <SearchPage ctx={ctx} q={q.get('q') ?? ''} />;
  if (sub.startsWith('tool/')) return <ToolPage ctx={ctx} id={sub.slice(5)} />;
  // 推算频道（#/tuisuan、#/tuisuan/<工具>）：与典籍共用会员门与工具页
  if (path === '/tuisuan') return <TuisuanHome />;
  if (path.startsWith('/tuisuan/')) return <ToolPage ctx={ctx} id={path.slice(9)} />;
  return <Home ctx={ctx} />;
}

/** 推算频道首页：按古书的方法动手算。 */
function TuisuanHome() {
  return (
    <div className="dj-page">
      <header className="dj-head">
        <h1>推算</h1>
        <p className="pro-intro">按古书里的方法，填上你的资料，一步一步推出结果，每一步都写明出自哪本书。</p>
      </header>
      <section className="dj-tools" aria-label="推算">
        {TOOLS.map((t) => (
          <a key={t.id} href={`#/tuisuan/${t.id}`}>
            <b>{t.label}</b>
            <small>{t.text}</small>
          </a>
        ))}
      </section>
    </div>
  );
}
