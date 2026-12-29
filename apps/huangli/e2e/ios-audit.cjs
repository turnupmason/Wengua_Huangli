/**
 * iOS 壳内逐页逐折叠检查（2026-12-21 创始人「iOS 每页每个折叠也逐个点开查一遍」）。
 * 在真 WKWebView（Capacitor 原生壳）里走今日、选日子（每件事 × 几天）、推算各工具（填好提交）、日课单（建虚构入宅日课到定稿）、典籍逐本，
 * 每页把折叠一个一个点开，查空折叠、套话拼接痕迹（与 e2e/fold-content.cjs 同一段页内检查）、页面被撑宽、脚本报错，结果逐页写进结果文件（JSON 每行一页）。
 * 做法：本服务器发检查用构建（静态 dist，往 index.html 注入检查脚本），/api、/kb 转给开发服务器（会员或免费）。
 *   1. 开发服务器：HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 5871
 *   2. 检查用构建：VITE_API_BASE=http://127.0.0.1:5893 npx vite build --mode app --outDir <目录>
 *   3. node e2e/ios-audit.cjs <目录> 5893 <结果.jsonl> [jia]   （AU_API=免费开发服务器地址、AU_DAYS=天数）
 *   4. 临时把 ios/App/App/capacitor.config.json（cap sync 生成、不入库）加 "server": {"url": "http://127.0.0.1:5893", "cleartext": true}，xcodebuild 后在模拟器启动；
 *      跑完 `npm run ios:sync` 恢复正式配置再编。最后一行是 {"done":true}。
 */
const { createServer, request } = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const [dist, port, out, jia] = process.argv.slice(2);
const api = process.env.AU_API || 'http://127.0.0.1:5871';
const shared = fs.readFileSync(path.join(__dirname, '../src/domain/almanacShared.ts'), 'utf8');
const hidden = new Set((/HIDDEN_EVENTS[^=]*=\s*\[([^\]]*)\]/.exec(shared)?.[1] ?? '').match(/'(\w+)'/g)?.map((s) => s.slice(1, -1)) ?? []);
const events = [...shared.slice(shared.indexOf('EVENT_LIST'), shared.indexOf('SHOW_LABEL')).matchAll(/id: '(\w+)'/g)].map((m) => m[1]).filter((id) => !hidden.has(id));
const DAYS = Number(process.env.AU_DAYS || 3);
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const add = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const Q = [];
for (let i = 0; i < DAYS; i++) Q.push({ h: `/today?d=${add(today, i * 5)}`, r: '.leaf' });
for (const e of events) for (let i = 0; i < DAYS; i++) { const d = add(today, i * 7 + 1); Q.push({ h: `/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}${e === 'jiaqu' ? '&b=卯&g=辰' : ''}`, r: '.alm-verdict, .alm-day, .leaf-sum' }); }
Q.push({ h: '/pro', r: 'main' }, { h: '/dianji', r: 'main' }, { h: '/tuisuan', r: '.dj-tools a' });
const routes = JSON.parse(process.env.AU_ROUTES || fs.readFileSync(path.join(__dirname, 'ios-audit-routes.json'), 'utf8')); // 推算工具、典籍各本的地址：照 /tuisuan、/dianji 页上的链接（换了就重收）
for (const t of routes.tools) Q.push({ h: t, r: 'main' }, { h: t, r: 'form.pro-form button[type=submit]', k: 'tool' });
Q.push({ h: '/pro', r: 'main', k: 'pro' });
for (const b of routes.books) Q.push({ h: b, r: 'main' });
// 页内检查与 fold-content.cjs 同一段（emptyFolds 的 page.evaluate 函数体）
const fc = fs.readFileSync(path.join(__dirname, 'fold-content.cjs'), 'utf8');
const fa = fc.indexOf('page.evaluate(async () => {') + 'page.evaluate('.length;
const foldFn = fc.slice(fa, fc.indexOf('\n});\n', fa) + 2);
const audit = `(() => {
const Q = ${JSON.stringify(Q)};
const JIA = ${jia ? 'true' : 'false'};
const post = (o) => fetch('/__audit/report', { method: 'POST', body: JSON.stringify(o) }).catch(() => {});
const errs = [];
addEventListener('error', (e) => errs.push(String(e.message || e)));
addEventListener('unhandledrejection', (e) => errs.push('rej ' + String(e.reason && e.reason.message || e.reason)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (sel, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { const el = document.querySelector(sel); if (el) return el; await sleep(200); } return null; };
const emptyFolds = ${foldFn};
const setVal = (el, v) => { const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
const byText = (sel, t) => [...document.querySelectorAll(sel)].find((x) => x.textContent.includes(t));
const go = (i) => { sessionStorage.setItem('au.i', String(i)); if (i >= Q.length) { post({ done: true }); document.title = 'AUDIT DONE'; return; } location.replace(location.pathname + '#' + Q[i].h); setTimeout(() => location.reload(), 30); };
async function check(tag) {
  let bad; try { bad = await emptyFolds(); } catch (e) { bad = ['（检查中断：' + String(e).slice(0, 60) + '）']; }
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('页面变宽 ' + document.documentElement.scrollWidth + '/' + innerWidth);
  return { tag, bad, words: window.__fcWords || [] };
}
async function run() {
  if (sessionStorage.getItem('au.i') === null) {
    if (JIA && !localStorage.getItem('huangli.jia.v2') && !localStorage.getItem('huangli.jia.v1')) localStorage.setItem('huangli.jia.v1', JSON.stringify({ birth: '1985-06-12', nvBirth: '1987-03-08', shan: '子' }));
    post({ start: true, n: Q.length, ua: navigator.userAgent, w: innerWidth, native: !!window.Capacitor?.isNativePlatform?.() }); return go(0);
  }
  const i = Number(sessionStorage.getItem('au.i'));
  if (i >= Q.length) return;
  const q = Q[i];
  const res = [];
  const ok = await waitFor(q.r);
  if (!ok) res.push({ tag: '', bad: ['没等到 ' + q.r], words: [] });
  await sleep(600);
  if (q.k === 'tool' && ok) {
    for (const s of document.querySelectorAll('form.pro-form select')) if (s.value === '' && s.options.length > 1) { setVal(s, s.options[1].value); }
    for (const inp of document.querySelectorAll('form.pro-form input[type=text], form.pro-form input:not([type]):not([inputmode=numeric]), form.pro-form textarea')) if (!inp.disabled && !inp.value) setVal(inp, '梦见大水');
    for (const inp of document.querySelectorAll('form.pro-form input[type=date]')) if (!inp.value) setVal(inp, '2015-05-01');
    await sleep(200);
    document.querySelector('form.pro-form button[type=submit]').click();
    const t = Date.now(); while (Date.now() - t < 30000) { const x = document.querySelector('.dj-result')?.innerText.trim(); if ((x && !/^正在|^加载中/.test(x)) || document.querySelector('.dj-field-err')?.innerText.trim()) break; await sleep(300); }
    res.push(await check('提交后'));
  } else if (q.k === 'pro' && ok) {
    const nb = byText('button, a', '新建：入宅日课');
    if (nb) {
      nb.click(); await sleep(800);
      const ask = byText('button', '替客户出单'); if (ask) { ask.click(); await sleep(500); }
      await waitFor('#pro-info', 20000);
      const field = (label) => { const l = byText('.pro-form label', label); return l && l.querySelector('input:not([type=checkbox]), select, textarea'); };
      for (const [l, v] of [['馆号', '某某堂'], ['师傅署名', '某师傅'], ['写给谁', '甲先生（虚构）'], ['客户称呼', '甲先生（虚构）']]) { const f = field(l); if (f) setVal(f, v); }
      if (await waitFor('.pro-cands li', 40000)) {
        await sleep(800);
        res.push(await check('候选'));
        const pick = [...document.querySelectorAll('.pro-cands li')][0] && [...document.querySelectorAll('.pro-cands li')][0].querySelector('button'); const ding = byText('.pro-cands li button', '定为此日'); (ding || pick)?.click();
        await sleep(800);
        const sure = document.querySelector('label.pro-sure input'); if (sure && !sure.checked) sure.click();
        await sleep(300);
        document.querySelector('.pro-final')?.click();
        await waitFor('.pro-versions li', 20000); await sleep(800);
        res.push(await check('定稿后'));
      } else res.push({ tag: '', bad: ['日课候选没出来'], words: [] });
    } else res.push({ tag: '', bad: ['找不到新建入宅日课'], words: [] });
  } else if (ok) res.push(await check(''));
  await post({ i, h: q.h, k: q.k || '', res, errs: errs.splice(0) });
  go(i + 1);
}
if (document.readyState === 'complete') setTimeout(run, 300); else addEventListener('load', () => setTimeout(run, 300));
})();`;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/__audit/report') {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { fs.appendFileSync(out, b + '\n'); res.end('ok'); });
    return;
  }
  if (u.pathname === '/__audit.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); res.end(audit); return; }
  if (/^\/(api|kb)\//.test(u.pathname)) {
    const a = new URL(api);
    const p = request({ host: a.hostname, port: a.port, path: req.url, method: req.method, headers: { ...req.headers, host: `${a.hostname}:${a.port}` } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    req.pipe(p); p.on('error', () => { res.statusCode = 502; res.end(); });
    return;
  }
  let f = path.join(dist, decodeURIComponent(u.pathname));
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch { f = path.join(dist, 'index.html'); }
  try {
    let b = fs.readFileSync(f);
    if (f.endsWith('index.html')) b = Buffer.from(b.toString().replace('</body>', '<script src="/__audit.js"></script></body>'));
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b);
  } catch { res.statusCode = 404; res.end(); }
}).listen(Number(port), '127.0.0.1', () => console.log('ready', port, 'queue', Q.length));
