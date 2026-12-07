import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { copyFile, mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));

/** 「典籍」频道在开发服务器上直接读仓库 docs/（知识库、机读数据、逐本盘点）。 */
const docsRoot = path.resolve(here, '../../docs');
const docsText = new Map<string, Promise<string>>();
const docsFiles = {
  async list() {
    const out: { path: string; size: number }[] = [];
    const walk = async (rel: string) => {
      for (const e of await readdir(path.join(docsRoot, rel), { withFileTypes: true })) {
        const r = `${rel}/${e.name}`;
        if (e.isDirectory()) await walk(r);
        else out.push({ path: r, size: (await stat(path.join(docsRoot, r))).size });
      }
    };
    for (const d of ['knowledge', 'dianji', 'sources/data']) await walk(d);
    out.push({ path: 'sources/BOOKS.md', size: (await stat(path.join(docsRoot, 'sources/BOOKS.md'))).size });
    return out;
  },
  read(p: string) {
    let t = docsText.get(p);
    if (!t) docsText.set(p, (t = readFile(path.join(docsRoot, p), 'utf8')));
    return t;
  },
};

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

/**
 * 构建时把典籍资料（与开发服务器读的同一批 docs/ 文件）放进 dist/kb/：讲解稿（.md）按顶层目录合成 md-<目录>.json，
 * 机读数据逐个复制，另写 manifest.json（路径与大小）。Worker 的 /api/knowledge 经 ASSETS 绑定读它们——
 * 讲解稿合并成几个文件，是因为建书目要读 200 多篇，逐篇读会超出 Worker 单次请求的子请求上限。
 * kb/ 不能直接下载（wrangler.jsonc 让 /kb/* 先进 Worker，回 404），会员把关照旧。
 */
const docsBundle: Plugin = {
  name: 'huangli-docs-bundle',
  apply: 'build',
  async closeBundle() {
    const out = path.resolve(here, 'dist/kb');
    const files = await docsFiles.list();
    const md: Record<string, Record<string, string>> = {};
    for (const f of files) {
      if (f.path.endsWith('.md')) {
        (md[f.path.split('/')[0]] ??= {})[f.path] = await docsFiles.read(f.path);
        continue;
      }
      await mkdir(path.dirname(path.join(out, f.path)), { recursive: true });
      await copyFile(path.join(docsRoot, f.path), path.join(out, f.path));
    }
    await mkdir(out, { recursive: true });
    for (const [dir, docs] of Object.entries(md)) await writeFile(path.join(out, `md-${dir}.json`), JSON.stringify(docs));
    await writeFile(path.join(out, 'manifest.json'), JSON.stringify(files));
  },
};

/** server/data/*.jsonl（逐行 JSON 资料）按文本导入，与 Worker 的 wrangler Text 规则一致。 */
const jsonlText: Plugin = {
  name: 'huangli-jsonl-text',
  transform: (code, id) => (id.endsWith('.jsonl') ? { code: `export default ${JSON.stringify(code)};`, map: null } : undefined),
};

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), almanacApi(mode), jsonlText, docsBundle],
  server: { port: 5180 },
  preview: { port: 5181 },
  build: { target: 'es2020' },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    testTimeout: 30000,
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
}));
