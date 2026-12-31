/**
 * 外壳用的几样：分包加载和它的「重试」、取数据、锁、办事地时区。每一页第一下都要，单独成一份：
 * 别在这里引 lunar-javascript、择日的大段说明（domain/plain、rank）和带它们的模块（2026-12-25：原来都在 common.tsx，头一回打开要多下两百多 KB，慢网十几秒才出字）。
 * tests/round40-8-slim.test.ts 看着。别处照旧从 ./common 取。
 */
import { afterFirstView, chunkLoading, eager, hurry, inTurn, ownStuff, whenOwn } from '../services/startup';
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { chosenZone, cityName, cityZones, eventWhere, overseas, pageEvent } from '../domain/almanacShared';
import { chargeHead, chargeNote, joinLabel, localRegion, priceRows, priceText, trialSay, trialTail } from '../domain/products';
import { setZone } from '../services/api';
import { hasNativeBridge } from '../services/platform';
import { openAccount } from './AccountFrame';
import { land } from './stay';
import { cutNw, tidy } from './tidy';

/** 点了哪一处的「重试」，同一页别的没取到的也一起再取，不用一处处点。 */
const AGAIN = 'huangli:again';
export const retryAll = () => { window.dispatchEvent(new Event(AGAIN)); };
/**
 * 向服务器取一样东西：取到之前保留上一次的结果，免得页面闪。key 为 null 时不取。
 * 出错后网络恢复（online）自动再取一次；retry 给「重试」按钮用（第三轮 M-04：选日子断网恢复后仍「暂时连不上」）。
 */
export function useRemote<T>(key: string | null, load: () => Promise<T>, peek?: () => T | null): { data: T | null; error: unknown; loading: boolean; dataKey: string | null; retry: () => void } {
  // dk：data 是哪个 key 取到的。出错时 data 仍留着上一次的，但 dk 不跟着换（第四轮 M-02：断网翻月仍把上个月的天数当这个月的）
  // 同步快照首帧即可用。仍执行 load 校验，但同一结果无需重绘整页。
  // 换办事地时同一查询也需更新。未启用的查询不用读取本机设置。
  const where = key === null ? null : chosenZone();
  const hit = useMemo(() => key === null ? null : peek?.() ?? null, [key, where]);
  const [state, setState] = useState<{ key: string | null; data: T | null; error: unknown; dk: string | null }>(() => ({
    key: hit == null ? null : key, data: hit, error: null, dk: hit == null ? null : key,
  }));
  const [tries, setTries] = useState(0);
  const prevKey = useRef<string | null>(null), switchedAt = useRef(0);
  const failed = state.key === key && !!state.error;
  useEffect(() => {
    if (!failed) return;
    const on = () => setTries((n) => n + 1);
    for (const e of ['online', AGAIN]) window.addEventListener(e, on);
    return () => { for (const e of ['online', AGAIN]) window.removeEventListener(e, on); };
  }, [failed]);
  useEffect(() => {
    if (key === null) {
      // 首次挂载时没有查询任务，保持原引用，避免整页为一组空查询再渲染一次。
      if (state.key !== null) setState({ key: null, data: null, error: null, dk: null });
      return;
    }
    let live = true;
    const go = () =>
      load().then(
        (data) => live && setState(s => s.key === key && s.dk === key && !s.error && Object.is(s.data, data)
          ? s : { key, data, error: null, dk: key }),
        (error) => live && setState((s) => ({ key, data: s.data, error, dk: s.dk })),
      );
    // fix16 A20（x12）：从一个 key 换到另一个（连点「后一天」）等 0.15 秒再取；还没取就又换了的，这一个不发请求（原来连点 25 次发 133 个）
    // 2026-12-24：隔了一会儿才换的（翻一天、换一件事）头一下马上取，0.6 秒里接着换的才等
    const switched = prevKey.current !== null && prevKey.current !== key, quick = switched && Date.now() - switchedAt.current < 600;
    if (switched) switchedAt.current = Date.now();
    prevKey.current = key;
    // 第八轮二 today#14（U8-3，x12）：WebKit 上连点一下要一百多毫秒，0.15 秒常在两下之间就发出去了；放宽到 0.3 秒（缓存里有的首帧照样先显示）
    const t = quick ? setTimeout(go, 300) : (go(), undefined);
    return () => {
      live = false;
      if (t) clearTimeout(t);
    };
  }, [key, tries, where]); // eslint-disable-line react-hooks/exhaustive-deps
  // 翻日仍合并网络请求，但已预取的日期首帧就能用，避免空白 150ms。
  const waiting = key !== null && state.key !== key;
  const preview = waiting ? hit : null;
  return { data: key === null ? null : preview ?? state.data, error: state.key === key ? state.error : null, loading: waiting && preview == null, dataKey: preview != null ? key : state.dk, retry: () => { setTries((n) => n + 1); retryAll(); } };
}
/**
 * 没连上（断网、弱网、服务器忙）时同一页只说一次：日历（0）优先，其次择日（1）、预告（2）、黄历（3）、时辰（4）；其余各块不再各说一遍。
 * 连上了、服务器说这一问不对的（4xx）各块照旧各说各的。
 */
// useReducer 的 dispatch 在组件生命周期内稳定，可同时作为登记标识和通知函数。
const netSay = new Map<() => void, number>();
export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const isNetErr = (e: unknown) => isOffline() || (e instanceof Error && !/almanac 4/.test(e.message));
export function useNetOnce(error: unknown, rank: number): boolean {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const active = !!error && isNetErr(error);
  useLayoutEffect(() => {
    // 在线挂载日签时无需通知整个月历重新渲染。只让实际需要断网提示的块参与排序。
    if (!active) return;
    netSay.set(force, rank);
    netSay.forEach((_, notify) => notify());
    return () => {
      netSay.delete(force);
      netSay.forEach((_, notify) => notify());
    };
  }, [active, rank, force]);
  if (!active) return true;
  let first: (() => void) | undefined;
  let best = Infinity;
  for (const [notify, priority] of netSay) {
    if (priority < best) { best = priority; first = notify; }
  }
  return !first || first === force;
}
/** 会员锁。不给 action 时按钮写「免费试 7 天」（joinLabel），打开账号页（未登录先登录）。 */
export function AlmanacLock({ title, text, action = { label: joinLabel(title), onClick: () => openAccount('join') }, children }: { title: string; text: string; action?: { label: string; onClick: () => void }; children?: ReactNode }) {
  const native = hasNativeBridge(); // App 里商店自己显示当地价，不写「约合」；试用照苹果的规矩说（D-0047 第 80 条）
  return (
    <div className="alm-lock">
      <p className="alm-lock-title"><span className="alm-lock-badge">会员</span>{tidy(title)}</p>{/* 徽标不交给 tidy：tidy 的不断行 span 也被徽标样式选中，「还能看」画成黑块（走查 2026-12-20） */}
      {/* 改版：「；」分开的几样做成勾选清单，最后一句（免费照常有的）另起小字；原文一字不改 */}
      {(() => {
        const [body, ...tail] = text.split('。').filter(Boolean);
        const items = body.split('；');
        return items.length < 2 ? <p className="alm-lock-text">{tidy(text)}</p> : (
          <>
            <ul className="alm-lock-list">{items.map((t) => <li key={t}><span>{tidy(t)}</span></li>)}</ul>{/* li 是两栏网格，tidy 返回几段，包一层才不被拆进各格 */}
            {tail.length > 0 && <p className="alm-lock-text">{tidy(`${tail.join('。')}。`)}</p>}
          </>
        );
      })()}
      {children}
      <div className="alm-lock-price">
        {!native && priceRows(priceText(localRegion())).map(([money, note]) => <p key={money}><b>{money}</b>{note && <small>{note.match(/[^，]+，?/g)!.map((x) => <span key={x} className="alm-nw">{x}</span>)}</small>}</p>)}
        <p>{cutNw(trialSay(native)) /* 只在逗号后折，不留「不收钱。」单独一行 */}</p>
        <details className="alm-more"><summary>{chargeHead()}</summary>{chargeNote(native).match(/[^。]+。/g)!.map((x) => <small key={x} style={{ display: 'block', marginTop: 4 }}>{tidy(x)}</small>) /* 一句一行，不堆成一段（盲审七 y39m-6） */}</details>
      </div>
      {action && <button type="button" onClick={action.onClick}>{cutNw(action.label) /* 「免费试 7 天，定稿打印」大字号时只在逗号后折 */}</button>}
    </div>
  );
}
/** 页面里锁着的一块，处处一个样：一句话（锁的是什么、免费看得到什么）＋同一颗钮；价钱、怎么扣款点进去看。整张价钱卡只留给选日子的折叠、出日课的定稿。 */
export function LockLine({ say, about }: { say: string; /** 哪件事：丧事不说「免费试」 */ about?: string }) {
  return <p className="alm-why-note">{tidy(`${say}${trialTail(about, hasNativeBridge())}`)}<button type="button" className="pick-join" onClick={() => openAccount('join', /这一?天各/.test(say))}>{joinLabel(about)}</button></p>;
}
const zones = cityZones();
/** 刚在页面里换了时区、整页重开的（common.tsx ZONED 同一格）。 */
export const zoned = () => { try { return sessionStorage.getItem('huangli.zoned') ?? ''; } catch { return ''; } };
export function ZoneSelect() {
  const [error, setError] = useState(false), me = useRef<HTMLLabelElement>(null);
  // 在页面里换的：重开以后停回这一格、照样开着，不跳回上面（盲审七 y58m-11）；设置窗里的那一个不认
  useEffect(() => {
    const box = me.current?.closest('details');
    if (!box || zoned() !== 'sel') return;
    sessionStorage.removeItem('huangli.zoned');
    box.open = true; land(() => me.current?.scrollIntoView({ block: 'center' }));
  }, []);
  const page = pageEvent() === 'chuxing' ? '' : pageEvent(); // 出门一律照手机所在地，这里改的是别的事（盲审五 w18m-4）
  const current = chosenZone(page);
  // 不同浏览器列出的 IANA 别名可能不同，要保留已保存的有效值。
  // 第八轮 D11：和「跟随设备」同一处的不再列第二次（吉隆坡出现两次）；已存的不在常用表里的照留一项
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const list = zones.filter((zone) => zone !== device || zone === current);
  const options = current && !zones.includes(current) ? [current, ...list] : list;
  // 只给这件事选过的（婚嫁在国内办），写明是哪件的：和别的页显示的不是同一个（盲审三 t18m-低3）
  const own = !!eventWhere(page), name = `${own ? '这件事的' : ''}办事地时区`;
  return <label ref={me} className="work-zone">{name.replace('办事地', '') /* 和框挤在一起（盲审六 x23f-13）；读屏照念全 */}
    <select aria-label={name} value={current ?? ''} onChange={e => {
      if (!setZone(e.target.value)) return setError(true);
      try { if (e.target.closest('.app-fs-menu')) sessionStorage.setItem('huangli.setopen', '1'); else sessionStorage.setItem('huangli.zoned', 'sel'); } catch { /* 存不了就收着 */ }
      location.reload();
    }}>
      <option value="">跟随设备（{cityName(Intl.DateTimeFormat().resolvedOptions().timeZone || '本地')}）</option>
      {options.map(zone => <option key={zone} value={zone}>{zones.includes(zone) ? cityName(zone) : '已选的时区'}</option>)}
    </select>
    {!current && !overseas() && !/Hong_Kong|Macau|Taipei/.test(device) && <span className="zone-cn">{tidy('西藏、新疆也按北京时间，')}<span className="alm-nw">手表几点就看几点。</span>{/* N18-6、N18-C */}</span>}
    {error && <span role="alert">未能保存，仍用原时区。请检查本机存储设置。</span>}
  </label>;
}
/** 按需加载的那块没下载下来（断网、弱网）：说清楚，给「重试」（第三轮 M-05：整页白屏）。重试要重新载入页面，lazy 不会再下第二次。 */
// 分包连接一直挂起时，入口骨架已经移除，原有的加载失败处理也不会触发。
// 保留原请求，迟到的响应仍能直接打开。只有用户主动重试才刷新当前地址。
// 一页要接连等两块的（日课单、再到单子），从头一块算起，不到第二块又从头数。等过 5 秒就给重试。
let since = 0, left = 0;
export function Opening({ name }: { name: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (Date.now() - left > 300) since = Date.now();
    const timer = window.setTimeout(() => setSlow(true), since + 5000 - Date.now());
    return () => { window.clearTimeout(timer); left = Date.now(); };
  }, []);
  return (
    <p className="alm-state" role="status">
      {slow ? <>打开{name}有点慢，再等等，或者<button type="button" onClick={() => location.reload()}>{hasNativeBridge() ? '再试一次' /* App 里没有「刷新」这个说法 */ : '刷新重试'}</button></> : tidy(`正在打开${name}…`)}
    </p>
  );
}

/** retry：重新取这一块（lazyRetry 给）；auto：断网时没取到的，现在已连上网就自动再取一次。 */
export function ChunkFailed({ retry, auto }: { retry: () => void; auto?: boolean }) {
  // 网络回来自动再试（第四轮 M-07：选日子会自动，推算、典籍要手点）
  useEffect(() => {
    if (auto && navigator.onLine) return retry();
    window.addEventListener('online', retry);
    // 第九轮 D6（v1-B2）：弱网（设备一直算「在线」）不会发 online，回到前台、每 20 秒也自动再试一次
    const vis = () => { if (document.visibilityState === 'visible' && navigator.onLine) retry(); };
    document.addEventListener('visibilitychange', vis);
    const t = setInterval(() => { if (navigator.onLine) retry(); }, 20_000);
    return () => { window.removeEventListener('online', retry); document.removeEventListener('visibilitychange', vis); clearInterval(t); };
  }, [retry, auto]);
  return (
    <p className="alm-state is-error" role="alert">
      这一页没打开：网络可能断了或太慢，连上网会自动再试。<button type="button" onClick={retry}>重试</button>
    </p>
  );
}

/**
 * 按需加载的栏目：没取到时显示 ChunkFailed；连上网或点「重试」只重新取这一块，不整页重载
 * （第五轮 M-19：原来连网就整页重载，和刚点的栏目抢，落回断网时那一页）。只是这一块没取到的，再取能成（Chromium、WebKit 实测）。
 */
const reload = () => location.reload();
/** preload：先在空闲时取好；取好以后直接画，不再经过 Suspense（第六轮 J-06：React 收起 Suspense 占位至少要 300ms，点进去仍先停在「正在打开…」）。 */
/** wait：这一块到之前先占着的位置，和它本身一样高（不给就写「正在打开…」），免得到了以后把下面顶开。 */
/**
 * 第一眼用不到的一块：没存过东西的人这时本来就没有它，画完再取，到了才出来；存过东西的在开页前取好（App.tsx prepareFirstPage），一次画全。
 * 取不到时：有自己东西的才说一声、给重试，别的人不提。
 */
export function late<P extends object>(load: () => Promise<ComponentType<P>>, wait: ReactNode = null /* 谁都有的那几块先占着高，到了不推别的 */) {
  const R = lazyRetry(load);
  function Late(props: P) {
    const [go, setGo] = useState(eager), [soft] = useState(!go);
    useEffect(() => (go ? undefined : afterFirstView(() => setGo(true))), [go]);
    const { Component: C, error } = R.useChunk(go, soft);
    return C ? <C {...props} /> : (wait || ownStuff()) && error || wait;
  }
  whenOwn(R.preload);
  return Late;
}
export function lazyRetry<P extends object>(load: () => Promise<ComponentType<P>>, name?: string, wait?: ReactNode | ((p: P, error: ReactNode) => ReactNode)) {
  // 预取、实际挂载和多个实例共享同一次请求。失败不缓存，重试只重取这个模块。
  let ready: ComponentType<P> | null = null;
  let pending: Promise<void> | undefined;
  let begin = () => {};
  /** soft：第一眼用不到的，排队取；排着队时有人正要用，马上取。 */
  const request = (soft = false) => {
    if (!pending) {
      let going = false;
      const p = new Promise<void>((ok, no) => { begin = () => { if (!going) { going = true; load().then((c) => { ready = c; ok(); }).catch(no); } }; });
      chunkLoading(pending = p.finally(() => { pending = undefined; }));
      if (soft) inTurn(() => { begin(); return p; });
    }
    if (!soft) { begin(); hurry(pending); }
    return pending;
  };
  function useChunk(active = true, soft = false) {
    const [attempt, again] = useReducer((n: number) => n + 1, 0);
    const [failed, setFailed] = useState<{ attempt: number; offline: boolean } | null>(null);
    const [, refresh] = useReducer((n: number) => n + 1, 0);
    const R = ready;
    // 已显示加载提示时，模块到达后直接更新。避免 Suspense 继续保留提示约 300ms。
    useLayoutEffect(() => {
      if (R || !active) return;
      let live = true;
      if (ready) refresh();
      // 点「加到日历」「用邮箱寄出」这一下，iPhone 会把正在取的一起掐断：不到一秒自己再取一回，还不行才说
      else void request(soft && !attempt).catch((e) => {
        if (!live || !navigator.onLine) throw e;
        return new Promise((r) => setTimeout(r, 600)).then(() => { if (live) return request(); });
      }).then(() => { if (live) refresh(); }, () => {
        if (!live) return;
        const offline = !navigator.onLine;
        if (!offline && attempt) reload();
        setFailed({ attempt, offline });
      });
      return () => { live = false; };
    }, [R, attempt, active]);
    return {
      Component: R,
      error: failed?.attempt === attempt ? <ChunkFailed retry={again} auto={failed.offline} /> : null,
    };
  }
  function Retry(props: P) {
    const { Component: R, error } = useChunk();
    if (R) return <R {...props} />;
    if (typeof wait === 'function') return wait(props as P, error);
    return error ?? wait ?? <Opening name={name === '今日黄历' && /[?&]jia=/.test(location.hash) ? '我家' : name ?? '页面'} />;
  }
  Retry.useChunk = useChunk;
  Retry.preload = () => ready ? Promise.resolve() : request().catch(() => {});
  return Retry;
}
