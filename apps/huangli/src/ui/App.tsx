/**
 * 问卦•黄历 应用外壳：底栏今日、选日子、推算、日课单、典籍（D-0023：「出日课」改「日课单」，家里也能出，人人可见）。
 * 路由用 # 片段（同一份构建可放在任意静态主机与将来的原生壳里），链接可直接分享：
 *   #/today?d=2026-12-05
 *   #/pick?e=banjia&m=2026-12&d=2026-12-05（婚嫁另带 b=女方地支&g=男方地支）
 *   #/pro、#/pro?c=委托号、#/pro?c=委托号&print=client|master&v=版次（每层一条历史，浏览器返回回上一层）
 *   #/dianji（典籍频道，子路由见 dianji/DianjiView.tsx）
 *   #/tuisuan、#/tuisuan/<工具>（推算频道：合婚、解梦、论日论年、坐向配日子；创始人 2026-12-07 从典籍分出，定名「推算」）
 */
import { cutText } from '../domain/cutText';
import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { isDay, nowClock, showLabel, EVENT_LIST, MAX_MONTH, MIN_MONTH, ZODIAC, type EventId } from '../domain/almanacShared';
import { loadHelp } from '../domain/helpGate';
import { initialLang, loadFan, setLang } from '../domain/lang';
import { displayName, useAccount } from '../services/accounts';
import { CALENDAR_ONLY } from '../domain/flags';
import { hasNativeBridge } from '../services/platform';
import { anyKept, ios } from '../services/stays';
import { monthly, setLastEvent } from '../services/lastEvent';
import { fetchLeaf, fetchMonth, RANGE_TEXT } from '../services/api';
import { looksMember, useEntitlement } from '../services/entitlement';
import { ToldJia } from './toldJia';
import { AccountFrame, dimBar, ON_SITE, type AccountReason } from './AccountFrame';
import { LEGAL } from '../services/cloud';
import type { Left } from './CrisisHelp';
import { popLayer, pushLayer, samePage } from './layer';
import { SharePreview } from './ShareButtons';
import { lazyRetry, Opening, retryAll, ZoneSelect } from './shell';
import type { PickRoute } from './PickView';
import { PickLeaf } from './PickLeaf';
import { afterFirstView, backgroundDelay, inTurn, ownStuff, pageDrawn, readyOwn, whenOwn } from '../services/startup';
import { useNow } from '../services/now';
import { tidy } from './tidy';
import { useStay } from './stay';
const cnMonth = (m: string) => `${m.slice(0, 4)}年${Number(m.slice(5))}月`;

const AccountContent = lazyRetry(() => import('./AccountSheet').then((m) => m.AccountContent), '账号');
const PickView = lazyRetry(async () => {
  const whole = async (m: typeof import('./pickPage')) => (await m.ready(), m.PickView);
  try {
    return await whole(await import('./pickPage'));
  } catch (error) {
    // 分包被截断时，同一 URL 的 import 可能一直返回第一次的解析错误。
    // 只为当前选日页补取一次，不刷新、不改地址，离线或已切页仍走常规恢复。
    const boot = globalThis as { __huangliRetryPick?: () => Promise<typeof import('./pickPage')> };
    const retry = boot.__huangliRetryPick;
    if (!retry || navigator.onLine === false || location.hash.split('?')[0] !== '#/pick') throw error;
    delete boot.__huangliRetryPick;
    return whole(await retry());
  }
}, '选日子');
const TodayView = lazyRetry(() => import('./todayPage').then(async (m) => { if (ownStuff()) await readyOwn(); /* 倒数那行就在日签上头，晚到会把日签往下推 */ return m.TodayView; }), '今日黄历');

// 直达页的分包已由 HTML 并行下载。给它一次解析机会，避免先挂上临时提示再绘制日历。
// 网络卡住时仍显示加载提示并支持断网重试，顶栏、登录、切页不依赖这个请求。
/** 手机日历里每月重复的那条，链接写的是头一个月：点开时换成眼前这个月的（N01f-3：每月发工资那天，点开写「已经过了」）。 */
/** 一处折叠靠标题认（同一页里标题不重样）；返回时照这个把原来点开的再打开。 */
const foldKey = (d: HTMLDetailsElement) => (d.querySelector('summary')?.textContent ?? '').replace(/\s+/g, '').slice(0, 24);
function thisMonth() {
  const m = /^#\/today\?d=(\d{4}-\d\d-\d\d)&.*&every=1$/.exec(location.hash), day = nowClock().day;
  if (m && m[1] < day) history.replaceState(history.state, '', location.hash.replace(m[1], monthly(m[1], new Date(Date.parse(day) - 7 * 864e5).toISOString().slice(0, 10))));
}
// 求助的认词：画完就在后台取；手指先碰到打字框的，马上取
whenOwn(loadHelp);
if (typeof document !== 'undefined') {
  const fetchHelp = () => void loadHelp().catch(() => {});
  document.addEventListener('focusin', (e) => { if ((e.target as Element | null)?.matches?.('input, textarea')) fetchHelp(); });
  afterFirstView(() => inTurn(loadHelp));
}
export async function prepareFirstPage() {
  if (initialLang() === 'fan') await Promise.race([loadFan(), new Promise((done) => setTimeout(done, 2000))]); // 繁体的先把字表取好，不先简后繁
  thisMonth();
  if (joinAsked()) void AccountContent.preload();
  const path = location.hash.split('?')[0];
  const view = path === '#/pick' ? PickView : !path || path === '#/today' ? TodayView : null;
  if (!view) return;
  // 直达月历时日签和月历文件已由入口预载。并行解析，避免先画空详情再做第二轮排版。
  // 只等页面模块。即使日签挂起，日期按钮和重试仍能按时接管。
  if (view === PickView && !location.search && navigator.onLine !== false) {
    const q = new URLSearchParams(location.hash.split('?')[1]);
    if (q.get('d') || (window.innerWidth > 680 && (!q.get('e') || q.get('e') === 'all'))) void PickLeaf.preload(); // 手机上日签在月历底下，格子画出来再取
  }
  const own = ownStuff();
  const loading = view.preload().then(() => (own ? readyOwn() : undefined)); // 存过东西的：后到的几块也备齐，一次画全
  let timer: number | undefined;
  try {
    await Promise.race([loading, new Promise<void>(done => { timer = window.setTimeout(done, own ? 2000 : 140); })]);
  } finally {
    window.clearTimeout(timer);
  }
}

// 用户准备切到选日时同时取模块和公开月历。只按办事地的当前月份取，和正式进入走同一去重缓存。
function preparePick(moduleOnly = false) {
  if (navigator.onLine === false || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const view = PickView.preload();
  if (moduleOnly) return;
  const { day } = nowClock();
  const month = fetchMonth(day.slice(0, 7)).catch(() => null);
  // 先让出带宽给月历。在今日停留时，优先准备普通月历的默认日，避免切页后
  // 才启动日签请求、显示短暂的加载占位。离开今日后由目标页自己决定需要哪一天。
  if (backgroundDelay(0) !== 0) return;
  void Promise.all([view, month]).then(([, cells]) => {
    if (!cells || document.hidden || navigator.onLine === false || backgroundDelay(0) !== 0) return;
    if (location.hash && !/^#\/today(?:\?|$)/.test(location.hash)) return;
    void fetchLeaf(day, 'low').catch(() => {});
  });
}
/**
 * 第九轮 U4（v1-B1）：栏目渲染出错（如分包没下载完整，React 报「Lazy element type must resolve to a class or function」）不整页黑屏：
 * 就地说一句、给「重试」（整页重载，坏掉的分包缓存不复用）。换页（nav 变）时再试着画一次；不用 key，免得日课单换层时整页重建丢状态。
 */
export class PageBoundary extends Component<{ children: ReactNode; nav: number }, { failed: boolean; bug?: boolean }> {
  state = { failed: false, bug: false };
  /** 分包没下到的照旧说网络；程序自己的错不赖网络（盲审六 x37m-H1）。 */
  static getDerivedStateFromError(e?: unknown) { return { failed: true, bug: e instanceof TypeError && !/fetch|import|module|load/i.test(e.message) }; }
  componentDidUpdate(prev: { nav: number }) { if (prev.nav !== this.props.nav && this.state.failed) this.setState({ failed: false }); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <p className="alm-state is-error" role="alert">{this.state.bug ? '这一页没打开：程序出了点错，不是你的网络。' : '这一页没打开：网络可能断了或太慢。'}<button type="button" onClick={() => location.reload()}>重试</button> <a href="#/fankui?t=3">一直打不开，告诉我们</a></p>;
  }
}
// 「典籍」频道整块按需加载（知识库、工具与 lunar-javascript 不进首屏）。
const DianjiView = lazyRetry(() => import('./dianji/DianjiView').then((m) => m.default), '典籍与推算');
/** 直接打开推算里的一项：不带读书、检索那一大串。 */
const ToolRoute = lazyRetry(() => import('./dianji/ToolPage').then((m) => m.default), '推算');
// 「出日课」只有职业择日师用，也按需加载（第三轮 M-08：主包太大）。
const RemindView = lazyRetry(() => import('./RemindView').then((m) => m.RemindView), '提醒');
const MineView = lazyRetry(() => import('./MineView').then((m) => m.MineView), '我的');
const LeftCard = lazyRetry(() => import('./CrisisHelp').then((m) => m.LeftCard), '电话');
const KeepView = lazyRetry(() => import('./KeepPanel').then((m) => m.KeepView), '存一份资料');
const ShunView = lazyRetry(() => import('./ShunView').then((m) => m.ShunView), '顺不顺');
const WeekView = lazyRetry(() => import('./WeekView').then((m) => m.WeekView), '这一周');
const YueView = lazyRetry(() => import('./YueView').then((m) => m.YueView), '这个月');
const GiftsView = lazyRetry(() => import('./GiftsView').then((m) => m.GiftsView), '人情账');
const GuonianView = lazyRetry(() => import('./GuonianView').then((m) => m.GuonianView), '过年安排');
const FankuiView = lazyRetry(() => import('./FankuiView').then((m) => m.FankuiView), '告诉我们');
const ProView = lazyRetry(() => {
  if (/[?&](?:c|sample)=/.test(location.hash)) void import('./ProView').catch(() => {}); // 直接打开一份单子的（日历链接、今日倒数点进来）：两块一起取，不先后等两回；没取到的由 ProHome 那边说
  return import('./ProHome').then((m) => m.ProView);
}, '日课单');

/** 页里自己的返回，从里到外：单子预览、编辑页、「我的」里面几页、从别处点进来的书、典籍和推算 */
const UP = ['.print-tools > button:first-child', '.qm-back button' /* 起名从名单点进一个名字：先回名单（盲审二 s13m-8） */, '.alm-pagehead > .pro-back', '.app-back a', '.dj-book > .is-back', '.dj-page > .dj-crumb a'];
type Route = { page: 'today'; date: string; bad?: string } | { page: 'pick'; pick: PickRoute; bad?: string; outsideMonth?: string } | { page: 'pro'; query: string } | { page: 'dianji'; hash: string } | { page: 'tuisuan'; hash: string } | { page: 'tixing' } | { page: 'renqing' } | { page: 'fankui' } | { page: 'cunfen' } | { page: 'wode' } | { page: 'guonian' } | { page: 'shun' } | { page: 'zhou' } | { page: 'yue' };

const ZHI = new Set(ZODIAC.map((z) => z.zhi));
const EVENTS = new Set<string>(EVENT_LIST.map((e) => e.id));
const isMonth = (s: string | null) => !!s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s) && s >= MIN_MONTH && s <= MAX_MONTH;

export function parseRoute(hash: string, today = nowClock().day): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const q = new URLSearchParams(query);
  if (path === '/pro') return { page: 'pro', query };
  // 早先发给家人的链接是 #/tixing?f=…，家里的日子搬到「我的」以后照样打得开
  if (path === '/wode' || (path === '/tixing' && q.has('f'))) return { page: 'wode' };
  if (path === '/tixing') return { page: 'tixing' };
  if (path === '/cunfen') return { page: 'cunfen' };
  if (path === '/guonian') return { page: 'guonian' };
  if (path === '/renqing') return { page: 'renqing' };
  if (path === '/fankui') return { page: 'fankui' };
  if (path === '/shun') return { page: 'shun' };
  if (path === '/zhou') return { page: 'zhou' };
  if (path === '/yue') return { page: 'yue' };
  if (path === '/tuisuan' || path.startsWith('/tuisuan/') || path.startsWith('/dianji/tool/')) return { page: 'tuisuan', hash };
  if (path === '/dianji' || path.startsWith('/dianji/')) return { page: 'dianji', hash };
  if (path === '/pick') {
    const d = q.get('d');
    const e = q.get('e');
    const m = q.get('m');
    const month = isMonth(m) ? m! : isDay(d) ? d!.slice(0, 7) : today.slice(0, 7);
    // 月份和日期独立校验。冲突时保留指定月，不把另一个月的日期当成已选日。
    const bad = m && !isMonth(m) ? m : d && !isDay(d) ? d : undefined;
    return {
      page: 'pick',
      ...(bad ? { bad } : {}),
      ...(!bad && isDay(d) && !d!.startsWith(month) ? { outsideMonth: d! } : {}),
      pick: {
        event: e && EVENTS.has(e) ? (e as EventId) : 'all',
        month,
        date: isDay(d) && d!.startsWith(month) ? d : null,
        ...(q.get('wk') === '1' ? { weekend: true } : {}),
        ...(q.get('lz') && e === 'jiaqu' ? { cert: q.get('lz') === '1' } : {}), // 官网「领证」进来的（r15-11），只列工作日；0 是婚礼（两件都放着的，点哪件开哪件）
        bride: ZHI.has(q.get('b') ?? '') ? q.get('b')! : '',
        groom: ZHI.has(q.get('g') ?? '') ? q.get('g')! : '',
        ...(q.get('p') ? { place: [...q.get('p')!].slice(0, 40).join('') } : {}),
        // 为谁办（第四轮 E-16、B-15、B-23）：孩子的出生年干支，或 self（一个人）、丈夫、妻子；长辈已不在（B-29）。刷新、分享不丢
        // 第五轮 E-32：同一年生的第二个孩子后面带序号（如「丙午2」）
        ...(/^([甲乙丙丁戊己庚辛壬癸]?[子丑寅卯辰巳午未申酉戌亥][2-9]?|self|丈夫|妻子)$/.test(q.get('w') ?? '') ? { who: q.get('w')! } : {}),
        ...(q.get('wg') === '1' ? { noWengGu: true } : {}),
        ...(q.get('fm') === '1' ? { noFumu: true } : {}),
        ...(isDay(q.get('af')) ? { after: q.get('af')! } : {}),
        ...(/^[a-z]+$/.test(q.get('tf') ?? '') ? { told: q.get('tf')! } : {}),
        ...(q.get('n') ? { name: cutText(q.get('n')!, 8) } : {}),
      },
    };
  }
  const d = q.get('d');
  // 地址里的日期不对时回到今天，并告诉用户一声（AI 用户 u5、n4：悄悄回到今天）
  return isDay(d) || !d ? { page: 'today', date: isDay(d) ? d! : today } : { page: 'today', date: today, bad: d };
}

export function pickHash(r: PickRoute): string {
  const q = new URLSearchParams();
  if (r.event !== 'all') q.set('e', r.event);
  q.set('m', r.month);
  if (r.date) q.set('d', r.date);
  if (r.weekend) q.set('wk', '1');
  if (r.bride) q.set('b', r.bride);
  if (r.groom) q.set('g', r.groom);
  if (r.place) q.set('p', r.place);
  if (r.who) q.set('w', r.who);
  if (r.noWengGu) q.set('wg', '1');
  if (r.noFumu) q.set('fm', '1');
  if (r.after) q.set('af', r.after);
  if (r.name) q.set('n', r.name);
  if (r.told) q.set('tf', r.told);
  return `#/pick?${q.toString()}`;
}


/**
 * 字号：标准、大、特大、超大（AI 用户 u4：老花眼看不清；第三轮 m4：特大不够大，加超大，正文约 22px），只存在这台设备上。
 * 改的是根字号（app.css html[data-fs]），全站字号走 rem。没选过的是标准；App 里跟手机的字体大小（index.html 开头那段定好 data-fs）。
 */
const FS = ['标准', '大', '特大', '超大'] as const;
const load = (k: string, d: string) => {
  try {
    return localStorage.getItem(k) ?? d;
  } catch {
    return d; // 私密窗口：只在本页生效
  }
};
const save = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* 私密窗口：只在本页生效 */
  }
};

/**
 * 第十轮 p32-9：按钮写「设置」（时区、深色也在里面，叫「字号」找不到）。
 * 改版：顶栏只留一个「字号」，点开是字号四档、简繁（原来「字」「简/繁」两个按钮挤在顶栏）。
 * 第四轮 L-22、L-19：字号列出四档直接选，当前那档打勾；按钮上写当前档名，看得出现在是哪一档。
 * 简／繁（D-0019 第 12 条）：没选过按浏览器语言，选了记在这台设备上。
 */
/** 深浅色：和官网同一个本机记录，改样式在 index.html data-theme-switch（第十轮 p32-7）。 */
const THEME = 'wengua.web.theme';
const readTheme = () => { try { return localStorage.getItem(THEME) ?? ''; } catch { return ''; } };
function Display() {
  const [theme, setTheme] = useState(readTheme);
  const [start, setStart] = useState(() => load('huangli.start', '')); // 图标点开先看哪一页（r36e；index.html data-boot-settings 照着走）
  const pickTheme = (t: string) => {
    try { if (t) localStorage.setItem(THEME, t); else localStorage.removeItem(THEME); } catch { /* 存不了就跟随系统 */ }
    setTheme(readTheme());
    window.dispatchEvent(new Event('huangli:theme'));
    // App 里由苹果那层换：状态栏、键盘、日期框一起变（AppleSignIn.swift LookPlugin）
    void (window as { Capacitor?: { nativePromise?: (plugin: string, method: string, o: object) => Promise<unknown> } }).Capacitor?.nativePromise?.('Look', 'set', { look: t }).catch(() => {});
  };
  const [i, setI] = useState(() => Math.max(0, FS.indexOf(load('huangli.fs', FS[Number(document.documentElement.dataset.fs) || 0]) as (typeof FS)[number])));
  const [l, setL] = useState(initialLang);
  // 绘制前就转好（首屏、切换都不闪）；开机按默认的不写进本机记录
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(() => { try { return !!sessionStorage.getItem('huangli.setopen'); } catch { return false; } });
  useEffect(() => { try { sessionStorage.removeItem('huangli.setopen'); } catch { /* 本来就存不了 */ } }, []); // 在这里换了时区重新打开的，面板还开着
  const firstSize = useRef(true);
  useLayoutEffect(() => {
    // 首屏字号已由入口设置。日签随缓存同时到达时，不要为尚未读过的正文强制排版或滚动。
    if (firstSize.current) {
      firstSize.current = false;
      if (document.documentElement.dataset.fs !== String(i)) document.documentElement.dataset.fs = String(i);
      return;
    }
    // 仅在日签已读到眼前时跟随字号变化。停在月历或候选列表时不抢滚动位置。
    const tags = document.querySelector<HTMLElement>('.alm-side .leaf-tags');
    const rect = tags?.getBoundingClientRect();
    const bar = tags && document.querySelector('.app-tabbar')?.getBoundingClientRect().top;
    const head = tags && document.querySelector('.app-head')?.getBoundingClientRect().bottom;
    // 典籍正文：阅读条下面正读的那一句留在原处，不被放大的字推走
    const edge = () => (document.querySelector('.dj-reading')?.getBoundingClientRect().bottom ?? 0) + 18;
    const from = edge(), read = [...document.querySelectorAll<HTMLElement>('.dj-reader [data-line]')].filter((x) => x.getBoundingClientRect().top <= from).pop(), was = read?.getBoundingClientRect();
    document.documentElement.dataset.fs = String(i);
    save('huangli.fs', FS[i]);
    if (read && was && was.height > 0) {
      const now = read.getBoundingClientRect();
      window.scrollBy({ top: now.top + ((from - was.top) / was.height) * now.height - edge(), behavior: 'instant' });
    }
    if (tags && rect && bar && rect.top < bar && rect.bottom > (head ?? 0)) {
      tags.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }, [i]);
  useLayoutEffect(() => {
    setLang(l, saved);
    if (l === 'fan' && document.documentElement.dataset.localFonts === undefined) void import('../serif-fan.css').catch(() => {}); // 繁体宋体；省流量、网很慢的不下
  }, [l, saved]);
  // 点菜单外面就收起
  const wrap = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) menu.current?.focus({ preventScroll: true }); }, [open]); // 读屏：框一开就念到（盲审三 t20m）
  const finish = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!open) return;
    const lit = dimBar(true);
    const off = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const shut = () => setOpen(false); // 第六轮 L-09：换页也收起
    // Safari 点按钮后焦点可能留在 body，Escape 仍应收起菜单并返回触发点。
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', off);
    window.addEventListener('hashchange', shut);
    return () => {
      lit();
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', off);
      window.removeEventListener('hashchange', shut);
    };
  }, [open]);
  return (
    <span ref={wrap} className="app-fs-wrap"
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" ref={trigger} className="app-fs app-aa" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={`设置：字号、简繁、深浅色、办事地时区，现在是${FS[i]}、${l === 'fan' ? '繁体' : '简体'}，点开换`}>
        <span aria-hidden="true">设置</span>
        {i > 0 && <span className="app-fs-n" aria-hidden="true">·{FS[i]}</span>}
      </button>
      {open && (
        <div ref={menu} tabIndex={-1} style={{ outline: 'none' }} className="app-fs-menu" role="dialog" aria-modal="true" aria-label="设置">
          <p className="is-two">字号</p>
          <span role="group" aria-label="字号" className="app-seg-row">
            {FS.map((t, k) => (
              <button key={t} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{t}</button>
            ))}
          </span>
          <p className="is-two">字形</p>
          <span role="group" aria-label="简繁" className="app-seg-row">
            <button type="button" aria-pressed={l === 'jian'} onClick={() => { setSaved(true); setL('jian'); }}>简体</button>
            <button type="button" aria-pressed={l === 'fan'} onClick={() => { setSaved(true); setL('fan'); }}>繁體</button>
          </span>
          <p className="is-two">深浅色</p>
          <span role="group" aria-label="深浅色" className="app-seg-row">
            {([['', '自动'], ['light', '浅色'], ['dark', '深色']] as const).map(([k, t]) => (
              <button key={t} type="button" aria-pressed={theme === k} onClick={() => pickTheme(k)}>{t}</button>
            ))}
          </span>
          <p className="is-two">打开先看</p>
          <span role="group" aria-label="打开先看" className="app-seg-row">
            {([['', '今日'], ['month', '整月']] as const).map(([k, t]) => <button key={t} type="button" aria-pressed={start === k} onClick={() => { save('huangli.start', k); setStart(k); }}>{t}</button>)}
          </span>
          <ZoneSelect />
          <span className="app-fs-links">{/* 三个去处摆一行：iPhone 上整张不用滚，「完成」不盖住哪一行（r01h-P2、N34h-P3、p04h-排7） */}
            <a className="app-fs-link" href="#/tixing">{hasNativeBridge() ? '提醒与小组件' : '日历提醒'}<span className="go" aria-hidden="true"> ›</span></a>
            <a className="app-fs-link" href="#/cunfen">存一份资料<span className="go" aria-hidden="true"> ›</span></a>
            <a className="app-fs-link" href="#/fankui">告诉我们<span className="go" aria-hidden="true"> ›</span></a>
          </span>
          <button type="button" className="app-fs-done" onClick={finish}>完成</button>
        </div>
      )}
    </span>
  );
}

/** 官网价格卡的链接带 join=1（第五轮 D-08：同一个标签页里已开着 App 时只换 hash，换页时也要认）。 */
// 第六轮 R-05：#/account 打开账号页（底下是今日），关掉后地址回到 #/today
const ACCOUNT_HASH = /^#\/account\/?$/;
const joinAsked = (): AccountReason | null => (/[?&]join=1\b/.test(location.hash) ? 'join' : ACCOUNT_HASH.test(location.hash) ? 'account' : null);

export function App() {
  // 页面一下变短（收起、放回资料以后），手机上滚动停在页面外，底下露一大块空：拉回来（盲审六 x22m）
  useEffect(() => {
    if (typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(() => requestAnimationFrame(() => { if (scrollY > 0 && scrollY + innerHeight > document.documentElement.scrollHeight + 1) scrollBy(0, -1); }));
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);
  const [route, setRoute] = useState<Route>(() => {
    const first = parseRoute(location.hash);
    // 快速月历即将卸载。只接续键盘焦点，方向键浏览过的日期不等于选中日期。
    if (first.page === 'pick' && !joinAsked()) {
      const day = document.querySelector<HTMLButtonElement>('.boot-month [data-day]:focus-visible')?.dataset.day;
      if (day && day.startsWith(first.pick.month + '-') && isDay(day)) first.pick.bootFocus = day;
    }
    return first;
  });
  // 每次真正的导航（hashchange）都重建页面；页面内改地址用 replaceState，不触发重建。
  const [nav, setNav] = useState(0);
  useNow('hour');
  const ent = useEntitlement();
  const user = useAccount();
  // 官网价格卡带 join=1 来：直接打开开通页（第四轮 D-16：少走「今日 → 选日子 → 锁卡 → 开通」几步）
  const [sheet, setSheet] = useState<AccountReason | null>(joinAsked);
  // fix15 T1（u3）：从官网链接一打开就弹的开通卡不放淡入动画——iPhone WebKit 页面还在加载时动画迟迟不走，开通卡在 DOM 里却几秒都看不见
  const [still, setStill] = useState(() => !!joinAsked());
  const page = useRef<HTMLElement>(null); useStay(page); // 往下滑过以后，上面晚到的块不推着内容跳（哪一页都一样）
  const sheetPushed = useRef(false);
  const from = useRef(''); // 上一页的地址：「告诉我们」写上是从哪一页来的
  useEffect(() => {
    // 2026-12-14（交互自查）：按钮打开的账号页，浏览器「返回」（iPhone 右滑）先关它，不退回上一页（同分享预览：压一条同地址记录）
    const on = (e: Event) => {
      setSheet((e as CustomEvent<AccountReason>).detail ?? 'account');
      if (!sheetPushed.current) { pushLayer('acctSheet'); sheetPushed.current = true; }
    };
    const pop = () => { if (history.state?.looked && typeof history.state.y === 'number') window.scrollTo(0, history.state.y); /* 「看这天」退回来，停在点的地方（盲审五 w25f-4） */ if (sheetPushed.current) { sheetPushed.current = false; setSheet(null); setStill(false); } };
    window.addEventListener('huangli:open-account', on);
    window.addEventListener('popstate', pop);
    return () => (window.removeEventListener('huangli:open-account', on), window.removeEventListener('popstate', pop));
  }, []);
  // 第六轮 J-06（k16）：首屏出来后空闲时先把「典籍」分包取好，点进去不再先停在「正在打开典籍…」
  useEffect(() => {
    let t: number | undefined;
    const cancel = afterFirstView(() => {
      const delay = backgroundDelay(1500);
      if (delay !== null) t = window.setTimeout(() => {
        if (document.hidden || navigator.onLine === false) return;
        inTurn(DianjiView.preload);
        // 第六轮 M-16 回头修：断网时才去取这一小块就取不到，翻到没看过的月份没有农历；先备好（1.3 KB，农历库今日、选日子都已在用）
        inTurn(() => import('../domain/offlineMonth'));
      }, delay);
    });
    // 用户已切页时重新计时，避免典籍和农历推算脚本在月历首帧执行。
    return () => { cancel(); window.clearTimeout(t); };
  }, [nav]);
  const closeAccount = () => {
    setSheet(null);
    setStill(false);
    if (sheetPushed.current) { sheetPushed.current = false; popLayer(); return; }
    if (ACCOUNT_HASH.test(location.hash)) history.replaceState(null, '', '#/today');
    else if (joinAsked() === 'join') {
      const [path, query] = location.hash.split('?');
      const q = new URLSearchParams(query);
      q.delete('join');
      q.delete('plan');
      history.replaceState(null, '', q.size ? path + '?' + q : path);
    }
  };
  // 为开通而来、登录后已是会员：不必再停在开通页。
  useEffect(() => {
    if (sheet === 'join' && (user || ent.signedIn /* iPhone 上没登录就开通的 */) && ent.state === 'member') closeAccount();
  }, [sheet, user, ent.state, ent.signedIn]);
  // 画完就挂上（不用 useEffect，那要晚一拍）：冷启动点通知，换地址正好落在那一拍里，会停在今日页不动
  useLayoutEffect(() => {
    let focusFrame = 0;
    let focusTimer: number | undefined;
    let restoreFrame = 0;
    let restoreTimer: number | undefined;
    // 前一页还在等内容撑高时再次换页，不能把新页拉回旧位置。
    const cancelNavigation = () => {
      cancelAnimationFrame(restoreFrame);
      window.clearTimeout(restoreTimer);
      cancelAnimationFrame(focusFrame);
      window.clearTimeout(focusTimer);
    };
    const on = (e: HashChangeEvent) => {
      if (samePage(e)) return;
      cancelNavigation();
      from.current = e.oldURL.split('#')[1] || '/today'; // 刚打开时地址是空的，那就是今日页
      const next = parseRoute(location.hash);
      if (next.page === 'pick') {
        void PickView.preload();
        void fetchMonth(next.pick.month).catch(() => {});
      }
      const account = joinAsked();
      if (!account && next.page === 'pick' && next.pick.date && next.pick.event !== 'all' /* 回到挑事项那页，停在离开时的地方，不滚到月历去（盲审四 v25f-3） */ && history.state?.pickFocus && e.oldURL.includes('#/pick?')) {
        next.pick.restoreFocus = true;
      }
      const y = history.state?.y, toY = typeof y === 'number' && y > 0;
      if (toY && next.page === 'pick') next.pick.back = true;
      sheetPushed.current = false;
      setRoute(next);
      setNav((n) => n + 1);
      setSheet(account);
      if (next.page === 'pick' && next.pick.restoreFocus) return;
      // 2026-12-14（交互自查）：返回、前进到看过的页，回到当时翻到的位置（位置记在这条历史记录上，见下面的 scroll 监听）；新打开的页从顶部看起
      const opened: string[] = Array.isArray(history.state?.open) ? history.state.open : []; // 原来点开的折叠照样开着（D-0047 第 75 条）；先开再滚，页面高度才对得上
      if (!toY) window.scrollTo(0, 0); // 换页从顶部看起（从推算页点「挑结婚的日子」曾停在选日子页底部）
      if (toY || opened.length) {
        let tries = 0;
        const at = location.href; // 第九轮 D6（修3 改）：等页面长高的这几秒里又换了地址（关分享预览后马上打开另一天），不再把新页面滚到旧位置
        const back = () => {
          if (location.href !== at || document.getElementById('left-card')) return; // 求助卡摆在最上头，不滚走
          for (const d of document.querySelectorAll<HTMLDetailsElement>('main details:not([open])')) if (opened.includes(foldKey(d))) d.open = true;
          const last = tries++ > 30;
          if (toY && (document.documentElement.scrollHeight - innerHeight >= y - 4 || last)) return void window.scrollTo({ top: y, behavior: 'instant' });
          if (!last && (toY || tries < 10)) restoreTimer = window.setTimeout(back, 100);
        };
        restoreFrame = requestAnimationFrame(back);
      }
      // 焦点移到正文，读屏知道换页了（第三轮 L-10：切页后焦点停在 body）
      if (!account) {
        const from = document.activeElement;
        focusFrame = requestAnimationFrame(() => {
          // focus 会同步计算布局。先画出新页面，用户已点进输入框或按键选日时保留新焦点。
          focusTimer = window.setTimeout(() => {
            if (document.activeElement === from || document.activeElement === document.body) {
              document.getElementById('main')?.focus({ preventScroll: true });
            }
          }, 0);
        });
      }
    };
    window.addEventListener('hashchange', on);
    return () => { cancelNavigation(); window.removeEventListener('hashchange', on); };
  }, []);
  // 翻到哪里记在当前这条历史记录上（停下 250ms 后记一次；Safari 限制 replaceState 频率）。浏览器自己的恢复关掉，免得和上面打架。
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    let t = 0, f = 0;
    const put = (x: object) => { try { history.replaceState({ ...(history.state ?? {}), ...x }, '', location.href); } catch { /* 频率超限：这次不记 */ } };
    const keepY = () => { window.clearTimeout(t); t = 0; put({ y: Math.round(scrollY) }); };
    const on = () => { window.clearTimeout(t); t = window.setTimeout(keepY, 250); };
    const keepOpen = () => { window.clearTimeout(f); f = 0; put({ open: [...document.querySelectorAll<HTMLDetailsElement>('main details[open]')].map(foldKey).filter(Boolean).slice(0, 30) }); };
    // 点开了哪几处折叠也记在这条记录上，返回时照样开着（D-0047 第 75 条）
    const fold = (e: Event) => { if (!(e.target instanceof HTMLDetailsElement) || !e.target.closest('main')) return; window.clearTimeout(f); f = window.setTimeout(keepOpen, 250); };
    // 一停手就点链接的（250ms 还没到）：换页前先记下，不然返回时停在上一次记的地方（第 3 组：小六壬 30 遍错 15）
    const leave = () => { if (t) keepY(); if (f) keepOpen(); };
    const away = () => { if (document.hidden) put({ mine: anyKept() || undefined }); }; // 过一周 Safari 清掉了，回来说得出原因（stays.ts wasWiped）
    window.addEventListener('scroll', on, { passive: true });
    document.addEventListener('visibilitychange', away);
    document.addEventListener('toggle', fold, true);
    document.addEventListener('click', leave, true);
    return () => (window.clearTimeout(t), window.clearTimeout(f), window.removeEventListener('scroll', on), document.removeEventListener('visibilitychange', away), document.removeEventListener('toggle', fold, true), document.removeEventListener('click', leave, true));
  }, []);
  // 页面内的状态变化只改地址、不触发重新解析（replaceState 不发 hashchange）。
  const quietly = (hash: string) => history.replaceState(history.state, '', hash);
  // 第五轮 M-14（w9）：地址里的日期查不到、已回到今天，把坏参数从地址里去掉（刷新、分享不再带着它）
  useEffect(() => {
    if (route.page === 'today' && route.bad) quietly('#/today');
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (hash: string) => {
    location.hash = hash;
    window.scrollTo(0, 0);
  };
  const tab = route.page, inMine = /^(tixing|cunfen|guonian|renqing|shun|zhou|yue|fankui)$/.test(tab); // 「我的」里面的几页：给一条回去的路，顶上「我的」亮着（a031、a110～118）
  const jiaFrom = ((q) => (route.page === 'today' && q.get('jia') && /^#\/(?!today)/.test(q.get('back') ?? '') ? q.get('back')! : ''))(new URLSearchParams(location.hash.split('?')[1])); // 从「我的」来填「我家」的
  const lit = jiaFrom ? parseRoute(jiaFrom).page : tab; // 「我家」摆在今日页里，从哪页来就亮哪一格
  // App 里面几页：返回固定在顶栏左边（iOS 的样子），滚到哪都点得到；正文顶上那一行由 feel-more.css 收起。点的就是页里那一处，回哪一层照它
  const fromToday = route.page === 'pick' && route.pick.event !== 'all' && /^\/today(?:\?|$)/.test(from.current); // 从今日「常看」点进来的
  const inner = hasNativeBridge() && (inMine || !!jiaFrom || fromToday || (route.page === 'pro' ? /(?:^|&)(?:c|sample)=/.test(route.query) : 'hash' in route && /^#?\/(?:tuisuan|dianji)\/\w/.test(route.hash)));
  /** 填完「我家」回去：从那页点来的退一步，还停在原来的地方；不是的换过去（盲审 s22：回来落在页底） */
  const leaveJia = (to: string) => { if (`#${from.current}` === to) return history.back(); history.replaceState(null, ''); location.replace(to); };
  /** 上一页就是要回的那页的，退一步，停在原来翻到的地方，和手势返回一样（盲审五 w46m-1）。 */
  const upTo = (to: string, go: () => void) => { const at = (h: string) => { try { return decodeURIComponent(h); } catch { return h; } }; return at(to) === at(`#${from.current}`) ? history.back() : go(); };
  const goUp = () => { if (jiaFrom) return leaveJia(jiaFrom); if (fromToday) return history.back(); if (route.page === 'tuisuan' && /^\/pick(?:\?|$)/.test(from.current)) return history.back(); /* 从搜索点来的回搜索，字还在（盲审三 t27m-12） */ if (inMine && /^\/(?:today|pick|pro|tuisuan|dianji)(?:\?|$)/.test(from.current)) return history.back(); /* 从今日页的设置进来的回今日页（盲审二 s22m-7） */ const el = UP.map((x) => document.querySelector<HTMLElement>(x)).find((x) => x); const to = inMine ? '#/wode' : `#/${tab}`; if (el) upTo((el as HTMLAnchorElement).hash ?? '', () => el.click()); else upTo(to, () => { location.hash = to; }); };
  // iPhone、iPad 网页上头一次存下资料时说一句怎么留住（D-0040 第三节）：首屏出完再下载，下载不到就不说
  const [Tip, setTip] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!hasNativeBridge() && ios()) afterFirstView(() => void import('./KeepLine').then((m) => setTip(() => m.KeepTip), () => {}));
  }, []);
  useEffect(pageDrawn, []); // 今日、选日子以外的页：这一页的分包要是早就到了，后台的可以开始下了
  // 点了以后的回应：撤回、回到刚才、再点一下回顶（Feel.tsx）
  const [More, setMore] = useState<ComponentType | null>(null);
  useEffect(() => afterFirstView(() => inTurn(() => import('./Feel').then((m) => setMore(() => m.Feel)))), []);
  /** 求助卡跟着格子收起、跳走了的，接着摆在页面最上头（Say.tsx） */
  const [left, setLeft] = useState<(Left & { at: number }) | null>(null);
  useEffect(() => { const on = (e: Event) => setLeft((was) => { const x = (e as CustomEvent<Left>).detail; return was && x.kind === 'ask' ? was : { ...x, at: e.timeStamp }; }) /* 整张卡没收起的，不拿一行换掉 */; window.addEventListener('huangli:cardleft', on); return () => window.removeEventListener('huangli:cardleft', on); }, []);
  // 标签页标题随页面变（第四轮 L-41）；微信里发给朋友，卡片上写的也是它，所以选了事的写是哪件事（推算、典籍里面各页自己写，DianjiView H1）
  const ev = route.page === 'pick' && EVENT_LIST.find((e) => e.id === route.pick.event);
  useEffect(() => {
    document.title = `${ev ? `${showLabel(ev.label)}哪天好` : { today: '今日黄历', pick: '选日子', pro: '日课单', dianji: '典籍', tuisuan: '推算', tixing: '提醒', cunfen: '存一份资料', wode: '我的', guonian: '过年安排', renqing: '人情账', shun: '顺不顺', yue: '这个月', zhou: '这一周', fankui: '告诉我们' }[tab]} - 问卦•黄历`;
  }, [tab, ev]);
  return (
    <div className="app">
      {/* 用 # 路由，所以不用 href="#main"，点了只挪焦点（第三轮 L-10：要按 36 次 Tab 才到正文） */}
      <a className="app-skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>跳到正文</a>
      <header className="app-head">
        {inner ? <button type="button" className="app-brand" onClick={goUp}>‹ 返回</button> : <a className="app-brand" href="#/today" aria-label="问卦•黄历 今日">
          <img src="./icon.svg" alt="" width={28} height={28} />
          {/* 「•」放在固定宽的盒子里居中（redesign.css .nm-dot），字仍是 U+2022 */}
          <span>问卦<span className="nm-dot">•</span>黄历</span>
        </a>}
        <Display />
        <nav className="app-tabs" aria-label="主要">
          <TabLinks tab={lit} />
        </nav>
        {/* D-0040 第六节：右上角是「我的」，账号在那一页第一行；不登录也有定好的日子、家里的日子，不顶着「登录」两个字 */}
        <a href="#/wode" className={`app-acct${user ? ` is-in is-${ent.state}` : ''}`} aria-current={lit === 'wode' ? 'page' : inMine ? 'true' : undefined} aria-label={user ? `我的：${displayName(user)}，${{ checking: '正在确认会员', free: '免费版', member: '会员', error: '会员状态未取到' }[ent.state]}` : '我的'}>
          {user ? <>
            {user.avatar ? <img src={user.avatar} alt="" /> : <span className="app-acct-i" aria-hidden="true">{displayName(user).slice(0, 1).toUpperCase()}</span>}
            <span className="app-acct-s" aria-hidden="true">{{ checking: '…', free: '免费', member: '会员', error: '未取到' }[ent.state]}</span>
          </> : <>
            <svg className="app-acct-ico" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
            <span className="app-acct-t">我的</span>
          </>}
        </a>
      </header>
      <main className="app-main" id="main" tabIndex={-1} ref={page}>{left && <Suspense fallback={null}><LeftCard key={left.at} kind={left.kind} note={left.note} onClose={() => setLeft(null)} /></Suspense>}<PageBoundary nav={nav}>
        {route.page === 'pick' && route.bad && <p className="today-note" role="status">{tidy(/^\d{4}-\d{2}-\d{2}$/.test(route.bad) && route.bad >= '1901-02-19' && route.bad <= '2099-12-31' ? ['没有「', route.bad, '」这一天，当前显示 ', cnMonth(route.pick.month), '。'] /* 和今日页同一句（盲审五 w29m-低1） */ : ["「", route.bad.slice(0, 32), "」查不到，当前显示 ", cnMonth(route.pick.month), "。", RANGE_TEXT])}</p>}
        {route.page === 'pick' && route.outsideMonth && <p className="today-note" role="status">{tidy(["日期 ", route.outsideMonth, " 不在指定月份内，当前显示 ", cnMonth(route.pick.month), "。"])}</p>}
        {route.page === 'today' && (
          <Suspense fallback={<Opening name="今日黄历" />}>
            <TodayView key={nav} leaveJia={leaveJia} preparePick={sheet ? undefined : preparePick} member={looksMember(ent.state)} free={ent.state === 'free'} date={route.date} bad={route.bad} onDate={(d) => history.pushState(null, '', d === nowClock().day ? '#/today' : `#/today?d=${d}`)} onPick={(e, d) => go(`#/pick?e=${e}${d ? `&d=${d}` : ''}`)} />
          </Suspense>
        )}
        {route.page === 'pick' && (
          <Suspense fallback={<Opening name="选日子" />}>
            <ToldJia key={nav} id={route.pick.told}><PickView entitlement={ent.state} onRetryEntitlement={retryAll} initial={route.pick} onRoute={(r) => { if (r.event !== 'all') setLastEvent(r.event, r.month); if (joinAsked() !== 'join') quietly(pickHash(r)); }} /></ToldJia>
          </Suspense>
        )}
        {route.page === 'pro' && (
          <Suspense fallback={<Opening name="日课单" />}>
            <ProView query={route.query} entitlement={ent.state} onRetryEntitlement={retryAll} />
          </Suspense>
        )}
        {inMine && <p className="app-back no-print"><a className="is-back" href="#/wode">‹ 我的</a></p>}
        {route.page === 'tixing' && <Suspense fallback={<Opening name="提醒" />}><RemindView /></Suspense>}
        {route.page === 'wode' && <Suspense fallback={<Opening name="「我的」" />}><MineView user={user} state={ent.state} retry={retryAll} /></Suspense>}
        {route.page === 'shun' && <Suspense fallback={<Opening name="顺不顺" />}><ShunView /></Suspense>}
        {route.page === 'zhou' && <Suspense fallback={<Opening name="这一周" />}><WeekView /></Suspense>}
        {route.page === 'yue' && <Suspense fallback={<Opening name="这个月" />}><YueView key={nav} /></Suspense>}
        {route.page === 'renqing' && <Suspense fallback={<Opening name="人情账" />}><GiftsView /></Suspense>}
        {route.page === 'fankui' && <Suspense fallback={<Opening name="「告诉我们」" />}><FankuiView from={from.current} /></Suspense>}
        {route.page === 'guonian' && <Suspense fallback={<Opening name="过年安排" />}><GuonianView /></Suspense>}
        {route.page === 'cunfen' && <Suspense fallback={<Opening name="存一份资料" />}><KeepView /></Suspense>}
        {route.page === 'tuisuan' && (
          <Suspense fallback={<Opening name="推算" />}>
            {/^#?\/(tuisuan|dianji\/tool)\/\w/.test(route.hash) ? <ToolRoute key={nav} hash={route.hash} from={from.current} entitlement={ent.state} onRetryEntitlement={retryAll} /> : <DianjiView key={nav} hash={route.hash} from={from.current} entitlement={ent.state} onRetryEntitlement={retryAll} />}
          </Suspense>
        )}
        {route.page === 'dianji' && (
          <Suspense fallback={<Opening name="典籍" />}>
            <DianjiView key={nav} hash={route.hash} from={from.current} entitlement={ent.state} onRetryEntitlement={retryAll} />
          </Suspense>
        )}
      </PageBoundary></main>
      {Tip && <Tip />}
      {More && <More />}
      {/* 手机：频道放到屏幕底部（顶栏有 backdrop-filter，fixed 子元素会相对顶栏定位，所以另放一份在顶栏外） */}
      <nav className="app-tabbar" aria-label="主要">
        <TabLinks tab={lit} icons />
      </nav>
      {sheet && (
        <AccountFrame still={still} reason={sheet} user={user} entitlement={ent} onClose={closeAccount}>
          <Suspense fallback={<p className="acct-muted" role="status">正在读取账号…</p>}>
            <AccountContent reason={sheet} user={user} entitlement={ent} onClose={closeAccount} />
          </Suspense>
        </AccountFrame>
      )}
      <SharePreview />
      <footer className="app-foot">
        <span>传统民俗文化，仅供参考。</span>{/* 走查 2026-12-20：推算、典籍页不全是择日；「不替代专业意见」没说哪种专业 */}{/* 2026-12-16：页脚不写英文公司名（创始人「不要用英文」）；顶栏已有产品名 */}
        {/* 第三轮 L-11（D-0020）：「官网」从顶栏拿掉，放在页脚和账号页底部 */}
        {/* App 里公司名和几个去处只放在「我的」：每页都挂一条像网站 */}
        {(!hasNativeBridge() || tab === 'wode') && <><span className="app-site-foot">© Wengua Labs LLC</span>
        <span className="app-foot-links">
        <a className="app-site-foot" href="#/fankui">联系我们</a>
        {ON_SITE && <a className="app-site-foot" href="/">回官网</a>}
        <a className="app-site-foot" href={LEGAL.terms} target="_blank" rel="noreferrer">使用条款</a>
        <a className="app-site-foot" href={LEGAL.privacy} target="_blank" rel="noreferrer">隐私政策</a>
        </span></>}
      </footer>
    </div>
  );
}

// hint：名字看不出做什么的，鼠标停留时说一句（第四轮 R-08）
const CHANNELS: { page: Route['page']; href: string; label: string; icon: string; hint?: string }[] = [
  { page: 'today', href: '#/today', label: '今日', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M10 14h4v3h-4z' },
  { page: 'pick', href: '#/pick', label: '选日子', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4' },
  { page: 'tuisuan', href: '#/tuisuan', label: '推算', hint: CALENDAR_ONLY ? '起名、合婚和坐向择日' : '起名、合婚、解梦和坐向择日', icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20zM16 7l-2 7-6 3 2-7zM10 10l4 4' },
  { page: 'pro', href: '#/pro', label: '日课单', hint: '家里自己也能出：几件事的日子排在一张单上；择日师也能给客户出单、打印', icon: 'M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4' },
  { page: 'dianji', href: '#/dianji', label: '典籍', hint: '择日古书的原文与白话讲解', icon: 'M4 5a2 2 0 0 1 2-2h6v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-6v17h6a2 2 0 0 1 2 2z' },
];

const pickIntent = () => preparePick();

function TabLinks({ tab, icons }: { tab: Route['page']; icons?: boolean }) {
  return (
    <>
      {CHANNELS.map((c) => (
        <a key={c.page} href={c.href} title={c.hint}
          {...(c.page === 'pick' && tab !== 'pick' ? { onPointerEnter: pickIntent, onPointerDown: pickIntent, onFocus: pickIntent } : {})}
          aria-current={tab === c.page ? 'page' : undefined}>
          {icons && (
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={c.icon} />
            </svg>
          )}
          <span>{c.label}</span>
        </a>
      ))}
    </>
  );
}

