/**
 * 「典籍」频道：把古籍整理稿（docs/knowledge/）、逐本盘点（docs/sources/books/）与机读数据（docs/sources/data/）
 * 全部放进 App；外加六壬起课、奇门起局、八字合婚三个工具。整块按需加载（App.tsx 用 lazy），内容从 /api/knowledge 取。
 *   #/dianji                    领域与书目、检索框、工具
 *   #/dianji/book?b=B044&d=…&l=…&h=…   一本书：摘要、目录、整理稿全文、数据表、盘点
 *   #/dianji/search?q=…         全文检索
 *   #/dianji/data?p=…&k=[…]     数据表
 *   #/dianji/tool/liuren|qimen|hehun   工具
 */
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { AI_LINE, CULTURE_LINE, FIELDS, HEALTH_LINE, dianjiAccess, type DianjiBook, type DianjiFeature, type DianjiIndex, type DianjiSearch } from '../../domain/dianji';
import { AlmanacLocked } from '../../services/api';
import type { EntitlementState } from '../../services/entitlement';
import { fetchDianjiData, fetchDianjiDoc, fetchDianjiIndex, forgetDianji, searchDianji } from '../../services/knowledge';
import { AlmanacLock, useRemote } from '../common';
import { DataView } from './DataView';
import { Markdown, type MdLinks } from './Markdown';
import '../../dianji.css';

const Tools = lazy(() => import('./Tools'));

export const TOOLS = [
  { id: 'liuren', label: '六壬起课', text: '日期时刻 → 四课、三传、天将、课体', books: ['B044', 'B045'] },
  { id: 'qimen', label: '奇门起局', text: '日期时刻 → 局数、值符值使、九宫盘、格局', books: ['B046', 'B047'] },
  { id: 'hehun', label: '八字合婚', text: '双方生辰 → 纳音、属相、吕才九宫等各法结论', books: ['B080', 'B050'] },
] as const;
const ZUOSHAN_BOOKS = ['B050', 'B078'];

interface Ctx { ent: EntitlementState; retry: () => void; index: DianjiIndex | null }

const fieldOf = (id: string) => FIELDS.find((f) => f.id === id);
function bookOf(index: DianjiIndex | null, path: string): DianjiBook | undefined {
  for (const f of index?.fields ?? []) for (const b of f.books) if ([...b.docs, ...b.data, ...b.ledger].some((d) => d.path === path)) return b;
}
const docHref = (b: string, d: string, extra = '') => `#/dianji/book?b=${b}&d=${encodeURIComponent(d)}${extra}`;
const dataHref = (p: string) => `#/dianji/data?p=${encodeURIComponent(p)}`;
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** 每页都标来源与审定口径；占卜类加「仅作文化参考」，医时类加「不作医疗建议」。 */
export function Provenance({ field, source }: { field?: string; source: ReactNode }) {
  return (
    <p className="dj-prov">
      <span>来源：{source}</span>
      <span>{AI_LINE}</span>
      <span className="dj-warn">{CULTURE_LINE}</span>
      {fieldOf(field ?? '')?.health && <span className="dj-warn">{HEALTH_LINE}</span>}
    </p>
  );
}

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
  return <AlmanacLock title={title} text="书目、摘要与目录免费；整理稿全文、全文检索、数据表与起课工具为会员内容。" />;
}

function Failed({ error }: { error: unknown }) {
  if (error instanceof AlmanacLocked) return <AlmanacLock title={error.reason === 'sign-in' ? '请先登录' : '会员内容'} text="整理稿全文、全文检索、数据表与起课工具为会员内容。" />;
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
          创始人交来的古籍逐页整理稿，按领域分门；每本附摘要、目录、覆盖清单与可机读的数据表。
          {idx && ` 共 ${idx.fields.reduce((n, f) => n + f.books.length, 0)} 部、整理稿 ${idx.docCount} 篇、数据表 ${idx.dataCount} 个。`}
        </p>
        <SearchBox />
      </header>
      <section className="dj-tools" aria-label="工具">
        {TOOLS.map((t) => (
          <a key={t.id} href={`#/dianji/tool/${t.id}`}>
            <b>{t.label}</b>
            <small>{t.text}</small>
          </a>
        ))}
        <a href="#/pro">
          <b>坐山资料</b>
          <small>在「出日课 › 造葬日课」里选坐山，照录《永吉通书》《剋择讲义》坐山表</small>
        </a>
      </section>
      {!idx && <p className="alm-state">正在取书目…</p>}
      {idx?.fields.map((f) => {
        const def = fieldOf(f.id);
        return (
          <section key={f.id} className="dj-field" id={`dj-${f.id}`}>
            <h2>
              {def?.label ?? f.id}
              <small>{def?.blurb}</small>
            </h2>
            <ul className="dj-books">
              {f.books.map((b) => (
                <li key={b.id}>
                  <a href={`#/dianji/book?b=${b.id}`}>
                    <b>{b.title}</b>
                    <small className="dj-id">{b.id} · 整理稿 {b.docs.length} · 数据 {b.data.length}</small>
                    <span>{b.summary.slice(0, 90)}{b.summary.length > 90 ? '…' : ''}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <Provenance source="docs/knowledge/、docs/sources/data/、docs/sources/books/" />
    </div>
  );
}

function Crumbs({ field, book }: { field?: string; book?: DianjiBook }) {
  return (
    <nav className="dj-crumb" aria-label="位置">
      <a href="#/dianji">典籍</a>
      {field && (
        <>
          {' › '}
          <a href="#/dianji">{fieldOf(field)?.label ?? field}</a>
        </>
      )}
      {book && (
        <>
          {' › '}
          <a href={`#/dianji/book?b=${book.id}`}>{book.title}</a>
        </>
      )}
    </nav>
  );
}

function useLinks(index: DianjiIndex | null): MdLinks {
  return {
    resolve(path) {
      const b = bookOf(index, path);
      if (!b) return null;
      return path.startsWith('sources/data/') ? dataHref(path) : docHref(b.id, path);
    },
  };
}

function Reader({ path, ctx, terms, line }: { path: string; ctx: Ctx; terms: string[]; line: number | null }) {
  const open = dianjiAccess('fulltext', ctx.ent) === 'open';
  const { data, error } = useRemote(open ? `doc:${path}` : null, () => fetchDianjiDoc(path));
  const links = useLinks(ctx.index);
  return (
    <Gate feature="fulltext" ctx={ctx} title="整理稿全文">
      {error ? <Failed error={error} /> : !data || data.path !== path ? <p className="alm-state">正在取全文…</p> : path.endsWith('.md') ? <Markdown src={data.text} path={path} links={links} terms={terms} line={line} /> : <pre className="dj-raw">{data.text}</pre>}
    </Gate>
  );
}

function BookPage({ ctx, q }: { ctx: Ctx; q: URLSearchParams }) {
  const b = ctx.index?.fields.flatMap((f) => f.books).find((x) => x.id === q.get('b'));
  if (!ctx.index) return <p className="alm-state">正在取书目…</p>;
  if (!b) return <p className="alm-state">书目里没有这本书。<a href="#/dianji">回典籍</a></p>;
  const all = [...b.docs, ...b.ledger];
  const d = all.find((x) => x.path === q.get('d'))?.path ?? b.docs[0]?.path ?? b.ledger[0]?.path;
  const terms = (q.get('h') ?? '').split(/\s+/).filter(Boolean);
  const tools = TOOLS.filter((t) => (t.books as readonly string[]).includes(b.id));
  return (
    <div className="dj-page">
      <Crumbs field={b.field} book={b} />
      <header className="dj-head">
        <h1>
          {b.title}
          <small>{b.id} · {fieldOf(b.field)?.label}</small>
        </h1>
        <Provenance field={b.field} source={`${b.id}${b.title}${b.source ? `（${b.source}）` : ''}；本页 docs/${d ?? ''}`} />
      </header>
      <section className="pro-card dj-summary">
        <h3>摘要</h3>
        <p>{b.summary}</p>
        {b.toc.length > 0 && (
          <details>
            <summary>目录（{b.toc.length} 节）</summary>
            <ol>{b.toc.map((t, i) => <li key={i}>{t}</li>)}</ol>
          </details>
        )}
        {(tools.length > 0 || b.id === 'B050' || b.id === 'B078') && (
          <p className="dj-related">
            {tools.map((t) => <a key={t.id} href={`#/dianji/tool/${t.id}`}>{t.label}</a>)}
            {ZUOSHAN_BOOKS.includes(b.id) && <a href="#/pro">坐山资料（出日课 › 造葬日课）</a>}
          </p>
        )}
      </section>
      <section className="dj-files">
        {b.docs.length > 0 && (
          <div>
            <h3>整理稿</h3>
            <ul>{b.docs.map((x) => <li key={x.path}><a href={docHref(b.id, x.path)} aria-current={x.path === d ? 'page' : undefined}>{x.title}</a> <small>{kb(x.size)}</small></li>)}</ul>
          </div>
        )}
        {b.ledger.length > 0 && (
          <div>
            <h3>逐本盘点（覆盖清单）</h3>
            <ul>{b.ledger.map((x) => <li key={x.path}><a href={docHref(b.id, x.path)} aria-current={x.path === d ? 'page' : undefined}>{x.title}</a> <small>{kb(x.size)}</small></li>)}</ul>
          </div>
        )}
        {b.data.length > 0 && (
          <div>
            <h3>数据表</h3>
            <ul>{b.data.map((x) => <li key={x.path}><a href={dataHref(x.path)}>{x.title}</a> <small>{kb(x.size)}</small></li>)}</ul>
          </div>
        )}
      </section>
      {d && (
        <article className="pro-card dj-reader" aria-label="全文">
          <h3>{all.find((x) => x.path === d)?.title}<small>docs/{d}</small></h3>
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
            <p className="pro-intro">「{q}」共 {data.total} 处{data.total > data.hits.length ? `，先列 ${data.hits.length} 处` : ''}。多个词用空格分开，须同在一行。</p>
            {[...groups].map(([path, hits]) => {
              const b = bookOf(ctx.index, path);
              return (
                <section key={path} className="pro-card dj-hits">
                  <h3>{hits[0].book}<small>{hits[0].title}</small></h3>
                  <ul>
                    {hits.map((h) => (
                      <li key={h.line}>
                        <a href={docHref(b?.id ?? '', path, `&l=${h.line}&h=${encodeURIComponent(q)}`)}>
                          <small>{h.heading || '（篇首）'} · 第 {h.line} 行</small>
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
      <Provenance source="docs/knowledge/ 全部整理稿与 docs/sources/books/ 逐本盘点" />
    </div>
  );
}

function DataPage({ ctx, q }: { ctx: Ctx; q: URLSearchParams }) {
  const p = q.get('p') ?? '';
  const [keys, setKeys] = useState<string[]>(() => {
    try {
      const k = JSON.parse(q.get('k') ?? '[]');
      return Array.isArray(k) ? k.map(String) : [];
    } catch {
      return [];
    }
  });
  const open = dianjiAccess('data', ctx.ent) === 'open';
  const { data, error } = useRemote(open && p ? `data:${p}` : null, () => fetchDianjiData(p));
  const b = bookOf(ctx.index, p);
  const onKeys = (k: string[]) => {
    setKeys(k);
    history.replaceState(null, '', `${dataHref(p)}${k.length ? `&k=${encodeURIComponent(JSON.stringify(k))}` : ''}`);
  };
  return (
    <div className="dj-page">
      <Crumbs field={b?.field} book={b} />
      <header className="dj-head">
        <h1>
          {p.split('/').pop()}
          <small>数据表</small>
        </h1>
        <Provenance field={b?.field} source={`${b ? `${b.id}${b.title}；` : ''}docs/${p}`} />
      </header>
      <Gate feature="data" ctx={ctx} title="数据表">
        {error ? <Failed error={error} /> : !data || data.path !== p ? <p className="alm-state">正在取数据…</p> : <DataView path={p} text={data.text} keys={keys} onKeys={onKeys} />}
      </Gate>
    </div>
  );
}

function ToolPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const t = TOOLS.find((x) => x.id === id);
  if (!t) return <p className="alm-state">没有这个工具。<a href="#/dianji">回典籍</a></p>;
  const books = ctx.index?.fields.flatMap((f) => f.books).filter((b) => (t.books as readonly string[]).includes(b.id)) ?? [];
  return (
    <div className="dj-page">
      <Crumbs />
      <header className="dj-head">
        <h1>
          {t.label}
          <small>{t.text}</small>
        </h1>
        <Provenance source={books.length ? books.map((b, i) => <span key={b.id}>{i > 0 && '、'}<a href={`#/dianji/book?b=${b.id}`}>{b.id}{b.title}</a></span>) : t.books.join('、')} />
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
  if (sub === 'data') return <DataPage ctx={ctx} q={q} />;
  if (sub.startsWith('tool/')) return <ToolPage ctx={ctx} id={sub.slice(5)} />;
  return <Home ctx={ctx} />;
}
