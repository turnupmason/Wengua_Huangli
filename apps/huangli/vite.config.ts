import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { docsFiles } from './scripts/docsFiles';

const here = fileURLToPath(new URL('.', import.meta.url));

/** 「典籍」频道在开发服务器上直接读仓库 docs/（scripts/docsFiles.ts；构建时由 scripts/build-kb.ts 算好给 Worker）。 */

/**
 * /api/almanac 与 /api/entitlement 的开发服务器：与 Cloudflare Worker（worker/index.ts）运行同一个处理函数
 * （server/almanac.ts）。没有配置 Supabase 时，用开发开关模拟会员资格（仅限本地，从不进入构建产物）：
 *   HUANGLI_DEV_ENTITLEMENT=member   每个请求都当作会员（迁自原仓库 WENGUA_DEV_ALMANAC=member）
 *   HUANGLI_DEV_ENTITLEMENT=free     每个请求都当作免费
 *   HUANGLI_DEV_ENTITLEMENT=error    会员查询失败（验证「查询失败」状态）
 *   HUANGLI_DEV_DELAY_MS=1500        会员查询延迟（验证慢网、冷启动时序）
 */
function almanacApi(mode: string): Plugin {
  const env = loadEnv(mode, here, 'VITE_');
  // 服务端密钥只在开发服务器里用（.env 的 REVENUECAT_SECRET_KEY），不进构建产物。
  const revenueCatKey = loadEnv(mode, here, 'REVENUECAT_').REVENUECAT_SECRET_KEY || undefined;
  return {
    name: 'huangli-almanac-api',
    configureServer(server: ViteDevServer) {
      const handler = async (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const { handleAlmanacRequest } = (await server.ssrLoadModule('/server/almanac.ts')) as typeof import('./server/almanac');
        const url = new URL((req as { originalUrl?: string }).originalUrl ?? req.url ?? '/', 'http://localhost');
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
          { method: req.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: (req.headers.authorization as string | undefined) ?? null, json: async () => JSON.parse(Buffer.concat(chunks).toString('utf8')) },
          { supabaseUrl: env.VITE_SUPABASE_URL ?? '', supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? '', revenueCatKey, revenueCatSandbox: true, ...(member ? { member } : {}) },
        );
        res.statusCode = answer.status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', answer.cache ? 'public, max-age=86400' : 'no-store');
        res.end(JSON.stringify(answer.body));
      };
      server.middlewares.use('/api/almanac', handler);
      server.middlewares.use('/api/entitlement', handler);
      server.middlewares.use('/api/knowledge', async (req, res, next) => {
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
      });
    },
  };
}

/** server/data/*.jsonl（逐行 JSON 资料）按文本导入，与 Worker 的 wrangler Text 规则一致。 */
const jsonlText: Plugin = {
  name: 'huangli-jsonl-text',
  transform: (code, id) => (id.endsWith('.jsonl') ? { code: `export default ${JSON.stringify(code)};`, map: null } : undefined),
};

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), almanacApi(mode), jsonlText],
  server: { port: 5180 },
  preview: { port: 5181 },
  // react、react-dom 首屏就要用，不能按需加载；单独成块只为发新版时不必重下（第三轮 M-08）
  build: { target: 'es2020', rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom', 'react-dom/client', 'scheduler'] } } } },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    testTimeout: 30000,
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
}));
