/**
 * 「典籍」频道：古籍要义（docs/knowledge/）放进 App，外加八字合婚、解梦、古书论日论年、房子坐向配日子等工具（六壬起课、奇门起局 2026-12-07 移出，留给以后的软件）。
 * 整块按需加载（App.tsx 用 lazy），内容从 /api/knowledge 取；服务器发来的文字已清理（不含内部语句）。
 *   #/dianji                              领域与书目、检索框、工具
 *   #/dianji/book?b=…&d=…&l=…&h=…&s=…      一本书：摘要、目录、全文（l 跳到行，h 标亮的词，s 跳到章节）
 *   #/dianji/search?q=…&f=…&b=…&o=…       全文检索（f 门类、b 书、o 从第几处起）
 *   #/dianji/tool/hehun|jiemeng|riqi|nianjing|zuoxiang|qiming      工具
 * 页面只写出处书名，不写编号、页码、文件、审定说明（创始人 2026-12-06）。
 */
import { INTROS } from './toolIntro';
import { tidy, tidyUser, squeeze, Zw } from '../tidy';
import { scrollBehavior } from '../motion';
import { Fragment, Suspense, useEffect, useState, type ReactNode } from 'react';
import { commonAsk } from '../../domain/commonAsk';
import { CULTURE_LINE, FIELDS, HEALTH_LINE, SEARCH_PAGE, SEARCH_HINTS, COMMON_TERMS, DREAM_TERMS, dianjiAccess, guideLinks, isTrialDoc, ORIGINAL_BOOKS, TOOL_FREE, freeTag, whiteOnly, TRIAL_TOOLS, REDO_TOOLS, recentTools, toolTried, searchHints, searchNotes, suggestLead, type DianjiBook, type DianjiFeature, type DianjiIndex, type DianjiSearch } from '../../domain/dianji';
import { CALENDAR_ONLY } from '../../domain/flags';
import { AlmanacLocked, errText } from '../../services/api';
import { looksMember, wasMember, type EntitlementState } from '../../services/entitlement';
import { fetchDianjiDoc, fetchDianjiIndex, forgetDianji, searchDianji } from '../../services/knowledge';
import { AlmanacLock, lazyRetry, useNetOnce, useRemote } from '../common';
import { Markdown, readingPosition, readAt, nextGzDay, type MdLinks, headShow, SHI_RUN } from './Markdown';
import { searchEvents } from '../../domain/eventSearch';
import { away } from '../../domain/searchAsk';
import { dayGz } from '../../domain/ganzhi';
import { isCrisis } from '../../domain/qiuzhu';
import { CrisisHelp } from '../CrisisHelp';
import { FoldEnd } from './FoldEnd';
import { bookLinks, phrases } from './answer';
import { JieFound, JieToday, JieView } from './JieView';

/** 本机的今天（YYYY-MM-DD）。 */
const localDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
import '../../dianji.css';
import './tuisuan.css';
import './dianjiPages.css'; // 设计复审 g4：典籍首页、书页的版式改动（不动 src/dianji.css，别的会话在改）

const Tools = lazyRetry(() => import('./Tools').then((m) => m.default), '推算工具');

/** 推算首页最上面的四项（第十轮 p21-6、p22-8：解梦排第 18 个，要滑三屏）；下面分组里不再重复列。 */
// App 首版少三项：文昌提到常用、本命留在「按生日看」，每一组都不止一张卡（读书考试那组在 App 里空了，不画）
export const TOOL_TOP = CALENDAR_ONLY ? ['hehun', 'qiming', 'chuxing', 'wenchang'] : ['jiemeng', 'xiaoliuren', 'hehun', 'qiming'];
/** 推算首页分组：自己用得多的（按生日、日子）在前，婚嫁、房子在后（第十轮 p03-7）。 */
export const TOOL_GROUPS = [
  { id: 'ming', label: '按生日看' },
  { id: 'ri', label: CALENDAR_ONLY ? '日子' : '日子与兆头' }, // App 首版没有兆头那几项
  { id: 'xue', label: '读书考试' }, // 第十一轮 r06-8：考生不会去婚嫁里找文昌
  { id: 'jia', label: '婚嫁与孩子' },
  { id: 'fang', label: '房子与方位' },
] as const;
// 第十轮 p22-8、p32-5：说明一行说完，首页两列排得下，工具页顶上也只用这一行；细节在「怎么用」里
export const TOOLS = [
  { id: 'qiming', group: 'jia', label: '起名', text: '给孩子起个好名字', books: ['《五行起名详解》', '《姓名判断术批判》', '《宝宝起名实用宝典》', '《易经与起名》', '《起名指南》'] },
  { id: 'hehun', group: 'jia', label: '八字合婚', text: '看两人合不合得来', books: ['《八字合婚》', '《剋择讲义》', '《臞仙肘后神枢》', '《鳌头通书》'] },
  ...(CALENDAR_ONLY ? [] : [{ id: 'jiemeng', group: 'ri', label: '解梦', text: '梦见什么，是什么意思', books: ['《梦林玄解》', '《周公解梦》', '《解梦大全》'] }] as const), // 见 domain/flags.ts
  { id: 'riqi', group: 'ri', label: '古书论日', text: '几部老书怎么说某一天', books: ['《董公选择日要览》', '《诹吉便览》', '《宿曜经》', '《禽星易见》', '《备急千金要方》', '《协纪辨方书》', '《开元占经》', '《臞仙肘后神枢》', '《鳌头通书》', '《四民月令》', '《宝宝起名实用宝典》'] }, // 末一本：数九那句点了名（f30-5：正文点名的书都进页脚）
  { id: 'wojia', group: 'fang', label: '我家九宫格', text: '书桌、床头放哪边', books: ['《协纪辨方书》', '《备急千金要方》', '《梦林玄解》', '《鳌头通书》', '《永宁通书》', '《选择求真》', '《诹吉便览》', '《造命宗镜集》', '《永吉通书》'] },
  { id: 'zuoxiang', group: 'fang', label: '房子朝向配日子', text: '某天和我家朝向合不合', books: ['《协纪辨方书》', '《造命宗镜集》', '《剋择讲义》'] },
  { id: 'nianjing', group: 'ri', label: '古书论年', text: '属相、年景、年俗', books: ['《地母经》', '《黄帝内经·素问》', '《协纪辨方书》', '《臞仙肘后神枢》', '《玉匣记》', '《鳌头通书》', '《择吉通书》', '《淮南子·天文训》', '《开元占经》'] },
  { id: 'menshui', group: 'fang', label: '大门与水路方位', text: '大门开哪边、水从哪来', books: ['《铅弹子》', '《永吉通书》', '《罗经解定》', '《地理正宗》'] },
  { id: 'zuoqi', group: 'ri', label: '做七排期', text: '做七、百日、周年日期', books: ['《中华择吉》'] },
  ...(CALENDAR_ONLY ? [] : [
    { id: 'xiaoliuren', group: 'ri', label: '小六壬', text: '拿不定主意，掐指一算', books: ['《玉匣记》', '《鳌头通书》'] },
    { id: 'zhanyan', group: 'ri', label: '眼跳耳鸣占', text: '眼跳、耳热的老说法', books: ['《玉匣记》', '《臞仙肘后神枢》'] },
  ] as const),
  { id: 'shendan', group: 'ri', label: '神诞与斋日', text: '神佛生日、斋日在哪天', books: ['《玉匣记》', '《道门定制》', '《臞仙肘后神枢》'] },
  { id: 'chuxing', group: 'ri', label: '出行看日子', text: '哪天走、朝哪边走', books: ['《玉匣记》', '《协纪辨方书》', '《鳌头通书》', '《诹吉便览》', '《宿曜经》', '《星历考原》', '《永宁通书》', '《董公选择日要览》', '《造命宗镜集》', '《永吉通书》', '《碧玉经》（《玉匣记》出行篇所引）'] },
  { id: 'yingqin', group: 'jia', label: '迎亲方位', text: '接亲方向、婚床摆法', books: ['《诹吉便览》', '《协纪辨方书》', '《星历考原》'] },
  { id: 'wenchang', group: 'xue', label: '文昌位与考试', text: '书桌方位、考试日子', books: ['《永宁通书》', '《协纪辨方书》', '《鳌头通书》', '《永吉通书》', '《选择求真》'] },
  { id: 'suyao', group: 'ming', label: '宿曜本命宿', text: '按生日看星宿、合不合', books: ['《宿曜经》', '《选择》（清代《古今图书集成》所收）'] }, // 和结果页的出处同一个写法
  { id: 'guansha', group: 'jia', label: '小儿关煞', text: '老人说孩子「犯关」', books: ['《鳌头通书》', '《臞仙肘后神枢》'] },
  { id: 'anzao', group: 'fang', label: '安灶方位', text: '灶口朝哪、灶放哪边', books: ['《剋择讲义》', '《造命宗镜集》'] },
  { id: 'xiufang', group: 'fang', label: '修房动土方位', text: '今年房子哪一方能动工', books: ['《协纪辨方书》', '《选择求真》', '《永宁通书》', '《鳌头通书》', '《永吉通书》', '《选择宗镜》（《协纪辨方书》所录）'] },
  { id: 'donggong', group: 'fang', label: '哪年哪月动工', text: '三年里哪个月适合动工', books: ['《协纪辨方书》', '《永吉通书》', '《造命宗镜集》', '《剋择讲义》', '《地理正义铅弹子砂水要诀》'] },
  { id: 'benming', group: 'ming', label: '本命与流年', text: '这一年犯不犯太岁', books: ['《玉匣记》', '《造命宗镜集》', '《永吉通书》', '《协纪辨方书》', '《永宁通书》'] },
] as const;
const TOOL_OF_BOOK: Record<string, string> = { B080: 'hehun', B050: 'hehun', ...(CALENDAR_ONLY ? {} : { B086: 'jiemeng', B102: 'jiemeng' }), B015: 'riqi', B066: 'riqi', B056: 'riqi', B043: 'riqi', B052: 'riqi', B064: 'nianjing', B051: 'nianjing', B091: 'menshui', B090: 'menshui' };
const ZUOSHAN_BOOKS = ['B050', 'B078'];

interface Ctx { ent: EntitlementState; retry: () => void; index: DianjiIndex | null; indexError?: unknown; retryIndex?: () => void; /** 上一页的地址（不带 #） */ from: string }

const fieldOf = (id: string) => FIELDS.find((f) => f.id === id);
function bookOf(index: DianjiIndex | null, path: string): DianjiBook | undefined {
  for (const f of index?.fields ?? []) for (const b of f.books) if (b.docs.some((d) => d.path === path)) return b;
}
const docHref = (b: string, d: string, extra = '') => `#/dianji/book?b=${b}&d=${encodeURIComponent(d)}${extra}`;

// 第十轮复测 p26-N1：58 部的第一篇都是白话讲解，都免费；《玉匣记》后来另有一篇要会员，不再说「全书免费」；D-0022 第 30 点：房子朝向配日子也能试 1 次；D-0038 第 1 条：小事几样每天 1 次
const FREE_DOCS = '每本书的白话讲解都免费';
const LOCK_TEXT = `书目、摘要与目录免费，${FREE_DOCS}；推算里${TOOL_FREE}；其余篇目、全文检索与推算工具为会员内容。`;
/** 书里第二篇起的锁（第二轮试用：每本第一篇免费试读）。 */
const TRIAL_LOCK = `${FREE_DOCS}；开通会员可读全部。`;
/** 推算工具的锁说工具本身能做什么（AI 用户 u1：合婚的锁写的是看书）。 */
const TOOL_LOCK = `开通会员后，这里 ${TOOLS.length} 项推算都可以一直用（合婚、起名、看房子方位、古书论日等），每项按书中的方法算，用白话讲清楚。`;
/** 会员内容的门：查询中、免费、查询失败各有说明。分界在 domain/dianji.ts 的 DIANJI_ACCESS。 */
function Gate({ feature, ctx, title, children, trial, lock }: { feature: DianjiFeature; ctx: Ctx; title: string; children: ReactNode; trial?: boolean; lock?: string }) {
  const a = trial ? 'open' : dianjiAccess(feature, ctx.ent);
  if (a === 'open') return <>{children}</>;
  if (a === 'checking') return <p className="alm-state dj-wait">正在确认会员…</p>;
  if (a === 'error')
    return (
      <p className="alm-state is-error">
        {/* 第六轮 M-18：断网直说断网，不说成会员状态的事 */}
        {typeof navigator !== 'undefined' && navigator.onLine === false ? `网络断了，${title}要联网；连上网会自动再试。` : '会员状态未取到。'}
        <button type="button" onClick={ctx.retry}>重试</button>
      </p>
    );
  return <AlmanacLock title={title} text={lock ?? (feature === 'tools' ? TOOL_LOCK : LOCK_TEXT)} />;
}

/** 书目还没取到：断网时直说（第五轮 M-16：断网一直「正在取书目…」）。 */
function IndexWait({ ctx }: { ctx: Ctx }) {
  if (!ctx.indexError) return <p className="alm-state dj-wait">正在取书目…</p>;
  return (
    <p className="alm-state is-error">
      {errText(ctx.indexError, '书目')}
      <button type="button" onClick={ctx.retryIndex}>重试</button>
    </p>
  );
}

function Failed({ error, retry }: { error: unknown; retry: () => void }) {
  if (error instanceof AlmanacLocked) return <AlmanacLock title={error.reason === 'sign-in' ? '请先登录' : '会员内容'} text={LOCK_TEXT} />;
  return <p className="alm-state is-error" role="alert">{errText(error, '内容')}<button type="button" onClick={retry}>重试</button></p>;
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
        else e.currentTarget.querySelector('input')?.focus(); // 空着点的，把光标放进去
      }}
    >
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="如嫁娶、入宅" aria-label="检索全部典籍" maxLength={40} />
      <button type="submit">检索</button>
    </form>
  );
}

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
  const all = more || !!full;
  const rest = books.length - BOOKS_SHOWN;
  return (
    <>
      <ul className={`dj-books${all ? ' is-all' : ''}`}>
        {(all || rest <= 0 ? books : books.slice(0, BOOKS_SHOWN)).map((b) => (
          <li key={b.id}>
            <a href={`#/dianji/book?b=${b.id}`}>
              <b>{tidy(b.title)}{ORIGINAL_BOOKS[b.id] ? <small className="dj-tag is-free">有原文</small> : <small className="dj-tag">白话讲解</small>}</b>
              {/* 小白通读第三轮：作者、年代分两块排，折行时行尾不留「·」 */}
              <small className="dj-by">{b.author === '不详' ? '作者不详' : b.author}<span className="sr">，</span><span className="dj-era">{b.era.length <= 16 ? <span className="alm-nw">{b.era}</span> /* 第二十轮 M6：年代整块不拆行 */ : tidy(b.era, 6)}</span></small>
              <span>{tidy(b.about)}</span>
            </a>
          </li>
        ))}
      </ul>
      {books.length > 1 && !all && <button type="button" className={`pro-back dj-more-books${rest > 0 ? '' : ' is-narrow-only'}`} onClick={() => (setAll(true), keepOpened(id, true))}>展开其余<span className="dj-rest-wide">{`\u00a0${rest}\u00a0`}</span><span className="dj-rest-narrow">{`\u00a0${books.length - 1}\u00a0`}</span>部</button> /* 审图 2026-12-21：按钮是弹性排版，数字两边的普通空格被吃掉成「展开其余17部」 */}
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
      <span>{book.title}{doc && doc.title !== book.title && `：${doc.title}`}</span>
      <small>{tidy([pos.percent, "% ›"])}</small>
    </a>
  );
}

function Home({ ctx }: { ctx: Ctx }) {
  const idx = ctx.index;
  const lixue = idx && lixueNote(idx);
  const guides = guideLinks(idx);
  const [guide, setGuide] = useState<string | null>(null);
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
        {!looksMember(ctx.ent) && <p className="dj-note">{tidy([FREE_DOCS, "，都能搜；其余篇目要会员。"])}</p>}
      </header>
      {/* 第三十批：先给「按事先读」，书目数和门类挨着书单放；原来检索框下面隔着五六行才到这张卡，超大字时第一屏看不到 */}
      {idx ? <ContinueReading index={idx} /> : <IndexWait ctx={ctx} />}
      <JieToday />
      {guides.length > 0 && (
        <section className="pro-card dj-guides" aria-label="先读这几篇">
          <h3 aria-level={2}><span className="nobr">不知从哪读起？</span><Zw /><span className="nobr">按要办的事先读这几篇</span></h3>
          {/* 一次只摊开一件事，免得首页更长（手机、平板、桌面一样） */}
          <div className="dj-guide-tabs" role="group" aria-label="要办的事">
            {guides.map((g) => <button key={g.id} type="button" aria-pressed={g.id === (guide ?? guides[0].id)} onClick={(e) => { setGuide(g.id); e.currentTarget.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest', inline: 'nearest' }); }}>{g.label}</button>)}
          </div>
          {guides.map((g) => (
            <div key={g.id} className={`dj-guide${g.id === (guide ?? guides[0].id) ? ' is-on' : ''}`}>
              <b>{tidy([g.label, "的人先读"])}</b>
              <ul>
                {g.picks.map((p) => (
                  <li key={p.href}>
                    <a href={p.href}>{/* 走查 2026-12-20：书名篇名照通行写法放进一对书名号里（《玉匣记·十五、婚嫁》），不写成「《玉匣记》·十五、婚嫁」 */}{tidyUser(/》$/.test(p.title) ? `${p.title.slice(0, -1)}·${headShow(p.section)}》` : `${p.title}·${headShow(p.section)}`) /* 篇名里的「（」折到行首时顶到左边线 */}</a>
                    <small>{tidy(p.why)}</small>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
      {idx && (
        <div className="dj-head">
          <p className="dj-note">{tidy(bookCount(idx))}</p>
          <button type="button" className="dj-only" aria-pressed={only} onClick={() => (setOnly(!only), keepOpened('orig', !only))}>只看有原文的</button>
        </div>
      )}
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

function Crumbs({ field, book }: { field?: string; book?: DianjiBook }) {
  return (
    <nav className="dj-crumb" aria-label="位置">
      <a href="#/dianji">典籍</a>
      {/* 第十轮 p26-10：「›」单独成一格才跟着整行垂直居中 */}
      {field && <><span aria-hidden>›</span><a href="#/dianji">{fieldOf(field)?.label ?? field}</a></>}
      {/* 第三十批：书名号左半格是空的，「›」到书名的缝比前面几格宽半个字；打头的开括号单独一格，样式里收掉（dianjiPages.css） */}
      {book && <><span aria-hidden>›</span><a href={`#/dianji/book?b=${book.id}`}>{/^[《「（『【〈]/.test(book.title) ? <><span className="dj-q0">{book.title[0]}</span>{book.title.slice(1)}</> : book.title}</a></>}
    </nav>
  );
}

/** 地址里只给了词、没给行的（节气节日的原话，jieQuotes.ts）：照词的先后，停在头一处写着它的那一行，篇里增减几行也不会落错。 */
export const lineOf = (text: string, terms: string[]): number | null => { const L = text.split('\n'); return terms.map((t) => L.findIndex((s) => s.includes(t)) + 1).find(Boolean) ?? null; };
function Reader({ cite, path, ctx, terms, line, section, back }: { cite: (head: string) => string; back?: string; path: string; ctx: Ctx; terms: string[]; line: number | null; section: string | null }) {
  const from = useCameFrom(ctx.from);
  const trial = isTrialDoc(ctx.index, path);
  const title = bookOf(ctx.index, path)?.docs.find((d) => d.path === path)?.title; // 正文第一个标题和篇名一样的不再印一遍（《素问》卷七、卷八、卷十四）
  const open = trial || dianjiAccess('fulltext', ctx.ent) === 'open';
  const { data, error, retry } = useRemote(open ? `doc:${path}` : null, () => fetchDianjiDoc(path));
  useEffect(() => {
    if (!data || line || section) return;
    const title = document.querySelector<HTMLElement>('.dj-book.has-doc .dj-reader > h2');
    title?.scrollIntoView({ block: 'start' });
    title?.focus({ preventScroll: true });
  }, [data, line, section]);
  const links: MdLinks = {
    resolve(p) {
      const b = bookOf(ctx.index, p);
      return b ? docHref(b.id, p) : null;
    },
  };
  return (
    <Gate feature="fulltext" ctx={ctx} title="全文" trial={trial} lock={TRIAL_LOCK}>
      {error ? <Failed error={error} retry={retry} /> : !data || data.path !== path ? <p className="alm-state dj-wait">正在取全文…</p> : <Markdown cite={cite} back={back} from={from} src={data.text.replace(/^(\s*)#{1,6} +([^\n]+)/, (m, sp: string, t: string) => (t.trim() === title ? sp : m))} path={path} links={links} terms={terms} line={line ?? (section ? null : lineOf(data.text, terms))} section={section} toc gz={bookOf(ctx.index, path)?.field === 'zeri'} />}
    </Gate>
  );
}

/** 复制一段时带的出处（第十一轮 r26-10）：白话讲解说明是整理的，不当成原书字句。 */
export const citeOf = (b: Pick<DianjiBook, 'id' | 'title'>, doc: string, head: string) => {
  const white = !ORIGINAL_BOOKS[b.id] || doc === '白话讲解';
  const at = `${doc === b.title || doc === '白话讲解' ? '' : doc.replace(b.title, '').trim()}${head && head !== doc ? `「${head}」` : ''}`;
  return `出处：${b.title}${at}，${white ? '问卦•黄历「典籍」的白话整理，不是原书字句' : '见问卦•黄历「典籍」'}`;
};
/** 手机、平板上目录默认收起（第十一轮 r26-1：点进一本书要划六屏才见正文）；阅读条里另有「目录」。 */
const NARROW = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 1023px)').matches;

/** 从今日、选日子、推算点「出处」进来的：给一条回去的路，回去还在原来的位置。记在这条历史记录上，前进后退回到这页时照旧。 */
/** 「回去」那条写回哪儿；典籍里自己翻页的、直接打开的不给。 */
export function backLabel(from: string): string | null {
  const m = /^#\/(today|pick|tuisuan|pro)\b/.exec(from);
  return m ? { today: '今日', pick: '选日子', tuisuan: '推算', pro: '日课单' }[m[1] as 'today'] : from === '' || from === '#' || from === '#/' || (from.startsWith('#/dianji') && !from.startsWith('#/dianji/jie')) ? null : '刚才那页';
}
function useCameFrom(prev: string): { href: string; label: string } | null {
  const [from] = useState(() => (history.state?.djFrom as string | undefined) ?? `#${prev}`);
  useEffect(() => {
    if (history.state?.djFrom === undefined) try { history.replaceState({ ...(history.state ?? {}), djFrom: from }, '', location.href); } catch { /* 记不了：只是回来时没有这一条 */ }
  }, [from]);
  const label = backLabel(from);
  return label ? { href: from, label } : null;
}
function BackFrom({ prev }: { prev: string }) {
  const from = useCameFrom(prev);
  return from ? <a className="dj-back" href={from.href} onClick={(e) => { e.preventDefault(); history.back(); }}>‹ 回{from.label}</a> : null;
}

/** 从外面点进来的给回去的路，从典籍里来的回典籍。 */
const BackOr = ({ prev }: { prev: string }) => (useCameFrom(prev) ? <BackFrom prev={prev} /> : <Crumbs />);

/** 这一篇上次读到哪：进页面时先取下来（阅读条一动就会改写）。读了个开头、快读完的不提。 */
function Resume({ book, path }: { book: string; path: string }) {
  const [pos] = useState(() => readAt(path));
  return pos && pos.percent >= 3 && pos.percent <= 97 ? <a className="dj-back" href={docHref(book, path, `&l=${pos.line}`)}>{tidy(['上次读到 ', pos.percent, '%，接着读'])}<span className="go" aria-hidden="true"> ›</span></a> : null;
}

/** 页名同时写到浏览器标签上（App 换到这一栏时先写「推算」「典籍」，等它写完）。 */
function H1({ name, children = name }: { name: string; children?: ReactNode }) {
  useEffect(() => { const t = setTimeout(() => { document.title = `${name} - 问卦•黄历`; }); return () => clearTimeout(t); }, [name]);
  return <h1>{children}</h1>;
}
function BookPage({ ctx, q }: { ctx: Ctx; q: URLSearchParams }) {
  const b = ctx.index?.fields.flatMap((f) => f.books).find((x) => x.id === q.get('b'));
  if (!ctx.index) return <IndexWait ctx={ctx} />;
  if (!b) return <p className="alm-state">书目里没有这本书。<a href="#/dianji">回典籍</a></p>;
  const d = b.docs.find((x) => x.path === q.get('d'))?.path ?? b.docs[0]?.path;
  const at = b.docs.findIndex((x) => x.path === d);
  const [prev, next] = [b.docs[at - 1], b.docs[at + 1]];
  const terms = (q.get('h') ?? '').split(/\s+/).filter(Boolean);
  const tool = TOOLS.find((t) => t.id === TOOL_OF_BOOK[b.id]);
  const saved = terms.length ? lastSearch() : null;
  const back = saved && (!saved.hit || saved.hit === location.hash) ? saved : null;
  const locked = dianjiAccess('fulltext', ctx.ent) === 'locked';
  // 书的目录（书目里免费给的）就是第一篇的章节：挂在第一篇下面，点了直接跳到那一节
  const sections = (path: string) => <ol className="dj-sections">{b.toc.map((t, i) => <li key={i}><a href={docHref(b.id, path, `&s=${encodeURIComponent(t)}`)}>{tidy(headShow(t).replace(/）\s+/g, '）'))}</a></li>)}</ol>;
  return (
    // has-doc：从篇目点进某一篇时，手机上把正文排到目录前面（dianji.css）
    <div className={`dj-page dj-book${q.get('d') ? ' has-doc' : ''}`}>
      <Crumbs field={b.field} book={b} />
      {back && <a className="dj-back" href={back.h}>‹ 回到检索结果</a>}
      {!back && <BackFrom prev={ctx.from} />}
      <header className="dj-head">
        <H1 name={b.title}>
          {b.title}
          <small>{tidy(fieldOf(b.field)?.label)}</small>
        </H1>
        {/* p26-1：有没有原文，头一眼就说 */}
        <p className="dj-kind"><small className={`dj-tag${ORIGINAL_BOOKS[b.id] ? ' is-free' : ''}`}>{ORIGINAL_BOOKS[b.id] ? '有原文' : '白话讲解'}</small>{tidy(ORIGINAL_BOOKS[b.id] ?? whiteOnly(b))}</p>
        {/* 设计复审 g4-14：「仅作文化参考」页脚已说，书页标题下不再重复；医时类的「不作医疗建议」照留 */}
        {fieldOf(b.field)?.health && <p className="dj-prov"><span className="dj-warn">{HEALTH_LINE}</span></p>}
      </header>
      <section className="pro-card dj-summary">
        <h2>这本书</h2>
        <dl className="dj-intro">
          {/* 第三十批：先说讲什么、怎么用，再是作者、年代、版本 */}
          <dt>讲什么</dt><dd>{tidy(b.about)}</dd>
          <dt>核心方法</dt><dd>{tidy(b.method)}</dd>
          <dt>作者</dt><dd>{tidy(b.author)}</dd>
          <dt>年代</dt><dd>{tidy(b.era)}</dd>
          {b.edition && <><dt>版本</dt><dd>{tidy(b.edition)}</dd></>}
        </dl>
        {/* 第四轮 J-04：吉日表全是干支，告诉读者今天是什么日子、到哪里看每天的干支 */}
        {b.field === 'zeri' && <p className="dj-lead">{/* 通读 A166：只说要紧的两句 */}书里的吉日多用干支写，今天是{dayGz(localDate())}日；点表里的干支，就跳到下一个这样的日子看黄历。</p>}
        {(tool || ZUOSHAN_BOOKS.includes(b.id)) && (
          <p className="dj-related">
            {tool && <a href={`#/tuisuan/${tool.id}`}>{tool.label}</a>}
            {ZUOSHAN_BOOKS.includes(b.id) && <a href="#/pro">坐山资料（日课单 › 建房安葬日课）</a>}
          </p>
        )}
      </section>
      {(b.docs.length > 1 || b.toc.length > 0) && (
        <details className="pro-card dj-files" open={!q.get('d') && !NARROW}>
          <summary>目录</summary>
          {b.docs.length > 1 ? (
            <ol>
              {b.docs.map((x, i) => (
                <li key={x.path}>
                  <a href={docHref(b.id, x.path)} aria-current={x.path === d ? 'page' : undefined}>
                    {squeeze(x.title.replace(/）\s+/g, '）')) /* 走查 2026-12-20：全角括号自带空隙，后面不再空格 */}
                    {locked && <small className={`dj-tag${i === 0 ? ' is-free' : ''}`}>{tidy(i === 0 ? '免费试读' : '会员')}</small>}
                  </a>
                  {i === 0 && b.toc.length > 0 && sections(x.path)}
                </li>
              ))}
            </ol>
          ) : (
            sections(b.docs[0].path)
          )}
          {b.docs.length + b.toc.length > 12 && <FoldEnd label="收起目录" />}
        </details>
      )}
      {d && (
        <article className="pro-card dj-reader" aria-label="全文">
          <h2 tabIndex={-1}>{b.docs[at]?.title}</h2>
          {!q.get('l') && !q.get('s') && !terms.length && <Resume book={b.id} path={d} />}
          <Reader cite={(h) => citeOf(b, b.docs[at]?.title ?? '', h)} back={back?.h} path={d} ctx={ctx} terms={terms} line={Number(q.get('l')) || null} section={q.get('s')} />
          {(prev || next) && (
            <nav className="dj-pager" aria-label="上一篇、下一篇">
              {/* 设计复审 g4-24：一行「下一篇：原书要义 ›」，放在正文列里（dianjiPages.css），不落到右半边分两行 */}
              {prev && <a href={docHref(b.id, prev.path)} rel="prev"><small>‹ 上一篇：</small>{tidy(prev.title, 6, true) /* 篇名里的开括号折到行首时顶到左边线 */}</a>}
              {next && <a href={docHref(b.id, next.path)} rel="next" className="is-next"><small>下一篇：</small>{tidy(next.title, 6, true)}<small> ›</small></a>}
            </nav>
          )}
        </article>
      )}
    </div>
  );
}

/** 检索页地址：q 词，o 从第几处起，f 门类，b 书。 */
/** 梦见认识的人：先说「想梦」那一段（N31-10）。 */
const MISS = /^前(任|男友|女友|夫|妻)$|梦[见到](前|去世|过世|已故|故去|死去|爸|妈|父|母|爷|奶|外公|外婆|姥|同事|同学|朋友|闺蜜|老板|领导|暗恋|喜欢的人|旧情人|初恋|男友|女友|男朋友|女朋友|老公|老婆|丈夫|妻子)/;
/** 老书里换了个叫法的，指过去（r26-B3：搜「年俗」没有，「祀灶」有七十九处）。 */
const ALSO: [RegExp, string[]][] = [[/^(小年|年俗|祭灶|送灶|灶王爷?)$/, ['祀灶', '祭灶']], [/^(过年|春节|年初一)$/, ['元旦', '正月初一']], [/^(理发|剪头发|剪发)$/, ['剃头', '整容']], [/^(搬家|乔迁)$/, ['入宅', '移徙']], [/^(结婚|领证|婚礼)$/, ['嫁娶', '婚姻']], [/^(开业|开张)$/, ['开市', '开店']]];
const alsoOf = (q: string) => (ALSO.find(([re]) => re.test(q.trim()))?.[1] ?? []).filter((w) => w !== q.trim());
/** 第三十批：搜的是一件要挑日子的事，指到选日子；古书里的叫法（嫁娶、移徙）先换回平常的说法再认。一个字的不猜（「水」「牙」多半是查梦）。 */
export function pickOf(q: string): { id: string; label: string } | null {
  const t = q.trim();
  if (t.length < 2 || /梦/.test(t)) return null;
  for (const w of [t, ...Object.keys(SEARCH_HINTS).filter((k) => SEARCH_HINTS[k].includes(t))]) {
    const r = searchEvents(w);
    if (!r.none && r.hits[0]) return r.hits[0];
  }
  return null;
}
/** 搜的是一个干支（甲子、甲子日）：给下一个这样的日子。阳干配阳支、阴干配阴支才是六十甲子里的。 */
export function gzOf(q: string): string | null {
  const m = /^([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])日?$/.exec(q.trim());
  return m && '甲乙丙丁戊己庚辛壬癸'.indexOf(m[1]) % 2 === '子丑寅卯辰巳午未申酉戌亥'.indexOf(m[2]) % 2 ? m[1] + m[2] : null;
}
const searchHref = (p: { q: string; o?: number; f?: string; b?: string }) => {
  const s = new URLSearchParams({ q: p.q });
  if (p.f) s.set('f', p.f);
  if (p.b) s.set('b', p.b);
  if (p.o) s.set('o', String(p.o));
  return `#/dianji/search?${s}`;
};
/** 从检索结果点进原文前记下地址与滚动位置；回来时（浏览器返回或「回到检索结果」）滚回原处。 */
const POS = 'dj-search-pos';
const savePos = (a: HTMLAnchorElement) => {
  try {
    sessionStorage.setItem(POS, JSON.stringify({ h: location.hash, y: window.scrollY, hit: a.hash, top: a.getBoundingClientRect().top }));
  } catch { /* 无痕模式等存不了：只是回来不能滚回原处 */ }
};
function lastSearch(): { h: string; y: number; hit?: string; top?: number } | null {
  try {
    const p = JSON.parse(sessionStorage.getItem(POS) ?? 'null');
    return typeof p?.h === 'string' && p.h.startsWith('#/dianji/search?') ? p : null;
  } catch {
    return null;
  }
}

function SearchPage({ ctx, p }: { ctx: Ctx; p: URLSearchParams }) {
  const q = p.get('q') ?? '';
  const o = Math.max(0, Number(p.get('o')) || 0);
  const fb = p.get('b') ?? '';
  const ff = p.get('f') ?? '';
  // 不是会员也搜（N31-1）：只给免费篇目里的，会员的篇目说有几处；会员状态没取到的照旧等
  const access = dianjiAccess('search', ctx.ent);
  const open = access === 'open' || access === 'locked';
  const key = `${q}|${o}|${fb}|${ff}`;
  const { data, error, dataKey, retry } = useRemote<DianjiSearch>(open && q ? key : null, () => searchDianji(q, { o, b: fb, f: ff }));
  const ready = data && dataKey === key ? data : null;
  // 第五轮 L-26：出结果后焦点从页头移到「共 N 处」，读屏不用从头再听一遍（正在输入时不动）
  // 第六轮回归（第五轮 L-26）：WebKit 点按钮不给按钮焦点（停在 body），直接打开检索地址时也在 body／main；
  // 换页时 App 在下一帧把焦点放到 main，这里再晚一帧，免得被盖回去
  useEffect(() => {
    if (!ready) return;
    // 焦点还在页头、body 上才挪（正在输入框里打字时不动）；结果块可能重画一次，稍后再补两次
    const go = () => {
      const a = document.activeElement as HTMLElement | null;
      if (!a || a === document.body || a.id === 'main') {
        document.getElementById('dj-total')?.focus({ preventScroll: true });
        // 首次检索优先露出第一条命中：搜索框顶到屏幕上边，不滚过它（r21h-P10）。从书中返回时由下方逻辑恢复阅读位置。
        const first = document.querySelector('.dj-hits a');
        const bottom = document.querySelector('.app-tabbar')?.getBoundingClientRect().top || innerHeight;
        if (first && first.getBoundingClientRect().bottom > bottom && lastSearch()?.h !== location.hash) {
          document.querySelector('.dj-search')?.scrollIntoView?.({ block: 'start' });
        }
      }
    };
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(go)));
    const t = [250, 800].map((ms) => setTimeout(go, ms));
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      t.forEach(clearTimeout);
    };
  }, [ready]);
  useEffect(() => {
    const pos = ready && lastSearch();
    if (!pos || pos.h !== location.hash) return;
    // 字号、简繁切换后列表高度会变。恢复同一条结果相对视窗的位置和焦点。
    const frame = requestAnimationFrame(() => {
      const hit = [...document.querySelectorAll<HTMLAnchorElement>('.dj-hits a')].find(a => a.hash === pos.hit);
      if (hit && typeof pos.top === 'number') {
        window.scrollBy(0, hit.getBoundingClientRect().top - pos.top);
        hit.focus({ preventScroll: true });
      } else window.scrollTo(0, pos.y);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);
  const terms = q.split(/\s+/).filter(Boolean);
  const dreamy = /梦/.test(q) || ff === 'minsu'; // 选日子里搜梦的，带着「民俗」过来，词里不一定有「梦」字
  const dreamBits = dreamy && q.replace(/^.*梦[见到]?了?/, '').length <= 6 ? ready?.suggest ?? [] : []; // 整句话的不拆（「他和别人在一起」拆出「一起」）
  const marks = [...new Set([...(ready?.forms ?? []), ...terms])];
  const mark = (s: string) => {
    const re = new RegExp(`(${marks.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    // 时辰名连后面一个标点不拆成「申｜时」（和书页正文一样，Markdown.tsx NUM_RUN）
    return s.split(re).flatMap((x, i) => (i % 2 ? [<mark key={i}>{x}</mark>] : x.split(SHI_RUN).map((t, j) => (j % 2 ? <span key={`${i}-${j}`} className="alm-nw">{t}</span> : t)).filter((t) => t !== '')));
  };
  // 同一篇里连着几处文字完全一样（如协纪卷十一几页都有「开市」小标题）：只列第一处，注明还有几处（第二轮试用 u4）
  // 同一张表连着命中几行（日表整行都是神煞名）：收成一行摘要「这张表里有 N 行」，点进去看第一行（第三轮 y1、n1、u4）
  const groups = new Map<string, (DianjiSearch['hits'][number] & { more: number; rows: number })[]>();
  for (const h of ready?.hits ?? []) {
    const g = groups.get(h.path) ?? [];
    const last = g[g.length - 1];
    if (last && last.text === h.text) last.more++;
    else if (last && h.table && last.table && last.heading === h.heading) last.rows++;
    else g.push({ ...h, more: 0, rows: 1 });
    groups.set(h.path, g);
  }
  // 每篇里先列正文句子，表格摘要排在后面
  for (const g of groups.values()) g.sort((a, b) => Number(!!a.table) - Number(!!b.table));
  const hints = searchHints(q);
  const own = searchNotes(q), notes = own.length ? own : [commonAsk(q, new Date(), true)?.say].filter((x) => x !== undefined); // 外行问的（闰月、冲属相、寡年），和选日子答同一句
  const abroad = away(q, new Date()); // 在国外过年、一个人过年的，指到那张单子（N34）
  const pick = ff === 'minsu' || abroad ? null : pickOf(q); // 梦见考试的，不叫人挑考试的日子
  const also = alsoOf(q).filter((w) => !hints.some((h) => h.alts.includes(w)));
  const gzq = gzOf(q);
  const gzDay = gzq ? nextGzDay(gzq) : '';
  const core = q.replace(/[《》\s]/g, '');
  const named = (ctx.index?.fields ?? []).flatMap((f) => f.books).filter((b) => (core.length > 2 && b.title.includes(core)) || b.title === `《${core}》`);
  const go = (x: { f?: string; b?: string }) => (location.hash = searchHref({ q, f: ff, b: fb, ...x }));
  const all = ready?.books.reduce((n, b) => n + b.n, 0) ?? 0;
  const fieldN = (id: string) => ready?.books.filter((b) => b.field === id).reduce((n, b) => n + b.n, 0) ?? 0;
  const pages = ready ? Math.ceil(ready.total / SEARCH_PAGE) : 0;
  const pager = ready && (o > 0 || o + ready.hits.length < ready.total) && (
    <nav className="dj-pager" aria-label={`翻页，第 ${Math.floor(o / SEARCH_PAGE) + 1} 页，共 ${pages} 页`}>
      {o > 0 ? <a href={searchHref({ q, f: ff, b: fb, o: Math.max(0, o - SEARCH_PAGE) })}>‹ 上一页</a> : <span />}
      {o + ready.hits.length < ready.total ? (
        <a className="is-next" href={searchHref({ q, f: ff, b: fb, o: o + SEARCH_PAGE })}>下一页 ›</a>
      ) : <span />}
      {/* 第十轮 p26-9：「下一页 第 2 页」看着像已经在第 2 页 */}
      <p className="dj-page-no">现在第 {Math.floor(o / SEARCH_PAGE) + 1} 页，共 {pages} 页</p>
    </nav>
  );
  return (
    <div className="dj-page dj-search-page">
      <Crumbs />
      <header className="dj-head">
        <H1 name="检索典籍">检索</H1>
        <SearchBox initial={q} />
        {!ready?.total && <p className="dj-note">{tidy('繁体、简体都能搜到。')}</p>}
      </header>
      {isCrisis(q) && <CrisisHelp /> /* 查书的照样看得到下面的结果（r28h-1） */}
      <JieFound q={q} />
      {((hints.length > 0 && !(ready?.total === 0 && ready.suggest?.length)) || notes.length > 0 || MISS.test(q) || named.length > 0 || pick || abroad || gzq) && (
        <p className="dj-hint">
          {/* 第十轮 p26-N2：搜的是书名，先给这本书（书里不一定写着自己的名字） */}
          {named.length > 0 && <span>打开这本书：{named.map((b) => <a key={b.id} href={`#/dianji/book?b=${b.id}`}>{b.title}</a>)}</span>}
          {!CALENDAR_ONLY && /^(做?梦|昨晚梦|梦见|梦到)/.test(q) && !MISS.test(q) && <span>{tidy('老书写得重，是古人的说法，不用当真；梦见它不是真要出事。')}</span>}
          {CALENDAR_ONLY && /梦/.test(q) && !MISS.test(q) && <span>{tidy('老书写得重，是古人的说法，看个意思就好，不用怕。')}</span>}
          {MISS.test(q) && <span>{tidy('白天惦着谁，夜里就梦见谁，书里叫「想梦」：忽吉忽凶，好坏都不用当真。')}<a href={searchHref({ q: '想梦' })}>看书里怎么说</a></span>}
          {abroad && <span>{tidy(abroad.say)}<a href={abroad.go[0].href}>{abroad.go[0].label}<span className="go" aria-hidden="true"> ›</span></a></span>}
          {pick && <span>{tidy(['要给', pick.label, '挑日子：'])}<a href={`#/pick?e=${pick.id}`}>到选日子看哪几天合适<span className="go" aria-hidden="true"> ›</span></a></span>}
          {gzq && <span>{tidy(['下一个', gzq, '日是 ', gzDay.slice(0, 4) === localDate().slice(0, 4) ? '' : `${gzDay.slice(0, 4)} 年 `, Number(gzDay.slice(5, 7)), ' 月 ', Number(gzDay.slice(8)), ' 日：'])}<a href={`#/today?d=${gzDay}&gz=${encodeURIComponent(`下一个${gzq}日`)}`}>看那天的黄历<span className="go" aria-hidden="true"> ›</span></a></span>}
          {notes.map((n) => <span key={n}>{n}</span>)}
          {!(ready?.total === 0 && ready.suggest?.length) && hints.map((h) => {
            const to = (a: string) => q.toLowerCase().replace(h.word, a);
            return (
              <span key={h.word}>
                {tidyUser(`查「${h.word}」也可试试这些相关词（点一下改搜）：`)}
                {h.alts.map((a) => <a key={a} href={searchHref({ q: to(a) })} aria-label={`改搜「${to(a)}」`}>{a}</a>)}
              </span>
            );
          })}
        </p>
      )}
      <Gate feature="search" ctx={ctx} title="全文检索" trial={access === 'locked'}>
        {error ? (
          <Failed error={error} retry={retry} />
        ) : !q ? null : !ready ? (
          <p className="alm-state">{tidy("正在检索，第一次要几秒，之后就快了。")}</p>
        ) : (
          <>
            <p className="pro-intro" id="dj-total" tabIndex={-1}>
              {/* 整句走 tidyUser（只管折行和标点，不改用户搜的字）：打头的「「」顶到左边线，书名号折到行首也顶格 */}
              {tidyUser(`「${q}」${fb || ff ? `在${ready.books.find((b) => b.id === fb)?.title ?? (ff === 'minsu' && (/梦/.test(q) || !ready.total) ? '梦书' : fieldOf(ff)?.label) ?? ''}${access === 'locked' ? '免费的篇目' : ''}里` : access === 'locked' ? '在免费的篇目里' : ''}${ready.total ? `共 ${ready.total} 处` : '没找到' /* 走查 2026-12-20：不再「共 0 处」又「没找到」 */}${ready.total > ready.hits.length ? `，显示 ${o + 1}–${o + ready.hits.length}` : ''}。${terms.length > 1 ? `按${terms.length > 5 ? '前五个' : '这几个'}词查找，须同在原文一行${ready.total === 0 && !ready.suggest?.length ? '，可以分别搜每个词' : ''}。` : ''}`)}
              {pages > 1 && <span className="dj-note alm-nw">第 {Math.floor(o / SEARCH_PAGE) + 1} / {pages} 页</span>}
            </p>
            {/* 第五轮 J-06（w3）：搜「蛇」前几页全是协纪的螣蛇；梦书里也有时指过去 */}
            {/* 第三十批：上面「相关词」已经给过的不再说一遍；搜的是用事、干支的，不拿「只看梦书」「用解梦查」打头 */}
            {also.length > 0 && <div className="dj-dream-links">{also.map((w) => <a key={w} href={searchHref({ q: w })}>也可搜「{w}」</a>)}</div>}
            {!fb && !ff && !pick && !gzq && !COMMON_TERMS.includes(q.trim()) && ready.books.some((b) => b.field === 'minsu') && ready.books.some((b) => b.field !== 'minsu') && (
              <div className="dj-dream-links">
                <a href={searchHref({ q, f: 'minsu' })}>只看梦书（{fieldN('minsu')} 处）</a>
                {!CALENDAR_ONLY && <a href={`#/tuisuan/jiemeng?q=${encodeURIComponent(q)}`}>用解梦查「{q}」</a>}
              </div>
            )}
            {ready.total === 0 && (
              <div className="dj-hint">
                {dreamy ? ( // 搜梦的不给嫁娶、安葬（r01f-7），给梦里常见的
                  <>
                    {dreamBits.length > 0 && <span><span>{tidy('梦书一条写一样东西，拆开搜：')}</span>{dreamBits.map((a, i) => <Fragment key={a}>{i > 0 && <span className="sr">、</span>}<a href={searchHref({ q: a, f: 'minsu' })}>{a}</a></Fragment>)}</span>}
                    <span><span>{tidy('梦里常见的，点一下就搜：')}</span>{DREAM_TERMS.map(([a, w], i) => <Fragment key={a}>{i > 0 && <span className="sr">、</span>}<a href={searchHref({ q: w, f: 'minsu' })}>{a}</a></Fragment>)}</span>
                  </>
                ) : (
                  <>
                    {!!ready.suggest?.length && (
                  <span>
                    {suggestLead(terms, ready.suggest)}
                    {/* 读屏、复制时几个建议之间有顿号，不连成一个词 */}
                    {ready.suggest.map((a, i) => <Fragment key={a}>{i > 0 && <span className="sr">、</span>}<a href={searchHref({ q: a })} aria-label={`改搜「${a}」`}>{a}</a></Fragment>)}
                  </span>
                    )}
                    {/* 第三十批：只搜一个词又一处没有的（「阿凡达」只回一句「短一点的查得到：阿凡」），多半是不知道古书怎么叫，常见的叫法照给 */}
                    {(!ready.suggest?.length || terms.length === 1) && (
                  <span>
                    {/* 这一行是弹性盒（话一格、各个词各一格）：话外面包一层，tidy 排出来的小块不直接当格子 */}
                    <span>{tidy('古书里多用两三个字的老说法，比如结婚叫「嫁娶」、搬家叫「入宅」「移徙」、开业叫「开市」。常见的用事名（点一下改搜）：')}</span>
                    {COMMON_TERMS.map((a) => <a key={a} href={searchHref({ q: a })}>{a}</a>)}
                  </span>
                    )}
                  </>
                )}
              </div>
            )}
            {all > 0 && (ready.books.length > 1 || fb || ff) && ( // 哪一门都没有的，不摆一个「全部门类（0）」
              <div className="dj-filter">
                <label>
                  门类
                  <select value={ff} onChange={(e) => go({ f: e.target.value, b: '' })}>
                    <option value="">全部门类（{all}）</option>
                    {FIELDS.filter((f) => fieldN(f.id)).map((f) => <option key={f.id} value={f.id}>{f.label}（{fieldN(f.id)}）</option>)}
                  </select>
                </label>
                <label>
                  书
                  <select value={fb} onChange={(e) => go({ b: e.target.value })}>
                    <option value="">{ff ? '本门类全部' : '全部书'}</option>
                    {ready.books.filter((b) => !ff || b.field === ff).map((b) => <option key={b.id} value={b.id}>{b.title}{b.id !== fb && `（${b.n}）`}</option>)}
                  </select>
                </label>
              </div>
            )}
            {[...groups].map(([path, hits]) => {
              const b = bookOf(ctx.index, path);
              return (
                <section key={path} className="pro-card dj-hits">
                  <h3 aria-level={2}>{squeeze(hits[0].book) /* 打头的书名号顶到左边线 */}<small>{tidy(hits[0].title)}</small></h3>
                  <ul>
                    {hits.map((h, k) => (
                      <li key={h.line}>
                        <a href={docHref(b?.id ?? '', path, `&l=${h.line}&h=${encodeURIComponent(marks.join(' '))}`)} onClick={e => savePos(e.currentTarget)}>
                          {/* 同一小节连着几处只写一次小节名；命中的就是小节名本身也不重复写 */}
                          {h.heading && h.heading !== hits[k - 1]?.heading && h.heading !== h.text && <small>{tidy(headShow(h.heading))}</small>}
                          {h.rows > 1 ? (
                            <span className="dj-hit-table">{tidyUser(`表格里有 ${h.rows} 行提到「${q}」，看整张表`)}</span>
                          ) : (
                            <span>{tidy(mark(h.text))}</span>
                          )}
                          {h.more > 0 && <small>{tidy(["同样的字句接着还有 ", h.more, " 处"])}</small>}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            {pager}
            {!!ready.locked && <AlmanacLock title="全文检索" text={`另外 ${ready.locked} 处在会员的篇目里。${LOCK_TEXT}`} />}
          </>
        )}
      </Gate>
    </div>
  );
}

/** 工具页顶上只一行：这一项干什么用；「怎么用」点开才看（第十轮 p32-5：说明三遍，要滑一屏才能填）。没写介绍的退回原来的一段说明。 */
function ToolIntroCard({ id, text, books }: { id: string; text: string; books: readonly string[] }) {
  const it = INTROS[id];
  // 第九轮 T7（ios17-8）：「怎么用、能得到什么」一律默认收起（原来第一次打开这一项展开，iOS 上每次都是第一次，首屏看不到输入框）
  if (!it)
    return (
      <details>
        <summary>{tidy(["说明与出处：", CULTURE_LINE])}</summary>
        <p>{tidy(text)}</p>
        <p>{tidy(["出处：", books.join('')])}</p>
      </details>
    );
  return (
    <section className="dj-tintro" aria-label="这一项怎么用">
      <p className="dj-tintro-use">{tidy(text)}</p>
      <details className="dj-tintro-more">
      <summary>怎么用</summary>
      <p>{tidy(it.use)}</p>
      <div className="dj-tintro-cols">
        <div>
          <h2 className="dj-tintro-h">步骤</h2>{/* f30-5：折叠本身就叫「怎么用」，里面不再重一遍 */}
          <ol>{it.how.map((x, i) => <li key={i}>{tidy(x)}</li>)}</ol>
        </div>
        <div>
          <h2 className="dj-tintro-h">能得到什么</h2>
          <ul>{it.get.map((x, i) => <li key={i}>{tidy(x)}</li>)}</ul>
        </div>
      </div>
      {/* 第九轮回归（ios17-8）：「结果里的词」并进同一个折叠，说明与出处挪到页底（ToolFoot），首屏露出第一个输入框 */}
      {it.read.length > 0 && <>
        <h2 className="dj-tintro-h">{tidy(["结果里的词（", it.read.length, " 个）"])}</h2>
        <dl>{it.read.map(([k, v]) => <Fragment key={k}><dt>{tidy(k)}</dt><dd>{tidy(v)}</dd></Fragment>)}</dl>
      </>}
      </details>
    </section>
  );
}
/** 工具页底：说明与出处（原来在顶上介绍卡里，第九轮回归 ios17-8 挪下来）。没出结果、出了结果都是这一行，书名点开就是那本；「仅供参考」全站页脚就在下面，不再说。 */
function ToolFoot({ id, books }: { id: string; books: readonly string[] }) {
  const it = INTROS[id];
  if (!it) return null;
  return <p className="dj-tintro-foot">{it.note && <>{tidy(it.note)}<br /></>}{bookLinks(`出处：${books.join('')}。`)}</p>;
}

/** f30-5：从推算首页点进一项前记下翻到哪；点「推算」「回推算，看别的」回来滚回原处（浏览器返回本来就回原处），不用从头再翻到「房子与方位」。 */
let homeY = 0, homeBack = false;
function ToolPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const t = TOOLS.find((x) => x.id === id);
  // 推算每项免费试 1 次（D-0021 第 26 点）。第五轮 D-06、I-04、I-19：试过的也照样打开这一项，只把「测算」换成开通的一句，
  // 那次的结果、解梦的分类浏览和读书入口都留着
  const [tried] = useState(() => toolTried(id));
  // 2026-12-14：会员状态没取到（断网、服务器忙）时不整页挡住，先按免费试用算（工具要的资料对所有人开放，做七整个在本机算）；
  // 已开通会员的点「重试」取到状态后就不限次数
  // 2026-12-24：还在核对的，没用过免费的先开着，不等那一下（核对完是会员的，那句「免费 1 次」自己收掉）；上次是会员的也先开着，要服务器给的那几步照旧由服务器核
  const trial = (ctx.ent === 'free' || ctx.ent === 'error' || (ctx.ent === 'checking' && !tried && !wasMember())) && TRIAL_TOOLS.has(id);
  // 下面结果没取到、已经给了「重试」的，上面这句先收着（一页只说一遍，点一次一起再取）
  const entNet = useNetOnce(ctx.ent === 'error' && !REDO_TOOLS.has(id) /* 天天免费、随便改的，和会员没关系 */ && Error(), 1);
  if (!t) return <TuisuanHome ent={ctx.ent} />; // 没有这一项（含 App 首版不带的三项的老链接）：落到推算首页
  return (
    <div className="dj-page dj-toolpage">
      <nav className="dj-crumb" aria-label="位置"><a href="#/tuisuan" onClick={() => { homeBack = true; }}>推算</a></nav>
      <header className="dj-head dj-tool-head">
        <H1 name={t.label} />
        {/* 2026-12-15 创始人「人们要会用、看得懂」：每一项先说干什么用、怎么用、得到什么、结果怎么看 */}
        <ToolIntroCard id={t.id} text={t.text} books={t.books} />
      </header>
      {ctx.ent === 'error' && (!REDO_TOOLS.has(id) || id === 'wojia' /* 往后一年是给会员的 */) && entNet && (
        <p className="alm-state is-error" role="status">
          刚才没连上，先按免费的算；开过会员的，点重试。
          <button type="button" onClick={ctx.retry}>重试</button>
        </p>
      )}
      <Gate feature="tools" ctx={ctx} title={t.label} trial={trial || looksMember(ctx.ent)}>
        {/* 第六轮 I-05：试用说明随用没用过换掉，放进工具里（domain/dianji.ts trialNote），只说一次 */}
        <Suspense fallback={<p className="alm-state dj-wait" role="status">{tidy("正在打开工具，第一次要几秒。")}</p>}>
          <Tools id={t.id} trial={trial} spent={tried} />
        </Suspense>
      </Gate>
      <ToolFoot id={t.id} books={t.books} />
      {/* 第十轮 p40-9：返回只在左上角，单手够不着 */}
      <p className="dj-tool-back no-print"><a href="#/tuisuan" onClick={() => { homeBack = true; }}>‹ 回推算，看别的</a></p>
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
  if (sub === 'book') return <BookPage ctx={ctx} q={q} />;
  if (sub === 'search') return <SearchPage ctx={ctx} p={q} />;
  if (sub === 'jie') return <JieView key={q.get('k')} k={q.get('k') ?? ''} member={looksMember(entitlement)} back={<BackOr prev={from} />} />;
  if (sub.startsWith('tool/')) return <ToolPage key={sub} ctx={ctx} id={sub.slice(5)} />;
  // 推算频道（#/tuisuan、#/tuisuan/<工具>）：与典籍共用会员门与工具页
  // 第六轮 I-36：#/tuisuan/（带斜杠）也是推算首页
  if (path === '/tuisuan' || path === '/tuisuan/') return <TuisuanHome ent={entitlement} />;
  if (path.startsWith('/tuisuan/')) return <ToolPage key={path} ctx={ctx} id={path.slice(9)} />;
  return <Home ctx={ctx} />;
}

/** 推算首页每项的小标签：和工具页里的试用说明同一处出（domain/dianji.ts）。 */
export const tagOf = (id: string) => (TRIAL_TOOLS.has(id) ? freeTag(id) : '会员');
/** 推算频道首页：按古书的方法动手算。不是会员时每项标「会员」（第四轮 D-26：点进去才看到开通卡）。 */
function TuisuanHome({ ent }: { ent: EntitlementState }) {
  const full = looksMember(ent); // 上次是会员的，核对时就不写「免费几次」（写了又撤，整页往上跳）
  const cards = (list: readonly (typeof TOOLS)[number][]) => list.map((t) => (
    <a key={t.id} href={`#/tuisuan/${t.id}`} onClick={() => { homeY = window.scrollY; }}>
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
  const top = TOOL_TOP.flatMap((id) => TOOLS.find((t) => t.id === id) ?? []);
  useEffect(() => { if (homeBack && homeY > 0) window.scrollTo({ top: homeY, behavior: 'instant' }); homeBack = false; }, []);
  return (
    <div className="dj-page dj-tuisuan">
      <header className="dj-head">
        <H1 name="推算" />
        <p className="pro-intro">{tidy(`照古书的老方法算一件具体的事，结论用白话说。${full ? '' : '每一项都能免费用，次数写在各项下面。' /* f30-5：原来把二十项的次数念一遍，三行；每张卡片上已经各写了 */}`)}</p>
      </header>
      {recent.length > 0 && <p className="dj-recent">刚用过<span>{recent.map((t) => <a key={t.id} className="dj-inline" href={`#/tuisuan/${t.id}`}>{t.label}</a>)}</span></p>}
      {group('top', '常用', top)}
      {TOOL_GROUPS.map((g) => { const list = TOOLS.filter((t) => t.group === g.id && !TOOL_TOP.includes(t.id)); return list.length > 0 && group(g.id, g.label, list); })}
    </div>
  );
}
