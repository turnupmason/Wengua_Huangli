/**
 * 「典籍」频道：古籍要义（docs/knowledge/）放进 App，外加八字合婚、解梦、古书论日论年、房子坐向配日子等工具（六壬起课、奇门起局 2026-12-07 移出，留给以后的软件）。
 * 整块按需加载（App.tsx 用 lazy），内容从 /api/knowledge 取；服务器发来的文字已清理（不含内部语句）。
 *   #/dianji                              领域与书目、检索框、工具
 *   #/dianji/book?b=…&d=…&l=…&h=…&s=…      一本书：摘要、目录、全文（l 跳到行，h 标亮的词，s 跳到章节）
 *   #/dianji/search?q=…&f=…&b=…&o=…       全文检索（f 门类、b 书、o 从第几处起）
 *   #/dianji/tool/hehun|jiemeng|riqi|nianjing|zuoxiang|qiming      工具
 * 页面只写出处书名，不写编号、页码、文件、审定说明（创始人 2026-12-06）。
 */
import { H1, ToolPage, homeAt, type Ctx } from './ToolPage';
import { TOOLS, TOOL_GROUPS, TOOL_TOP, toolTop } from './toolList';
export { TOOLS, TOOL_GROUPS, TOOL_TOP };
import { tidy, tidyBook, tidyUser, squeeze,  Zw } from '../tidy';
import { scrollBehavior } from '../motion';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { qOf } from '../../domain/held';
import { HelpLine } from '../CrisisHelp';
import { aboutShort, guideLinks,  ORIGINAL_BOOKS,  freeTag,  TRIAL_TOOLS,  recentTools,  type DianjiBook,  type DianjiIndex } from '../../domain/dianji';
import { looksMember,  type EntitlementState } from '../../services/entitlement';
import { useJia } from '../../services/jia';
import { fetchDianjiIndex, forgetDianji } from '../../services/knowledge';
import { lazyRetry, useRemote } from '../shell';
import { readingPosition } from './djRead';
import { headShow } from './djRead';
import { FoldEnd } from './FoldEnd';
import { phrases } from './answer';
import { fieldOf, bookOf, docHref, FREE_DOCS,  IndexWait,  SearchBox } from './dianjiBits';

const DianjiBook = lazyRetry(() => import('./DianjiBook').then((m) => m.default), '典籍');
/** 要历法库才知道今天翻到哪一页：书单先出来，这一条后到，位置先占着（两行字）。 */
const JieToday = lazyRetry(() => import('./JieView').then((m) => m.JieToday), undefined, <div className="jie-today"><b>今天翻到这一页</b><small>正在翻…</small><div>{'\u3000'}<br />{'\u3000'}</div></div>);

/** 书目计数：书单里有当代著作，不能统称「古籍」（第二轮 AI 用户试用）。 */
function bookCount(idx: DianjiIndex): string {
  const all = idx.fields.flatMap((f) => f.books);
  const modern = all.filter((b) => b.era.startsWith('当代')).length;
  const orig = `其中 ${all.filter((b) => ORIGINAL_BOOKS[b.id]).length} 部有原文，其余是白话讲解。`; // 第十一轮 r26-5
  return modern ? `共 ${all.length} 部典籍（古籍 ${all.length - modern} 部，当代著作 ${modern} 部），${orig}` : `共 ${all.length} 部，${orig}`;
}

/** 《历学会通》在选日子的理由里出现，书单里没有单列：它收在《选择》卷五（第二轮试用 u4）。 */
function lixueNote(idx: DianjiIndex) {
  const b = idx.fields.flatMap((f) => f.books).find((x) => x.id === 'B085');
  const s = b?.toc.find((t) => t.includes('历学会通'));
  return b && s ? docHref(b.id, b.docs[0].path, `&s=${encodeURIComponent(s)}`) : null;
}

/** 每个门类先列 1 部（该门最常用的那部），其余点开再列（第五轮 J-03 y4：360 宽首页 7304px；第六轮 J-05 k12：列 4 部仍约 5243px）。 */
// 走查 2026-12-20：电脑上一排三本，只露一本时右边空两格；先给三本，手机上（一栏）用样式只露第一本
const BOOKS_SHOWN = 3;
/** 首页点开过的书单、专门的书（2026-12-14 交互自查：点进一本书再按返回，展开的书单收回去了）。只记在本标签页。 */
const OPENED = 'dj-home-open';
const opened = (): string[] => {
  try {
    const v = JSON.parse(sessionStorage.getItem(OPENED) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const keepOpened = (id: string, on: boolean) => {
  try {
    sessionStorage.setItem(OPENED, JSON.stringify([...opened().filter((x) => x !== id), ...(on ? [id] : [])]));
  } catch { /* 无痕模式等存不了：回来时收起，不影响阅读 */ }
};
function BookList({ id, books, full }: { id: string; books: DianjiBook[]; full?: boolean }) {
  // 返回首页时同步读出，内容高度当场就在，App 才滚得回原处
  const [more, setAll] = useState(() => opened().includes(id));
  const all = more || !!full || books.length < 3;
  const rest = books.length - BOOKS_SHOWN > 1 ? books.length - BOOKS_SHOWN : 0; // 只剩一部的不藏
  return (
    <>
      <ul className={`dj-books${all ? ' is-all' : ''}`}>
        {(all || rest <= 0 ? books : books.slice(0, BOOKS_SHOWN)).map((b) => (
          <li key={b.id}>
            <a href={`#/dianji/book?b=${b.id}`}>
              <b><i>{tidy(b.title)}</i>{ORIGINAL_BOOKS[b.id] ? <small className="dj-tag is-free">有原文</small> : <small className="dj-tag">白话讲解</small>}</b>
              {/* 小白通读第三轮：作者、年代分两块排，折行时行尾不留「·」 */}
              <small className="dj-by">{b.author.startsWith('不详') ? `作者${b.author}` : b.author}<span className="sr">，</span><span className="dj-era">{b.era.length <= 16 ? <span className="alm-nw">{b.era}</span> /* 第二十轮 M6：年代整块不拆行 */ : tidy(b.era, 6)}</span></small>
              <span>{tidy(aboutShort(b.about))}</span>
            </a>
          </li>
        ))}
      </ul>
      {books.length > 1 && !all && <button type="button" className={`pro-back dj-more-books${rest > 0 ? '' : ' is-narrow-only'}`} onClick={() => (setAll(true), keepOpened(id, true))}>展开其余<span className="dj-rest-wide">{`\u00a0${rest}\u00a0`}</span><span className="dj-rest-narrow">{`\u00a0${books.length - 1}\u00a0`}</span>部</button> /* 审图 2026-12-21：按钮是弹性排版，数字两边的普通空格被吃掉成「展开其余17部」 */}
      {more && !full && books.length > 2 && <button type="button" className={`pro-back dj-more-books${rest > 0 ? '' : ' is-narrow-only'}`} onClick={(e) => { const sec = e.currentTarget.closest('section'); flushSync(() => setAll(false)); keepOpened(id, false); sec?.scrollIntoView({ block: 'nearest' }); }}>收起</button>}
    </>
  );
}

/** 六壬、奇门、七政、日本历注这类专门的书排到后面、默认收起，首页不那么长（第三轮 m1、m5、y4）。 */
const DEEP_FIELDS = ['liuren', 'qimen', 'tianwen', 'daojiao', 'riben'];

function ContinueReading({ index }: { index: DianjiIndex }) {
  const pos = readingPosition();
  const book = pos && bookOf(index, pos.path);
  if (!book || !pos) return null;
  const doc = book.docs.find(d => d.path === pos.path);
  return (
    <a className="dj-continue" href={docHref(book.id, pos.path, `&l=${pos.line}`)}>
      <b>继续阅读</b>
      <span>{tidyBook(`${book.title}${doc && doc.title !== book.title ? `：${doc.title}` : ''}`)}</span>
      <small>{pos.percent > 0 ? tidy([pos.percent, "% ›"]) : '›'}</small>
    </a>
  );
}

function Home({ ctx }: { ctx: Ctx }) {
  const idx = ctx.index;
  const lixue = idx && lixueNote(idx);
  const guides = guideLinks(idx);
  const [guide, setGuide] = useState(() => opened().find((x) => x.startsWith('guide:'))?.slice(6)), cur = guides.some((g) => g.id === guide) ? guide : guides[0]?.id /* 书目还没下完时 guides 是空的 */, tabs = useRef<HTMLDivElement>(null); // 点进一篇再回来，还在刚才那一组（盲审七 y46f-5）
  useEffect(() => { const on = tabs.current?.querySelector<HTMLElement>('[aria-pressed=true]'); if (guide && on) tabs.current!.scrollLeft = on.offsetLeft - tabs.current!.offsetLeft - 40; }, [guides.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void DianjiBook.preload(); }, []); // 断了网，从这一页点检索也打得开（mang4）
  const [deepOpen, setDeepOpen] = useState(() => opened().includes('deep'));
  const [only, setOnly] = useState(() => opened().includes('orig')); // 第十一轮 r26-5：只看有原文的
  const fields = only ? (idx?.fields ?? []).map((f) => ({ ...f, books: f.books.filter((b) => ORIGINAL_BOOKS[b.id]) })).filter((f) => f.books.length) : idx?.fields ?? [];
  const deep = only ? [] : fields.filter((f) => DEEP_FIELDS.includes(f.id));
  const common = fields.filter((f) => only || !DEEP_FIELDS.includes(f.id));
  const field = (f: DianjiIndex['fields'][number]) => {
    const def = fieldOf(f.id);
    return (
      <section key={f.id} id={`dj-f-${f.id}`} className="dj-field">
        <h2>
          {def?.label ?? f.id}
          <small>{tidy(def?.blurb)}</small>
        </h2>
        <BookList id={f.id} books={f.books} full={only} />
      </section>
    );
  };
  return (
    <div className="dj-page">
      <header className="dj-head">
        <H1 name="典籍" />
        <p className="pro-intro">{tidy('黄历上的宜忌、吉凶，大多出自这些书。每部都有白话讲解，标「有原文」的还能读原书的字句。')}</p>
        <SearchBox />
        {!looksMember(ctx.ent) && <p className="dj-note">{tidy([FREE_DOCS, "，其余要会员。"])}</p>}
      </header>
      {/* 第三十批：先给「按事先读」，书目数和门类挨着书单放；原来检索框下面隔着五六行才到这张卡，超大字时第一屏看不到 */}
      {idx ? <ContinueReading index={idx} /> : <IndexWait ctx={ctx} />}
      {idx || ctx.indexError ? <JieToday /> : null}{/* 书单先取：这一条要历法库，慢网上不跟书单抢 */}
      {guides.length > 0 && (
        <section className="pro-card dj-guides" aria-label="先读这几篇">
          <h3 aria-level={2}><span className="nobr">不知从哪读起？</span><Zw /><span className="nobr"><span className="alm-nw">按要办的事</span><Zw /><span className="alm-nw">先读这几篇</span></span></h3>
          {/* 一次只摊开一件事，免得首页更长（手机、平板、桌面一样） */}
          <div ref={tabs} className="dj-guide-tabs" role="group" aria-label="要办的事">
            {guides.map((g) => <button key={g.id} type="button" aria-pressed={g.id === cur} onClick={(e) => { setGuide(g.id); guides.forEach((x) => keepOpened(`guide:${x.id}`, x === g)); e.currentTarget.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest', inline: 'nearest' }); }}>{g.label}</button>)}
          </div>
          {guides.map((g) => (
            <div key={g.id} className={`dj-guide${g.id === cur ? ' is-on' : ''}`}>
              <b>{tidy([g.label, "的人先读"])}</b>
              {/* 和「我的」「提醒」同一种行（feel.css .go-rows）：说明贴着自己那本书名，两本之间隔一条细线，整行都能点。原来书名到说明、说明到下一本一样远，分不出哪句说哪本 */}
              <div className="go-rows">
                {g.picks.map((p) => (
                    <a key={p.href} href={p.href}><span>{/* 走查 2026-12-20：书名篇名照通行写法放进一对书名号里（《玉匣记·十五、婚嫁》），不写成「《玉匣记》·十五、婚嫁」 */}{tidyUser(((sec) => (/》$/.test(p.title) ? `${p.title.slice(0, -1)}\u2060·${sec}》` : `${p.title}\u2060·${sec}`))(headShow(p.section).replace(/（[^（）]*）$/, '') /* 篇名后面的括注（「三合系月神与……」）新手看不懂，下面那句说明讲的是什么 */)) /* 不断行连接符：间隔号不落到下一行行首，复制时去掉（main.tsx） */ /* 篇名里的「（」折到行首时顶到左边线 */}</span><small>{tidy(p.why)}</small><span className="go" aria-hidden="true">›</span></a>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
      {idx && (
        <div className="dj-head">
          <p className="dj-note">{tidy(only ? `有原文的 ${fields.reduce((n, f) => n + f.books.length, 0)} 部。` : bookCount(idx))}</p>
        </div>
      )}
      {/* 「只看有原文的」和门类：手机排一行，放不下（超大字）、宽屏各占一行（大屏 23、盲审 s30） */}
      <div className="dj-narrow">
      {idx && <button type="button" className="dj-only" aria-pressed={only} onClick={() => (setOnly(!only), keepOpened('orig', !only))}>只看有原文的</button>}
      {fields.length > 1 && (
        <nav className="dj-jump" aria-label="门类">
          {[...common, ...deep].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                const el = document.getElementById(`dj-f-${f.id}`);
                const box = el?.closest('details');
                if (box) box.open = true; // 专门的书收在折叠框里，先打开
                el?.firstElementChild /* 那一段是 display: contents，自己没有位置（N36-6） */?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
              }}
            >
              {fieldOf(f.id)?.label ?? f.id}
            </button>
          ))}
        </nav>
      )}
      </div>
      {common.map(field)}
      {deep.length > 0 && (
        <details className="pro-card dj-deep" open={deepOpen} onToggle={(e) => (setDeepOpen(e.currentTarget.open), keepOpened('deep', e.currentTarget.open))}>
          <summary>
            专门的术数与天文书
            <small>{tidy([deep.map((f) => fieldOf(f.id)?.label ?? f.id).join('、'), "，共 ", deep.reduce((n, f) => n + f.books.length, 0), " 部"])}</small>
          </summary>
          {deep.map(field)}
          <FoldEnd label="收起专门的书" />
        </details>
      )}
      {/* 小白通读第三轮：只有在选日子理由里见过这部书的人才找，挪到书单后面 */}
      {lixue && <p className="pro-intro dj-intro-2">{tidy(['《历学会通》收在《选择》卷五，', <span key="a" className="nobr"><a className="dj-inline" href={lixue}>在这里读</a>。</span>]) /* 走 tidy：打头的书名号顶到左边线 */}</p>}
      {idx && <p className="pro-intro">
        要动手算，例如合婚、看房子朝向配日子，<span className="nobr">请到「<a className="dj-inline" href="#/tuisuan">推算</a>{squeeze('」。')}</span>
      </p>}
    </div>
  );
}

export default function DianjiView({ hash, from = '', entitlement, onRetryEntitlement }: { hash: string; /** 上一页的地址（不带 #），App 记的 */ from?: string; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const { data: index, error: indexError, retry: retryIndex } = useRemote('index', fetchDianjiIndex);
  useEffect(() => {
    if (entitlement !== 'member') forgetDianji();
  }, [entitlement]);
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const q = new URLSearchParams(query);
  const ctx: Ctx = { ent: entitlement, retry: onRetryEntitlement, index, indexError, retryIndex, from };
  const sub = path.replace(/^\/dianji\/?/, '');
  if (sub === 'search') return <Search ctx={ctx} q={q} />;
  if (sub === 'book' || sub === 'jie') return <DianjiBook sub={sub} ctx={ctx} q={q} />;
  if (sub.startsWith('tool/')) return <ToolPage key={sub} ctx={ctx} id={sub.slice(5)} />;
  // 推算频道（#/tuisuan、#/tuisuan/<工具>）：与典籍共用会员门与工具页
  // 第六轮 I-36：#/tuisuan/（带斜杠）也是推算首页
  if (path === '/tuisuan' || path === '/tuisuan/') return <TuisuanHome ent={entitlement} />;
  if (path.startsWith('/tuisuan/') && TOOLS.some((t) => t.id === path.slice(9))) return <ToolPage key={path} ctx={ctx} id={path.slice(9)} />;
  if (path.startsWith('/tuisuan/')) return <TuisuanHome ent={entitlement} />; // 没有这一项的老链接
  return <Home ctx={ctx} />;
}

/** 检索页那一包没取到（断网、太慢）：还没法看写的是什么，电话先摆着（mang4）。 */
function Search({ ctx, q }: { ctx: Ctx; q: URLSearchParams }) {
  const { Component, error } = DianjiBook.useChunk();
  return Component ? <Component sub="search" ctx={ctx} q={q} /> : <>{error ?? <p className="alm-state" role="status">正在打开…</p>}{!!qOf(q) && <HelpLine loud={!!error} />}</>;
}
/** 书页、节日原话那两包：测试里一画就要有。 */
export const readyBook = () => Promise.all([DianjiBook.preload(), JieToday.preload()]);
/** 推算首页每项的小标签：和工具页里的试用说明同一处出（domain/dianji.ts）。 */
export const tagOf = (id: string) => (TRIAL_TOOLS.has(id) ? freeTag(id) : '会员');
/** 推算频道首页：按古书的方法动手算。不是会员时每项标「会员」（第四轮 D-26：点进去才看到开通卡）。 */
function TuisuanHome({ ent }: { ent: EntitlementState }) {
  const full = looksMember(ent); // 上次是会员的，核对时就不写「免费几次」（写了又撤，整页往上跳）
  const cards = (list: readonly (typeof TOOLS)[number][]) => list.map((t) => (
    <a key={t.id} href={`#/tuisuan/${t.id}`} onClick={() => { homeAt.y = window.scrollY; }}>
      <b>{tidy(t.label)}</b>
      <small>{tidy(phrases(t.text))}</small>
      {/* 第十一轮 r22-11：每张都写明免费几次，空白的看不出免不免费。第三十三批：原是夹在名字和说明中间的加粗小框，抢了名字；改成末行小字 */}
      {!full && <small className="dj-free">{tidy(tagOf(t.id))}</small>}
    </a>
  ));
  const group = (id: string, label: string, list: readonly (typeof TOOLS)[number][]) => (
    <section key={id} className="dj-tools" aria-labelledby={`tg-${id}`}>
      <h2 id={`tg-${id}`} className="dj-h dj-tools-h">{label}</h2>
      {id === 'fang' ? (<>
        {cards(list.filter((t) => t.id === 'wojia')) /* 天天能看、不用动工的一张图，露在外面 */}
        {/* 第十轮 p22-8：房子五项合成一张卡，点开再列；从里面一项返回时照旧开着 */}
        <details className="dj-tools-fold" open={opened().includes('fang')} onToggle={(e) => keepOpened('fang', e.currentTarget.open)}>
          <summary><b>开门、安灶、动工方位</b><small>{tidy(phrases('大门、灶台、修房动工，看方位和日子'))}</small>{!full && <small className="dj-free">{tidy('每样免费 1 次')}</small>}</summary>
          <div className="dj-tools">{cards(list.filter((t) => t.id !== 'wojia'))}</div>
        </details>
      </>) : cards(list)}
    </section>
  );
  // 第十轮复测 p05-N4 p08-N7：解梦、合婚用过也列；第十一轮 r22-10：「刚用过」收成一行字，下面各项位置不变、不重复摆卡片
  const [recent] = useState(() => recentTools().flatMap((id) => TOOLS.find((t) => t.id === id) ?? []).slice(0, 4));
  const [jia] = useJia(), ids = toolTop(!!jia.single && !jia.kids?.length);
  const top = ids.flatMap((id) => TOOLS.find((t) => t.id === id) ?? []);
  useEffect(() => { if (homeAt.back && homeAt.y > 0) window.scrollTo({ top: homeAt.y, behavior: 'instant' }); homeAt.back = false; }, []);
  return (
    <div className="dj-page dj-tuisuan">
      <header className="dj-head">
        <H1 name="推算" />
        <p className="pro-intro">{tidy(`照古书的老方法算一件具体的事，结论用白话说。${full ? '' : '每一项都能免费用，次数写在下面。' /* f30-5：原来把二十项的次数念一遍，三行；每张卡片上已经各写了 */}`)}</p>
      </header>
      {recent.length > 0 && <p className="dj-recent">刚用过<span>{recent.map((t) => <a key={t.id} className="dj-inline" href={`#/tuisuan/${t.id}`}>{t.label}</a>)}</span></p>}
      {group('top', '常用', top)}
      {TOOL_GROUPS.map((g) => { const list = TOOLS.filter((t) => t.group === g.id && !ids.includes(t.id)); return list.length > 0 && group(g.id, g.label, list); })}
    </div>
  );
}
