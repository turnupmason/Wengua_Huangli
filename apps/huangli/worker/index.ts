/**
 * 问卦•黄历 的 Cloudflare Worker（尚未部署；部署是独立的发布动作，见 docs/RELEASE.md）。
 * - /api/almanac/*、/api/almanac、/api/entitlement：server/almanac.ts（与开发服务器同一处理函数）
 * - /api/knowledge/*：server/knowledge.ts，读构建时复制进 dist/kb/ 的典籍资料（vite.config.ts docsBundle）；/kb/* 不让直接下载
 * - 其余：静态页面（dist/，ASSETS 绑定）
 * 需要的变量（wrangler vars，非密钥）：SUPABASE_URL、SUPABASE_ANON_KEY —— 与原问卦 App 共用账号体系时
 * 取原仓库 apps/mobile/wrangler.jsonc 的同名值（公开值）；ALLOWED_ORIGINS 逗号分隔。
 * 密钥：REVENUECAT_SECRET_KEY（查黄历权益 huangli_member，D-0009）。
 */
import { handleAlmanacRequest } from '../server/almanac';
import { handleKnowledgeRequest, type KnowledgeFiles } from '../server/knowledge';

interface Env {
  ASSETS: { fetch(input: Request | string): Promise<Response> };
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  /** 密钥（npx wrangler secret put REVENUECAT_SECRET_KEY）：查黄历权益 huangli_member（D-0009）。没设就只认梅花易数会员。 */
  REVENUECAT_SECRET_KEY?: string;
  /** '1'：也认沙盒（测试卡）买的 huangli_member。正式环境不要设。 */
  REVENUECAT_ALLOW_SANDBOX?: string;
  ALLOWED_ORIGINS?: string;
}

/**
 * 典籍资料经 ASSETS 绑定读：讲解稿从合并的 kb/md-<目录>.json 取（每个 isolate 只读一次），机读数据逐个读。
 * 只读 manifest 里列出的文件（缺文件时资源服务会回首页，不能凭路径直接读）。
 */
let kb: KnowledgeFiles | null = null;
const kbOf = (env: Env): KnowledgeFiles => {
  const get = async (p: string) => {
    const r = await env.ASSETS.fetch(`https://assets.local/kb/${p.split('/').map(encodeURIComponent).join('/')}`);
    if (!r.ok) throw new Error(`kb ${p} ${r.status}`);
    return r;
  };
  const chunks = new Map<string, Promise<Record<string, string>>>();
  const chunk = (dir: string) => {
    let c = chunks.get(dir);
    if (!c) chunks.set(dir, (c = get(`md-${dir}.json`).then((r) => r.json() as Promise<Record<string, string>>)));
    c.catch(() => chunks.delete(dir));
    return c;
  };
  return (kb ??= {
    list: async () => (await get('manifest.json')).json(),
    read: async (p) => {
      if (!p.endsWith('.md')) return (await get(p)).text();
      const t = (await chunk(p.split('/')[0]))[p];
      if (t === undefined) throw new Error(`kb ${p} missing`);
      return t;
    },
  });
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
        { supabaseUrl: env.SUPABASE_URL, supabaseAnonKey: env.SUPABASE_ANON_KEY, revenueCatKey: env.REVENUECAT_SECRET_KEY, revenueCatSandbox: env.REVENUECAT_ALLOW_SANDBOX === '1' },
      );
      return new Response(JSON.stringify(answer.body), {
        status: answer.status,
        headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': answer.cache ? 'public, max-age=86400' : 'no-store' },
      });
    }
    if (url.pathname.startsWith('/api/knowledge/')) {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      const answer = await handleKnowledgeRequest(
        { method: request.method, path: url.pathname, params: url.searchParams, authorization: request.headers.get('Authorization') },
        { files: kbOf(env), supabaseUrl: env.SUPABASE_URL, supabaseAnonKey: env.SUPABASE_ANON_KEY, revenueCatKey: env.REVENUECAT_SECRET_KEY, revenueCatSandbox: env.REVENUECAT_ALLOW_SANDBOX === '1' },
      );
      return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    if (url.pathname.startsWith('/kb/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
