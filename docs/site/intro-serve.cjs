// 在本机照线上的地址看介绍页：/huangli/ 是 site/huangli/index.html，图在 /huangli/img/，字体在 /huangli/app/intro/；
// /huangli/app/ 是网页版：有构建产物（apps/huangli/dist-web）就给构建产物，没有就转给开发服务器；接口、按事看吉日、更新记录也转给开发服务器。只供本机量版面、出图、跑 e2e/intro-preview.cjs，不上线。
// 用法（在仓库根目录）：
//   (cd apps/huangli && HUANGLI_DEV_ENTITLEMENT=member npx vite --host 127.0.0.1 --port 6432)   # 接口
//   node docs/site/intro-serve.cjs 6431 http://127.0.0.1:6432                                  # 打开 http://127.0.0.1:6431/huangli/
const http = require('node:http');
const { existsSync, readFileSync, statSync } = require('node:fs');
const { extname, join, normalize, resolve } = require('node:path');
const PORT = Number(process.argv[2] || 6431), APP = new URL(process.argv[3] || 'http://127.0.0.1:6432');
const root = resolve(__dirname, '../..'), site = join(root, 'site/huangli'), dist = join(root, 'apps/huangli/dist-web');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
function file(res, dir, rel) {
  const f = normalize(join(dir, rel));
  if (!f.startsWith(dir) || !existsSync(f) || !statSync(f).isFile()) return false;
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(readFileSync(f));
  return true;
}
function pass(req, res, path) {
  const up = http.request({ host: APP.hostname, port: APP.port, path, method: req.method, headers: { ...req.headers, host: APP.host } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  up.on('error', () => { res.writeHead(502); res.end('开发服务器没开'); });
  req.pipe(up);
}
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  if (p === '/huangli' || p === '/huangli/') return void file(res, site, 'index.html');
  if (p.startsWith('/huangli/img/')) return void (file(res, site, p.slice(9)) || (res.writeHead(404), res.end()));
  if (p.startsWith('/huangli/app/intro/')) return void (file(res, site, p.slice(19)) || (res.writeHead(404), res.end()));
  const api = /^\/huangli(?:\/app)?(\/api\/.*)$/.exec(p);
  if (api) return pass(req, res, api[1] + u.search);
  if (p.startsWith('/huangli/zeri')) return pass(req, res, p + u.search);
  const own = /^\/huangli\/app(\/(?:gengxin|s\/).*)$/.exec(p);
  if (own) return pass(req, res, own[1] + u.search);
  if (p.startsWith('/huangli/app/') && (file(res, dist, p.slice(13) || 'index.html') || (p.endsWith('/') && file(res, dist, 'index.html')))) return;
  if (p === '/huangli/app/pick-intent.js') { res.writeHead(200, { 'Content-Type': TYPES['.js'] }); return void res.end('/* 预取入口：构建时才生成，本机预览留空 */'); }
  if (p.startsWith('/huangli/app/')) return pass(req, res, p.slice(12) + u.search); // 没构建过：网页版用开发服务器的
  if (!p.startsWith('/huangli')) return pass(req, res, p + u.search); // 开发服务器自己的 /src、/@vite、/node_modules
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('本机预览里没有这一页：' + p);
}).listen(PORT, '127.0.0.1', () => console.log('介绍页预览 http://127.0.0.1:' + PORT + '/huangli/'));
