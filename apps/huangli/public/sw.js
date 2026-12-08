/*
 * 问卦•黄历离线外壳（第三轮 M-02，y4：断网时今日宜忌全没了）。
 * 只存网页本身：页面、带哈希的 JS/CSS、图标。接口 /api/ 与典籍 /kb/ 不经这里（会员内容不进缓存）；
 * 撕页与时辰另存在本机（src/services/api.ts 的 localStorage），所以断网也能看存过的几天。
 * 页面、图标先上网、失败再用缓存（发版后不会卡在旧页面）；带哈希的构建文件内容不变，先用缓存。只在正式构建里注册（main.tsx）。
 */
const CACHE = 'huangli-shell-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const put = (req, res) => {
  if (res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || /\/(api|kb)\//.test(url.pathname)) return;
  if (/\/assets\/[^/]+-[\w-]{8,}\.\w+$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => put(req, res))));
    return;
  }
  e.respondWith(
    fetch(req)
      .then((res) => put(req, res))
      .catch(() =>
        caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match(self.registration.scope) : undefined)).then((r) => r || Response.error()),
      ),
  );
});
