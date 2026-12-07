/**
 * 问卦•黄历 应用外壳：三处——今日、按事选日、日课（职业择日师）。
 * 路由用 # 片段（同一份构建可放在任意静态主机与将来的原生壳里），链接可直接分享：
 *   #/today?d=2026-12-05
 *   #/pick?e=banjia&m=2026-12&d=2026-12-05（婚嫁另带 b=女方地支&g=男方地支）
 *   #/pro
 *   #/dianji（典籍频道，子路由见 dianji/DianjiView.tsx）
 *   #/tuisuan、#/tuisuan/<工具>（推算频道：合婚、解梦、论日论年、坐向配日子；创始人 2026-12-07 从典籍分出，定名「推算」）
 */
import { lazy, Suspense, useEffect, useState } from 'react';
import { EVENT_LIST, ZODIAC, ymd, type EventId } from '../domain/almanacShared';
import { useEntitlement } from '../services/entitlement';
import { PickView, type PickRoute } from './PickView';
import { ProView } from './ProView';
import { TodayView } from './TodayView';

// 「典籍」频道整块按需加载（知识库、工具与 lunar-javascript 不进首屏）。
const DianjiView = lazy(() => import('./dianji/DianjiView'));

type Route = { page: 'today'; date: string } | { page: 'pick'; pick: PickRoute } | { page: 'pro' } | { page: 'dianji'; hash: string } | { page: 'tuisuan'; hash: string };

const ZHI = new Set(ZODIAC.map((z) => z.zhi));
const EVENTS = new Set<string>(EVENT_LIST.map((e) => e.id));
const isDay = (s: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isMonth = (s: string | null) => !!s && /^\d{4}-\d{2}$/.test(s);

export function parseRoute(hash: string, today = ymd(new Date())): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const q = new URLSearchParams(query);
  if (path === '/pro') return { page: 'pro' };
  if (path === '/tuisuan' || path.startsWith('/tuisuan/') || path.startsWith('/dianji/tool/')) return { page: 'tuisuan', hash };
  if (path === '/dianji' || path.startsWith('/dianji/')) return { page: 'dianji', hash };
  if (path === '/pick') {
    const d = q.get('d');
    const e = q.get('e');
    const m = q.get('m');
    const month = isMonth(m) ? m! : isDay(d) ? d!.slice(0, 7) : today.slice(0, 7);
    return {
      page: 'pick',
      pick: {
        event: e && EVENTS.has(e) ? (e as EventId) : 'all',
        month,
        date: isDay(d) && d!.startsWith(month) ? d : null,
        bride: ZHI.has(q.get('b') ?? '') ? q.get('b')! : '',
        groom: ZHI.has(q.get('g') ?? '') ? q.get('g')! : '',
      },
    };
  }
  const d = q.get('d');
  return { page: 'today', date: isDay(d) ? d! : today };
}

export function pickHash(r: PickRoute): string {
  const q = new URLSearchParams();
  if (r.event !== 'all') q.set('e', r.event);
  q.set('m', r.month);
  if (r.date) q.set('d', r.date);
  if (r.bride) q.set('b', r.bride);
  if (r.groom) q.set('g', r.groom);
  return `#/pick?${q.toString()}`;
}

// 网页版放在 wengualabs.com/huangli/app/：顶栏给一个回官网的入口；原生壳里不显示（本地开发也显示，方便看）。
const ON_SITE = typeof location !== 'undefined' && /(^|\.)wengualabs\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);

export function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash));
  // 每次真正的导航（hashchange）都重建页面；页面内改地址用 replaceState，不触发重建。
  const [nav, setNav] = useState(0);
  const ent = useEntitlement();
  useEffect(() => {
    const on = () => {
      setRoute(parseRoute(location.hash));
      setNav((n) => n + 1);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // 页面内的状态变化只改地址、不触发重新解析（replaceState 不发 hashchange）。
  const quietly = (hash: string) => history.replaceState(null, '', hash);
  const go = (hash: string) => {
    location.hash = hash;
    window.scrollTo(0, 0);
  };
  const tab = route.page;
  return (
    <div className="app">
      <header className="app-head">
        <a className="app-brand" href="#/today" aria-label="问卦•黄历 今日">
          <img src="./icon.svg" alt="" width={28} height={28} />
          <span>问卦•黄历</span>
        </a>
        {ON_SITE && <a className="app-site" href="/">官网</a>}
        <nav className="app-tabs" aria-label="主要">
          <a href="#/today" aria-current={tab === 'today' ? 'page' : undefined}>今日</a>
          <a href="#/pick" aria-current={tab === 'pick' ? 'page' : undefined}>选日子</a>
          <a href="#/pro" aria-current={tab === 'pro' ? 'page' : undefined}>出日课</a>
          <a href="#/dianji" aria-current={tab === 'dianji' ? 'page' : undefined}>典籍</a>
          <a href="#/tuisuan" aria-current={tab === 'tuisuan' ? 'page' : undefined}>推算</a>
        </nav>
      </header>
      <main className="app-main">
        {route.page === 'today' && <TodayView key={nav} member={ent.state === 'member'} date={route.date} onDate={(d) => quietly(`#/today?d=${d}`)} onPick={(e) => go(`#/pick?e=${e}`)} />}
        {route.page === 'pick' && <PickView key={nav} entitlement={ent.state} onRetryEntitlement={ent.refresh} initial={route.pick} onRoute={(r) => quietly(pickHash(r))} />}
        {route.page === 'pro' && <ProView entitlement={ent.state} onRetryEntitlement={ent.refresh} />}
        {route.page === 'tuisuan' && (
          <Suspense fallback={<p className="alm-state">正在打开推算…</p>}>
            <DianjiView key={nav} hash={route.hash} entitlement={ent.state} onRetryEntitlement={ent.refresh} />
          </Suspense>
        )}
        {route.page === 'dianji' && (
          <Suspense fallback={<p className="alm-state">正在打开典籍…</p>}>
            <DianjiView key={nav} hash={route.hash} entitlement={ent.state} onRetryEntitlement={ent.refresh} />
          </Suspense>
        )}
      </main>
      <footer className="app-foot">
        <span>Wengua Labs · 问卦•黄历 · 传统择日为民俗文化参考，不替代专业意见</span>
        <span className={`app-ent is-${ent.state}`}>{{ checking: '正在确认会员…', free: '免费版', member: '会员', error: '会员状态未取到' }[ent.state]}</span>
      </footer>
    </div>
  );
}
