/**
 * 把 App 那一版（vite build --mode app）放到本机浏览器里看：发静态文件，/api、/kb 转给开发服务器，登录服务用假的（不碰真账号）。
 *   1. 开发服务器：HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 6441（免费的另开一个 6442）
 *   2. 出包：VITE_API_BASE=http://127.0.0.1:6443 VITE_SUPABASE_URL=http://127.0.0.1:6443/__sb VITE_REVENUECAT_IOS_KEY=appl_test npx vite build --mode app --outDir <目录>
 *   3. node e2e/app-serve.cjs <目录> 6443        AU_API=会员开发服务器  AU_FREE=免费开发服务器（请求带 cookie au=free 的走它）
 * 浏览器里没有刘海和底部横条：样式里的 env(safe-area-inset-*) 换成实数再发（默认上 62、下 34，即 iPhone 17；SAFE=上,下,左,右 或 cookie safe=上,下,左,右 改）。
 * 装成原生壳的办法在 e2e/screens.cjs 的 NATIVE（APP=1 时 open() 自动装上）。
 */
const { createServer, request } = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const [dist, port = '6443'] = process.argv.slice(2);
const API = process.env.AU_API || 'http://127.0.0.1:6441', FREE = process.env.AU_FREE || 'http://127.0.0.1:6442';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const SAFE0 = process.env.SAFE || '62,34,0,0';
const safe = (css, cookie) => { const [top, bottom, left = 0, right = 0] = (/(?:^|;\s*)safe=([\d,]+)/.exec(cookie || '')?.[1] ?? SAFE0).split(','); const v = { top, bottom, left, right }; return css.replace(/env\(\s*safe-area-inset-(top|bottom|left|right)\s*(?:,[^()]*)?\)/g, (_, k) => `${v[k]}px`); };
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/__sb/')) { // 假的登录服务：只认 e2e/screens.cjs 里那个虚构账号
    res.writeHead(req.method === 'OPTIONS' ? 204 : 200, { ...CORS, 'Content-Type': 'application/json' });
    if (u.pathname.endsWith('/signup')) return res.end(JSON.stringify({ access_token: 'jia.ni.ming', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 9e8, refresh_token: 'jia', user: { id: 'qa-guest', is_anonymous: true, app_metadata: {}, user_metadata: {}, aud: 'authenticated' } })); // 没登录就付款时建的匿名身份
    return res.end(u.pathname.endsWith('/user') ? JSON.stringify({ id: 'qa-app', email: 'jia@example.test', app_metadata: { provider: 'email' }, user_metadata: {}, aud: 'authenticated' }) : '{}');
  }
  if (/^\/(api|kb)\//.test(u.pathname)) {
    const a = new URL(/(^|;\s*)au=free/.test(req.headers.cookie || '') ? FREE : API);
    const p = request({ host: a.hostname, port: a.port, path: req.url, method: req.method, headers: { ...req.headers, host: a.host } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    req.pipe(p); p.on('error', () => { res.statusCode = 502; res.end(); });
    return;
  }
  let f = path.join(dist, decodeURIComponent(u.pathname));
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch { f = path.join(dist, 'index.html'); }
  try { let b = fs.readFileSync(f); if (/\.(css|html)$/.test(f)) b = Buffer.from(safe(b.toString(), req.headers.cookie)); res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(b); } catch { res.statusCode = 404; res.end(); }
}).listen(Number(port), '127.0.0.1', () => console.log('ready', port));
