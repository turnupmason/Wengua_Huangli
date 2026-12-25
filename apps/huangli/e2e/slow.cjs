// 慢网首屏：node e2e/slow.cjs <构建后的地址> [正则] [--wf 列出每个请求]
// 头一回来（没有缓存、没有离线外壳），chromium、手机 CPU 慢 4 倍。量「正文」＝这一页自己的标题下面有字、有要填的框或能点的；4G 2.5 秒、3G 8 秒内算过
// 线上是 HTTP/2（几十个小包一条线一起下），本机 http/1.1 一次只能六个、量出来偏慢：这里起一个只在本机的 HTTP/2 转发，证书当场生成、用完删掉
const { chromium } = require('playwright'); const http = require('http'), http2 = require('http2'), fs = require('fs'), os = require('os'), path = require('path');
const to = new URL(process.argv[2]), base = `https://127.0.0.1:6584${to.pathname.replace(/\/$/, '')}`, only = new RegExp(process.argv[3] || ''), wf = process.argv.includes('--wf');
const NET = [['4G', 150, 1.6e6, 750e3, 2500], ['3G', 400, 400e3, 200e3, 8000]];
const TOOLS = 'qiming hehun jiemeng riqi wojia zuoxiang nianjing menshui zuoqi xiaoliuren chuxing benming suyao guansha donggong zhanyan yingqin anzao xiufang shendan wenchang'.split(' ');
const PAGES = [['今日', '#/today'], ['选日子', '#/pick'], ['选日子-理发', '#/pick?e=titou'], ['选日子-搬家', '#/pick?e=banjia'], ['日课单', '#/pro'], ['典籍', '#/dianji'], ['推算', '#/tuisuan'], ...TOOLS.map((t) => [`推算-${t}`, `#/tuisuan/${t}`])];
// 没有先摆第一屏的那些门：分享链接、专题页点进来的别的事、繁体、别的时区、平板、电脑、存过资料的
const DAY = new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10), M = DAY.slice(0, 7), JIA = { 'huangli.jia.v2': JSON.stringify({ cur: 0, sets: [{ id: 'a', name: '我家', birth: '1990-05-06' }] }), 'huangli.fs': '标准' };
PAGES.push(['门-朋友发的开业', `s/kaiye/${DAY}`], ['门-朋友发的今日', `s/today/${DAY}`], ['门-链接今日', `#/today?d=${DAY}`], ['门-链接搬家', `#/pick?e=banjia&m=${M}&d=${DAY}`], ...['qiyue', 'kaiye', 'chuxing', 'jiaqu', 'zhuangxiu'].map((e) => [`门-${e}`, `#/pick?e=${e}`]),
  ['门-繁体今日', '#/today', { locale: 'zh-TW', timezoneId: 'Asia/Taipei' }], ['门-东京今日', '#/today', { timezoneId: 'Asia/Tokyo' }], ['门-东京选日子', '#/pick', { timezoneId: 'Asia/Tokyo' }],
  ['门-平板今日', '#/today', { viewport: { width: 820, height: 1180 } }], ['门-电脑今日', '#/today', { viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false }],
  ['门-有资料今日', '#/today', { ls: JIA }], ['门-有资料开业', '#/pick?e=kaiye', { ls: JIA }]);
function front() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'slow-')), k = path.join(d, 'k.pem'), c = path.join(d, 'c.pem');
  require('child_process').execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '2', '-subj', '//CN=127.0.0.1'], { stdio: 'ignore' });
  const s = http2.createSecureServer({ key: fs.readFileSync(k), cert: fs.readFileSync(c), allowHTTP1: true }, (q, r) => {
    const h = Object.fromEntries(Object.entries(q.headers).filter(([n]) => n[0] !== ':'));
    const x = http.request({ host: to.hostname, port: to.port, method: q.method, path: q.url, headers: { ...h, host: to.host } }, (a) => { const { connection, 'transfer-encoding': te, 'keep-alive': ka, ...o } = a.headers; void connection; void te; void ka; const gz = /json/.test(o['content-type'] ?? '') && !o['content-encoding']; if (gz) { delete o['content-length']; o['content-encoding'] = 'gzip'; } r.writeHead(a.statusCode, o); (gz ? a.pipe(require('zlib').createGzip()) : a).pipe(r); }); // 线上接口也压过
    x.on('error', () => { try { r.writeHead(502); r.end(); } catch { /* 页面已经关了 */ } }); q.pipe(x);
  });
  const spki = require('crypto').createHash('sha256').update(new (require('crypto').X509Certificate)(fs.readFileSync(c)).publicKey.export({ type: 'spki', format: 'der' })).digest('base64'); // 只认这一张：整个不查证书的话，浏览器连缓存也不用了
  fs.rmSync(d, { recursive: true });
  return new Promise((ok) => s.listen(6584, '127.0.0.1', () => ok([s, spki])));
}
(async () => {
  const [srv, spki] = await front(), b = await chromium.launch({ args: [`--ignore-certificate-errors-spki-list=${spki}`] }); let bad = 0;
  for (const [name, hash, { ls, ...how } = {}] of PAGES.filter(([n]) => only.test(n))) {
    const out = [];
    for (const [net, latency, down, up, limit] of NET) {
      const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Shanghai', locale: 'zh-CN', serviceWorkers: 'block', ...how });
      if (ls) await ctx.addInitScript((o) => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, ls);
      const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: down / 8, uploadThroughput: up / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const rq = {}; let t0 = 0;
      cdp.on('Network.requestWillBeSent', (e) => { t0 ||= e.timestamp; rq[e.requestId] = { u: e.request.url.replace(base, ''), s: e.timestamp - t0 }; });
      cdp.on('Network.loadingFinished', (e) => { const r = rq[e.requestId]; if (r) { r.e = e.timestamp - t0; r.n = e.encodedDataLength; } });
      await page.addInitScript(() => {
        const see = () => {
          if (/\/s\//.test(location.pathname) && !window.__land && document.querySelector('.card .day')?.checkVisibility()) console.log(`先看到 ${window.__land = Date.now()}`);
          const m = document.querySelector('.app main');
          if (m && !window.__body) {
            const h = [...m.querySelectorAll('h1, h2')].find((x) => x.checkVisibility() && x.innerText.trim()), text = m.innerText;
            if (h && text.length > 40 && !/正在(打开|加载|读)/.test(text) && [...m.querySelectorAll('input, select, textarea, button, a')].filter((x) => x.checkVisibility()).length > 1) window.__body = performance.now();
          }
          requestAnimationFrame(see);
        };
        requestAnimationFrame(see);
      });
      const t = Date.now(); let land = 0; page.on('console', (m) => { land ||= +(/^先看到 (\d+)/.exec(m.text())?.[1] ?? 0); }); await page.goto(`${base}/${hash}`, { waitUntil: 'commit' });
      const body = await page.waitForFunction(() => window.__body, null, { timeout: 60000 }).then(async (x) => (await x.jsonValue(), land ? land - t : Math.round(await x.jsonValue())), () => 0), app = land && Date.now() - t;
      const done = Object.values(rq).filter((r) => r.e && r.e * 1000 <= body + 50), ok = body && body <= limit; bad += !ok;
      out.push(`${net} ${(body / 1000).toFixed(1)} 秒${ok ? '' : ' ✗'}${app ? `看到好不好，${(app / 1000).toFixed(1)} 秒进 App` : ''}（${Math.round(done.reduce((a, r) => a + r.n, 0) / 1024)} KB）`);
      if (wf) for (const r of Object.values(rq)) console.log(`   ${net} ${r.s.toFixed(2)}–${r.e?.toFixed(2) ?? '…'}  ${r.n ? Math.round(r.n / 1024) : '-'} KB  ${r.u.slice(0, 90)}`);
      await ctx.close();
    }
    console.log(`${/✗/.test(out.join()) ? '✗' : '✓'} ${name}｜${out.join('｜')}`);
  }
  await b.close(); srv.close(); srv.closeAllConnections?.(); console.log(bad ? `${bad} 处超时` : '都够快'); process.exitCode = bad ? 1 : 0;
})();
