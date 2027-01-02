/**
 * 推算里的一项（#/tuisuan/<工具>）：页名、「怎么用」、会员的门、表单、出处。
 * 不经过 DianjiView（那里带着读书、检索、解说节气的一大串），直接打开一项少下几百 KB（2026-12-25 慢网）。
 */
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { CULTURE_LINE, REDO_TOOLS, TRIAL_TOOLS, dianjiAccess, toolTried, type DianjiFeature, type DianjiIndex } from '../../domain/dianji';
import { looksMember, wasMember, type EntitlementState } from '../../services/entitlement';
import { LockLine, lazyRetry, useNetOnce } from '../shell';
import { tidy } from '../tidy';
import { bookLinks } from './answer';
import '../../dianji.css';
import './tuisuan.css';
import './dianjiPages.css'; // 设计复审 g4：典籍首页、书页的版式改动（不动 src/dianji.css，别的会话在改）
import { INTROS } from './toolIntro';
import { TOOLS } from './toolList';
import ToolRun from './ToolRun';
import { UsedBooks } from './toolKit';

export interface Ctx { ent: EntitlementState; retry: () => void; index: DianjiIndex | null; indexError?: unknown; retryIndex?: () => void; /** 上一页的地址（不带 #） */ from: string }

/** 推算工具的锁说工具本身能做什么（AI 用户 u1：合婚的锁写的是看书）。 */
const TOOL_LOCK = `开通会员后，这里 ${TOOLS.length} 项推算都可以一直用（合婚、起名、看房子方位、古书论日等），每项按书中的方法算，用白话讲清楚。`;
/** 会员内容的门：查询中、免费、查询失败各有说明。分界在 domain/dianji.ts 的 DIANJI_ACCESS。 */
export function Gate({ feature, ctx, title, children, trial, lock }: { feature: DianjiFeature; ctx: Ctx; title: string; children: ReactNode; trial?: boolean; lock?: string }) {
  const a = trial ? 'open' : dianjiAccess(feature, ctx.ent);
  if (a === 'open') return <>{children}</>;
  if (a === 'checking') return <p className="alm-state dj-wait">正在确认会员…</p>;
  if (a === 'error')
    return (
      <p className="alm-state is-error">
        {/* 第六轮 M-18：断网直说断网，不说成会员状态的事 */}
        {typeof navigator !== 'undefined' && navigator.onLine === false ? `网络断了，${title}要联网；连上网会自动再试。` : '没查到你的会员状态。'}
        <button type="button" onClick={ctx.retry}>重试</button>
      </p>
    );
  return <LockLine say={lock ?? TOOL_LOCK} />;
}

/** 页名同时写到浏览器标签上（App 换到这一栏时先写「推算」「典籍」，等它写完）。 */
export function H1({ name, children = name }: { name: string; children?: ReactNode }) {
  useEffect(() => { const t = setTimeout(() => { document.title = `${name} - 问卦•黄历`; }); return () => clearTimeout(t); }, [name]);
  return <h1>{children}</h1>;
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
export const homeAt = { y: 0, back: false };
export function ToolPage({ ctx, id }: { ctx: Ctx; id: string }) {
  const t = TOOLS.find((x) => x.id === id);
  // 推算每项免费试 1 次（D-0021 第 26 点）。第五轮 D-06、I-04、I-19：试过的也照样打开这一项，只把「测算」换成开通的一句，
  // 那次的结果、解梦的分类浏览和读书入口都留着
  const [tried] = useState(() => toolTried(id)), [used, setUsed] = useState<string[]>();
  // 2026-12-14：会员状态没取到（断网、服务器忙）时不整页挡住，先按免费试用算（工具要的资料对所有人开放，做七整个在本机算）；
  // 已开通会员的点「重试」取到状态后就不限次数
  // 2026-12-24：还在核对的，没用过免费的先开着，不等那一下（核对完是会员的，那句「免费 1 次」自己收掉）；上次是会员的也先开着，要服务器给的那几步照旧由服务器核
  const trial = (ctx.ent === 'free' || ctx.ent === 'error' || (ctx.ent === 'checking' && !tried && !wasMember())) && TRIAL_TOOLS.has(id);
  // 下面结果没取到、已经给了「重试」的，上面这句先收着（一页只说一遍，点一次一起再取）
  const entNet = useNetOnce(ctx.ent === 'error' && !REDO_TOOLS.has(id) /* 天天免费、随便改的，和会员没关系 */ && Error(), 1);
  if (!t) return null;
  return (
    <div className="dj-page dj-toolpage">
      <nav className="dj-crumb" aria-label="位置"><a href="#/tuisuan" onClick={() => { homeAt.back = true; }}>推算</a></nav>
      <header className="dj-head dj-tool-head">
        <H1 name={t.label} />
        {/* 2026-12-15 创始人「人们要会用、看得懂」：每一项先说干什么用、怎么用、得到什么、结果怎么看 */}
        <ToolIntroCard id={t.id} text={t.text} books={t.books} />
      </header>
      {ctx.ent === 'error' && (!REDO_TOOLS.has(id) || id === 'wojia' /* 往后一年是给会员的 */) && entNet && (
        <p className="alm-state is-error" role="status">
          {tidy('刚才没连上，先按免费的算；开过会员的，点重试。')}
          <button type="button" onClick={ctx.retry}>重试</button>
        </p>
      )}
      <Gate feature="tools" ctx={ctx} title={t.label} trial={trial || looksMember(ctx.ent)}>
        {/* 第六轮 I-05：试用说明随用没用过换掉，放进工具里（domain/dianji.ts trialNote），只说一次 */}
                <UsedBooks.Provider value={setUsed}><ToolRun id={t.id} trial={trial} spent={tried} /></UsedBooks.Provider>
      </Gate>
      <ToolFoot id={t.id} books={used ?? t.books} />
      {/* 第十轮 p40-9：返回只在左上角，单手够不着 */}
      <p className="dj-tool-back no-print"><a href="#/tuisuan" onClick={() => { homeAt.back = true; }}>‹ 回推算，看别的</a></p>
    </div>
  );
}


const DianjiView = lazyRetry(() => import('./DianjiView').then((m) => m.default), '推算');
/** App 直接打开的一项；没有这一项（含 App 首版不带的三项的老链接）的落到推算首页。 */
export default function ToolRoute(p: { hash: string; from?: string; entitlement: EntitlementState; onRetryEntitlement: () => void }) {
  const id = p.hash.replace(/^#/, '').split('?')[0].replace(/^\/(tuisuan|dianji\/tool)\//, '');
  if (!TOOLS.some((t) => t.id === id)) return <DianjiView {...p} />;
  return <ToolPage key={id} ctx={{ ent: p.entitlement, retry: p.onRetryEntitlement, index: null, from: p.from ?? '' }} id={id} />;
}
