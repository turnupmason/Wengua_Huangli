/**
 * 让真 Safari（iOS 模拟器里那个）自己把每一屏走一遍：e2e/screens.cjs 的 44 屏、e2e/results/ 的结果页，走法原样搬过去，
 * 在它里面放资料、拨钟、点到结果，跑 line-start、word-split、typo-audit、tap-center 的量法（和本机查的是同一段代码），一屏一屏往下滚让外面截图。
 * 只在开发服务器上、设了 HUANGLI_WALK_OUT=<目录> 时才有（vite.config.ts），构建产物里没有。
 * 打开 /?walk=0&set=<这一套的名字>[&fs=超大][&shots=1 只截头一屏|2 从头截到尾][&only=名字含,…][&step=2]，它自己一屏接一屏走到「完」。
 * 结果：<目录>/结果-<套>.txt。截图：<目录>/要截.txt 每行一个文件名，外面截好第 N 行就建一个空文件 <目录>/截好/N（见 ios-walk.sh、local.cjs）。
 */
const fs = require('fs'), path = require('path');
const E2E = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(E2E, f), 'utf8');
const bundle = () => {
  const files = fs.readdirSync(path.join(E2E, 'results')).filter((f) => f.endsWith('.cjs'));
  const defs = [...['screens.cjs', 'result-audit.cjs', 'line-start.cjs', 'word-split.cjs', 'typo-audit.cjs', 'tap-center.cjs', 'box-out.cjs'].map((f) => [f, f]), ...files.map((f) => [f, 'results/' + f])]
    .map(([k, f]) => `${JSON.stringify(k)}: function (module, exports, require, process, __dirname) {\n${read(f)}\n}`).join(',\n');
  return `(() => { const FILES = ${JSON.stringify(files)}, TIDY = ${JSON.stringify(fs.readFileSync(path.join(E2E, '../src/ui/tidy.tsx'), 'utf8'))}, DEFS = {\n${defs}\n};\n${fs.readFileSync(path.join(__dirname, 'page.js'), 'utf8')}\n})();`;
};
const plugin = (dir) => ({
  name: 'huangli-safari-walk', apply: 'serve', enforce: 'pre', // 赶在接口那几个处理函数前面，跨源的头才加得上
  transformIndexHtml: { order: 'post', handler: () => [{ tag: 'script', attrs: { src: '/__walk/boot.js' }, injectTo: 'head-prepend' }] },
  configureServer(server) {
    fs.mkdirSync(path.join(dir, '截好'), { recursive: true }); let n = 0;
    // 装进 App 的那一份页面在 capacitor://localhost，回结果、问接口都是跨源
    server.middlewares.use((req, res, next) => { if (req.headers.origin !== 'capacitor://localhost') return next(); res.setHeader('Access-Control-Allow-Origin', req.headers.origin); res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type'); if (req.method !== 'OPTIONS') return next(); res.statusCode = 204; res.end(); });
    server.middlewares.use('/__walk', async (req, res) => {
      const u = new URL(req.url, 'http://x'), end = (code, body = '') => { res.statusCode = code; res.setHeader('Cache-Control', 'no-store'); res.end(body); };
      if (u.pathname === '/boot.js') { res.setHeader('Content-Type', 'text/javascript; charset=utf-8'); return end(200, bundle()); }
      const body = []; for await (const c of req) body.push(c);
      if (u.pathname === '/out') { fs.appendFileSync(path.join(dir, `结果-${u.searchParams.get('set')}.txt`), Buffer.concat(body).toString('utf8') + '\n'); return end(204); }
      if (u.pathname === '/shot') { const k = ++n; fs.appendFileSync(path.join(dir, '要截.txt'), u.searchParams.get('f').replace(/[\\/:*?"<>|\s]+/g, '_') + '\n'); for (let i = 0; i < 200 && !fs.existsSync(path.join(dir, '截好', String(k))); i++) await new Promise((r) => setTimeout(r, 100)); return end(204); }
      return end(404);
    });
  },
});
module.exports = { plugin, bundle };
// 装进 App 包：node e2e/safari/walk.cjs <App.app/public> '<查询串，如 walk=0&set=App&shots=2>'（页面要用 VITE_API_BASE=http://127.0.0.1:5198 打的包）
if (require.main === module) {
  const [,, pub, qs] = process.argv, html = path.join(pub, 'index.html'), s = fs.readFileSync(html, 'utf8');
  fs.writeFileSync(path.join(pub, '__walk0.js'), `window.__WALK = ${JSON.stringify(qs)};`); fs.writeFileSync(path.join(pub, '__walk.js'), bundle());
  if (!s.includes('__walk0.js')) { const t = s.replace(/<head>/, '<head><script src="/__walk0.js"></script><script src="/__walk.js"></script>'); if (t === s) throw new Error('没找到 <head>'); fs.writeFileSync(html, t); }
}
