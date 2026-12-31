import { FIRST_PAGES } from './scripts/first-pages';
import { defineConfig, loadEnv, transformWithEsbuild, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { docsFiles } from './scripts/docsFiles';
import { slimLunar } from './scripts/slimLunar';
import { splitDecls } from './scripts/splitDecls';
import { MAX_DAY, MIN_DAY, RULESET_TAG, WHERE_KEY } from './src/domain/almanacShared';

const here = fileURLToPath(new URL('.', import.meta.url));

/** 「典籍」频道在开发服务器上直接读仓库 docs/（scripts/docsFiles.ts；构建时由 scripts/build-kb.ts 算好给 Worker）。 */

/**
 * /api/almanac 与 /api/entitlement 的开发服务器：与 Cloudflare Worker（worker/index.ts）运行同一个处理函数
 * （server/almanac.ts）。没有配置 Supabase 时，用开发开关模拟会员资格（仅限本地，从不进入构建产物）：
 *   HUANGLI_DEV_ENTITLEMENT=member   每个请求都当作会员（迁自原仓库 WENGUA_DEV_ALMANAC=member）
 *   HUANGLI_DEV_ENTITLEMENT=free     每个请求都当作免费
 *   HUANGLI_DEV_ENTITLEMENT=error    会员查询失败（验证「查询失败」状态）
 *   HUANGLI_DEV_DELAY_MS=1500        会员查询延迟（验证慢网、冷启动时序）
 *   HUANGLI_DEV_KEEP=1               打开「存到账号」（D-0041；只放内存，重开就没；不设就和正式站没开总开关时一样回 503）
 *   HUANGLI_SHARE_KEY=…              分享链接签名密钥（不设用固定的开发密钥；正式 Worker 用密钥 SHARE_SIGNING_KEY）
 */
function almanacApi(mode: string): Plugin {
  const env = loadEnv(mode, here, 'VITE_');
  // 服务端密钥只在开发服务器里用（.env 的 REVENUECAT_SECRET_KEY），不进构建产物。
  const revenueCatKey = loadEnv(mode, here, 'REVENUECAT_').REVENUECAT_SECRET_KEY || undefined;
  return {
    name: 'huangli-almanac-api',
    configureServer(server: ViteDevServer) {
      // 每天一句、日历订阅要 49 天的撕页：线上读构建时算好的，这里算过的记着（不然每次现算 5 秒，把别的请求都堵住）；改了判定代码就重算
      const leaves = new Map<string, import('./src/domain/almanacShared').AlmanacLeafData>();
      let leafAnswer: typeof import('./server/almanac').leafAnswer | undefined;
      const handler = async (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const { handleAlmanacRequest, leafAnswer: answer1 } = (await server.ssrLoadModule('/server/almanac.ts')) as typeof import('./server/almanac');
        if (leafAnswer !== answer1) { leaves.clear(); leafAnswer = answer1; }
        const leafFor = (d: string) => { const x = leaves.get(d) ?? answer1(d); leaves.set(d, x); return x; };
        const url = new URL((req as { originalUrl?: string }).originalUrl ?? req.url ?? '/', 'http://localhost');
        const asked = url.searchParams.get('d') ?? url.searchParams.get('on')?.split(',').sort()[0]; // 试用脚本的钟停在某一天：没拨日子的按问的那天算，真日期走远了也照答
        const from = /"from":"(\d{4}-\d\d-\d\d)"/.exec(Buffer.concat(chunks).toString('utf8'))?.[1] ?? url.searchParams.get('from'); // 预告同理：从已经过去的那天问起，就当今天是那天
        const now = req.headers['x-liu-now'] ? new Date(String(req.headers['x-liu-now'])) : asked ? new Date(asked) : from && Date.parse(from) < Date.now() - 864e5 ? new Date(from) : undefined; // 30 天验收拨日子用
        const { feedAnswer } = (await server.ssrLoadModule('/server/ical.ts')) as typeof import('./server/ical');
        const feed = req.method === 'GET' ? feedAnswer(url.pathname, url.searchParams, now, leafFor) : null;
        if (feed) { res.statusCode = feed.status; res.setHeader('Content-Type', feed.type); res.end(feed.body); return; }
        const dev = process.env.HUANGLI_DEV_ENTITLEMENT;
        const delay = Number(process.env.HUANGLI_DEV_DELAY_MS || 0);
        const member = dev
          ? async () => {
              if (delay) await new Promise((r) => setTimeout(r, delay));
              if (dev === 'error') throw new Error('membership');
              return dev === 'member';
            }
          : undefined;
        const answer = await handleAlmanacRequest(
          { method: req.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: (req.headers.authorization as string | undefined) ?? null, json: async () => JSON.parse(Buffer.concat(chunks).toString('utf8')), now },
          // 分享链接签名（D-0022 第 33 点）：开发服务器没设 HUANGLI_SHARE_KEY 就用固定的开发密钥（只在本地）
          { supabaseUrl: env.VITE_SUPABASE_URL ?? '', supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? '', revenueCatKey, revenueCatSandbox: true, shareKey: process.env.HUANGLI_SHARE_KEY || 'huangli-dev-share-key', ...(member ? { member } : {}) },
        );
        res.statusCode = answer.status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', answer.cache ? 'public, max-age=86400' : 'no-store');
        res.end(JSON.stringify(answer.body));
      };
      // 2026-12-12 iOS 云端第十一次：Safari 中途断开请求（openurl 换页）时 for await 读请求体抛 ECONNRESET，没接住整个开发服务器退出——接住，只结束这一个请求
      type Mw = (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: (e?: unknown) => void) => Promise<void>;
      const safe = (h: Mw) => (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: (e?: unknown) => void) => void h(req, res, next).catch(() => { if (!res.headersSent) res.statusCode = 500; res.end(); });
      server.middlewares.use('/api/almanac', safe(handler));
      server.middlewares.use('/api/entitlement', safe(handler));
      // 存到账号（D-0041，server/keep.ts）：同一个处理函数，存储换成内存；只认开发假账号的令牌
      let keep: ReturnType<typeof import('./server/keepDev').memoryKeep> | undefined;
      server.middlewares.use('/api/keep', safe(async (req, res) => {
        const { handleKeep } = (await server.ssrLoadModule('/server/keep.ts')) as typeof import('./server/keep');
        const { memoryKeep } = (await server.ssrLoadModule('/server/keepDev.ts')) as typeof import('./server/keepDev');
        keep ??= memoryKeep((a) => (a === 'Bearer dev-token' ? { sub: 'dev-user', anonymous: false } : null));
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const url = new URL((req as { originalUrl?: string }).originalUrl ?? '/', 'http://localhost');
        const r = await handleKeep(new Request(url, { method: req.method, headers: { Authorization: req.headers.authorization ?? '' }, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) }), { ...keep.env, KEEP_ON: process.env.HUANGLI_DEV_KEEP }, {}, keep.verify);
        res.statusCode = r.status;
        r.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(await r.text());
      }));
      // 按事看吉日专题页（官网 /huangli/zeri/…）：开发时 /zeri/… 与 /huangli/zeri/… 都能打开，同 worker/index.ts
      const zeri: Mw = async (req, res) => {
        const { zeriPage, zeriSitemap } = (await server.ssrLoadModule('/server/zeri.ts')) as typeof import('./server/zeri');
        const url = new URL((req as { originalUrl?: string }).originalUrl ?? req.url ?? '/', 'http://localhost');
        const path = url.pathname.replace(/^\/huangli/, '');
        if (path === '/zeri/sitemap.xml') { res.setHeader('Content-Type', 'application/xml; charset=utf-8'); res.end(zeriSitemap()); return; }
        const { status, html, to } = zeriPage(path, url.searchParams.get('lang') === 'zh-Hant');
        res.statusCode = status;
        if (to) res.setHeader('Location', to);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(((await server.ssrLoadModule('/server/typeset.ts')) as typeof import('./server/typeset')).typeset(html));
      };
      server.middlewares.use('/zeri', safe(zeri));
      server.middlewares.use('/huangli/zeri', safe(zeri));
      // 分享落地 /s/<事>/<日期>、更新记录 /gengxin，同 worker/index.ts
      const own: Mw = async (req, res) => {
        const { appPage } = (await server.ssrLoadModule('/server/sharePage.ts')) as typeof import('./server/sharePage');
        const url = new URL((req as { originalUrl?: string }).originalUrl ?? '/', 'http://localhost');
        const { cardAt } = (await server.ssrLoadModule('/server/shareCard.ts')) as typeof import('./server/shareCard');
        const card = cardAt(url.pathname);
        if (card) { res.setHeader('Content-Type', 'image/png'); res.end(Buffer.from(await card)); return; }
        const p = appPage(url)!;
        res.statusCode = p.status;
        if (p.to) res.setHeader('Location', '/');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(((await server.ssrLoadModule('/server/typeset.ts')) as typeof import('./server/typeset')).typeset(p.html));
      };
      server.middlewares.use('/s', safe(own));
      server.middlewares.use('/gengxin', safe(own));
      // iOS 模拟器真 Safari 量首屏（e2e/ios-sim-shots.sh；safaridriver 在云端连不上模拟器）：页面带 ?fold= 时把量得的位置发回这里，
      // 只在设了 HUANGLI_FOLD_OUT 的开发服务器上收，写一行到那个文件；构建产物里没有这段
      const foldOut = process.env.HUANGLI_FOLD_OUT;
      if (foldOut)
        server.middlewares.use('/__fold', safe(async (req, res) => {
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const file = req.url === '/?ready' ? foldOut + '.ready' : foldOut;
          appendFileSync(file, Buffer.concat(chunks).toString('utf8').replace(/\s*\n\s*/g, ' ') + '\n');
          res.statusCode = 204;
          res.end();
        }));
      server.middlewares.use('/api/knowledge', safe(async (req, res, next) => {
        try {
          const { handleKnowledgeRequest } = (await server.ssrLoadModule('/server/knowledge.ts')) as typeof import('./server/knowledge');
          const url = new URL((req as { originalUrl?: string }).originalUrl ?? req.url ?? '/', 'http://localhost');
          const dev = process.env.HUANGLI_DEV_ENTITLEMENT;
          const answer = await handleKnowledgeRequest(
            { method: req.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: (req.headers.authorization as string | undefined) ?? null },
            { files: docsFiles, supabaseUrl: env.VITE_SUPABASE_URL ?? '', supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? '', revenueCatKey, revenueCatSandbox: true, ...(dev ? { member: async () => dev === 'member' } : {}) },
          );
          res.statusCode = answer.status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(answer.body));
        } catch (e) {
          next(e); // 模块出错时回 500，不拖垮开发服务器
        }
      }));
    },
  };
}

/** server/data/*.jsonl（逐行 JSON 资料）按文本导入，与 Worker 的 wrangler Text 规则一致。 */
const jsonlText: Plugin = {
  name: 'huangli-jsonl-text',
  transform: (code, id) => (id.endsWith('.jsonl') ? { code: `export default ${JSON.stringify(code)};`, map: null } : undefined),
};

/** 打进页面的历法库去掉用不到的资料（scripts/slimLunar.ts）；服务器那边（ssr）照用原样。 */
/** App 首版不带小六壬、眼跳耳鸣、解梦（D-0038 第 12 条）：典籍搜索那几张问答表里说到这三项的行，打 App 包时整行去掉；scripts/check-calendar-only.ts 核 */
const calendarTables = (mode: string): Plugin => ({ name: 'huangli-calendar-tables', apply: 'build', enforce: 'pre', transform: (code, id) => (/\/mulu(?:Table|Wenda|Titles)\.ts(?:\?|$)/.test(id.replace(/\\/g, '/')) && loadEnv(mode, here, 'VITE_').VITE_CALENDAR_ONLY === '1' ? { code: code.split('\n').filter((l) => !/小六壬|掐指|掐到|掐一课|眼跳|眼皮跳|耳鸣|解梦|梦见|问过的事|我的梦|占问/.test(l)).join('\n'), map: null } : undefined) });
const lunarSlim: Plugin = { name: 'huangli-slim-lunar', apply: 'build', enforce: 'pre', transform: (code, id, o) => (!o?.ssr && /lunar-javascript\/lunar\.js$/.test(id.replace(/\\/g, '/')) ? { code: slimLunar(code), map: null } : undefined) };
// 新设备第一次打开今日页，让公开日签和脚本并行下载。WebKit 不一定复用 link 预载的 fetch，直接保留请求交给 fetchLeaf。
// 有日签缓存或自选办事地时一律交给应用决定日期。预加载失败不触发入口脚本的失败提示。
function dayHint(mode: string): Plugin {
  const api = loadEnv(mode, here, 'VITE_').VITE_API_BASE;
  return {
    name: 'huangli-day-hint',
    apply: 'build',
    async transformIndexHtml(html) {
      if (mode !== 'site' || api !== '/huangli') return html;
      const wait = readFileSync(join(here, 'scripts/pick-wait.js'), 'utf8')
        .replace('__MIN_DAY__', MIN_DAY).replace('__MAX_DAY__', MAX_DAY);
      const first = readFileSync(join(here, 'scripts/first-hint.js'), 'utf8').replace("'__PAGES__'", JSON.stringify(FIRST_PAGES));
      const labels = readFileSync(join(here, 'scripts/pick-labels.js'), 'utf8').replace('__BOOT_RULES__', RULESET_TAG);
      // 首段 HTML 就能发起当前频道的模块请求。不要等内联月历与后面的启动代码到齐。
      const pageHint = `
        (function () {
          try {
            if (navigator.onLine === false) return;
            var path = location.hash.split('?')[0];
            var files = path === '#/pick' ? '__PICK_MODULES__' : !path || path === '#/today' ? '__TODAY_MODULES__' : [];
            if (path === '#/pick') {
              var params = new URLSearchParams(location.hash.split('?')[1]);
              // 未选日期的专题先展示候选日。日期深链与主程序并行取日签；普通月历在手机上日签在月历底下，格子画出来再取（App.tsx 同一句）
              if (params.get('d') || (innerWidth > 680 && (!params.get('e') || params.get('e') === 'all'))) files = files.concat('__LEAF_MODULES__');
              if (innerWidth > 680 || (params.get('e') && params.get('e') !== 'all')) files = files.concat('__RULE_MODULES__');
              if (/[?&](?!(?:e|m|d)=)/.test(location.hash)) files = files.concat('__OWN_MODULES__'); // 同 pickRules.ts needOwn
              if (params.get('d')) files = files.concat('__DETAIL_MODULES__');
            }
            function preload(file) {
              // 这一页自己的样式也一起要，不等脚本跑起来才去取
              var css = /css$/.test(file);
              // 只保存本次构建已确定的选日入口（脚本，不是同名的样式）。失败时换一次模块 URL，绕过浏览器记住的解析失败。
              if (!css && file.indexOf('/PickView-') !== -1) window.__huangliRetryPick = function () {
                return import(file + '?retry=1').then(function (mod) {
                  // Rollup 合并小分包后，页面可能位于模块命名空间中，不依赖压缩后的导出名。
                  return mod.PickView ? mod : Object.values(mod).find(function (entry) {
                    return entry && typeof entry.PickView === 'function';
                  });
                }).catch(window.__pickMiss);
              };
              var link = document.createElement('link');
              link.rel = css ? 'preload' : 'modulepreload';
              if (css) link.as = 'style';
              link.crossOrigin = 'anonymous';
              // 可重试的页面分包交给各自的加载器处理，不能误报整个应用启动失败。
              link.dataset.pageHint = '1';
              // 日期和家庭资料的附加模块仍并行准备，避免与 React、入口和月历争抢首批带宽。
              if (!css && path === '#/pick' && file.indexOf('/PickView-') < 0 && file.indexOf('/AlmanacLeaf-') < 0) {
                link.fetchPriority = 'low';
              }
              link.href = file;
              document.head.appendChild(link);
            }
            // 先发出月历请求，读取家庭资料的同步操作可能等待浏览器存储进程。
            // 普通月历在低带宽下先让 React 和主程序下载，日签正文不阻塞日期格。
            // React 命中缓存时立即并行，若预载事件没有到达，也不让正文无限等待。
            var net = navigator.connection;
            var slow = net && (net.saveData || /^(slow-2g|2g|3g)$/.test(net.effectiveType) ||
              (net.downlink > 0 && net.downlink <= 2.5));
            var react = slow && path === '#/pick' && !params.get('d') &&
              document.querySelector('link[rel="modulepreload"][href*="/react-"]');
            // 清单只列文件名，目录在这里补：三十来条各省 9 字节，选日脚本才留在首段 16 KiB 里
            var each = function () { files.map(function (name) { return './assets/' + name; }).forEach(function (file) {
              if (!react || file.indexOf('/AlmanacLeaf-') < 0) return preload(file);
              var source = location.hash;
              // 省流量跨页时 WebKit 可能在首段脚本前已经停了数秒。等待上限从导航开始算，
              // 迟到的脚本直接启动当前月历需要的日签，不再等下一次定时器或已错过的 load。
              var elapsed = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
              if (elapsed >= 1150) return start();
              var timer = setTimeout(start, 1150 - elapsed);
              function start() {
                clearTimeout(timer);
                react.removeEventListener('load', start);
                if (location.hash === source && !window.__bootMiss && navigator.onLine !== false) preload(file);
              }
              react.addEventListener('load', start);
            }); };
            // 先摆第一屏的（first-hint.js）：让主样式先下完，别的随后
            if (window.__first) window.__first.ready.then(each); else each();
            if (path === '#/pick') {
              try {
                if (localStorage.getItem('huangli.jia.v2') || localStorage.getItem('huangli.jia.v1')) {
                  '__JIA_MODULES__'.forEach(function (name) { preload('./assets/' + name); });
                }
                if (localStorage.getItem('huangli.picked.v1')) '__NEXT_MODULES__'.forEach(function (name) { preload('./assets/' + name); });
              } catch (_) { /* 存储不可用仍预载日历 */ }
            }
          } catch (_) { /* 不支持预载，仍可由页面动态加载 */ }
        })();`;
      // 首个数据包内保留分包提示，构建后按实际输出补全文件清单。
      const hint = await transformWithEsbuild(pageHint, 'page-hint.js', { minify: true, target: 'es2020' });
      const compactHint = hint.code.replace(/"(__[A-Z_]+__)"/g, "'$1'");
      const calendarHint = `
        (function () {
          try {
            window.__huangliBootNames = '__BOOT_NAMES__';
            var months = window.__huangliMonthFiles = '__PUBLIC_MONTHS__';
            var path = location.hash.split('?')[0];
            // 普通月历、专题和指定日期共用同一份公开日期格。
            if (!path || path === '#/today' || path === '#/pick') {
              window.__huangliInitialMonths = '__INITIAL_MONTHS__';
              Object.values(window.__huangliInitialMonths).forEach(function (row) {
                row.cells = row.cells.map(function (c) {
                  return { date: c[0], sub: c[1], subKind: c[2], huangdao: c[3], baishi: c[4], ...(c[5] && { soft: true }) };
                });
              });
            }
            window.__huangliTerms = '__SOLAR_TERMS__';
            if (navigator.onLine === false) return;
            // 有些网络能返回响应头却始终读不完正文。即便取消信号没有让读取结束，
            // 也要释放启动提示，让页面转用常规接口。迟到的结果不能覆盖回退数据。
            var range = '__PUBLIC_DAYS__'.split(',');
            function loadHint(file, ms, priority) {
              var ctrl = new AbortController(), timer;
              var started = performance.now();
              var deadline = new Promise(function (resolve) {
                function expire() { resolve(null); ctrl.abort(); }
                timer = setTimeout(function () {
                  // 主线程堵住时，已收到的日签可能还在等 JSON 回调。只让一次，避免白跑接口。
                  if (priority === 'low' && performance.now() - started > ms + 60) timer = setTimeout(expire, 80);
                  else expire();
                }, ms);
              });
              var request = fetch(file, { priority: priority || 'high', signal: ctrl.signal })
                .then(function (r) { return r.ok ? r.json() : null; })
                .catch(function () { return null; });
              return Promise.race([request, deadline]).finally(function () { clearTimeout(timer); });
            }
            if (path === '#/pick') {
              // 专题深链：在入口模块执行前取目标月和选日子分包，不加载其他频道。
              var q = new URLSearchParams(location.hash.split('?')[1]);
              var m = q.get('m'), date = q.get('d');
              if (!m && date && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date) && new Date(date).toISOString().slice(0,10) === date) m = date.slice(0,7);
              if (!m && !date && !localStorage.getItem('${WHERE_KEY}')) {
                var local = new Date();
                m = local.getFullYear() + '-' + String(local.getMonth()+1).padStart(2,'0');
              }
              if (m && /^[0-9]{4}-[0-9]{2}$/.test(m) && months[m] && !window.__huangliInitialMonths[m]) {
                var cached;
                try { cached = JSON.parse(localStorage.getItem('huangli.month.v1') || '{}'); }
                catch (_) { /* 本机月历记录损坏时仍预取目标月 */ }
                if (!(cached && cached['rules=${encodeURIComponent(RULESET_TAG)}|' + m])) {
                  var monthHint = window.__huangliMonth = { month: m, data: loadHint(months[m], 3500) };
                  monthHint.data.then(function (x) { monthHint.value = x; });
                }
              }
              // 仅普通月历的设备当天，或链接中明确、与目标月一致且有静态日签的日期。
              // 未选日的专题等正式选中后再取。低优先级让入口和月历先走，失败由正常读取流程恢复。
              var datedLeaf = date && range.length === 3 && date >= range[0] && date <= range[1] &&
                /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date) && date.slice(0,7) === m && new Date(date).toISOString().slice(0,10) === date;
              if ((!q.toString() || datedLeaf) && !localStorage.getItem('huangli.days.v2') &&
                  !localStorage.getItem('huangli.jia.v2') && !localStorage.getItem('huangli.jia.v1') &&
                  !localStorage.getItem('${WHERE_KEY}')) {
                var today = new Date();
                var day = datedLeaf ? date : [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-');
                if (day >= '${MIN_DAY}' && day <= '${MAX_DAY}') {
                  var leafUrl = '${api}/api/almanac/day?d=' + day + '&rules=${encodeURIComponent(RULESET_TAG)}';
                  // 优先取同版精简日签。给静态文件一次机会，超时、错日或版本不符再由 fetchLeaf 补取。
                  var hasLeaf = range.length === 3 && day >= range[0] && day <= range[1];
                  var leafPath = hasLeaf ? './daily/' + range[2] + '/leaf-' + day + '.json' : leafUrl;
                  // 省流量模式只在正式页面实际读取当天宜忌时取精简文件，仍不提前请求。
                  var save = navigator.connection && navigator.connection.saveData;
                  if (save && !hasLeaf) return;
                  var leaf;
                  var initialLeaf = { date: day, url: leafUrl, snapshot: false, fromFile: hasLeaf,
                    get data() {
                      if (!leaf) leaf = loadHint(leafPath, hasLeaf ? 1800 : 3000, save ? 'high' : 'low').then(function (v) {
                        if (hasLeaf) v = v && v.rules === '${RULESET_TAG}' && v.leaf;
                        return v && v.date === day && v.ganzhi && Array.isArray(v.yi) && Array.isArray(v.ji) ? v : null;
                      });
                      return leaf;
                    }
                  };
                  window.__huangliDay = initialLeaf;
                  if (!save) initialLeaf.data.then(function (x) { initialLeaf.value = x; });
                }
              }
              return;
            }
            if (localStorage.getItem('huangli.days.v2') || localStorage.getItem('huangli.jia.v2') || localStorage.getItem('${WHERE_KEY}')) return;
            var parts = location.hash.split('?');
            if (parts[0] && parts[0] !== '#/today') return;
            var d = new URLSearchParams(parts[1]).get('d');
            var now = new Date();
            if (!d) d = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
            if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(d) || d < '${MIN_DAY}' || d > '${MAX_DAY}' || new Date(d).toISOString().slice(0,10) !== d) return;
            var url = '${api}/api/almanac/day?d=' + d + '&rules=${encodeURIComponent(RULESET_TAG)}';
            var snapshot = range.length === 3 && d >= range[0] && d <= range[1];
            var target = snapshot ? './daily/' + range[2] + '/' + d + '.json' : url;
            var data = loadHint(target, 4500);
            var entry = { url: url, date: d, snapshot: snapshot, data: data };
            window.__huangliDay = entry;
            if (snapshot) data.then(function (x) { entry.value = x; });
          } catch (_) { /* 不支持预加载或禁用本地存储时照常启动 */ }
        })();`;
      const settings = html.match(/<script data-boot-settings>([\s\S]*?)<\/script>/);
      const language = html.match(/<script data-boot-language>([\s\S]*?)<\/script>/);
      if (!language) throw Error('缺少首屏语言脚本');
      const status = html.match(/<script data-boot-status>([\s\S]*?)<\/script>/);
      if (!settings || !status) throw Error('缺少首屏设置或重试脚本');
      const theme = html.match(/<script data-theme-switch>([\s\S]*?)<\/script>/);
      if (!theme) throw Error('缺少首屏主题脚本');
      // 减少跨页时等待后续 HTML 分段的机会，保留原有的首包预载和脚本执行顺序。
      const compact = async (js: string) => (await transformWithEsbuild(js, 'boot.js', {
        minify: true, target: 'es2020', charset: 'utf8',
      })).code;
      // 先输出可操作的公历，后续分段再补农历。模块仍在文档解析结束后接管。
      const quick = `<script>window.__huangliBootUI=function(){${await compact(wait)}};window.__huangliBootUI();delete window.__huangliBootUI;</script>`;
      // 保留静态清单的替换位置，构建工具与离线校验器共用这些标记。
      const data = (await transformWithEsbuild(calendarHint, 'dates.js', {
        minifyWhitespace: true, target: 'es2020', charset: 'utf8',
      })).code.replace(/"(__[A-Z_]+__)"/g, "'$1'").replace(/(window\.__huangli\w+|var range)='__/g, "$1 = '__");
      const update = readFileSync(join(here, 'scripts/pick-update.js'), 'utf8');
      const boot = quick + `<script>${await compact(status[1])}${data}${await compact(labels)}${await compact(update)}</script>`;
      const locale = await compact(language[1]);
      const prefs = await compact(settings[1]);
      const themeCode = await compact(theme[1]);
      const firstCode = (await compact(first)).replace(/"(__[A-Z_]+__)"/g, "'$1'");
      return html
        .replace(theme[0], () => '<script data-theme-switch>' + themeCode + '</script>')
        .replace(/<meta name="viewport"[^>]*>/, tag => tag + '\n    <script>' + firstCode + '</script>\n    <script>' + compactHint + '</script>')
        .replace(language[0], () => '<script>' + locale + '</script>')
        .replace(settings[0], () => '<script>' + prefs + '</script>')
        .replace(status[0], () => boot);
    },
  };
}

// 合并后，一个漏掉的右括号会把后续整站样式吞进桌面媒体查询。
// 逐个检查源码，报出原文件和行号；线上、原生壳和普通构建使用相同规则。
const checkStyles: Plugin = {
  name: 'huangli-check-styles',
  apply: 'build',
  enforce: 'pre',
  async transform(code, id) {
    if (!id.endsWith('.css') || !id.includes('/src/') || id.includes('/node_modules/')) return;
    await transformWithEsbuild(code, id, {
      loader: 'css', logOverride: { 'css-syntax-error': 'error' }, sourcemap: false,
    });
  },
};

let pageStylesAfterMain = false;
const bootStyles: Plugin = {
  name: 'huangli-boot-styles',
  apply: 'build',
  // 主样式放在 body 末尾（见下），Vite 却把各分页的样式插进 head，排到主样式前面、被它盖掉（推算卡片圆角相叠）。改插在 body 末尾，先后和开发时一样。
  transform(code, id) {
    if (!id.includes('vite/preload-helper')) return;
    const at = 'document.head.appendChild(link)';
    if (!code.includes(at)) throw new Error('Vite 插入分页样式的写法变了，请核对样式先后');
    pageStylesAfterMain = true;
    return { code: code.replace(at, '(isCss ? document.body : document.head).appendChild(link)'), map: null };
  },
  generateBundle() { if (!pageStylesAfterMain) this.error('没找到 Vite 插入分页样式的代码，请核对样式先后'); },
  // 骨架的样式已内联。先让浏览器画出它，再等主样式，入口模块仍在样式后执行。
  transformIndexHtml: {
    order: 'post',
    async handler(html) {
      // 只压缩官网入口标记间的缩进和注释，保留脚本、样式及文字内容。
      if (html.includes('window.__huangliBootUI')) {
        html = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>\s*|<!--[\s\S]*?-->|>\s+(?=<)/g,
          part => part.startsWith('<!--') ? '' : part[0] === '>' ? '>' : part.trimEnd());
      }
      // 启动时使用的样式内联在入口，不经过常规的 CSS 压缩。
      const inline = html.match(/<style>([\s\S]*?)<\/style>/);
      if (inline) {
        const compact = await transformWithEsbuild(inline[1], 'boot.css', {
          loader: 'css', minify: true, target: 'es2020', logOverride: { 'css-syntax-error': 'error' },
        });
        html = html.replace(inline[0], () => '<style>' + compact.code + '</style>');
      }
      const style = html.match(/<link rel="stylesheet"[^>]+href="[^"]*assets\/index-[^"]+\.css"[^>]*>/)?.[0];
      // 先让浏览器发现入口和 React。模块仍延后到文档解析完毕才执行。
      const modules = html.match(/<(?:script type="module"[^>]+src="[^"]*assets\/index-[^"]+\.js"><\/script>|link rel="modulepreload"[^>]+href="[^"]*assets\/react-[^"]+\.js">)/g);
      if (modules && html.includes('<meta charset="UTF-8" />')) {
        for (const tag of modules) html = html.replace(tag, '');
        // 直接让解析器发现模块，不在它们前面插入同步脚本。断在首包时由元素自己记录失败，
        // 即使后面的提示代码尚未到达，也能在重试按钮挂载后立即反馈。
        const priority = modules.map(tag => tag.replace('>', ' fetchpriority="high" onerror="window.__bootMiss=1">'));
        html = html.replace('<meta charset="UTF-8" />', '$&' + priority.join(''));
        // 无响应头预载的浏览器也能和脚本同时下载主样式。实际样式表仍在骨架之后应用。
        if (style && html.includes('window.__huangliBootUI')) {
          const preload = style.replace('rel="stylesheet"', 'rel="preload" as="style"');
          html = html.replace(/<meta name="viewport"[^>]*>/, tag => tag + preload);
        }
      }
      if (!style) return html;
      return html.replace(style, '').replace('</body>', style.replace('>', ' data-boot-css>') + '\n  </body>');
    },
  },
};

/** 直接打开推算、典籍、日课单、我的：一看网址就把那一页的脚本全要上，不等主程序下完再一层一层去要（2026-12-25 慢网，3G 上每一层多等一两秒）。 */
function pageGo(html: string, modulesFor: (view: string) => string[], paths: (l: string[]) => string) {
  const run = readFileSync(join(here, 'src/ui/dianji/ToolRun.tsx'), 'utf8');
  const tools = [...run.matchAll(/(\w+): one\(\(\) => import\('\.\/(?:tools\/)?(\w+)'\)/g)].map((m) => [m[1], m[2]]);
  if (tools.length < 15) throw new Error('vite.config.ts pageGo：认不出 ToolRun.tsx 里的工具');
  const frame = modulesFor('ToolPage'), of = (v: string) => paths(modulesFor(v).filter((f) => !frame.includes(f)));
  const js = `(function(){try{if(navigator.onLine===false)return;var m=/^#\\/(tuisuan|dianji|pro|wode)(?:\\/(?:tool\\/)?(\\w+))?/.exec(location.hash);if(!m)return;`
    + `var t={${tools.map(([id, f]) => `${id}:${of(f)}`).join()}},f=${paths(frame)},k=m[2]&&t[m[2]];`
    + `(k?f.concat(k):m[1]==='pro'?${paths(modulesFor('ProHome'))}:m[1]==='wode'?${paths(modulesFor('MineView'))}:f.concat(${of('DianjiView')})).forEach(function(n){var l=document.createElement('link');/css$/.test(n)?(l.rel='preload',l.as='style'):(l.rel='modulepreload',l.crossOrigin='anonymous');l.dataset.pageHint='1';l.href='./assets/'+n;document.head.appendChild(l)})}catch(_){}})()`;
  return html.replace('</head>', () => `<script>${js}</script></head>`);
}
/**
 * 离线外壳的预存清单（第四轮 M-04、M-05）：把 index.html 引用的首屏 JS/CSS 填进 dist/sw.js 的 CORE，其余栏目的填进 REST，
 * BUILD 换成这次构建的哈希（换版时旧缓存整个删掉）。付款（RevenueCat）、拼音库不预存：要联网才有用、体积大。
 */
const swAssets: Plugin = {
  name: 'huangli-sw-assets',
  apply: 'build',
  writeBundle(o, bundle) {
    const dir = o.dir!;
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    const files = Object.values(bundle).filter((x) => /\.(js|css)$/.test(x.fileName) && !(x.type === 'chunk' && x.moduleIds.some((m) => /@revenuecat|pinyin-pro/.test(m)))).map((x) => x.fileName);
    // 登录监听在启动时就需要，不能等到后台预存其他栏目才缓存账号客户端。
    const core = files.filter((f) => {
      const item = bundle[f];
      return html.includes(f) || (item.type === 'chunk' && item.moduleIds.some((m) => m.includes('@supabase/')));
    });
    // 两条入口分别追踪静态依赖。动态导入的节假日、分享图等留到实际使用时。
    const holds = (f: string, view: string) => { const x = bundle[f]; return x.type === 'chunk' && x.moduleIds.some(id => new RegExp(`/${view}\\.tsx?(?:\\?|$)`).test(id)); };
    function modulesFor(view: string) {
      const initial = new Set<string>();
      function visit(file: string) {
        const item = bundle[file];
        if (!item || item.type !== 'chunk' || initial.has(file) || html.includes(file)) return;
        initial.add(file);
        item.imports.forEach(visit);
      }
      // 小包可能并进了别的包、改了名字，照里头有没有这个文件找
      const file = files.find(f => f.startsWith('assets/' + view + '-') && f.endsWith('.js') && holds(f, view)) ?? files.find(f => holds(f, view));
      if (file) visit(file);
      return [...initial];
    }
    // 动态页面的静态依赖也可能自带样式（例如今日用到的我家资料）。
    // 仅在离线清单展开 CSS，入口的 modulepreload 仍然只接受脚本。
    function withStyles(modules: string[]) {
      const files = new Set(modules);
      for (const file of modules) {
        const item = bundle[file];
        if (item?.type === 'chunk') item.viteMetadata?.importedCss.forEach(css => files.add(css));
      }
      return [...files];
    }
    const today = modulesFor('TodayView');
    const pick = modulesFor('PickView');
    // 安装完就能重开两个入口，尤其是首次直达选日、没等到空闲预存就关页的情况。
    // 第九轮 U4（w5-B3 等 7 行）：选日子分包随安装一起存（PICK，原来在 REST 页面空闲后才存），只开过今日就断网，点「选日子」仍打得开；
    // 首次安装时 PICK 逐个独立存（sw.js），不拖住今日外壳，升级时与 CORE 整批校验。
    for (const file of withStyles(today)) if (!core.includes(file)) core.push(file);
    // 选了事项才用的那一块，网址带着事项就并行预取
    const rules = modulesFor('pickRulesReal').filter(file => !pick.includes(file));
    const own = modulesFor('pickOwnReal').filter(file => !pick.includes(file) && !rules.includes(file));
    // 明确指定日期时并行预取。普通月历访客无需专项详情，离线安装仍包含详情。
    const detail = modulesFor('DayDetail').filter(file => !pick.includes(file));
    // 今日页首屏后面才加载的几块（今天对你、顺不顺、和 TA、这一周）也随安装存，刚装好就断网也不缺
    // 画完才取的（shell.tsx late、todayLate）和求助认词、繁体字表也一样，2026-12-27
    const lates = ['App', 'TodayView', 'PickView', 'AlmanacLeaf', 'DateBox', 'JiaCard', 'PickedDays'].flatMap(f => [...readFileSync(join(here, `src/ui/${f}.tsx`), 'utf8').matchAll(/late\(\(\) => import\('\.\/(\w+)'\)/g)].map(m => m[1]));
    const later = [...new Set(['ForMe', 'ShunCard', 'TaLine', 'WeekGo', 'todayLate', 'JiaCard', 'fieldHelp', 'CrisisHelp', 'fanti', 'SettingsMenu', 'SnapCard', ...lates])].flatMap(name => {
      const list = modulesFor(name);
      if (!list.length) throw new Error(`vite.config.ts 离线清单：找不到 ${name} 那一包`);
      return list;
    });
    const pickOnly = withStyles([...new Set([...pick, ...rules, ...own, ...detail, ...later])]).filter(file => !core.includes(file));
    const paths = (list: string[]) => JSON.stringify(list.map(f => f.replace(/^assets\//, '')));
    const entry = pageGo(html, (v) => withStyles(modulesFor(v)), paths).replace("'__PICK_MODULES__'", paths(withStyles(pick)))
      .replace("'__FIRST_CSS__'", JSON.stringify(Object.fromEntries(Object.entries({ today: [...today, ...modulesFor('ShunCard')] /* 晚上先问今天顺不顺 */, pick: [...pick, ...modulesFor('ShunCard')] /* 年底那行「过年安排」的间距在它带的 shun.css 里 */ }).map(([k, l]) => [k, withStyles(l).filter((f) => f.endsWith('.css')).map((f) => f.slice(7))]))))
      .replace("'__LEAF_MODULES__'", paths(modulesFor('AlmanacLeaf').filter(file => !pick.includes(file))))
      .replace("'__RULE_MODULES__'", paths(rules))
      .replace("'__OWN_MODULES__'", paths(own))
      .replace("'__DETAIL_MODULES__'", paths(detail))
      .replace("'__JIA_MODULES__'", paths(modulesFor('JiaCard').filter(file => !pick.includes(file) && !detail.includes(file))))
      .replace("'__NEXT_MODULES__'", paths(modulesFor('NextThing').filter(file => !pick.includes(file))))
      .replace("'__TODAY_MODULES__'", paths(withStyles(today)));
    if (entry !== html) writeFileSync(join(dir, 'index.html'), entry);
    // 分享落地页（server/sharePage.ts）让人看着答案，边下 App 带日期的那两页要的
    if (html.includes('window.__huangliBootUI')) {
      const main = files.filter((f) => html.includes(f)), all = (l: string[]) => withStyles([...new Set(l)]).map((f) => f.slice(7));
      writeFileSync(join(dir, 'go.js'), `window.__go(${JSON.stringify({ today: all([...main, ...today]), pick: all([...main, ...pick, ...rules, ...modulesFor('AlmanacLeaf'), ...detail]) })})`);
    }
    // 典籍整句问的问答表约 500 KB，用到才取（取过就存着），不在后台替每个人下一份
    const lazy = modulesFor('muluFind').filter((f) => /mulu/i.test(f));
    if (!lazy.length) throw new Error('vite.config.ts 离线清单：找不到 mulu 那一包');
    const sw = join(dir, 'sw.js');
    const build = createHash('sha256').update(entry).update(JSON.stringify([core.slice().sort(), pickOnly.slice().sort(), files.sort()])).digest('hex').slice(0, 10);
    writeFileSync(sw, readFileSync(sw, 'utf8')
      .replace("const BUILD = 'dev';", `const BUILD = '${build}';`)
      .replace('const CORE = [];', `const CORE = ${JSON.stringify(['icon.svg', 'manifest.webmanifest', 'favicon-32.png', 'apple-touch-icon.png', ...core])};`)
      .replace('const PICK = [];', `const PICK = ${JSON.stringify(pickOnly)};`)
      .replace('const REST = [];', `const REST = ${JSON.stringify(files.filter((f) => !core.includes(f) && !lazy.includes(f)))};`));
  },
};

/**
 * 首屏的脚本按「哪几个入口要」并成几大块，不散成几十个小文件（慢网上每批都要排队，2026-12-27）。
 * 外壳自己要的归入口；几个入口都要的各并一块；只一处要的跟着那一页。没列到的照 Rollup 自己分。
 */
const ROOTS: [string, string][] = [['m', '/index.html'], ['t', '/src/ui/todayPage.ts'], ['p', '/src/ui/pickPage.ts'], ['l', '/src/ui/leafPage.tsx'], ['r', '/src/ui/pickRulesReal.ts'], ['d', '/src/ui/DayDetail.tsx'], ['s', '/src/ui/LeadSay.tsx'], ['g', '/src/ui/dianji/DianjiView.tsx'], ['j', '/src/ui/dianji/ToolPage.tsx'], ['j', '/src/ui/dianji/tools/DreamTool.tsx']];
/** 求助的认词和那张卡（一百多 KB）单独一块：和它凑在一起的小函数，别的小块要用时不必拖上它。 */
const HELP = /\/(?:domain\/(?:qiuzhu|fieldHelp|ownName|helpText)\.ts|ui\/(?:CrisisHelp|Say)\.tsx)/;
let where: Map<string, string> | undefined, others: Set<string>;
function chunksOf(id: string, { getModuleInfo, getModuleIds }: { getModuleInfo: (id: string) => { importedIds: readonly string[]; dynamicImporters: readonly string[] } | null; getModuleIds: () => IterableIterator<string> }): string | undefined {
  if (/\/node_modules\/(?:react|react-dom|scheduler)\//.test(id)) return 'react';
  if (!where) {
    where = new Map();
    const ids = [...getModuleIds()];
    const reach = (from: string[]) => { const seen = new Set<string>(), todo = [...from]; while (todo.length) { const x = todo.pop()!; if (!seen.has(x)) { seen.add(x); todo.push(...(getModuleInfo(x)?.importedIds ?? [])); } } return seen; };
    others = reach(ids.filter((x) => getModuleInfo(x)?.dynamicImporters.length && !ROOTS.some(([, end]) => x.endsWith(end))));
    for (const [k, end] of ROOTS) {
      const root = ids.filter((x) => x.endsWith(end));
      if (!root.length) throw new Error(`vite.config.ts chunksOf：找不到 ${end}`);
      const seen = reach(root);
      for (const x of seen) if (!where.get(x)?.includes(k)) where.set(x, (where.get(x) ?? '') + k);
    }
  }
  const k = where.get(id);
  if (!k || k.length < 2 && !'ms'.includes(k) && !(others.has(id) && 'tprdj'.includes(k) /* 推算页的公用件（toolKit 拆开的）各工具都要，不散成十来个小文件 */)) return undefined;
  if (k === 'tl' && !others.has(id)) return 'AlmanacLeaf'; // 只有日签自己用的跟着日签走，别人要的那几样不把整张日签拖下来
  if (k.startsWith('m')) return 'index';
  const to = `first-${fold(k)}`;
  if (to === 'first-dgj' && HELP.test(id)) return 'help';
  return to === 'first-gj' && /\/domain\/(?:dianji|bookIds)\.ts/.test(id) ? 'first-gj-data' /* 日签上一个书名链接只要这几样，不拖典籍的页面和样式 */ : to;
}
/** 差不多总是一起要的并成一块，少排几次队。只往大里并（谁引谁的先后不会绕圈）：今日、选日子都要的，日签、详情一起算；典籍和推算一起算；选日子要的，选了事项的那块不另分。 */
function fold(k: string): string {
  if (/s/.test(k) && /[pr]/.test(k) && !/[tgj]/.test(k)) return k.includes('p') ? 'tpld' : 'tr'; // 选日子（详情、规则）和那句话都要的几样小东西放进大家都有的那块：单成一小包会被 Rollup 并进选日子整页，那句话就把整页拖来（盲审五）
  if (k === 'j') return 'j'; // 只有推算各工具要的单独一块，典籍首页不带
  if (/s/.test(k) && !/[tpr]/.test(k)) return 's'; // 今日那句话要的单独一块：头一屏就要说，不能拖着求助认词一起来
  const has = (x: string) => k.includes(x), t = has('t'), p = has('p'), r = has('r') && !p, more = t && [...'pld'].some(has), gj = has('g') || has('j');
  return [t && 't', p && 'p', !(r && t) && (more || has('l')) && 'l', r && 'r', !(r && t) && (more || p || r || has('d')) && 'd', gj && 'gj'].filter(Boolean).join('');
}

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [splitDecls(here), calendarTables(mode), lunarSlim, react(), checkStyles, almanacApi(mode), jsonlText, dayHint(mode), bootStyles, swAssets, ...(process.env.HUANGLI_WALK_OUT ? [createRequire(import.meta.url)('./e2e/safari/walk.cjs').plugin(process.env.HUANGLI_WALK_OUT) as Plugin] : [])],
  // vite-node 跑构建脚本时不盯文件：它自己传的 watch: null 会被这里的 server 合并掉，几个一起开就超过 Linux 的上限、刚启动就停（2026-12-29）
  server: { port: 5180, watch: process.argv[1]?.includes('vite-node') ? null : undefined },
  preview: { port: 5181 },
  // react、react-dom 首屏就要用，不能按需加载；单独成块只为发新版时不必重下（第三轮 M-08）
  build: { target: 'es2020',
    // 只有入口执行后才会动态导入页面。Vite 为日签等分包追溯静态依赖时会重新列出
    // 已执行的入口及其静态依赖 React。避免动态导入时对这两份模块再发提示，保留 HTML 首次预载。
    // 换页（从入口取的）照旧把依赖一起预取。页里后到的小块只列样式：六七十处各列一串依赖，光带哈希的文件名就占选日子、今日首屏 4 KB 多；
    // 依赖都写在小块自己的 import 里（Rollup 提到了最前），没存过的只多等一个来回。
    modulePreload: {
      resolveDependencies(_file, deps, { hostId, hostType }) {
        if (hostType !== 'js') return deps;
        return deps.filter(file => /\/index-[\w-]+\.js$/.test(hostId) ? !/^assets\/(?:index|react)-[\w-]+\.js$/.test(file) : !file.endsWith('.js'));
      },
    },
    rollupOptions: { output: {
    manualChunks: chunksOf,
    // 合并小型共用标签和家庭提示，避免只打开月历也要额外请求一个依赖。时辰解释仍只随今日和详情加载。
    ...(mode === 'site' ? { experimentalMinChunkSize: 1000 /* 3000 时小包并得太狠，今日多下约 32 KB 用不到的 */ } : {}),
    // 并进小模块以后，Rollup 可能拿小模块的名字叫它（选日页变成 shangma-…），入口清单和重试都照文件名认页面，名字钉住
    chunkFileNames: (c) => `assets/${['PickView', 'AlmanacLeaf', 'TodayView'].find((n) => c.moduleIds.some((id) => id.endsWith(`/ui/${n}.tsx`) || id.endsWith(`/ui/${n}.tsx?decl=${n}`))) ?? '[name]'}-[hash].js`,
  } } },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/ready-tools.ts'],
    testTimeout: 180000, // 整套 2700 多项并行跑，机器忙时长测试会超过 30 秒（不是测试失败）；2026-12-14 由 30000 加长
    hookTimeout: 180000,
    // 测试一律按 UTC 跑（与 GitHub Actions 一致）：海外按当地钟点判时辰（O-06），本机在美洲时区时几项预期会变
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', TZ: 'UTC' },
  },
}));
