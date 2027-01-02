/**
 * 问卦•黄历 的 Cloudflare Worker（尚未部署；部署是独立的发布动作，见 docs/RELEASE.md）。
 * - /api/almanac/*、/api/almanac、/api/entitlement：server/almanac.ts（与开发服务器同一处理函数）
 * - /api/knowledge/*：server/knowledge.ts，读构建时算好的 dist/kb/（scripts/build-kb.ts）；/kb/* 不让直接下载
 * - 其余：静态页面（dist/，ASSETS 绑定）
 * 需要的变量（wrangler vars，非密钥）：SUPABASE_URL、SUPABASE_ANON_KEY —— 与原问卦 App 共用账号体系时
 * 取原仓库 apps/mobile/wrangler.jsonc 的同名值（公开值）；ALLOWED_ORIGINS 逗号分隔。
 * 密钥：REVENUECAT_SECRET_KEY（查黄历权益 huangli_member，D-0009）；SHARE_SIGNING_KEY（分享链接签名，D-0022 第 33 点）；
 * WECHAT_APP_SECRET、SUPABASE_SERVICE_ROLE_KEY（微信登录 /api/auth/wechat，网页扫码另用 WECHAT_WEB_APP_SECRET，server/wechat.ts；没设就回 503，App 里照常用别的登录）。
 * /api/keep：登录的人自愿存一份资料（D-0041，server/keep.ts），存在 Durable Object；KEEP_ON='1' 才接，步骤见 docs/RELEASE.md R12。
 */
import { handleAlmanacRequest, leafAnswer } from '../server/almanac';
import type { LeafFor } from '../server/digest';
import { feedAnswer } from '../server/ical';
import { handleKnowledgeRequest, type KnowledgeFiles, type Prebuilt } from '../server/knowledge';
import { introFan, zeriSitemap } from '../server/zeri';
import { serveTopic } from './topics';
import { cardAt } from '../server/shareCard';
import { appPage } from '../server/sharePage';
import { typeset } from '../server/typeset';
import { wechatLogin } from '../server/wechat';
import { Keep, handleKeep, type KeepEnv } from '../server/keep';
import { RULESET_TAG, type AlmanacCellData, type AlmanacLeafData } from '../src/domain/almanacShared';

/** Durable Object 的类要从 Worker 入口导出（wrangler.jsonc 的 migrations）。 */
export { Keep };

interface Env {
  ASSETS: { fetch(input: Request | string): Promise<Response> };
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  /** 密钥（npx wrangler secret put REVENUECAT_SECRET_KEY）：查黄历权益 huangli_member（D-0009）。没设就只认梅花易数会员。 */
  REVENUECAT_SECRET_KEY?: string;
  /** '1'：也认沙盒（测试卡）买的 huangli_member。正式环境不要设。 */
  REVENUECAT_ALLOW_SANDBOX?: string;
  ALLOWED_ORIGINS?: string;
  /** 密钥（npx wrangler secret put SHARE_SIGNING_KEY）：分享链接签名（D-0022 第 33 点）。没设时分享链接不带签名，收件人那边不显示等级。 */
  SHARE_SIGNING_KEY?: string;
  /** 微信开放平台移动应用 AppID（公开值，wrangler vars）。 */
  WECHAT_APP_ID?: string;
  /** 密钥：微信 AppSecret。 */
  WECHAT_APP_SECRET?: string;
  /** 微信开放平台网站应用（网页扫码登录）的 AppID（公开值）。 */
  WECHAT_WEB_APP_ID?: string;
  /** 密钥：网站应用的 AppSecret。 */
  WECHAT_WEB_APP_SECRET?: string;
  /** 存到账号（D-0041）：每个账号一格；预览环境没有这个绑定，一律不接。 */
  KEEP?: KeepEnv['KEEP'];
  /** '1' 才接收、页面才显示开关。隐私政策上线后再改（docs/RELEASE.md R12）。 */
  KEEP_ON?: string;
  /** 这次部署的编号（wrangler version_metadata）：公共答案的缓存按它分，换版就不拿旧的。 */
  VERSION?: { id: string };
  /** 密钥：Supabase service_role（给微信登录的人建账号、发一次性登录凭据；存到账号每周查一次这个人是不是已经注销）。 */
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

/**
 * 典籍资料经 ASSETS 绑定读构建时算好的 kb/（scripts/build-kb.ts）：书目 built.json、按书分的清理稿 book/Bxxx.json（检索用）、按篇的 doc/<路径>.json（打开一篇用）、
 * 解梦 dream.json、menglin/（《梦林玄解》拆小的各份）、机读数据原样。只读书目里列出的文件（缺文件时资源服务会回首页，不能凭路径直接读）。
 */
const kbGet = async (env: Env, p: string) => {
  const r = await env.ASSETS.fetch(`https://assets.local/kb/${p.split('/').map(encodeURIComponent).join('/')}`);
  if (!r.ok) throw new Error(`kb ${p} ${r.status}`);
  return r;
};
const kbFiles = (env: Env): KnowledgeFiles => ({
  list: async () => [],
  read: async (p) => (await kbGet(env, p)).text(),
});
/** 每个请求新建一份：只留最近读的一本书（检索按书依次读，46 次资源读取；不跨请求缓存，省内存）。 */
const kbPre = (env: Env): Prebuilt => {
  let last: { book: string; docs: Promise<Record<string, string>> } | null = null;
  return {
    built: async () => (await kbGet(env, 'built.json')).json(),
    cleaned: async (p, book) => {
      if (last?.book !== book) last = { book, docs: kbGet(env, `book/${book}.json`).then((r) => r.json() as Promise<Record<string, string>>) };
      const t = (await last.docs)[p];
      if (t === undefined) throw new Error(`kb ${p} missing`);
      return t;
    },
    doc: async (p) => (await kbGet(env, `doc/${p}.json`)).json(),
    dreams: async () => (await kbGet(env, 'dream.json')).json(),
    menglin: async (n) => (await kbGet(env, `menglin/${n}.json`)).json(),
  };
};

/** 构建时算好的撕页、月历（scripts/build-daily.ts 写进 kb/leaves.json、kb/months.json）；没有、过期或规则版本不同就现算。 */
const builtOf = <T>(env: Env, name: string) => kbGet(env, name).then((r) => r.json() as Promise<{ rules: string; days: Record<string, T> }>).then((x) => (x.rules === RULESET_TAG ? x.days : {})).catch(() => ({}) as Record<string, T>);
let leaves: Promise<Record<string, AlmanacLeafData>> | undefined;
let months: Promise<Record<string, AlmanacCellData[]>> | undefined;
async function builtLeaves(env: Env): Promise<LeafFor> {
  const days = await (leaves ??= builtOf<AlmanacLeafData>(env, 'leaves.json'));
  return (d) => days[d] ?? leafAnswer(d);
}
/** 谁问都一样的三样公开资料：一天、一个月、今日古籍资料。月历线上现算要 5 到 13 秒（App 走的就是这条，2026-12-29 量的），先取构建时算好的，没有的算一次存边缘缓存。 */
const OPEN = /^\/api\/almanac\/(?:day|month|ziliao)$/;
async function builtAnswer(env: Env, url: URL): Promise<unknown> {
  const m = url.searchParams.get('m'), d = url.searchParams.get('d');
  if (url.pathname.endsWith('/month') && m) { const cells = (await (months ??= builtOf<AlmanacCellData[]>(env, 'months.json')))[m]; return cells && { cells }; }
  if (url.pathname.endsWith('/day') && d && !url.searchParams.has('tzn')) return (await (leaves ??= builtOf<AlmanacLeafData>(env, 'leaves.json')))[d];
}

const corsOf = (origin: string | null, env: Env): Record<string, string> => {
  const allowed = new Set((env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  return origin && allowed.has(origin)
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
    : {};
};

const COMMON = /^\/api\/almanac\/(?:teaser|often)$/;
const only = (x: unknown, keys: string[]) => typeof x === 'object' && x !== null && Object.keys(x).every((k) => keys.includes(k));
/** 谁问都一样的：只有事项、日子、钟点、时区、哪里的假日；有一样别的（生年干支、生肖、坐山、预产期……）就不算。 */
export function isCommonAsk(path: string, raw: string): boolean {
  if (raw.length > 1200) return false;
  let b: Record<string, unknown>;
  try { b = JSON.parse(raw); } catch { return false; }
  return path.endsWith('/teaser')
    ? only(b, ['m', 'e', 'from', 'scope', 'skip', 'h', 'tzn', 'wd', 'wo'])
    : only(b, ['d', 'n', 'tzn', 'items', 'h', 'why']) && Array.isArray(b.items) && b.items.every((i) => only(i, ['e']));
}

export default {
  async fetch(request: Request, env: Env, ctx?: { waitUntil(task: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(request.url);
    // 绑定服务前官网已去掉 /huangli/app 前缀。静态资源默认把 /index.html 重定向到 /，
    // 会让浏览器离开黄历。内部读同一入口，让浏览器保留原链接、查询参数和所选日期。
    if ((url.pathname === '/' || url.pathname === '/index.html') && (request.method === 'GET' || request.method === 'HEAD')) {
      url.pathname = '/';
      const asset = await env.ASSETS.fetch(new Request(url, request));
      // 入口的 Link 由 build-daily 生成。WebKit 回访时偶尔重新传输响应头预载的三份文件，
      // 改由 HTML 内的模块和样式标签加载。其他引擎仍能在正文到达前发出请求。
      if (!asset.headers.has('Link')) return asset;
      const response = new Response(asset.body, asset);
      const ua = request.headers.get('User-Agent') || '';
      if (/AppleWebKit\//i.test(ua) && !/(?:Chrome|Chromium)\//i.test(ua)) response.headers.delete('Link');
      if (!/(?:^|,)\s*(?:\*|user-agent)\s*(?:,|$)/i.test(response.headers.get('Vary') || '')) {
        response.headers.append('Vary', 'User-Agent');
      }
      return response;
    }
    const cors = corsOf(request.headers.get('Origin'), env);
    // 小组件、提醒的往后 35 天与日历订阅：逐日现算较费 CPU，按「网址＋世界时日期＋规则版本」存边缘缓存
    if (request.method === 'GET' && (url.pathname === '/api/almanac/digest' || url.pathname === '/api/almanac/cal.ics')) {
      const q = new URLSearchParams(['d', 'n', 'on', 'k', 'g', 'tzn', 'zao', 'mt', 'jr', 'lang'].flatMap((k) => (url.searchParams.has(k) ? [[k, url.searchParams.get(k)!]] : [])));
      const key = new Request(`${url.origin}${url.pathname}?${q}&at=${new Date().toISOString().slice(0, 10)}&rules=${encodeURIComponent(RULESET_TAG)}`);
      const cache = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default;
      const hit = await cache?.match(key).catch(() => undefined);
      const body = hit ?? ((a) => new Response(a.body, { status: a.status, headers: { 'Content-Type': a.type, 'Cache-Control': a.status === 200 ? 'public, max-age=43200' : 'no-store' } }))(feedAnswer(url.pathname, q, new Date(), await builtLeaves(env))!);
      if (!hit && body.ok && cache) ctx?.waitUntil(cache.put(key, body.clone()).catch(() => {}));
      return new Response(body.body, { status: body.status, headers: { ...Object.fromEntries(body.headers), ...cors } });
    }
    if (url.pathname === '/api/almanac' || url.pathname.startsWith('/api/almanac/') || url.pathname === '/api/entitlement') {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      // 头一回来、没填资料的人问的都一样（「往后哪天最好」现算要 1 到 4 秒）：算一次存边缘缓存，换版、过了世界时零点就重算。带生日生肖的不存
      // 介绍页首屏用 GET 问同一件事（2026-12-30 盲审：海外点「开业」偶尔等十秒，就是没存），换成同样的写法一起存
      const asked = !COMMON.test(url.pathname) ? null : request.method === 'POST' ? await request.text() : request.method === 'GET' ? JSON.stringify(Object.fromEntries([...url.searchParams].sort())) : null;
      const cache = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default;
      const open = request.method === 'GET' && OPEN.test(url.pathname);
      const saved = { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': open ? 'public, max-age=86400' : 'no-store' };
      const built = open ? await builtAnswer(env, url) : undefined;
      if (built) return new Response(JSON.stringify(built), { headers: saved });
      const common = open ? ['d', 'm', 'tz', 'tzn'].map((k) => url.searchParams.get(k) ?? '').join('|') : asked !== null && isCommonAsk(url.pathname, asked) ? asked : null;
      const key = cache && env.VERSION?.id && common !== null
        ? new Request(`${url.origin}${url.pathname}?v=${env.VERSION.id}&at=${new Date().toISOString().slice(0, 10)}&ask=${encodeURIComponent(common)}`) : null;
      const hit = key && await cache!.match(key).catch(() => undefined);
      if (hit) return new Response(hit.body, { headers: saved });
      const answer = await handleAlmanacRequest(
        { method: request.method, path: url.pathname, params: url.searchParams, authorization: request.headers.get('Authorization'), json: () => (asked === null ? request.json() : Promise.resolve(asked).then(JSON.parse)) },
        { supabaseUrl: env.SUPABASE_URL, supabaseAnonKey: env.SUPABASE_ANON_KEY, revenueCatKey: env.REVENUECAT_SECRET_KEY, revenueCatSandbox: env.REVENUECAT_ALLOW_SANDBOX === '1', shareKey: env.SHARE_SIGNING_KEY },
      );
      if (key && answer.status === 200) ctx?.waitUntil(cache!.put(key, new Response(JSON.stringify(answer.body), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=43200' } })).catch(() => {}));
      return new Response(JSON.stringify(answer.body), {
        status: answer.status,
        headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': answer.cache ? 'public, max-age=86400' : 'no-store' },
      });
    }
    if (url.pathname === '/api/keep') return handleKeep(request, env, cors);
    // App 里用 Google 登录（ios AppleSignIn.swift WebSignInPlugin）：从这里出去，系统那张提示写的才是 wengualabs.com，不是一串 supabase 的字母
    if (url.pathname === '/api/auth/google' && env.SUPABASE_URL) {
      url.searchParams.set('provider', 'google');
      return new Response(null, { status: 302, headers: { Location: `${env.SUPABASE_URL}/auth/v1/authorize?${url.searchParams}`, 'Cache-Control': 'no-store' } });
    }
    // 登完：Supabase 只肯回到 wengualabs.com，从这里转回 App 开着的小窗。code 要配上 App 自己留着的那半把钥匙才有用（PKCE）
    if (url.pathname === '/api/auth/back') {
      const q = new URLSearchParams(['code', 'error', 'error_code'].flatMap((k) => (url.searchParams.has(k) ? [[k, url.searchParams.get(k)!]] : [])));
      if (!q.has('code')) console.warn('google-back', q.get('error'), q.get('error_code')); // 只记没成的原因，不记 code
      // 末尾留一个 &：Google 跳回来的网址常带「#」，浏览器会一路带着，构建 6 按「?」切开取，会粘在 code 上，换不到会话（2026-12-29 真机）
      return new Response(null, { status: 302, headers: { Location: `huangli://login?${q}&`, 'Cache-Control': 'no-store' } });
    }
    if (url.pathname === '/api/auth/wechat') {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });
      const answer = await wechatLogin(await request.json().catch(() => null), { wechatAppId: env.WECHAT_APP_ID, wechatAppSecret: env.WECHAT_APP_SECRET, wechatWebAppId: env.WECHAT_WEB_APP_ID, wechatWebAppSecret: env.WECHAT_WEB_APP_SECRET, supabaseUrl: env.SUPABASE_URL, supabaseServiceKey: env.SUPABASE_SERVICE_ROLE_KEY });
      return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    if (url.pathname.startsWith('/api/knowledge/')) {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      const answer = await handleKnowledgeRequest(
        { method: request.method, path: url.pathname, params: url.searchParams, authorization: request.headers.get('Authorization') },
        { files: kbFiles(env), pre: kbPre(env), supabaseUrl: env.SUPABASE_URL, supabaseAnonKey: env.SUPABASE_ANON_KEY, revenueCatKey: env.REVENUECAT_SECRET_KEY, revenueCatSandbox: env.REVENUECAT_ALLOW_SANDBOX === '1' },
      );
      return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    // 按事看吉日专题页（官网 /huangli/zeri/…，官网 Worker 去掉 /huangli 转来）：每天内容会变，边缘按「网址＋北京日期＋版本」缓存到北京半夜，不跨北京午夜
    if (url.pathname === '/zeri/sitemap.xml') return new Response(zeriSitemap(), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } });
    if (url.pathname === '/zeri' || url.pathname.startsWith('/zeri/')) {
      return serveTopic(url, env.ASSETS, ctx, env.VERSION?.id);
    }
    // 介绍页的繁体网址：分享出去的标题、简介也是繁体
    if (url.pathname === '/intro/' && url.searchParams.get('lang') === 'zh-Hant') {
      const page = await env.ASSETS.fetch(new Request(`${url.origin}/intro/`)); // 不带浏览器手里的旧标签，免得回 304 没有正文
      if (!page.ok) return page;
      return new Response(introFan(await page.text()), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': page.headers.get('Cache-Control') ?? 'public, max-age=0, must-revalidate' } });
    }
    // 分享落地 /s/<事>/<日期>、更新记录 /gengxin（官网 /huangli/app/… 去掉前缀转来）
    const card = cardAt(url.pathname);
    if (card) return new Response((await card) as BodyInit, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' } });
    const own = appPage(url);
    if (own?.to) return Response.redirect(url.origin + own.to, own.status);
    if (own) return new Response(typeset(own.html), { status: own.status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    if (url.pathname.startsWith('/kb/')) return new Response('Not found', { status: 404 });
    const asset = await env.ASSETS.fetch(request);
    // 发布切换期间，浏览器可能仍在请求上一版的分包。/assets 和 /daily 的正常
    // 文件长期缓存，但绝不能把 HTML 或未命中结果作为该版本的静态文件缓存。
    if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/daily/')) {
      if (asset.status === 404 || (asset.ok && /^text\/html\b/i.test(asset.headers.get('Content-Type') || ''))) {
        return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
      }
      return asset;
    }
    // 保留原有的文档深链回退，只对导航返回入口，脚本、样式和数据请求不回退。
    if (asset.status === 404 && (request.method === 'GET' || request.method === 'HEAD') &&
        (request.headers.get('Sec-Fetch-Mode') === 'navigate' || request.headers.get('Accept')?.includes('text/html'))) {
      url.pathname = '/';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return asset;
  },
};
