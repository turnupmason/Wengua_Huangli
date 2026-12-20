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
import { tidy } from '../tidy';
import { scrollBehavior } from '../motion';
import { Fragment, Suspense, useEffect, useState, type ReactNode } from 'react';
import { CULTURE_LINE, FIELDS, HEALTH_LINE, SEARCH_PAGE, COMMON_TERMS, dianjiAccess, guideLinks, isTrialDoc, DAILY_TOOLS, RETRY_TOOLS, TRIAL_TOOLS, toolRetry, toolTried, searchHints, searchNotes, suggestLead, type DianjiBook, type DianjiFeature, type DianjiIndex, type DianjiSearch } from '../../domain/dianji';
import { AlmanacLocked, errText } from '../../services/api';
import type { EntitlementState } from '../../services/entitlement';
import { fetchDianjiDoc, fetchDianjiIndex, forgetDianji, searchDianji } from '../../services/knowledge';
import { AlmanacLock, lazyRetry, useRemote } from '../common';
import { Markdown, readingPosition, type MdLinks } from './Markdown';
import { dayGz } from '../../domain/ganzhi';
import { FoldEnd } from './FoldEnd';
import { phrases } from './answer';

/** 本机的今天（YYYY-MM-DD）。 */
const localDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
import '../../dianji.css';
import './tuisuan.css';

const Tools = lazyRetry(() => import('./Tools').then((m) => m.default));

/** 推算首页分组（2026-12-15 工具多了按用途分）。 */
export const TOOL_GROUPS = [
  { id: 'jia', label: '婚嫁与孩子', say: '起名、合婚、结婚当天、孩子读书' },
  { id: 'fang', label: '房子与方位', say: '大门、灶台朝哪边好，哪年哪月能动工' },
  { id: 'ming', label: '按生日看', say: '自己今年要留意什么，两个人合不合得来' },
  { id: 'ri', label: '日子与节令', say: '某一天、某一年怎么样，出门、做七、神诞' },
  { id: 'zhan', label: '梦与兆头', say: '做了个梦、眼皮跳，或心里有事拿不定' },
] as const;
export const TOOLS = [
  { id: 'qiming', group: 'jia', label: '起名', text: '给孩子起名：填姓和生日，帮你配好名字；已经想好的名字，也能看看笔画、读音和用字', books: ['《五行起名详解》', '《姓名判断术批判》', '《宝宝起名实用宝典》', '《易经与起名》', '《起名指南》'] },
  { id: 'hehun', group: 'jia', label: '八字合婚', text: '填两人的生日，按老辈的合婚方法看合不合，再看哪几个月适合结婚', books: ['《八字合婚》', '《剋择讲义》'] },
  { id: 'jiemeng', group: 'zhan', label: '解梦', text: '写下做的梦，先看明代梦书《梦林玄解》的原文和白话，再看《周公解梦》和现代解梦书；还能照书自查这个梦准不准，做了噩梦看书里怎么化解', books: ['《梦林玄解》', '《周公解梦》', '《解梦大全》'] },
  { id: 'riqi', group: 'ri', label: '古书论日', text: '选一天，看老黄历说这天好不好、适合做什么，还有这几天大自然的时令变化（七十二候）、是不是三伏数九', books: ['《董公选择日要览》', '《诹吉便览》', '《宿曜经》', '《禽星易见》', '《备急千金要方》', '《钦定协纪辨方书》', '《开元占经》', '《臞仙肘后神枢》', '《鳌头通书》', '《四民月令》'] },
  { id: 'zuoxiang', group: 'fang', label: '房子朝向配日子', text: '选大门朝向和一个日子，看这一天和你家的房子朝向、家里人的生肖合不合，几点办最好', books: ['《钦定协纪辨方书》', '《造命宗镜集》', '《剋择讲义》'] },
  { id: 'nianjing', group: 'ri', label: '古书论年', text: '选一年，看是什么属相年、老通书怎么说这一年的收成和雨水，还有几龙治水、春牛图这些过年的老风俗', books: ['《地母经》', '《黄帝内经·素问》', '《钦定协纪辨方书》', '《臞仙肘后神枢》', '《玉匣记》', '《鳌头通书》', '《择吉通书》', '《淮南子·天文训》', '《开元占经》'] },
  { id: 'menshui', group: 'fang', label: '大门与水路方位', text: '选大门朝向，看哪几边不宜开门、放水，水从哪边来好；知道屋后山势的，再看老书的招财开门法（五鬼运财）', books: ['《地理正义铅弹子砂水要诀》', '《崇正辟谬永吉通书》', '《罗经解定》'] },
  { id: 'zuoqi', group: 'ri', label: '做七排期', text: '填过世的日子，排出头七到七七、百日、周年和三周年各是哪天，可以发给家人、加进手机日历', books: ['《中华择吉》'] },
  { id: 'xiaoliuren', group: 'zhan', label: '小六壬', text: '心里有事拿不定、丢了东西、在等人：按此刻掐指一算，看顺不顺、往哪边找、人什么时候到', books: ['《玉匣记》', '《鳌头通书》'] },
  { id: 'zhanyan', group: 'zhan', label: '眼跳耳鸣占', text: '眼皮跳、耳朵发烫、打喷嚏、喜鹊叫……按发生的时候，看老话说是好兆头还是要留点神', books: ['《玉匣记》', '《臞仙肘后神枢》'] },
  { id: 'shendan', group: 'ri', label: '神诞与斋日', text: '查某一天或某个农历月有没有神佛生日、是不是吃素的斋日；也能按神名查今年他的生日在哪天', books: ['《玉匣记》', '《道门定制》', '《臞仙肘后神枢》'] },
  { id: 'chuxing', group: 'ri', label: '出行看日子', text: '选出门的日子（可加出发时刻和方向），看老黄历说这天出门好不好、往哪边走更顺、几点出发好', books: ['《玉匣记》', '《钦定协纪辨方书》', '《鳌头通书》', '《诹吉便览》', '《宿曜经》', '《御定星历考原》', '《永宁通书》', '《董公选择日要览》', '《造命宗镜集》', '《崇正辟谬永吉通书》'] },
  { id: 'yingqin', group: 'jia', label: '迎亲方位', text: '按新娘属相和婚期，看接亲那天新娘上下车面朝哪边、婚床怎么摆、拜堂避开哪里', books: ['《诹吉便览》', '《钦定协纪辨方书》', '《御定星历考原》'] },
  { id: 'wenchang', group: 'jia', label: '文昌位与考试', text: '按学生（自己或孩子）的生日，看书桌放在家里哪一边好、哪些日子和时辰有好兆头；填了考试日子，说那天好不好', books: ['《永宁通书》', '《钦定协纪辨方书》', '《鳌头通书》', '《崇正辟谬永吉通书》', '《精订选择求真》'] },
  { id: 'suyao', group: 'ming', label: '宿曜本命宿', text: '按生日看唐代《宿曜经》里你的本命星宿，某一天对你宜做什么、不宜做什么，两个人合不合得来', books: ['《宿曜经》', '《选择》'] },
  { id: 'guansha', group: 'jia', label: '小儿关煞', text: '按孩子的生辰，看老人家说的「犯了什么关」、犯了怎么办', books: ['《鳌头通书》', '《臞仙肘后神枢》'] },
  { id: 'anzao', group: 'fang', label: '安灶方位', text: '按大门朝向和年份，看灶口朝哪边、灶放在屋里哪一方好（平面图标出宜、不宜），哪些日子安灶要避开', books: ['《剋择讲义》', '《造命宗镜集》'] },
  { id: 'xiufang', group: 'fang', label: '修房动土方位', text: '修房、动土、装修之前，看这一年（这个月）房子哪一方古书说能动、哪一方不宜动，以及有煞时书上怎么化解', books: ['《钦定协纪辨方书》', '《精订选择求真》', '《永宁通书》', '《鳌头通书》', '《崇正辟谬永吉通书》'] },
  { id: 'donggong', group: 'fang', label: '哪年哪月动工', text: '选大门朝向（可填当家人生日），看接下来三年里哪一年、哪个月古书说适合动工起房，哪个月整月不宜，每条写明原因', books: ['《钦定协纪辨方书》', '《崇正辟谬永吉通书》', '《造命宗镜集》', '《剋择讲义》', '《地理正义铅弹子砂水要诀》'] },
  { id: 'benming', group: 'ming', label: '本命与流年', text: '按一个人的生日，看这一年犯不犯太岁、家里哪一边别动土、哪几天办大事要避开', books: ['《玉匣记》', '《造命宗镜集》', '《崇正辟谬永吉通书》', '《钦定协纪辨方书》', '《永宁通书》'] },
] as const;
const TOOL_OF_BOOK: Record<string, string> = { B080: 'hehun', B050: 'hehun', B086: 'jiemeng', B102: 'jiemeng', B015: 'riqi', B066: 'riqi', B056: 'riqi', B043: 'riqi', B052: 'riqi', B064: 'nianjing', B051: 'nianjing', B091: 'menshui', B090: 'menshui' };
const ZUOSHAN_BOOKS = ['B050', 'B078'];

interface Ctx { ent: EntitlementState; retry: () => void; index: DianjiIndex | null; indexError?: unknown; retryIndex?: () => void }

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

// 第五轮 J-15、N-29：与官网同一说法（《玉匣记》只有一篇，全书免费）；D-0022 第 30 点：房子朝向配日子也能试 1 次，解梦每天 1 次
const FREE_DOCS = '《玉匣记》全书和其他各书第一篇免费试读';
const LOCK_TEXT = `书目、每本书的摘要与目录免费，${FREE_DOCS}；推算每项可免费试 1 次（解梦每天 1 次）；其余篇目、全文检索与推算工具为会员内容。`;
/** 书里第二篇起的锁（第二轮试用：每本第一篇免费试读）。 */
const TRIAL_LOCK = `${FREE_DOCS}；开通会员可读全部。`;
/** 推算工具的锁说工具本身能做什么（AI 用户 u1：合婚的锁写的是看书）。 */
const TOOL_LOCK = `开通会员后，这里 ${TOOLS.length} 项推算都可以一直用（合婚、起名、看房子方位、古书论日等），每项按书中的方法算，用白话讲清楚。`;
/** 各推算页「测算」按钮的名字（第五轮 I-01）。 */
const RUN_LABEL: Record<string, string> = { benming: '看本命', donggong: '看年月', xiufang: '看方位', anzao: '看灶位', guansha: '查关煞', suyao: '看本命宿', wenchang: '看文昌', yingqin: '看方位', chuxing: '看出行', shendan: '查一查', zhanyan: '看说法', xiaoliuren: '起一课', jiemeng: '解梦', zuoqi: '排日期', menshui: '看方位' };
/** 会员内容的门：查询中、免费、查询失败各有说明。分界在 domain/dianji.ts 的 DIANJI_ACCESS。 */
function Gate({ feature, ctx, title, children, trial, lock }: { feature: DianjiFeature; ctx: Ctx; title: string; children: ReactNode; trial?: boolean; lock?: string }) {
  const a = trial ? 'open' : dianjiAccess(feature, ctx.ent);
  if (a === 'open') return <>{children}</>;
  if (a === 'checking') return <p className="alm-state">正在确认会员…</p>;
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
  if (!ctx.indexError) return <p className="alm-state">正在取书目…</p>;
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
      }}
    >
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜书里的字词，如嫁娶、入宅" aria-label="检索全部典籍" maxLength={40} />
      <button type="submit">检索</button>
    </form>
  );
}

/** 书目计数：书单里有当代著作，不能统称「古籍」（第二轮 AI 用户试用）。 */
function bookCount(idx: DianjiIndex): string {
  const all = idx.fields.flatMap((f) => f.books);
  const modern = all.filter((b) => b.era.startsWith('当代')).length;
  return modern ? `共 ${all.length} 部典籍（古籍 ${all.length - modern} 部，当代著作 ${modern} 部）。` : `共 ${all.length} 部。`;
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
function BookList({ id, books }: { id: string; books: DianjiBook[] }) {
  // 返回首页时同步读出，内容高度当场就在，App 才滚得回原处
  const [all, setAll] = useState(() => opened().includes(id));
  const rest = books.length - BOOKS_SHOWN;
  return (
    <>
      <ul className={`dj-books${all ? ' is-all' : ''}`}>
        {(all || rest <= 0 ? books : books.slice(0, BOOKS_SHOWN)).map((b) => (
          <li key={b.id}>
            <a href={`#/dianji/book?b=${b.id}`}>
              <b>{tidy(b.title)}</b>
              {/* 小白通读第三轮：作者、年代分两块排，折行时行尾不留「·」 */}
              <small className="dj-by">{b.author === '不详' ? '作者不详' : b.author}<span className="sr">，</span><span className="dj-era">{b.era.length <= 16 ? <span className="alm-nw">{b.era}</span> /* 第二十轮 M6：年代整块不拆行 */ : tidy(b.era, 6)}</span></small>
              <span>{tidy(b.about)}</span>
            </a>
          </li>
        ))}
      </ul>
      {books.length > 1 && !all && <button type="button" className={`pro-back dj-more-books${rest > 0 ? '' : ' is-narrow-only'}`} onClick={() => (setAll(true), keepOpened(id, true))}>展开其余 <span className="dj-rest-wide">{rest}</span><span className="dj-rest-narrow">{books.length - 1}</span> 部</button>}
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
      <span>{book.title}{doc && doc.title !== book.title && ` · ${doc.title}`}</span>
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
  const deep = idx?.fields.filter((f) => DEEP_FIELDS.includes(f.id)) ?? [];
  const common = idx?.fields.filter((f) => !DEEP_FIELDS.includes(f.id)) ?? [];
  const field = (f: DianjiIndex['fields'][number]) => {
    const def = fieldOf(f.id);
    return (
      <section key={f.id} id={`dj-f-${f.id}`} className="dj-field">
        <h2>
          {def?.label ?? f.id}
          <small>{tidy(def?.blurb)}</small>
        </h2>
        <BookList id={f.id} books={f.books} />
      </section>
    );
  };
  return (
    <div className="dj-page">
      <header className="dj-head">
        <h1>典籍</h1>
        <p className="pro-intro">{tidy('黄历上的宜忌、吉凶，大多出自这些书，这里可以读原文和白话讲解。')}</p>
        <SearchBox />
        {ctx.ent !== 'member' && <p className="dj-note">{tidy(["跨书全文检索需会员。", FREE_DOCS, "。"])}</p>}
        {idx && <ContinueReading index={idx} />}
        {idx && <p className="dj-note">{tidy(bookCount(idx))}</p>}
      </header>
      <p className="pro-intro">
        要动手算，例如合婚、看房子朝向配日子，<span className="nobr">请到「<a className="dj-inline" href="#/tuisuan">推算</a>」。</span>
      </p>
      {!idx && <IndexWait ctx={ctx} />}
      {idx && idx.fields.length > 1 && (
        <nav className="dj-jump" aria-label="门类">
          {[...common, ...deep].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                const el = document.getElementById(`dj-f-${f.id}`);
                const box = el?.closest('details');
                if (box) box.open = true; // 专门的书收在折叠框里，先打开
                el?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
              }}
            >
              {fieldOf(f.id)?.label ?? f.id}
            </button>
          ))}
        </nav>
      )}
      {guides.length > 0 && (
        <section className="pro-card dj-guides" aria-label="先读这几篇">
          <h3><span className="nobr">不知从哪读起？</span><wbr /><span className="nobr">按要办的事先读这几篇</span></h3>
          {/* 一次只摊开一件事，免得首页更长（手机、平板、桌面一样） */}
          <div className="dj-guide-tabs" role="group" aria-label="要办的事">
            {guides.map((g) => <button key={g.id} type="button" aria-pressed={g.id === (guide ?? guides[0].id)} onClick={() => setGuide(g.id)}>{g.label}</button>)}
          </div>
          {guides.map((g) => (
            <div key={g.id} className={`dj-guide${g.id === (guide ?? guides[0].id) ? ' is-on' : ''}`}>
              <b>{tidy([g.label, "的人先读"])}</b>
              <ul>
                {g.picks.map((p) => (
                  <li key={p.href}>
                    <a href={p.href}>{/* 走查 2026-12-20：书名篇名照通行写法放进一对书名号里（《玉匣记·十五、婚嫁》），不写成「《玉匣记》·十五、婚嫁」 */}{/》$/.test(p.title) ? `${p.title.slice(0, -1)}·${p.section}》` : `${p.title}·${p.section}`}</a>
                    <small>{tidy(p.why)}</small>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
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
      {lixue && <p className="pro-intro"><span className="dj-intro-2">《历学会通》收在《选择》卷五，<span className="nobr"><a className="dj-inline" href={lixue}>在这里读</a>。</span></span></p>}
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

function Reader({ path, ctx, terms, line, section, back }: { back?: string; path: string; ctx: Ctx; terms: string[]; line: number | null; section: string | null }) {
  const trial = isTrialDoc(ctx.index, path);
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
      {error ? <Failed error={error} retry={retry} /> : !data || data.path !== path ? <p className="alm-state">正在取全文…</p> : <Markdown back={back} src={data.text} path={path} links={links} terms={terms} line={line} section={section} toc gz={bookOf(ctx.index, path)?.field === 'zeri'} />}
    </Gate>
  );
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
  const sections = (path: string) => <ol className="dj-sections">{b.toc.map((t, i) => <li key={i}><a href={docHref(b.id, path, `&s=${encodeURIComponent(t)}`)}>{tidy(t.replace(/）\s+/g, '）'))}</a></li>)}</ol>;
  return (
    // has-doc：从篇目点进某一篇时，手机上把正文排到目录前面（dianji.css）
    <div className={`dj-page dj-book${q.get('d') ? ' has-doc' : ''}`}>
      <Crumbs field={b.field} book={b} />
      {back && <a className="dj-back" href={back.h}>‹ 回到检索结果</a>}
      <header className="dj-head">
        <h1>
          {b.title}
          <small>{tidy(fieldOf(b.field)?.label)}</small>
        </h1>
        <Provenance field={b.field} /* 2026-12-17：标题就是书名，不再写「出处：《同一本书》」 */ />
      </header>
      <section className="pro-card dj-summary">
        <h2>这本书</h2>
        <dl className="dj-intro">
          <dt>作者</dt><dd>{tidy(b.author)}</dd>
          <dt>年代</dt><dd>{tidy(b.era)}</dd>
          {b.edition && <><dt>版本</dt><dd>{tidy(b.edition)}</dd></>}
          <dt>讲什么</dt><dd>{tidy(b.about)}</dd>
          <dt>核心方法</dt><dd>{tidy(b.method)}</dd>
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
        <details className="pro-card dj-files" open={!q.get('d')}>
          <summary>目录</summary>
          {b.docs.length > 1 ? (
            <ol>
              {b.docs.map((x, i) => (
                <li key={x.path}>
                  <a href={docHref(b.id, x.path)} aria-current={x.path === d ? 'page' : undefined}>
                    {x.title.replace(/）\s+/g, '）') /* 走查 2026-12-20：全角括号自带空隙，后面不再空格 */}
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
          <Reader back={back?.h} path={d} ctx={ctx} terms={terms} line={Number(q.get('l')) || null} section={q.get('s')} />
          {(prev || next) && (
            <nav className="dj-pager" aria-label="上一篇、下一篇">
              {prev ? <a href={docHref(b.id, prev.path)} rel="prev"><small>‹ 上一篇</small>{prev.title}</a> : <span />}
              {next ? <a href={docHref(b.id, next.path)} rel="next" className="is-next"><small>下一篇 ›</small>{next.title}</a> : <span />}
            </nav>
          )}
        </article>
      )}
    </div>
  );
}

/** 检索页地址：q 词，o 从第几处起，f 门类，b 书。 */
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
  const open = dianjiAccess('search', ctx.ent) === 'open';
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
        const total = document.getElementById('dj-total');
        total?.focus({ preventScroll: true });
        // 首次检索优先露出第一条命中。从书中返回时由下方逻辑恢复阅读位置。
        const first = document.querySelector('.dj-hits a');
        const bottom = document.querySelector('.app-tabbar')?.getBoundingClientRect().top || innerHeight;
        if (first && first.getBoundingClientRect().bottom > bottom && lastSearch()?.h !== location.hash) {
          total?.scrollIntoView?.({ block: 'start' });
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
  const marks = [...new Set([...(ready?.forms ?? []), ...terms])];
  const mark = (s: string) => {
    const re = new RegExp(`(${marks.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    return s.split(re).map((x, i) => (i % 2 ? <mark key={i}>{x}</mark> : x));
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
  const notes = searchNotes(q);
  const go = (x: { f?: string; b?: string }) => (location.hash = searchHref({ q, f: ff, b: fb, ...x }));
  const all = ready?.books.reduce((n, b) => n + b.n, 0) ?? 0;
  const fieldN = (id: string) => ready?.books.filter((b) => b.field === id).reduce((n, b) => n + b.n, 0) ?? 0;
  const pages = ready ? Math.ceil(ready.total / SEARCH_PAGE) : 0;
  const pager = ready && (o > 0 || o + ready.hits.length < ready.total) && (
    <nav className="dj-pager" aria-label={`翻页，第 ${Math.floor(o / SEARCH_PAGE) + 1} 页，共 ${pages} 页`}>
      {o > 0 ? <a href={searchHref({ q, f: ff, b: fb, o: Math.max(0, o - SEARCH_PAGE) })}><small>‹ 上一页</small>第 {Math.floor(o / SEARCH_PAGE)} 页</a> : <span />}
      {o + ready.hits.length < ready.total ? (
        <a className="is-next" href={searchHref({ q, f: ff, b: fb, o: o + SEARCH_PAGE })}><small>下一页 ›</small>第 {Math.floor(o / SEARCH_PAGE) + 2} 页（共 {pages} 页）</a>
      ) : <span />}
    </nav>
  );
  return (
    <div className="dj-page dj-search-page">
      <Crumbs />
      <header className="dj-head">
        <h1>检索</h1>
        <SearchBox initial={q} />
        {!ready?.total && <p className="dj-note">{tidy('繁体、简体都能搜到。')}</p>}
      </header>
      {(hints.length > 0 || notes.length > 0) && (
        <p className="dj-hint">
          {notes.map((n) => <span key={n}>{n}</span>)}
          {hints.map((h) => {
            const to = (a: string) => q.toLowerCase().replace(h.word, a);
            return (
              <span key={h.word}>
                查「{h.word}」也可试试这些相关词（点一下改搜）：
                {h.alts.map((a) => <a key={a} href={searchHref({ q: to(a) })} aria-label={`改搜「${to(a)}」`}>{a}</a>)}
              </span>
            );
          })}
        </p>
      )}
      <Gate feature="search" ctx={ctx} title="全文检索">
        {error ? (
          <Failed error={error} retry={retry} />
        ) : !q ? null : !ready ? (
          <p className="alm-state">{tidy("正在检索……第一次检索要几秒，之后就快了。")}</p>
        ) : (
          <>
            <p className="pro-intro" id="dj-total" tabIndex={-1}>
              「{q}」{fb || ff ? `在${ready.books.find((b) => b.id === fb)?.title ?? fieldOf(ff)?.label ?? ''}里` : ''}{ready.total ? <>共 {ready.total} 处</> : '没找到'}{/* 走查 2026-12-20：不再「共 0 处」又「没找到」 */}
              {ready.total > ready.hits.length ? `，显示 ${o + 1}–${o + ready.hits.length}` : ''}。{terms.length > 1 && <>按{terms.length > 5 ? '前五个' : '这几个'}词查找，须同在原文一行{ready.total === 0 && !ready.suggest?.length ? '，可以分别搜每个词' : ''}。</>}
              {pages > 1 && <span className="dj-note">第 {Math.floor(o / SEARCH_PAGE) + 1} / {pages} 页</span>}
            </p>
            {/* 第五轮 J-06（w3）：搜「蛇」前几页全是协纪的螣蛇；梦书里也有时指过去 */}
            {!fb && !ff && ready.books.some((b) => b.field === 'minsu') && ready.books.some((b) => b.field !== 'minsu') && (
              <div className="dj-dream-links">
                <a href={searchHref({ q, f: 'minsu' })}>只看梦书（{fieldN('minsu')} 处）</a>
                <a href="#/tuisuan/jiemeng">解梦</a>
              </div>
            )}
            {ready.total === 0 && (
              <div className="dj-hint">
                {ready.suggest?.length ? (
                  <span>
                    {suggestLead(terms, ready.suggest)}
                    {/* 读屏、复制时几个建议之间有顿号，不连成一个词 */}
                    {ready.suggest.map((a, i) => <Fragment key={a}>{i > 0 && <span className="sr">、</span>}<a href={searchHref({ q: a })} aria-label={`改搜「${a}」`}>{a}</a></Fragment>)}
                  </span>
                ) : (
                  <span>
                    古书里多用两三个字的老说法，比如结婚叫「嫁娶」、搬家叫「入宅」「移徙」、开业叫「开市」。常见的用事名（点一下改搜）：
                    {COMMON_TERMS.map((a) => <a key={a} href={searchHref({ q: a })}>{a}</a>)}
                  </span>
                )}
              </div>
            )}
            {(ready.books.length > 1 || fb || ff) && (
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
                  <h3>{hits[0].book}<small>{tidy(hits[0].title)}</small></h3>
                  <ul>
                    {hits.map((h, k) => (
                      <li key={h.line}>
                        <a href={docHref(b?.id ?? '', path, `&l=${h.line}&h=${encodeURIComponent(marks.join(' '))}`)} onClick={e => savePos(e.currentTarget)}>
                          {/* 同一小节连着几处只写一次小节名；命中的就是小节名本身也不重复写 */}
                          {h.heading && h.heading !== hits[k - 1]?.heading && h.heading !== h.text && <small>{tidy(h.heading)}</small>}
                          {h.rows > 1 ? (
                            <span className="dj-hit-table">表格里有 {h.rows} 行提到「{q}」，点开看整张表</span>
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
          </>
        )}
      </Gate>
    </div>
  );
}

/** 工具页顶上的介绍卡：用途一句常显；怎么用、得到什么常显；结果里的词点开看。没写介绍的退回原来的一段说明。 */
function ToolIntroCard({ id, text, books }: { id: string; text: string; books: readonly string[] }) {
  const it = INTROS[id];
  // 第一次打开这一项：「怎么用、能得到什么」展开；以后默认收起，点开再看（手机上介绍卡不占满一屏）
  const key = `huangli.intro.${id}`;
  const [first] = useState(() => {
    try {
      return localStorage.getItem(key) !== '1';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, '1');
    } catch {
      /* 隐私模式存不了：每次都展开 */
    }
  }, [key]);
  if (!it)
    return (
      <details>
        <summary>{tidy(["说明与出处 · ", CULTURE_LINE])}</summary>
        <p>{tidy(text)}</p>
        <p>{tidy(["出处：", books.join('')])}</p>
      </details>
    );
  return (
    <section className="dj-tintro" aria-label="这一项怎么用">
      <p className="dj-tintro-use">{tidy(it.use)}</p>
      <details className="dj-tintro-more" open={first}>
      <summary>{tidy("怎么用、能得到什么")}</summary>
      <div className="dj-tintro-cols">
        <div>
          <h2 className="dj-tintro-h">怎么用</h2>
          <ol>{it.how.map((x, i) => <li key={i}>{tidy(x)}</li>)}</ol>
        </div>
        <div>
          <h2 className="dj-tintro-h">能得到什么</h2>
          <ul>{it.get.map((x, i) => <li key={i}>{tidy(x)}</li>)}</ul>
        </div>
      </div>
      </details>
      {it.read.length > 0 && (
        <details className="dj-tintro-read">
          <summary>{tidy(["结果里的词是什么意思（", it.read.length, " 个）"])}</summary>
          <dl>{it.read.map(([k, v]) => <Fragment key={k}><dt>{tidy(k)}</dt><dd>{tidy(v)}</dd></Fragment>)}</dl>
        </details>
      )}
      <p className="dj-tintro-foot">{it.note && <>{tidy(it.note)}<br /></>}{tidy(`出处：${books.join('')}。${it.note?.includes(CULTURE_LINE) ? '' : `${CULTURE_LINE}。`}`)}</p>
    </section>
  );
}

function ToolPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const t = TOOLS.find((x) => x.id === id);
  // 推算每项免费试 1 次（D-0021 第 26 点）。第五轮 D-06、I-04、I-19：试过的也照样打开这一项，只把「测算」换成开通的一句，
  // 那次的结果、解梦的分类浏览和读书入口都留着
  const [tried] = useState(() => toolTried(id));
  // 2026-12-14：会员状态没取到（断网、服务器忙）时不整页挡住，先按免费试用算（工具要的资料对所有人开放，做七整个在本机算）；
  // 已开通会员的点「重试」取到状态后就不限次数
  const trial = (ctx.ent === 'free' || ctx.ent === 'error') && TRIAL_TOOLS.has(id);
  if (!t) return <p className="alm-state">没有这个推算。<a href="#/tuisuan">回推算</a></p>;
  return (
    <div className="dj-page dj-toolpage">
      <nav className="dj-crumb" aria-label="位置"><a href="#/tuisuan">推算</a></nav>
      <header className="dj-head dj-tool-head">
        <h1>{t.label}</h1>
        {/* 2026-12-15 创始人「人们要会用、看得懂」：每一项先说干什么用、怎么用、得到什么、结果怎么看 */}
        <ToolIntroCard id={t.id} text={t.text} books={t.books} />
      </header>
      {ctx.ent === 'error' && (
        <p className="alm-state" role="status">
          {typeof navigator !== 'undefined' && navigator.onLine === false ? '网络断了，会员状态没取到' : '会员状态没取到'}，先按免费试用算。已开通会员的，请点「重试」。
          <button type="button" onClick={ctx.retry}>重试</button>
        </p>
      )}
      <Gate feature="tools" ctx={ctx} title={t.label} trial={trial}>
        {/* 第六轮 I-05：试用说明随用没用过换掉，放进工具里（Tools.tsx trialNote），只说一次 */}
        <Suspense fallback={<p className="alm-state" role="status">{tidy("正在载入工具……第一次打开要几秒，请稍候。")}</p>}>
          <Tools id={t.id} trial={trial} spent={tried} runLabel={RUN_LABEL[id] ?? '测算'} />
        </Suspense>
      </Gate>
    </div>
  );
}

export default function DianjiView({ hash, entitlement, onRetryEntitlement }: { hash: string; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const { data: index, error: indexError, retry: retryIndex } = useRemote('index', fetchDianjiIndex);
  useEffect(() => {
    if (entitlement !== 'member') forgetDianji();
  }, [entitlement]);
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const q = new URLSearchParams(query);
  const ctx: Ctx = { ent: entitlement, retry: onRetryEntitlement, index, indexError, retryIndex };
  const sub = path.replace(/^\/dianji\/?/, '');
  if (sub === 'book') return <BookPage ctx={ctx} q={q} />;
  if (sub === 'search') return <SearchPage ctx={ctx} p={q} />;
  if (sub.startsWith('tool/')) return <ToolPage key={sub} ctx={ctx} id={sub.slice(5)} />;
  // 推算频道（#/tuisuan、#/tuisuan/<工具>）：与典籍共用会员门与工具页
  // 第六轮 I-36：#/tuisuan/（带斜杠）也是推算首页
  if (path === '/tuisuan' || path === '/tuisuan/') return <TuisuanHome ent={entitlement} />;
  if (path.startsWith('/tuisuan/')) return <ToolPage key={path} ctx={ctx} id={path.slice(9)} />;
  return <Home ctx={ctx} />;
}

/** 推算首页每项的小标签：和工具页里的试用说明一致（2026-12-14：做七排过一次后这里还写「可免费试 1 次」）。 */
export const tagOf = (id: string) =>
  !TRIAL_TOOLS.has(id) ? '会员' : DAILY_TOOLS.has(id) ? (toolTried(id) ? '明天可再免费 1 次' : '每天免费 1 次') : toolRetry(id) ? '已用，可改 1 次' : toolTried(id) ? '免费已用完' : RETRY_TOOLS.has(id) ? '可免费排 2 次' : '可免费试 1 次';
/** 推算频道首页：按古书的方法动手算。不是会员时每项标「会员」（第四轮 D-26：点进去才看到开通卡）。 */
function TuisuanHome({ ent }: { ent: EntitlementState }) {
  return (
    <div className="dj-page dj-tuisuan">
      <header className="dj-head">
        <h1>推算</h1>
        <p className="pro-intro">照老黄历和古书里的老方法，替你算一件具体的事。找到想问的，点进去填一两项，就能看到<span className="alm-nw">白话结论。</span>{ent !== 'member' && '每项可以免费试一次，解梦每天一次。'}</p>
      </header>
      {TOOL_GROUPS.map((g) => {
        const list = TOOLS.filter((t) => t.group === g.id);
        return list.length ? (
          <section key={g.id} className="dj-tools" aria-labelledby={`tg-${g.id}`}>
            <h2 id={`tg-${g.id}`} className="dj-h dj-tools-h">{g.label}<small>{tidy(phrases(g.say))}</small></h2>
            {list.map((t) => (
              <a key={t.id} href={`#/tuisuan/${t.id}`}>
                {/* 2026-12-18：「可免费试 1 次」上面说过一次，每张卡不再重复；只标用过的和会员专用的 */}
                <b>{tidy([t.label, ent !== 'member' && !['可免费试 1 次', '每天免费 1 次'].includes(tagOf(t.id)) && <span className="alm-member-tag">{tagOf(t.id)}</span>])}</b>
                <small>{tidy(t.text)}</small>
              </a>
            ))}
          </section>
        ) : null;
      })}
    </div>
  );
}
