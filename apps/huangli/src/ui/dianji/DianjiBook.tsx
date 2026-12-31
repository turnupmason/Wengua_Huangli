/** 典籍里点进去的几页：一本书、全文检索、节日的原话。首页用不到，另成一包（正文排版、检索词表都在这边）。 */
import { jieKey, srcOf, yuanIn } from '../../domain/jieQuotes';
import { Gate, H1,  type Ctx } from './ToolPage';
import { TOOLS } from './toolList';
import { tidyUserWords, tidy, tidyBook, tidyUser, squeeze, withGo } from '../tidy';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { commonAsk } from '../../domain/commonAsk';
import { FIELDS, HEALTH_LINE, SEARCH_PAGE, SEARCH_HINTS, COMMON_TERMS, DREAM_TERMS, dianjiAccess,  bookIdOf, inSection, isTrialDoc, ORIGINAL_BOOKS,  WHITE_ONLY,    searchHints, searchNotes, suggestLead, type DianjiBook,  type DianjiSearch } from '../../domain/dianji';
import { CALENDAR_ONLY } from '../../domain/flags';
import { looksMember } from '../../services/entitlement';
import { deviceTimeZone } from '../../services/deviceZone';
import { fetchDianjiDoc, fetchDianjiHead,   searchDianji } from '../../services/knowledge';
import { LockLine, useRemote } from '../shell';
import { Labs, LABS, Markdown, signNote, readAt, nextGzDay, type MdLinks, headShow, highlight } from './Markdown';
import { isEvent, searchEvents, sure, whole } from '../../domain/eventSearch';
import { away } from '../../domain/searchAsk';
import { askedWord, libAnswer } from '../../domain/searchTerms';
import { bareWord, bookAsk, longIn, loose, termIn } from '../../domain/bookAsk';
import { fromPinyin } from '../../domain/dream';
import { goOf } from '../../domain/muluAsk';
import { folkAsk, fromPY } from '../../domain/folkAsk';
import { EVENT_PLAIN } from '../../domain/eventPlain';
import { EVENT_LIST, type EventId } from '../../domain/almanacShared';
import { cutAfter } from '../../domain/cutAfter';
import { BIRTH_SAY, BODY_SAY, aboutBirth, birthHeavy, isLoss, nowSay } from '../../domain/nowSay';
import { toJian } from '../../domain/jianti';
import { currentLang } from '../../domain/lang';
import { dayGz } from '../../domain/ganzhi';
import { md } from '../../domain/wojia';
import { plainAsk, surely, term, uneasy } from '../../domain/askKind';
import { thing } from '../../domain/pressing';
import { household } from '../../domain/fieldHelp';
import { helpInBook, helpKind, maybeMeet, OLD_WORD, unsureAway } from '../../domain/qiuzhu';
import { CrisisHelp, HelpLine, Other } from '../CrisisHelp';
import { heldQ, qOf } from '../../domain/held';
import { alike, gap, things, type Half } from '../../domain/askFit';
import { ASKS, isAsk, missSay, nearAsks, twinOf } from '../../domain/nearAsk';
import { FoldEnd } from './FoldEnd';
import { JieFound, JieView } from './JieView';

import { fieldOf, bookOf, docHref, FREE_DOCS, LOCK_TEXT, TRIAL_LOCK, IndexWait, Failed, SearchBox, unsaid } from './dianjiBits';

/** 本机的今天（YYYY-MM-DD）。 */
const localDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);


const TOOL_OF_BOOK: Record<string, string> = { B080: 'hehun', B050: 'hehun', ...(CALENDAR_ONLY ? {} : { B086: 'jiemeng', B102: 'jiemeng' }), B015: 'riqi', B066: 'riqi', B056: 'riqi', B043: 'riqi', B052: 'riqi', B064: 'nianjing', B051: 'nianjing', B091: 'menshui', B090: 'menshui' };
const ZUOSHAN_BOOKS = ['B050', 'B078'];
/** 择日书里，白话讲解没有一个点得开的干支的（tests/round-blind7-A 照书核）。 */
export const NO_DAY_LINKS = ['B012', 'B068', 'B069', 'B083', 'B084', 'B085', 'B089', 'B098'];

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
/** 要会员的篇目：先露开头几行，越往下越淡，下面接着是开通。 */
function Peek({ path }: { path: string }) {
  const { data, loading } = useRemote(`head:${path}`, () => fetchDianjiHead(path));
  useLand(!loading);
  const sign = data?.path === path && data.text ? signNote(data.text) : '';
  return data?.path === path && data.text ? <>{sign && <p className="dj-note">{tidy(`原文里的记号：${sign}。`)}</p>}<div className="dj-peek">{data.text.split('\n').map((x, i) => { const t = x.replace(/[*`]/g, ''), l = LABS.exec(t)?.[0] ?? ''; return <p key={i}>{l && <Labs s={l} />}{tidyBook(t.slice(l.length))}</p>; })}</div></> : null;
}
/** 点「下一篇」、从目录进来的：落在这一篇的标题上，不停在书的最上头。返回来的照原来翻到的地方（App 记的 y）。 */
function useLand(ready: boolean) {
  useEffect(() => {
    if (!ready || history.state?.y > 0) return;
    const title = document.querySelector<HTMLElement>('.dj-book.has-doc .dj-reader > h2');
    title?.scrollIntoView?.({ block: 'start' });
    title?.focus({ preventScroll: true });
  }, [ready]);
}
function Reader({ cite, path, ctx, terms, line, section, back, under }: { under?: ReactNode; cite: (head: string, text?: string) => string; back?: string; path: string; ctx: Ctx; terms: string[]; line: number | null; section: string | null }) {
  const from = useCameFrom(ctx.from);
  const trial = isTrialDoc(ctx.index, path);
  const title = bookOf(ctx.index, path)?.docs.find((d) => d.path === path)?.title; // 正文第一个标题和篇名一样的不再印一遍（《素问》卷七、卷八、卷十四）
  const open = trial || dianjiAccess('fulltext', ctx.ent) === 'open';
  const { data, error, retry } = useRemote(open ? `doc:${path}` : null, () => fetchDianjiDoc(path));
  useLand(!!data && !line && !section);
  const links: MdLinks = {
    resolve(p) {
      const b = bookOf(ctx.index, p);
      return b ? docHref(b.id, p) : null;
    },
  };
  const locked = !open && dianjiAccess('fulltext', ctx.ent) === 'locked';
  return (<>
    {locked && <Peek path={path} />}
    <Gate feature="fulltext" ctx={ctx} title="全文" trial={trial} lock={TRIAL_LOCK}>
      {error ? <Failed error={error} retry={retry} /> : !data || data.path !== path || under === 'wait' /* 要放的那句先到，免得跳到了那一节又被顶上去 */ ? <p className="alm-state dj-wait">正在取全文…</p> : <Markdown cite={cite} back={back} from={from} src={data.text.replace(/^(\s*)#{1,6} +([^\n]+)/, (m, sp: string, t: string) => (t.trim() === title ? sp : m))} path={path} links={links} terms={terms} line={line ?? (section ? inSection(data.text, section, terms) : lineOf(data.text, terms))} section={section} under={under} toc gz={bookOf(ctx.index, path)?.field === 'zeri'} />}
    </Gate>
  </>);
}

/** 复制一段时带的出处（第十一轮 r26-10）：白话讲解说明是整理的。里头引着原话的，说明引号里是原书字句，对得上卷次的带上卷次（r28k-1：同一句话，节日页说是原话，抄出来说不是）。 */
export const citeOf = (b: Pick<DianjiBook, 'id' | 'title'>, doc: string, head: string, text = '') => {
  const white = !ORIGINAL_BOOKS[b.id] || doc === '白话讲解' || doc === '全部表格'; // 表是照书重排的，「这是什么、怎么查」是我们写的（盲审七 y15m-8）
  const at = `${doc === b.title || doc === '白话讲解' ? '' : doc.replace(b.title, '').trim()}${head && head !== doc ? `「${head}」` : ''}`;
  // 有原书全文的那几部，讲解里的引文都从原书抄（tests/round28k 核）；别的书只认逐字对过的节日原话
  const long = [...text.matchAll(/「((?:[^「」]|「[^「」]*」)*)」/g)].map((m) => m[1]).filter((x) => x.replace(/[^\p{Script=Han}]/gu, '').length > 7), yuan = white && text ? yuanIn(b.id, text) : [];
  if (yuan.length && (ORIGINAL_BOOKS[b.id] || long.every((x) => yuanIn(b.id, x).length))) {
    const where = [...new Set(yuan.map(srcOf))];
    return `出处：${where.length < 3 ? where.join('、') : b.title + at}。引号里是原书字句，其余是问卦•黄历「典籍」的白话整理`;
  }
  if (white && long.length) return `出处：${b.title}${at}。${ORIGINAL_BOOKS[b.id] ? '引号里是原书字句，其余是问卦•黄历「典籍」的白话整理' : '问卦•黄历「典籍」的白话整理；引号里的话，引用前请对原书'}`;
  return `出处：${b.title}${at}，${white ? '问卦•黄历「典籍」的白话整理，不是原书字句' : '见问卦•黄历「典籍」'}`;
};
/** 手机、平板上目录默认收起（第十一轮 r26-1：点进一本书要划六屏才见正文）；阅读条里另有「目录」。 */
const NARROW = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 1023px)').matches;

/** 从今日、选日子、推算点「出处」进来的：给一条回去的路，回去还在原来的位置。记在这条历史记录上，前进后退回到这页时照旧。 */
/** 「回去」那条写回哪儿；典籍里自己翻页的、直接打开的不给。 */
export function backLabel(from: string): string | null {
  const m = /^#\/(today|pick|tuisuan|pro)\b/.exec(from);
  return m ? { today: '今日', pick: '选日子', tuisuan: '推算', pro: '日课单' }[m[1] as 'today'] : from.startsWith('#/dianji/search?') ? '检索结果' : from === '' || from === '#' || from === '#/' || (from.startsWith('#/dianji') && !from.startsWith('#/dianji/jie')) ? null : '刚才那页';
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
  return from ? <a className="dj-back is-back" href={from.href} onClick={(e) => { e.preventDefault(); history.back(); }}>‹ 回{from.label}</a> : null;
}

/** 从外面点进来的给回去的路，从典籍里来的回典籍。 */
const BackOr = ({ prev }: { prev: string }) => (useCameFrom(prev) ? <BackFrom prev={prev} /> : <Crumbs />);

/** 这一篇上次读到哪：进页面时先取下来（阅读条一动就会改写）。读了个开头、快读完的不提。 */
function Resume({ book, path }: { book: string; path: string }) {
  const [pos] = useState(() => readAt(path));
  return pos && pos.percent >= 5 && pos.percent <= 97 ? <a className="dj-back" href={docHref(book, path, `&l=${pos.line}`)}><span>{withGo(`上次读到 ${pos.percent}%，接着读`)}</span></a> : null;
}

export function BookPage({ ctx, q }: { ctx: Ctx; q: URLSearchParams }) {
  // 书目还没到就点了检索结果，地址里书号是空的：照篇目认是哪本书（盲审五 w45m）
  const all = ctx.index?.fields.flatMap((f) => f.books), b = all?.find((x) => x.id === q.get('b')) ?? all?.find((x) => x.docs.some((d) => d.path === q.get('d')));
  // 在日本点六曜进来的：日本的初一和这里差一天的月份，那一节标题下面先说一声（N36i-2）
  const ri = /六曜/.test(q.get('s') ?? '') && deviceTimeZone() === 'Asia/Tokyo' ? /^\d{4}-\d\d-\d\d$/.exec(q.get('ri') ?? '')?.[0] ?? localDate() : '', jp = useRemote(ri ? `jp:${ri}` : null, () => import('../../domain/liuyao').then((m) => m.jpSay(ri)));
  if (!ctx.index) return <IndexWait ctx={ctx} />;
  if (!b) return <p className="alm-state">书目里没有这本书。<a href="#/dianji">回典籍</a></p>;
  const d = b.docs.find((x) => x.path === q.get('d'))?.path ?? b.docs[0]?.path;
  const at = b.docs.findIndex((x) => x.path === d);
  const [prev, next] = [b.docs[at - 1], b.docs[at + 1]];
  const terms = (q.get('h') ?? '').split(/\s+/).filter(Boolean);
  const tool = TOOLS.find((t) => t.id === TOOL_OF_BOOK[b.id]), dayLinks = at > 0 ? b.id !== 'B084' : !NO_DAY_LINKS.includes(b.id);
  const saved = terms.length ? lastSearch() : null;
  const back = saved && (!saved.hit || saved.hit === location.hash) ? saved : null;
  const locked = dianjiAccess('fulltext', ctx.ent) === 'locked';
  // 书的目录（书目里免费给的）就是第一篇的章节：挂在第一篇下面，点了直接跳到那一节
  const sections = (path: string) => <ol className="dj-sections">{b.toc.map((t, i) => <li key={i}><a href={docHref(b.id, path, `&s=${encodeURIComponent(t)}`)}>{tidyBook(headShow(t).replace(/）\s+/g, '）'))}</a></li>)}</ol>;
  return (
    // has-doc：点进某一篇的，落在它的标题上（useLand）
    <div className={`dj-page dj-book${q.get('d') ? ' has-doc' : ''}`}>
      <Crumbs field={b.field} book={b} />
      {back && <a className="dj-back is-back" href={back.h}>‹ 回到检索结果</a>}
      {!back && <BackFrom prev={ctx.from} />}
      <header className="dj-head">
        <H1 name={b.title}>{b.title}</H1>{/* 门类上面那行位置里已有 */}
        {/* p26-1：有没有原文，头一眼就说 */}
        <p className="dj-kind"><small className={`dj-tag${ORIGINAL_BOOKS[b.id] ? ' is-free' : ''}`}>{ORIGINAL_BOOKS[b.id] ? '有原文' : '白话讲解'}</small>{tidy(ORIGINAL_BOOKS[b.id] ?? WHITE_ONLY)}{locked && b.docs.length > 1 && tidy('讲解免费读；别的篇目先给看开头几行，看完整篇要会员。')}{fieldOf(b.field)?.health && !b.about.includes(HEALTH_LINE) && <span className="alm-nw">{HEALTH_LINE}。</span>}</p>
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
        {b.field === 'zeri' && <p className="dj-lead">{/* 通读 A166：只说要紧的两句 */}{tidy(`书里的吉日多用干支写，今天是${dayGz(localDate())}日${dayLinks ? '；表里带虚线（有的带框）的干支点得开，能看下一次轮到这个干支那天的黄历' : ''}。`)}</p>}
        {(tool || ZUOSHAN_BOOKS.includes(b.id)) && (
          <p className="dj-related">
            {tool && <a href={`#/tuisuan/${tool.id}`}>{withGo(`去推算：${tool.label}`)}</a>}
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
                    {locked && <small className={`dj-tag${i === 0 ? ' is-free' : ''}`}>{tidy(i === 0 ? '免费' : '会员')}</small>}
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
          <h2 tabIndex={-1}>{tidyUserWords(b.docs[at]?.title ?? '')}</h2>
          {!q.get('l') && !q.get('s') && !terms.length && <Resume book={b.id} path={d} />}
          <Reader cite={(h, t) => citeOf(b, b.docs[at]?.title ?? '', h, t)} back={back?.h} path={d} ctx={ctx} terms={terms} line={Number(q.get('l')) || null} section={q.get('s')} under={ri && jp.loading ? 'wait' : jp.data ? <p className="alm-state" role="note">{tidy(jp.data)}</p> : null} />
          {(prev || next) && (
            <nav className="dj-pager" aria-label="上一篇、下一篇">
              {/* 设计复审 g4-24：一行「下一篇：原书要义 ›」，放在正文列里（dianjiPages.css），不落到右半边分两行 */}
              {prev && <a href={docHref(b.id, prev.path)} rel="prev"><small>‹ 上一篇：</small>{tidy(prev.title, 6, true) /* 篇名里的开括号折到行首时顶到左边线 */}</a>}
              {next && <a href={docHref(b.id, next.path)} rel="next" className="is-next"><small>下一篇：</small>{tidy(`${next.title} ›`, 6, true)}</a>}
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
const ALSO: [RegExp, string[]][] = [[/^(小年|年俗|[祭祀送谢]灶|灶[神君]|灶王爷?)$/, ['祀灶', '祭灶']], [/^(过年|春节|年初一)$/, ['元旦', '正月初一']], [/^(理发|剪头发|剪发)$/, ['剃头']], [/^.*太岁.+$|^.+太岁$/, ['太岁']], [/^(搬家|乔迁)$/, ['入宅', '移徙']], [/^(结婚|领证|婚礼)$/, ['嫁娶', '婚姻']], [/^(开业|开张)$/, ['开市', '开店']]];
const alsoOf = (q: string) => (ALSO.find(([re]) => re.test(q.trim()))?.[1] ?? []).filter((w) => w !== q.trim());
/** 四个字以内的，里头得有一件事的整个叫法；只凭一个字像的（飞宫、游都 → 出行，食神 → 神位，甲子开 → 开业）多半是书里的词，不叫人挑日子。 */
const saysEvent = (w: string, label: string) => label.includes(w) || /^(?:起造|造葬|移居|安碓|宴会|雕刻|冠笄|受封|造酒|开仓库|乘船|搭?飞机|行嫁)$/.test(w) || [...w].some((_, i) => [2, 3, 4].some((n) => i + n <= w.length && isEvent(w.slice(i, i + n))));
/** 第三十批：搜的是一件要挑日子的事，指到选日子；古书里的叫法（嫁娶、移徙）先换回平常的说法再认。一个字的不猜（「水」「牙」多半是查梦）。 */
export function pickOf(q: string): { id: string; label: string; note?: string } | null {
  const t = q.trim();
  if (t.length < 2 || /梦/.test(t)) return null;
  // 只对上一个字、和那件事不相干的老词（食神 → 神位、羊刃 → 买牛），不叫人挑日子
  if (/^(?:七[杀煞]|食神|亡神|羊刃|华盖|金舆|五鼠遁|打春牛|开门炮|长明灯|孔明灯|冥婚|灭门(?:大祸)?|披麻[日杀煞]?|三金)$/.test(t)) return null;
  for (const w of [t, ...Object.keys(SEARCH_HINTS).filter((k) => SEARCH_HINTS[k].includes(t))]) {
    const r = searchEvents(w);
    if (!r.none && r.hits[0] && (w.length > 4 || saysEvent(toJian(w).toLowerCase(), r.hits[0].label))) return r.hits[0];
  }
  return null;
}
/** 搜的是一个干支（甲子、甲子日）：给下一个这样的日子。阳干配阳支、阴干配阴支才是六十甲子里的。 */
export function gzOf(q: string): string | null {
  const m = /^([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])日?$/.exec(q.trim());
  return m && '甲乙丙丁戊己庚辛壬癸'.indexOf(m[1]) % 2 === '子丑寅卯辰巳午未申酉戌亥'.indexOf(m[2]) % 2 ? m[1] + m[2] : null;
}
const searchHref = (p: { q: string; o?: number; f?: string; b?: string }) => {
  const s = new URLSearchParams(heldQ(p.q, unsaid(p.q)));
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

const SENDS = '点了才会拿这几个字去书里找。';
/** 查书的照查；认出来的、整句重得很的给求助。 */
const sosIn = (raw: string) => helpInBook(raw) ?? (helpKind(raw) && !(raw.trim().length > 5 && thing(raw)) ? null : surely(raw));
/**
 * 搜的这句答不答得出、拿哪个词去书里找（盲测九乙）：整句的问话先由 bookAsk 直接答，答不了的照旧认词。
 * 求助的整句不走这里；心里不好的、像碰上危险的（unsureAway、maybeMeet），只有整句每个字都认得才直接答。
 */
/** 一条相近的都没有时摆的（第三份盲测：没答上又没有能点的） */
export const OFTEN = ['搬新家第一顿吃什么', '本命年能不能结婚', '参加完葬礼要洗澡吗'];
const ZOO: Record<string, string> = { '🐭': '鼠', '🐀': '鼠', '🐮': '牛', '🐂': '牛', '🐯': '虎', '🐅': '虎', '🐰': '兔', '🐇': '兔', '🐲': '龙', '🐉': '龙', '🐍': '蛇', '🐴': '马', '🐎': '马', '🐑': '羊', '🐐': '羊', '🐵': '猴', '🐒': '猴', '🐔': '鸡', '🐓': '鸡', '🐶': '狗', '🐕': '狗', '🐷': '猪', '🐖': '猪' };
export function readAsk(raw0: string, all: DianjiBook[], now = new Date()): ReturnType<typeof read> {
  // 表情：生肖的换成字，别的去掉；整句只有表情的照原样
  raw0 = raw0.replace(/\p{Extended_Pictographic}/gu, (x) => ZOO[x] ?? ' ').replace(/[\uFE0F\u200D]/g, '').replace(/\s+/g, ' ').trim().replace(/^抽[签籤]$/, '求签') /* 一回事，出同一段（盲审 s14） */ || raw0;
  const cn = /^[a-z\s'’?!.,]+$/i.test(raw0) && !sosIn(raw0) ? fromPY(raw0) ?? (CALENDAR_ONLY ? raw0 : fromPinyin(raw0)) : raw0.replace(/^[a-z]+(?:\s+[a-z]+)*(?=\s*[\u4e00-\u9fff])/i, (x) => fromPY(x) ?? x); // 整句拼音的换成汉字再认、再搜；换出来像求助的不换，照原话先问
  const raw = cn !== raw0 && (sosIn(cn) || unsureAway(cn) || maybeMeet(cn)) ? raw0 : cn, b = sosIn(raw) ? null : bareWord(raw);
  const one = b && read(b.w, all, now), hit = !!one && !one.hold && (!!one.lib || one.named.length > 0); // 只问一个词是什么的：和单搜它答同一句
  const std0 = b && !hit && raw !== `${b.w}是什么` ? read(`${b.w}是什么`, all, now) : null, std = std0 && !std0.hold && (std0.ask || std0.lib) ? std0 : null; // 单搜没有、「供品是什么」有话的：「什么是供品」照那样答
  const book = b?.what && b.w.length > 2 && all.find((x) => toJian(x.title).replace(/[·•《》]/g, '') === b.w || (!libAnswer(b.w) /* 「大六壬」是词，不当《大六壬指南》 */ && x.title.includes(b.w)))?.title, vague = /^(?:问的这一点|没有一条)/; // 书名：有一句专门讲这本书的
  const whole0 = read(raw, all, now), whole = book && (!whole0.ask?.say.includes(b!.w.slice(0, 2)) || vague.test(whole0.ask.say)) ? read(`${book.replace(/[《》]/g, '')}是什么书`, all, now) : whole0, same = !!one?.lib && !!whole.ask && !vague.test(whole.ask.say) && whole.ask.say.slice(0, 24).includes(one.lib.say.slice(1, 9));
  // 总目录照问的那一面答了。只问一个词是什么的，和单搜它答同一句；「冬至有什么讲究」先用单搜冬至的那一句说它是什么，再答讲究；名字没认全的（「七赤」不是「七」），照单搜的答
  if (whole.ask?.sure === 9) return whole;
  if (whole.ask?.sure && !book) {
    const say = whole.ask.say, left = b ? raw.replace(b.w, '') : '', what = !!b?.what && /是|啥|讲|叫|咋|怎么回/.test(left) && !/[要送做能找带备穿办]/.test(left);
    const n = what ? null : /^([^的么]{2,8}?)(?:有什么讲究|有什么用|怎么看|要注意什么)$/.exec(raw)?.[1], x = what ? one : n ? read(n, all, now) : null, d = x && !x.hold && x.lib?.say;
    if (!d || vague.test(d) || say.includes(d.slice(1, 9)) || (what && say.startsWith('黄历上的「'))) return whole;
    if (what || (whole.ask.sure > 1 && n!.length < 5)) return x!;
    const ask = { ...whole.ask, say: `${/^.{9,}?。/.exec(d)?.[0] ?? d}${say}` };
    return { ...whole, ask, lib: ask };
  }
  if (hit && b!.what && one!.lib && !same && !book) return one!;
  if (std && b!.what && !same) return std;
  if ((hit || std) && !whole.ask && (whole.hold || !whole.lib)) return hit ? one : std!;
  // 只打了「头七」「三金」，加上「是什么」就有答案的：照那样答
  const s = /^[\u4e00-\u9fff]{2,4}$/.test(raw) && !whole.ask && !whole.lib && !whole.hold && !whole.named.length && !sosIn(raw) ? folkAsk(`${toJian(raw)}是什么`, now, false, true) : null;
  return s ? { ...whole, lib: { say: s.say, go: s.go } } : whole;
}
/** 带逗号、没有一个今天口语字的，是抄来的原句：照整句去书里找，不挑里头一个词换掉（盲审 s15：「雨水中，地气上腾」被换成「雨水」）。 */
export const isQuote = (raw: string) => /^[^，。；]{3,12}[，。；][^，。；]{3,12}/.test(raw) && !ASKS.test(raw) && !/[的了吗呢吧嘛啊我你他她它们这那哪啥什么怎样要想能会不没有在给把和跟年月日天号]/.test(toJian(raw));
/** 抄来的文言句子（有「之、亦、矣」这类字，不带生死苦楚的话）：直接去书里找，不先问是不是要帮忙（盲审 v15m：「人生之适，亦如是矣」是《枕中记》的原句）。 */
const isWenyan = (raw: string) => isQuote(raw) && /[之亦矣焉哉乎]/.test(raw) && !/[死亡绝灭亡命苦痛悲哀恨累休尽自]/.test(toJian(raw));
/**
 * 「我想搬家但是婆婆不同意怎么办」：说的就是一件要挑日子的事，顶多家里人不答应。照那件事去找，不先问是不是要帮忙。
 * 整句只由这几样拼成才算；「不让我搬」、多说一句别的，照旧先问。
 */
const WHO = '(?:家里?人?|家人|父母|爸妈|爸爸?|妈妈?|公公|婆婆|公婆|岳父|岳母|丈人|丈母娘|老公|老婆|对象|孩子|儿子|女儿|长辈|老人|亲戚|邻居|房东|男方|女方|对方)(?:们|家|那边)?', NOD = '(?:都|一直|就是|还是|也)?(?:不同意|不答应|没同意|没答应|不肯|不愿意|不乐意|不赞成|不支持|反对|有意见)';
const HOW_NOW = '(?:了|的话)?(?:怎么办|咋办|该怎么办|怎么劝|怎么说|怎么商量)?(?:好|才好)?[呢啊呀]?$';
const HOME_ASK = [new RegExp(`^(?:我|我们|咱们?)?(?:想要?|要|打算|准备)([\u4e00-\u9fff]{2,4}?)(?:(?:但是?|可是?|不过|就是)?(?:我|我们)?${WHO}${NOD})?${HOW_NOW}`), new RegExp(`^(?:我|我们)?${WHO}${NOD}(?:我|我们)?([\u4e00-\u9fff]{2,4}?)${HOW_NOW}`)];
export const homeAsk = (raw: string): string => { const t = toJian(raw).replace(/[\s，。！？,!?]+/g, ''); return HOME_ASK.map((re) => re.exec(t)?.[1] ?? '').find((w) => isEvent(w) && !/葬|殡|殓|坟|墓|寿|化|离/.test(w)) ?? ''; };
function read(typed: string, all: DianjiBook[], now: Date) {
  // 归忌、血忌、百忌是神煞名，不从里头切出「忌日」去说上坟做七（盲审七 y15m-1）
  const raw = typed.replace(/^\s*([归歸血百]忌)日\s*$/, '$1');
  const half: Half = [], src = { books: all, tools: TOOLS }, twin = raw && !sosIn(raw) && !unsureAway(raw) && !maybeMeet(raw) ? twinOf(raw) : undefined;
  // 「今年小年是二十三还是二十四，我们南方的」：后头交代自己是哪儿人的，去掉再认一遍
  const home = raw.replace(/[，,\s]*我们(?:南方|北方|这边|这里|那边|老家)(?:人|的|这边)*$/, '');
  // 「同事家老人走了，白包钱数怎么给」：随礼的事只看问的那半截
  const gift = /[，,\s]([^，,\s]*(?:白包|帛金|奠仪|随礼|份子钱)[^，,]*)$/.exec(raw)?.[1];
  const ask = raw && !sosIn(raw) && !isQuote(raw) ? (gift ? bookAsk(gift, now, src) : null) ?? bookAsk(raw, now, src, half) ?? loose(raw, now) ?? (twin ? bookAsk(twin, now, src) : null) ?? (home !== raw ? bookAsk(home, now, src) : null) ?? longIn(raw, now, src) ?? (raw.length > 4 && !unsureAway(raw) && !maybeMeet(raw) /* 「化疗太遭罪了想放弃」只认得「化疗」：先给求助的号码，不拣一个词答 */ && (ASKS.test(raw) || raw.length > 7) && !all.some((b) => b.title.includes(raw)) ? termIn(raw, now, half) : null) : null;
  // 「本命年要注意什么」「安床忌什么」：认得的词拿出来答、拿去搜；求助的给卡，口气像的不发服务器、带号码（下面都看原话 raw）
  const home0 = !ask && !sosIn(raw) && !unsureAway(raw) && !maybeMeet(raw) ? homeAsk(raw) : '';
  const word = (ask?.w === '几月' && /[大小]?利月/.exec(toJian(raw))?.[0]) /* 问大利月是几月的，照「大利月」找（y15m-2） */ || ask?.w || home0 || (raw && !isQuote(raw) && !sosIn(raw) && !unsureAway(raw) && !maybeMeet(raw) && !libAnswer(toJian(raw.replace(/[《》\s]/g, ''))) && askedWord(toJian(raw), (w) => !!libAnswer(w) || alsoOf(w).length > 0 || !!SEARCH_HINTS[w] || COMMON_TERMS.includes(w) || EVENT_LIST.some((e) => e.label.includes(w)))) || raw;
  // 整句里只认得一个词的（「端午能不能洗冷水澡」认得端午）：那个词的话答不到这一问，就不拿它当答案
  const q = !ask && !home0 && word !== raw && isAsk(raw) && gap(toJian(raw), `${word}${libAnswer(toJian(word), now)?.say ?? ''}`) ? raw : word;
  const core = q.replace(/[《》\s]/g, ''), byName = all.filter((b) => (core.length > 2 && b.title.includes(core)) || b.title === `《${core}》`);
  const alias = byName.length ? '' : bookIdOf(core), named = ask ? [] : alias ? all.filter((b) => b.id === alias) : byName; // 俗称、简称（董公选日）也找得到
  /** 常见的词先一句白话、给个去处，下面才是原文（常问的话六丙，低·典籍）。 */
  const lib = q ? ask ?? libAnswer(toJian(core), now) : null;
  // 认得的词直接答、直接搜；认不得的平常话照样去找。口气像求助的整句，没说「我在查书」以前不发到服务器，本机答得出的照答（D-0047 第 267 条起）
  const plain = plainAsk(raw) || household(raw); // 没认出来、也没有一点求助样子的：照样去书里找，找不到就老实说没找到（盲测九乙）
  const known = !!ask || word !== raw || /梦/.test(q) || !!lib || named.length > 0 || !!gzOf(q) || COMMON_TERMS.includes(q.trim()) || sure(q) || term(q) || plain;
  return { ask, half, q, core, named, lib, known, plain, home: home0 !== '', hold: q !== '' && !ask && !household(raw) && !(isWenyan(raw) && !helpKind(raw)) && ((!known && uneasy(raw)) || (raw.length > 3 && (unsureAway(raw) || maybeMeet(raw)))) };
}
/** 没答到点上、拿别的顶的那几种话头：不算答话 */
const VAGUE = /^(?:问的这一点没有现成的答案|没有一条正好说到这一点|先答「|「.*」，收进来的古书没写)/;
/** 原来那条路给的答话，交给 muluFind 的 judge 核；只问一个词是什么、又正好讲那个词的，不用再核 */
export function baseAns(raw: string, all: DianjiBook[], now: Date, r = readAsk(raw, all, now)): { say: string; go: { href: string; label: string }[]; w: string; sure?: number } | null {
  if (r.hold && !r.ask) return null;
  const n = r.ask ? [] : searchNotes(r.q), c = !r.ask && !n.length && !r.lib ? commonAsk(r.q, now, true) : null;
  const x = r.ask ?? (n.length ? { say: n.join(''), go: [], w: r.q } : r.lib ? { ...r.lib, w: r.q } : c ? { say: c.say, go: c.go ? [c.go] : [], w: r.q } : null);
  if (!x || VAGUE.test(x.say)) return null;
  const b = bareWord(raw); return b?.what && x.say.slice(0, 24).includes(b.w) && !/收进来的古书没写/.test(x.say) ? { ...x, sure: 9 } : x;
}
/** 问哪天办、那天合不合适的：指去挑日子就是答案 */
const PICK_DAY = /哪[一几]?[天日]|几[月号](?!份?过)|(?:什么|啥)时候.{0,8}(?:好|合适|适合|吉利)|(?:选|挑|换|看)(?:个|什么|哪个)?.{0,2}日子|什么日子|(?:[今明后]天|[这下]?周[一二三四五六日末]|下个?月|[\d一二三四五六七八九十腊正]+月份?).{0,10}(?:适合|适不适|合适|宜|能不能|能.{1,6}吗|吉|忌)/;
const fitsPick = (q: string, pick: { id: string; label: string }) => things(toJian(q)).some((w) => alike(w, pick.label + EVENT_PLAIN[pick.id as EventId]));
export function SearchPage({ ctx, p }: { ctx: Ctx; p: URLSearchParams }) {
  const raw = qOf(p);
  const all0 = useMemo(() => (ctx.index?.fields ?? []).flatMap((f) => f.books), [ctx.index]);
  const first = useMemo(() => readAsk(raw, all0), [raw, all0]), { half, q, core, named, plain, home, hold: unsure } = first;
  const o = Math.max(0, Number(p.get('o')) || 0);
  const fb = p.get('b') ?? '';
  const ff = p.get('f') ?? '';
  // 不是会员也搜（N31-1）：只给免费篇目里的，会员的篇目说有几处；会员状态没取到的照旧等
  const access = dianjiAccess('search', ctx.ent);
  const open = access === 'open' || access === 'locked';
  const key = `${q}|${o}|${fb}|${ff}`;
  // 求助的、认不出又很重的整句：没说「我在查书」以前不发到服务器（mang3）
  const [book, setBook] = useState(''); // 答过「我在查书」的那句
  const sos = q && book !== raw ? sosIn(raw) : null;
  const asked = book === raw && q !== ''; // asked：答过「接着找」的，只列书，不叫人挑日子，电话留着
  const hold = !!sos || (!asked && unsure);
  // 整句问的：有把握才直接答，没把握给最像的三条（muluFind.ts，点了搜索才取；取不到的照原来那样答）
  const wholeAsk = !home && isAsk(raw) && (ASKS.test(raw) || raw.length > 7) && !sos && !asked && !named.length && !gzOf(q) && !/梦/.test(raw) && !p.get('b') && !p.get('f');
  const [find, setFind] = useState<typeof import('../../domain/muluFind') | 'none' | null>(null);
  useEffect(() => { if (wholeAsk && !find) import('../../domain/muluFind').then(setFind, () => setFind('none')); }, [wholeAsk, find]);
  const judged = useMemo(() => {
    if (!wholeAsk || !find || find === 'none') return null;
    const now = new Date(), memo = new Map<string, ReturnType<typeof baseAns>>(), ans = (s: string) => (memo.has(s) ? memo.get(s)! : (memo.set(s, baseAns(s, all0, now)), memo.get(s)!));
    const base = baseAns(raw, all0, now, first); return { ...find.judge(raw, base, ans, now, goOf), base };
  }, [wholeAsk, find, raw, all0, first]);
  const waiting = wholeAsk && !find;
  const [yes, setYes] = useState(''); // 点了三条里认出来的那个词的那句
  const ask = (judged || waiting) && (!hold || yes === raw) ? judged?.ans ?? (judged && yes === raw ? judged.base : null) : first.ask, lib = (judged || waiting) && !hold ? ask : first.lib;
  const [no, setNo] = useState(''); // 点过「都不是」的那句
  const days = !!judged && !ask && !hold && PICK_DAY.test(raw) ? pickOf(q) : null, nope = !!judged && (no === raw || (!ask && !hold && !judged.near.length && !(days && fitsPick(q, days)))), maybe = judged && !isQuote(raw) && !nope && yes !== raw && !(days && fitsPick(q, days)) && (!judged.ans || hold) && (!hold || (judged.p ?? 0) > 0.5) ? judged.near : [];
  const { data, error, dataKey, retry } = useRemote<DianjiSearch>(open && q && !hold ? key : null, () => searchDianji(q, { o, b: fb, f: ff }));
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
  useEffect(() => { if (no === raw) document.getElementById('dj-no')?.focus({ preventScroll: true }); }, [no, raw]);
  const terms = q.split(/\s+/).filter(Boolean);
  const dreamy = /梦/.test(q) || ff === 'minsu'; // 选日子里搜梦的，带着「民俗」过来，词里不一定有「梦」字
  const dreamBits = dreamy && q.replace(/^.*梦[见到]?了?/, '').length <= 6 ? ready?.suggest ?? [] : []; // 整句话的不拆（「他和别人在一起」拆出「一起」）
  const marks = [...new Set([...(ready?.forms ?? []), ...terms, ...terms.map(toJian)])];
  /** 小节名、表名是找路用的，跟着界面用简体；书里的句子照原字 */
  const inJian = (s: string) => (currentLang() === 'jian' ? toJian(s) : s);
  // 同一篇里连着几处文字完全一样（如协纪卷十一几页都有「开市」小标题）：只列第一处，注明还有几处（第二轮试用 u4）
  // 同一张表连着命中几行（日表整行都是神煞名）：收成一行摘要「这张表里有 N 行」，点进去看第一行（第三轮 y1、n1、u4）
  const groups = new Map<string, (DianjiSearch['hits'][number] & { more: number; rows: number })[]>();
  for (const x of ready?.hits ?? []) {
    const h = { ...x, text: x.text.replace(/^(〔简释〕)简释：/, '$1').replace(/^(按[/／]注：)按：/, '$1') }; // 标签写重了的只留一个（盲审五 w36m）
    const g = groups.get(h.path) ?? [];
    const last = g[g.length - 1];
    if (last && last.text === h.text) last.more++;
    else if (last && h.table && last.table && last.heading === h.heading) last.rows++;
    else g.push({ ...h, more: 0, rows: 1 });
    groups.set(h.path, g);
  }
  // 每篇里先列正文句子，表格摘要排在后面
  for (const g of groups.values()) g.sort((a, b) => Number(!!a.table) - Number(!!b.table));
  // 同一本书的几篇并成一张卡（2026-12-25 视觉总监 31）：次序照头一处，篇名写在各篇头一条上面
  const books = new Map<string, NonNullable<ReturnType<typeof groups.get>>>();
  for (const g of groups.values()) books.set(g[0].book, [...(books.get(g[0].book) ?? []), ...g]);
  const hints = hold || maybe.length ? [] : searchHints(q);
  // 外行问的（闰月、冲属相、寡年），和选日子答同一句；书名说它是部什么书
  const own = ask || judged || waiting ? [] : searchNotes(q), told: { say: string; go: { href: string; label: string }[] }[] = sos || asked ? [] /* 求助的话：不叫人挑日子、不指去解梦 */ : hold ? (lib ? [lib] : [])
    : own.length ? own.map((say) => ({ say, go: [] })) : lib ? [gzOf(q) ? { ...lib, go: lib.go.filter((g) => g.href !== '#/today') } /* 干支：下面给的是那一天，不指去今天 */ : lib] : judged || waiting ? [] : ((c) => (c && !(isAsk(q) && gap(toJian(q), c.say, c.re)) ? [{ say: c.say, go: c.go ? [c.go] : [] }] : []))(commonAsk(q, new Date(), true));
  if (!told.length && !hold && !asked && named.length === 1) told.push({ say: `${named[0].title}：${cutAfter(named[0].about, '。')[0]}`, go: [] });
  told.splice(0, told.length, ...told.map((t) => ({ ...t, go: t.go.filter((g) => g.href !== `#/dianji/search?q=${encodeURIComponent(q)}`) }))); // 人就在这一页，不再叫他「到典籍里查」（盲审七 y15m-11）
  const abroad = hold ? null : away(q, new Date()); // 在国外过年、一个人过年的，指到那张单子（N34）
  const vague = waiting || (judged && !(days && fitsPick(q, days))); // 整句问的、不是问哪天好的，不拿一件事叫人去挑日子
  const pick0 = ff === 'minsu' || abroad || hold || asked || ask || vague ? null : pickOf(q); // 梦见考试的，不叫人挑考试的日子
  /** 搜的是书里的一整句（「蚕丝白如雪」），一字不差找得到就不叫人挑日子；还在找的先不说，免得说了又收回 */
  const line = q.length > 4 && !/哪|几|日子|什么时候/.test(q) && (ready ? ready.hits.some((h) => toJian(h.text).includes(toJian(q))) : !error), pick = line ? null : pick0;
  const birth = aboutBirth(toJian(q)), gone = isLoss(toJian(raw));
  const fits = pick && fitsPick(q, pick); // 问的那样东西和那件事对得上，才指去挑日子
  /** 整句问的、真没有的那一屏：老实说一句，给最多三条相近的问句。问哪天好的不算，挑日子就是答案 */
  const lost = ready?.total === 0 && isAsk(q) && !hold && !asked && !told.length && !maybe.length && !nope && !waiting && !named.length && !abroad && !gzOf(q) && !dreamy && !(fits && /哪[一几]?[天日]|日子|几号|什么时候/.test(q));
  const deadEnd = asked && ready?.total === 0; // 说过「接着找」还是没有的，也给几条能点的（第十一次盲测）；求助的只指回书目
  const near = useMemo(() => (lost || (deadEnd && !sosIn(raw)) ? nearAsks(q, half, new Date(), { books: all0, tools: TOOLS }) : []), [lost, deadEnd, raw, q, half, all0]);
  const jie = hold || asked ? undefined : jieKey(ask ? raw : q); // 上面有「古书里的寒衣节」那一条的，下面不说「没找到」
  const none = lost && ((near.length > 0 && !jie) || ASKS.test(q)); // 不像在问、又没有相近的（长一点的老词）：照旧给改搜
  const bare = none && Object.keys(SEARCH_HINTS).find((w) => w.length === 2 && w !== q && toJian(q).includes(w));
  const also = [...new Set([...(first.ask?.also ? [first.ask.also] : []), ...alsoOf(q)])].filter((w) => !hints.some((h) => h.alts.includes(w)));
  /** 平常话在老书里的写法（剪头发 → 剃头）；搜的就是老词的，说它是什么事 */
  const oldName = alsoOf(core)[0] ?? (/^(?:开业|搬家|搬屋|结婚|订婚|出门|下葬|出殡|入殓|考试)$/.test(core) ? SEARCH_HINTS[core][0] : '');
  /** 火化、海葬、树葬不是下葬入土：照选日子那边的话说，不套「安葬」的解释（盲审六 x51m） */
  const sang = pick && /^(?:anzang|chubin)$/.test(pick.id) && /火化|火葬|海葬|树葬|花葬|进塔|晋塔/.test(core) ? pick.note : undefined;
  const gzq = gzOf(q);
  const gzDay = gzq ? nextGzDay(gzq) : '';
  const gzGo = `#/today?d=${gzDay}&gz=${encodeURIComponent(`下一个${gzq}日`)}`;
  const go = (x: { f?: string; b?: string }) => (location.hash = searchHref({ q, f: ff, b: fb, ...x }));
  const all = ready?.books.reduce((n, b) => n + b.n, 0) ?? 0;
  const fieldN = (id: string) => ready?.books.filter((b) => b.field === id).reduce((n, b) => n + b.n, 0) ?? 0;
  const pages = ready ? Math.ceil(ready.total / SEARCH_PAGE) : 0;
  const pager = ready && (o > 0 || o + ready.hits.length < ready.total) && (
    <nav className="dj-pager" aria-label={`翻页，第 ${Math.floor(o / SEARCH_PAGE) + 1} 页，共 ${pages} 页`}>
      {o > 0 ? <a href={searchHref({ q, f: ff, b: fb, o: Math.max(0, o - SEARCH_PAGE) })}>‹ 上一页</a> : <span />}
      {/* 第十轮 p26-9：「下一页 第 2 页」看着像已经在第 2 页；页码放在两颗按钮中间，一行（2026-12-25 视觉总监 31） */}
      <p className="dj-page-no">第 {Math.floor(o / SEARCH_PAGE) + 1} 页，共 {pages} 页</p>
      {o + ready.hits.length < ready.total ? (
        <a className="is-next" href={searchHref({ q, f: ff, b: fb, o: o + SEARCH_PAGE })}>下一页 ›</a>
      ) : <span />}
    </nav>
  );
  return (
    <div className="dj-page dj-search-page">
      <Crumbs />
      <header className="dj-head">
        <H1 name="检索典籍">检索</H1>
        <SearchBox initial={raw} />
        {!ready?.total && <p className="dj-note">{tidy('繁体、简体都能搜到。')}</p>}
      </header>
      {sos ? <CrisisHelp kind={sos} said={raw} go="我在查书，接着找" goNote={SENDS} onGo={() => setBook(raw)} /> : hold && <>{!lib && !named.length && <p className="pro-intro">{tidyUser(`还没去书里找「${raw}」。`)}</p>}<HelpLine loud /><Other onClick={() => setBook(raw)}>我在查书，接着找</Other><p style={{ margin: 0 }}><small>{tidy(SENDS)}</small></p></>}
      {/* 搜的是书名、书里的名目、认得的平常词的不摆这一行；有字没认出来的、先问过的，带着号码 */}
      {q && !hold && (asked || /信得过的人/.test(ask?.say ?? '') /* 答的是安慰话的，号码照摆 */ || OLD_WORD.test(raw.trim()) || !(ask || plain || lib || named.length > 0 || gzOf(q) || COMMON_TERMS.includes(q.trim()) || whole(q) || term(q))) && <HelpLine loud />}
      {!hold && !asked && <JieFound q={ask ? raw : q} />}
      {!sos && ((hints.length > 0 && !none && !(ready?.total === 0 && ready.suggest?.length)) || told.length > 0 || (!hold && (MISS.test(q) || (CALENDAR_ONLY ? q !== '占梦' /* 没有话说，不留一条空框（x14f） */ && /梦/.test(q) : /^(做?梦|昨晚梦)/.test(q)))) || named.length > 0 || (pick && !none) || abroad || gzq) && (
        <p className="dj-hint">
          {told.map((n) => <span key={n.say}>{tidyBook(n.say)}{n.go.length > 0 && <span className="dj-goes">{n.go.map((g) => <a key={g.href} href={g.href}>{g.label}<span className="go" aria-hidden="true"> ›</span></a>)}</span>}</span>)}
          {/* 第十轮 p26-N2：搜的是书名，先给这本书（书里不一定写着自己的名字） */}
          {named.length > 0 && <span>打开这本书：{named.map((b) => <a key={b.id} href={`#/dianji/book?b=${b.id}`}>{b.title}</a>)}</span>}
          {!CALENDAR_ONLY && /^(做?梦|昨晚梦|梦见|梦到)/.test(q) && !MISS.test(q) && <span>{tidy('老书写得重，是古人的说法，不用当真；梦见它不是真要出事。')}<span className="dj-goes"><a href={`#/tuisuan/jiemeng?${heldQ(q)}`}>到「推算 › 解梦」里查这个梦<span className="go" aria-hidden="true"> ›</span></a></span></span>}
          {CALENDAR_ONLY && /梦/.test(q) && !MISS.test(q) && q !== '占梦' /* 点过来的就是这一页 */ && <span>{tidy(`这里没有逐条解梦的书。${ready?.total ? `下面是别的书里提到梦的${ready.total === 1 ? '一处' : '几句'}。` : ''}`)}<a href={searchHref({ q: '占梦' })}>古人怎么占梦<span className="go" aria-hidden="true"> ›</span></a></span>}
          {MISS.test(q) && <span>{tidy('白天惦着谁，夜里就梦见谁，书里叫「想梦」：忽吉忽凶，好坏都不用当真。')}{!CALENDAR_ONLY && <a href={searchHref({ q: '想梦' })}>看书里怎么说</a>}</span>}
          {abroad && <span>{tidy(abroad.say)}<a href={abroad.go[0].href}>{abroad.go[0].label}<span className="go" aria-hidden="true"> ›</span></a></span>}
          {pick && !none && <span>{told.length === 0 && tidyBook(sang ? `${sang}。` : oldName ? `老书里把「${core}」写作「${oldName}」。` : EVENT_PLAIN[pick.id as EventId] ? `「${/\s/.test(raw.trim()) ? pick.label : core}」说的是${cutAfter(EVENT_PLAIN[pick.id as EventId], '。')[0].replace(/。$/, '')}。` : '')}{pick.id === 'banjia' && !/般移/.test(core) && tidyBook('书里的「般移」「移徙」也是搬家。')}{tidy(pick.id === 'qiuyi' ? `${told.some((n) => n.say.includes('不用等日子')) ? '' : '急的、约好的，照医院的时间去，不用等日子。'}还没约的，到「选日子」看。` /* 搜「手术」和搜「求医」一个说法（x10f） */ : sang ? '' : ['要给', pick.label, '挑日子，到「选日子」看。'])}<br /><a href={`#/pick?e=${pick.id}`}>看哪几天合适<span className="go" aria-hidden="true"> ›</span></a></span>}
          {gzq && <span>{!lib /* 上面那句已经写了是哪天 */ && tidy(['下一个', gzq, '日是', gzDay.slice(0, 4) === localDate().slice(0, 4) ? md(gzDay) : `${Number(gzDay.slice(0, 4))}年${md(gzDay)}`, '：'])}<a href={gzGo}>{lib ? `看下一个${gzq}日的黄历` : '看那天的黄历'}<span className="go" aria-hidden="true"> ›</span></a></span>}
          {!none && !(ready?.total === 0 && ready.suggest?.length) && hints.map((h) => {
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
      {q && !sos && !hold && /病|求医|针灸|服药/.test(toJian(q)) && !told.some((n) => n.say.includes('医生')) && <p className="pro-intro">{tidy(/病/.test(q) ? '真生病了去医院，身体上的事听医生的。下面是古人的说法，别照着等日子。' : '身体上的事听医生的，书里只是古人的说法。')}</p>}
      {maybe.length > 0 && (
        <section className="dj-none">
          <h2>你想问的是不是</h2>
          <div className="go-rows">{maybe.map((a) => a === judged?.word ? <button key={a} type="button" onClick={() => setYes(raw)}>{tidyUser(`说的是「${a}」`)}<span className="go" aria-hidden="true"> ›</span></button> : <a key={a} href={searchHref({ q: a })}>{tidyUserWords(a)}<span className="go" aria-hidden="true"> ›</span></a>)}</div>
          <p>{tidy('没找到就换种说法试试。')}</p>
          <Other onClick={() => setNo(raw)}>都不是</Other>
        </section>
      )}
      {nope && (no === raw || !open || error || ready?.total === 0) /* 有结果时不先说没有（盲审五 w15m） */ && (
        <section className="dj-none">
          <p tabIndex={-1} id="dj-no">{tidy('这里还没有这一条，换种说法试试。')}</p>
          <div className="go-rows"><a href={`#/fankui?t=4&${heldQ(raw, true)}`}>想知道这个，告诉我们<span className="go" aria-hidden="true"> ›</span></a></div>
        </section>
      )}
      <Gate feature="search" ctx={ctx} title="全文检索" trial={access === 'locked'} lock={LOCK_TEXT}>
        {error ? (
          <Failed error={error} retry={retry} />
        ) : !q || hold ? null : !ready ? (
          <p className="alm-state">{tidy("正在检索，第一次要几秒，之后就快了。")}</p>
        ) : (
          <>
            <p className={(none || told.length > 0 || maybe.length > 0 || nope || (pick && q.length > 4)) && !ready.total ? 'sr' : 'pro-intro'} id="dj-total" tabIndex={-1}>
              {/* 上面答过的，底下不再说「没有这个写法」：只留给读屏和焦点（第十轮盲测 D23 D26 D48 D58） */}
              {/* 整句走 tidyUser（只管折行和标点，不改用户搜的字）：打头的「「」顶到左边线，书名号折到行首也顶格 */}
              {tidyUser(`「${q}」${fb || ff ? `在${ready.books.find((b) => b.id === fb)?.title ?? (!CALENDAR_ONLY && ff === 'minsu' && (/梦/.test(q) || !ready.total) ? '梦书' : fieldOf(ff)?.label) ?? ''}${access === 'locked' ? '免费的篇目' : ''}里` : access === 'locked' && !gone ? '在免费的篇目里' : ''}${ready.total ? `共 ${ready.total} 处` : jie ? `没有照这几个字写的，讲${jie}的原话在上面那一条里` : told.length || oldName ? `${fb || ff || access === 'locked' ? '' : '在老书里'}没有这个写法` : '没找到' /* 走查 2026-12-20：不再「共 0 处」又「没找到」 */}${ready.total > ready.hits.length ? `，显示 ${o + 1}–${o + ready.hits.length}` : ''}。${terms.length > 1 ? `按${terms.length > 5 ? '前五个' : '这几个'}词查找，须同在原文一行${ready.total === 0 && !ready.suggest?.length ? '，可以分别搜每个词' : ''}。` : ''}`)}
              {pages > 1 && <span className="dj-note alm-nw">第 {Math.floor(o / SEARCH_PAGE) + 1} 页，共 {pages} 页</span>}
            </p>
            {/* 第五轮 J-06（w3）：搜「蛇」前几页全是协纪的螣蛇；梦书里也有时指过去 */}
            {/* 第三十批：上面「相关词」已经给过的不再说一遍；搜的是用事、干支的，不拿「只看梦书」「用解梦查」打头 */}
            {also.length > 0 && <div className="dj-dream-links">{also.map((w) => <a key={w} href={searchHref({ q: w })}>也可搜「{w}」</a>)}</div>}
            {!CALENDAR_ONLY && !fb && !ff && !pick && !gzq && !lib && !COMMON_TERMS.includes(q.trim()) && ready.books.some((b) => b.field === 'minsu') && ready.books.some((b) => b.field !== 'minsu') && (
              <div className="dj-dream-links">
                <a href={searchHref({ q, f: 'minsu' })}>只看梦书（{fieldN('minsu')} 处）</a>
                {(MISS.test(q) || !/^(做?梦|昨晚梦)/.test(q)) /* 别的梦上面已经指过去了 */ && <a href={`#/tuisuan/jiemeng?${heldQ(q)}`}>用解梦查「{q}」</a>}
              </div>
            )}
            {none && (
              <section className="dj-none">
                <p>{tidyUser((/^(?:书上|古书里)没有/.test(pick?.note ?? '') ? `${pick!.note}。` : missSay(q, half)) + (jie ? `讲${jie}的原话在上面那一条里。` : ''))}</p>
                <h2>{near.length > 0 ? '相近的，点了就有答案' : '大家常看的，点了就有答案'}</h2>
                <div className="go-rows">
                  {bare && <a href={searchHref({ q: bare })}>只搜「{bare}」两个字<span className="go" aria-hidden="true"> ›</span></a>}{/* 整句没有，拆出这个词却有一百多处：给一条路（盲审五 w36m） */}
                  {(near.length > 0 ? near : OFTEN).map((a) => <a key={a} href={searchHref({ q: a })}>{a}<span className="go" aria-hidden="true"> ›</span></a>)}
                  {pick && (fits || /按「/.test(pick.note ?? '')) && <a href={`#/pick?e=${pick.id}`}>看哪几天适合{pick.label}<span className="go" aria-hidden="true"> ›</span></a>}
                  <a href={`#/fankui?t=4&${heldQ(raw, true)}`}>想知道这个，告诉我们<span className="go" aria-hidden="true"> ›</span></a>
                </div>
              </section>
            )}
            {deadEnd && (
              <section className="dj-none">
                {near.length > 0 && <h2>相近的，点了就有答案</h2>}
                <div className="go-rows">
                  {near.map((a) => <a key={a} href={searchHref({ q: a })}>{a}<span className="go" aria-hidden="true"> ›</span></a>)}
                  <a href="#/dianji">回典籍，看有哪些书<span className="go" aria-hidden="true"> ›</span></a>
                </div>
              </section>
            )}
            {ready.total === 0 && !none && !told.length && !maybe.length && !nope && !(pick && q.length > 4) && !oldName && (dreamy ? !CALENDAR_ONLY : !asked || !!ready.suggest?.length) && (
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
                    {!asked && (!ready.suggest?.length || terms.length === 1) && (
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
                    <option value="">全部门类{!fb && `（${all}）`}</option>
                    {FIELDS.filter((f) => fieldN(f.id)).map((f) => <option key={f.id} value={f.id}>{f.label}{!(fb && f.id === ff) /* 选了书的，处数写在上面那句里 */ && `（${fieldN(f.id)}）`}</option>)}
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
            {birth && ready.total > 0 && <p className="pro-intro">{tidy(BIRTH_SAY)}</p>}
            {[...books].map(([name, hits]) => {
              const b = bookOf(ctx.index, hits[0].path);
              return (
                <section key={name} className="pro-card dj-hits">
                  <h3 aria-level={2}>{squeeze(name) /* 打头的书名号顶到左边线 */}</h3>
                  {b?.field === 'xiangshu' && <p className="dj-note">{tidy('古人的观念，不必当作对某个人的定论。')}</p>}{/* 从这里直接落到书中间，看不到开头那句（盲审 v14f） */}
                  <ul>
                    {hits.map((h, k) => (
                      <li key={h.path + h.line}>
                        {h.path !== hits[k - 1]?.path && <p className="dj-hit-doc">{tidy(h.title)}</p>}
                        <a href={docHref(b?.id ?? '', h.path, `&l=${h.line}&h=${encodeURIComponent(marks.join(' '))}`)} onClick={e => savePos(e.currentTarget)}>
                          {/* 同一小节连着几处只写一次小节名；命中的就是小节名本身也不重复写 */}
                          {h.heading && !(h.heading === hits[k - 1]?.heading && h.path === hits[k - 1]?.path) && h.heading !== h.text && <small>{highlight(tidyBook(headShow(inJian(h.heading))), marks)}</small>}
                          {h.rows > 1 ? (
                            <span className="dj-hit-table">{tidyUser(`表格里有 ${h.rows} 行提到「${q}」，看整张表`)}</span>
                          ) : birthHeavy(h.text) ? (
                            <span>{tidy('旧时用语较重，点开看')}</span>
                          ) : (
                            <span>{highlight(tidyBook(h.text === h.heading ? inJian(h.text) : h.text), marks)}</span>
                          )}
                          {nowSay(h.text) && !(birth && nowSay(h.text) === BODY_SAY) /* 上头说过了 */ && !hits.slice(0, k).some((x) => nowSay(x.text) === nowSay(h.text)) && <small>{tidy(nowSay(h.text))}</small>}{/* 吓人话在结果里也配一句今天的说法，同一本只说一次（盲审五 w10f） */}
                          {h.more > 0 && <small>{tidy(["同样的字句接着还有 ", h.more, " 处"])}</small>}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            {pager}
            {!!ready.locked && !gone && !(CALENDAR_ONLY && dreamy) /* 刚说没有解梦的书，不接着叫人开会员去看（盲审 s14f） */ && <LockLine say={`另外 ${ready.locked} 处在会员的篇目里。${FREE_DOCS}，开通会员可读全部。`} />}
          </>
        )}
      </Gate>
      {q && !hold && !asked && (home || (plain && ready?.total === 0 && !told.length)) && <HelpLine bare />}
    </div>
  );
}

export const JiePage = ({ k, member, from }: { k: string; member: boolean; from: string }) => <JieView k={k} member={member} back={<BackOr prev={from} />} />;
/** 三页一个门：外面按需加载只认一个组件。 */
export default function DianjiBook({ sub, ctx, q }: { sub: string; ctx: Ctx; q: URLSearchParams }) {
  if (sub === 'book') return <BookPage ctx={ctx} q={q} />;
  if (sub === 'search') return <SearchPage ctx={ctx} p={q} />;
  return <JiePage key={q.get('k')} k={q.get('k') ?? ''} member={looksMember(ctx.ent)} from={ctx.from} />;
}
