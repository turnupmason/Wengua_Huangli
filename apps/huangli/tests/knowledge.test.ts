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

  it('书目免费：六壬有 B044、B045；奇门 B046 只列要义正文，不列脚本、数据、盘点', async () => {
    const a = await call('/api/knowledge/index', null);
    expect(a.status).toBe(200);
    const idx = a.body as DianjiIndex;
    const liuren = idx.fields.find((f) => f.id === 'liuren')!;
    expect(liuren.books.map((b) => b.id)).toEqual(expect.arrayContaining(['B044', 'B045']));
    const b046 = idx.fields.find((f) => f.id === 'qimen')!.books.find((b) => b.id === 'B046')!;
    expect(b046.title).toBe('《奇门遁甲统宗》');
    expect(b046.docs.map((d) => d.path)).toEqual(['knowledge/qimen/B046-奇门遁甲统宗.md']);
    expect(idx.fields.find((f) => f.id === 'yunqi')!.books.map((b) => b.id)).toContain('B051');
    expect(idx.docCount).toBeGreaterThan(90);
  });

  // 创始人 2026-12-06：App 上不显示审定标记、AI／整理说法、台账编号、PDF 页码、文件路径、规则集版本、「底本待核」
  const FORBIDDEN = /AI|Claude|审定|录入|sha256|Desktop|docs\/|\.json|\.md|\.py|B\d{3}|p\d{3}|@\d+\.\d+\.\d+|底本待核|台账|创始人/;
  it('书目与每篇全文都不含内部语句', async () => {
    const idx = (await call('/api/knowledge/index', null)).body as DianjiIndex;
    const shown = JSON.stringify(idx.fields.map((f) => f.books.map((b) => [b.title, b.summary, b.toc, b.docs.map((d) => d.title)])));
    expect(shown.match(FORBIDDEN)?.[0] ?? null).toBeNull();
    const bad: string[] = [];
    for (const f of idx.fields)
      for (const b of f.books)
        for (const d of b.docs) {
          const text = ((await call(`/api/knowledge/doc?p=${encodeURIComponent(d.path)}`, true)).body as { text: string }).text;
          // 只查显示出来的文字（链接地址不显示）
          const visible = text.replace(/\]\([^)]*\)/g, ']');
          const m = visible.match(FORBIDDEN);
          if (m) bad.push(`${d.path}: ${visible.slice(Math.max(0, m.index! - 30), m.index! + 30)}`);
        }
    expect(bad.slice(0, 10)).toEqual([]);
  }, 60000);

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
    expect((await call('/api/knowledge/doc?p=sources/books/B046.md', true)).status).toBe(404);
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
