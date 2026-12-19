/**
 * 问卦•黄历 的 Cloudflare Worker（尚未部署；部署是独立的发布动作，见 docs/RELEASE.md）。
 * - /api/almanac/*、/api/almanac、/api/entitlement：server/almanac.ts（与开发服务器同一处理函数）
 * - /api/knowledge/*：server/knowledge.ts，读构建时算好的 dist/kb/（scripts/build-kb.ts）；/kb/* 不让直接下载
 * - 其余：静态页面（dist/，ASSETS 绑定）
 * 需要的变量（wrangler vars，非密钥）：SUPABASE_URL、SUPABASE_ANON_KEY —— 与原问卦 App 共用账号体系时
 * 取原仓库 apps/mobile/wrangler.jsonc 的同名值（公开值）；ALLOWED_ORIGINS 逗号分隔。
 * 密钥：REVENUECAT_SECRET_KEY（查黄历权益 huangli_member，D-0009）；SHARE_SIGNING_KEY（分享链接签名，D-0022 第 33 点）；
 * WECHAT_APP_SECRET、SUPABASE_SERVICE_ROLE_KEY（微信登录 /api/auth/wechat，server/wechat.ts；没设就回 503，App 里照常用别的登录）。
 */
import { handleAlmanacRequest } from '../server/almanac';
import { handleKnowledgeRequest, type KnowledgeFiles, type Prebuilt } from '../server/knowledge';
import { zeriPage, zeriSitemap, beijingToday } from '../server/zeri';
import { wechatLogin } from '../server/wechat';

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
  /** 密钥：Supabase service_role（只用来给微信登录的人建账号、发一次性登录凭据）。 */
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

/**
 * 典籍资料经 ASSETS 绑定读构建时算好的 kb/（scripts/build-kb.ts）：书目 built.json、按书分的清理稿 book/Bxxx.json（检索用）、按篇的 doc/<路径>.json（打开一篇用）、
 * 解梦 dream.json、机读数据原样。只读书目里列出的文件（缺文件时资源服务会回首页，不能凭路径直接读）。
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
  };
};

const corsOf = (origin: string | null, env: Env): Record<string, string> => {
  const allowed = new Set((env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean));
  return origin && allowed.has(origin)
    ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
    : {};
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = corsOf(request.headers.get('Origin'), env);
    if (url.pathname === '/api/almanac' || url.pathname.startsWith('/api/almanac/') || url.pathname === '/api/entitlement') {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      const answer = await handleAlmanacRequest(
        { method: request.method, path: url.pathname, params: url.searchParams, authorization: request.headers.get('Authorization'), json: () => request.json() },
        { supabaseUrl: env.SUPABASE_URL, supabaseAnonKey: env.SUPABASE_ANON_KEY, revenueCatKey: env.REVENUECAT_SECRET_KEY, revenueCatSandbox: env.REVENUECAT_ALLOW_SANDBOX === '1', shareKey: env.SHARE_SIGNING_KEY },
      );
      return new Response(JSON.stringify(answer.body), {
        status: answer.status,
        headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': answer.cache ? 'public, max-age=86400' : 'no-store' },
      });
    }
    if (url.pathname === '/api/auth/wechat') {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });
      const answer = await wechatLogin(await request.json().catch(() => null), { wechatAppId: env.WECHAT_APP_ID, wechatAppSecret: env.WECHAT_APP_SECRET, supabaseUrl: env.SUPABASE_URL, supabaseServiceKey: env.SUPABASE_SERVICE_ROLE_KEY });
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
    // 按事看吉日专题页（官网 /huangli/zeri/…，官网 Worker 去掉 /huangli 转来）：每天内容会变，边缘按「网址＋北京日期」最多缓存一小时，不跨北京午夜
    if (url.pathname === '/zeri/sitemap.xml') return new Response(zeriSitemap(), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } });
    if (url.pathname === '/zeri' || url.pathname.startsWith('/zeri/')) {
      if (url.pathname === '/zeri') return Response.redirect(`${url.origin}/huangli/zeri/`, 301);
      const hant = url.searchParams.get('lang') === 'zh-Hant';
      const now = new Date();
      const today = beijingToday(now);
      const key = new Request(`${url.origin}${url.pathname}?v=2&lang=${hant ? 'hant' : 'hans'}&d=${today}`);
      const cache = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default;
      const hit = await cache?.match(key).catch((error) => {
        console.warn('zeri cache read failed', error);
        return undefined;
      });
      if (hit) return hit;
      const { status, html } = zeriPage(url.pathname, hant, now);
      const midnight = Date.parse(`${today}T00:00:00+08:00`) + 86400000;
      const ttl = Math.max(0, Math.min(3600, Math.floor((midnight - Date.now()) / 1000)));
      const res = new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': status === 200 && ttl ? `public, max-age=${ttl}` : 'no-store' } });
      if (status === 200 && ttl && cache) {
        try { await cache.put(key, res.clone()); }
        catch (error) { console.warn('zeri cache write failed', error); }
      }
      return res;
    }
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    if (url.pathname.startsWith('/kb/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
