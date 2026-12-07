/**
 * /api/knowledge：书目分领域、免费／会员分界、路径白名单、全文检索。读真实 docs/。
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { handleKnowledgeRequest, resetKnowledgeIndex, type KnowledgeFiles } from '../server/knowledge';
import type { DianjiIndex, DianjiSearch } from '../src/domain/dianji';

const root = path.resolve('../../docs');
const files: KnowledgeFiles = {
  async list() {
    const out: { path: string; size: number }[] = [];
    const walk = async (rel: string) => {
      for (const e of await readdir(path.join(root, rel), { withFileTypes: true })) {
        const r = `${rel}/${e.name}`;
        if (e.isDirectory()) await walk(r);
        else out.push({ path: r, size: (await stat(path.join(root, r))).size });
      }
    };
    for (const d of ['knowledge', 'sources/data', 'sources/books']) await walk(d);
    out.push({ path: 'sources/BOOKS.md', size: 1 });
    return out;
  },
  read: (p) => readFile(path.join(root, p), 'utf8'),
};
const call = (p: string, member: boolean | null) =>
  handleKnowledgeRequest(
    { method: 'GET', path: p.split('?')[0], params: new URLSearchParams(p.split('?')[1] ?? ''), authorization: member === null ? null : 'Bearer x' },
    { files, supabaseUrl: '', supabaseAnonKey: '', ...(member === null ? {} : { member: async () => member }) },
  );

describe('/api/knowledge', () => {
  beforeAll(() => resetKnowledgeIndex());

  it('书目免费：六壬有 B044、B045；奇门 B046 挂上脚本与 1080 盘；数据归书', async () => {
    const a = await call('/api/knowledge/index', null);
    expect(a.status).toBe(200);
    const idx = a.body as DianjiIndex;
    const liuren = idx.fields.find((f) => f.id === 'liuren')!;
    expect(liuren.books.map((b) => b.id)).toEqual(expect.arrayContaining(['B044', 'B045']));
    const b046 = idx.fields.find((f) => f.id === 'qimen')!.books.find((b) => b.id === 'B046')!;
    expect(b046.docs.map((d) => d.path)).toContain('knowledge/qimen/qimen_pan.py');
    expect(b046.data.map((d) => d.path)).toContain('sources/data/B046-qimen-1080ju.json');
    expect(b046.ledger.map((d) => d.path)).toContain('sources/books/B046.md');
    expect(b046.title).toBe('《奇门遁甲统宗》');
    expect(b046.source).toContain('奇门');
    expect(idx.fields.find((f) => f.id === 'yunqi')!.books.map((b) => b.id)).toContain('B051');
    expect(idx.docCount).toBeGreaterThan(130);
    expect(idx.dataCount).toBeGreaterThan(200);
  });

  it('全文、数据、检索要会员；未登录 401，免费 403', async () => {
    expect((await call('/api/knowledge/doc?p=knowledge/liuren/B044-大六壬指南.md', null)).status).toBe(401);
    expect((await call('/api/knowledge/doc?p=knowledge/liuren/B044-大六壬指南.md', false)).status).toBe(403);
    const ok = await call('/api/knowledge/doc?p=knowledge/liuren/B044-大六壬指南.md', true);
    expect(ok.status).toBe(200);
    expect((ok.body as { text: string }).text).toContain('九宗门');
    expect((await call('/api/knowledge/data?p=sources/data/B080-hehun.json', false)).status).toBe(403);
    expect((await call('/api/knowledge/data?p=sources/data/B080-hehun.json', true)).status).toBe(200);
  });

  it('只认书目里的文件', async () => {
    expect((await call('/api/knowledge/doc?p=../apps/huangli/.env', true)).status).toBe(404);
    expect((await call('/api/knowledge/doc?p=knowledge/../../CLAUDE.md', true)).status).toBe(404);
    expect((await call('/api/knowledge/data?p=knowledge/liuren/B044-大六壬指南.md', true)).status).toBe(404);
  });

  it('检索：多词同行命中，带标题与行号', async () => {
    const r = (await call(`/api/knowledge/search?q=${encodeURIComponent('涉害 孟')}`, true)).body as DianjiSearch;
    expect(r.total).toBeGreaterThan(3);
    const h = r.hits.find((x) => x.path.includes('B044'))!;
    expect(h.heading).toBeTruthy();
    expect(h.line).toBeGreaterThan(1);
    expect(h.text).toContain('涉害');
  });
});
