/*
 * 问卦•黄历离线外壳（第三轮 M-02，y4：断网时今日宜忌全没了）。
 * 只存网页本身：页面、带哈希的 JS/CSS、图标。接口 /api/ 与典籍 /kb/ 不经这里（会员内容不进缓存）；
 * 撕页与时辰另存在本机（src/services/api.ts 的 localStorage），所以断网也能看存过的几天。
 * 页面、图标先上网、失败再用缓存（发版后不会卡在旧页面）；带哈希的构建文件内容不变，先用缓存。只在正式构建里注册（main.tsx）。
 * 第四轮 M-04：安装时就预存外壳（首屏页面与 JS/CSS），第一次打开、第二天断网也能开；
 * M-05：页面空闲后发 'rest'，再存其余栏目（出日课、推算、典籍）的 JS/CSS，不和首屏抢带宽（M-10）。
 * BUILD、CORE、PICK、REST 由 vite.config.ts 的 swAssets 在构建时填入；开发服务器不注册本文件。
 */
const BUILD = 'dev';
const CORE = [];
const PICK = [];
const REST = [];
const CACHE = `huangli-shell-${BUILD}`;

self.addEventListener('install', (e) => {
  // 首次安装允许边用边存。升级时若缺入口资源，保留上一版，避免激活后清空唯一能离线打开的版本。
  e.waitUntil(caches.open(CACHE).then((c) => {
    if (self.registration.active) return c.addAll(['./', ...CORE, ...PICK]);
    // 首次安装时，单个图标、详情或选日分包中断不应拖住整套离线入口。
    // 主入口仍整批写入；可选资源独立保存，超时只取消本次预存。升级仍按上面的整批校验。
    const essential = CORE.filter(file => /\.(js|css)$/.test(file));
    const extra = [...CORE.filter(file => !essential.includes(file)), ...PICK];
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const optional = Promise.allSettled(extra.map(file => c.add(new Request(
      new URL(file, self.registration.scope), { signal: ctrl.signal },
    )))).finally(() => clearTimeout(timer));
    return Promise.allSettled([c.addAll(['./', ...essential]), optional]);
  }).catch((err) => {
    if (self.registration.active) throw err;
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('huangli-shell-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
let filling;
let pickIntent;
self.addEventListener('message', (e) => {
  // 仅接受同源黄历介绍页、专题页发来的同版提示。只存路径，不保存参数或用户信息。
  if (e.data?.type === 'pick-intent' && e.data.build === BUILD && e.source?.url) {
    const from = new URL(e.source.url);
    if (from.origin === self.location.origin && (from.pathname === '/huangli/' || from.pathname.startsWith('/huangli/zeri/'))) {
      pickIntent = { path: from.pathname, until: Date.now() + 10000 };
    }
    return;
  }
  if (e.data !== 'rest') return;
  // 其他频道只在后台填缓存。一次最多两个低优先级请求，避免占满切页时的下载队列。
  if (!filling) filling = caches.open(CACHE).then(async (c) => {
    let next = 0;
    const fill = async () => {
      while (next < REST.length) {
        const file = REST[next++];
        try {
          if (await c.match(file, { ignoreVary: true })) continue;
          const controller = new AbortController();
          const deadline = setTimeout(() => controller.abort(), 15000);
          try {
            await c.add(new Request(new URL(file, self.registration.scope), {
              priority: 'low', signal: controller.signal,
            }));
          } finally { clearTimeout(deadline); }
        } catch { /* 单个可选文件失败仍继续预存其他频道 */ }
      }
    };
    await Promise.all([fill(), fill()]);
  }).finally(() => { filling = undefined; });
  e.waitUntil(filling);
});

const put = (req, res) => {
  if (res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
  }
  return res;
};

// Cache Storage 由浏览器单独调度，打开库和查找文件都有可能一直不返回。
// 命中仍然零网络，未命中不等定时器。只有查询卡住时才允许当前请求走网络。
const waiting = Symbol('waiting');
function within(read, ms, fallback) {
  let timer;
  const deadline = new Promise(resolve => { timer = setTimeout(() => resolve(fallback), ms); });
  return Promise.race([read, deadline]).finally(() => clearTimeout(timer));
}

async function cacheFirst(req, read, store) {
  const cached = await within(read, 250, waiting);
  if (cached !== waiting) return cached || fetch(req).then(store);

  // 本地查询迟到也能先完成。只有缓存胜出才取消网络，不能中断已经交给页面的响应正文。
  const ctrl = new AbortController();
  const network = fetch(req, { signal: ctrl.signal });
  const hit = read.then(value => value ? { cached: value } : network);
  try {
    const response = await Promise.race([network, hit]);
    if (response.cached) {
      ctrl.abort();
      return response.cached;
    }
    if (!response.ok) return (await within(read, 2000)) || response;
    return store(response);
  } catch (error) {
    const late = await within(read, 2000);
    if (late) return late;
    throw error;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || /\/(api|kb|daily)\//.test(url.pathname)) return;
  if (url.href.startsWith(self.registration.scope) && /\/assets\/[^/]+-[\w-]{8,}\.\w+$/.test(url.pathname)) {
    // ignoreVary：预存时的请求没带 Origin，页面里的 module 脚本带了；服务器回 Vary: Origin 时就对不上（第四轮 M-04 实测）
    // 第七轮 k16、w1：第一次打开时外壳还没接管、字体分片没存；断网刷新时上网失败，回空的 504（字体退回系统字），不能让 respondWith 抛异常或回 Response.error()（WebKit 都记成页面错误，正式站 176 条）
    const saved = caches.match(req, { ignoreVary: true }).catch(() => undefined);
    e.respondWith(cacheFirst(req, saved, res => put(req, res)).catch(() => new Response('', { status: 504, statusText: 'offline' })));
    return;
  }
  // 只让应用入口回到同版本的外壳。不要缓存带登录参数的导航，也不要接管官网或其他产品的页面。
  if (req.mode === 'navigate') {
    const root = new URL(self.registration.scope);
    if (url.pathname !== root.pathname && url.pathname !== root.pathname + 'index.html') return;
    const saved = caches.open(CACHE).then(c => c.match(root.href, { ignoreVary: true })).catch(() => undefined);
    // 同版入口的单次短期提示只用于普通跨页打开。刷新、显式文件路径、登录回调仍先访问网络。
    if (pickIntent && Date.now() < pickIntent.until && url.pathname === root.pathname && !url.search &&
        req.cache === 'default' && req.referrer && req.referrer.startsWith(root.origin + '/') &&
        new URL(req.referrer).pathname === pickIntent.path) {
      pickIntent = undefined;
      e.respondWith(cacheFirst(req, saved, res => res));
      return;
    }
    // 收到 200 后正文仍可能卡住或中断。仅在已有缓存时检查小型入口 HTML 是否读完，
    // 保留原响应（含策略和最终 URL），不缓存本次导航、登录参数或 API。
    const ctrl = new AbortController();
    const online = fetch(req, { signal: ctrl.signal }).then(async res => {
      if (res.status >= 500) return (await within(saved, 2000)) || res;
      if (res.status === 200 && res.headers.get('content-type')?.includes('text/html') && await within(saved, 150)) {
        await res.clone().arrayBuffer();
      }
      return res;
    }).catch(async () => (await within(saved, 2000)) || Response.error());
    // 没有已存外壳时让首次请求继续。已有外壳才结束卡住的下载。
    // 普通回访有同版本外壳时，慢连接不必阻塞首屏。登录回调和强制刷新仍优先等网络。
    const delay = url.search || req.cache === 'reload' || req.cache === 'no-cache' ? 1500 : 250;
    const fallback = new Promise(resolve => {
      const timer = setTimeout(async () => {
        const hit = await saved;
        if (hit) {
          resolve(hit);
          ctrl.abort();
        }
      }, delay);
      online.then(() => clearTimeout(timer), () => clearTimeout(timer));
    });
    e.respondWith(Promise.race([online, fallback]));
    return;
  }
  // 仅存本应用的公开图标与清单，其余同源请求（含站内跳转）不交给离线缓存。
  if (!['image', 'manifest'].includes(req.destination) || !url.href.startsWith(self.registration.scope) || url.search) return;
  e.respondWith(fetch(req).then(res => put(req, res), async () =>
    (await caches.match(req, { ignoreVary: true }).catch(() => undefined)) || Response.error()));
});
