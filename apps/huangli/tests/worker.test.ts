import worker from '../worker/index';
import { resetKnowledgeIndex } from '../server/knowledge';

const env = { ASSETS: { fetch: async () => new Response('page') }, SUPABASE_URL: '', SUPABASE_ANON_KEY: '', ALLOWED_ORIGINS: 'https://wengualabs.com' };

describe('Worker', () => {
  it('serves the free day leaf and treats everyone as free without accounts', async () => {
    const day = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06'), env);
    expect(day.status).toBe(200);
    expect((await day.json()).ganzhi).toBe('甲寅');
    const ent = await worker.fetch(new Request('https://x/api/entitlement'), env);
    expect(await ent.json()).toEqual({ status: 'free', signedIn: false });
    const ev = await worker.fetch(new Request('https://x/api/almanac', { method: 'POST', body: '{"kind":"event","month":"2026-12","event":"banjia"}' }), env);
    expect(ev.status).toBe(503);
  });
  it('refuses forged tokens when accounts are configured', async () => {
    const res = await worker.fetch(new Request('https://x/api/almanac', { method: 'POST', headers: { Authorization: 'Bearer a.b.c' }, body: '{}' }), { ...env, SUPABASE_URL: 'https://example.invalid', SUPABASE_ANON_KEY: 'k' });
    expect(res.status).toBe(401);
  });
  it('CORS only for listed origins', async () => {
    const ok = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06', { headers: { Origin: 'https://wengualabs.com' } }), env);
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://wengualabs.com');
    const no = await worker.fetch(new Request('https://x/api/almanac/day?d=2026-12-06', { headers: { Origin: 'https://evil.example' } }), env);
    expect(no.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
  // 第三轮 M-09：打开一篇只读 kb/doc/<路径>.json，不读整本书 book/Bxxx.json；免费试读只限每本第一篇
  it('knowledge doc reads one file, not the whole book; trial rule unchanged', async () => {
    resetKnowledgeIndex();
    const doc = (path: string) => ({ path, title: path });
    const built = {
      index: { fields: [{ id: 'zeri', books: [{ id: 'B013', title: '', field: 'zeri', author: '', era: '', about: '', method: '', toc: [], docs: [doc('dianji/B013.md'), doc('dianji/B013-表.md')] }] }], docCount: 2 },
      docs: ['dianji/B013.md', 'dianji/B013-表.md'],
      data: [],
      titles: {},
      bookOf: { 'dianji/B013.md': 'B013', 'dianji/B013-表.md': 'B013' },
    };
    const kb: Record<string, unknown> = { 'built.json': built, 'doc/dianji/B013.md.json': '第一篇', 'doc/dianji/B013-表.md.json': '第二篇' };
    const seen: string[] = [];
    const assets = {
      fetch: async (u: string) => {
        const p = decodeURIComponent(new URL(u).pathname.replace(/^\/kb\//, ''));
        seen.push(p);
        return p in kb ? Response.json(kb[p]) : new Response('page');
      },
    };
    const get = (p: string, member = false) =>
      worker.fetch(new Request(`https://x/api/knowledge/doc?p=${encodeURIComponent(p)}`, member ? { headers: { Authorization: 'Bearer a.b.c' } } : {}), { ...env, ASSETS: assets });
    const first = await get('dianji/B013.md');
    expect(first.status).toBe(200);
    expect(((await first.json()) as { text: string }).text).toBe('第一篇');
    expect(seen).toEqual(['built.json', 'doc/dianji/B013.md.json']);
    expect((await get('dianji/B013-表.md')).status).toBe(401);
    resetKnowledgeIndex();
  });
});
