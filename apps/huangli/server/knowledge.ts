/**
 * /api/knowledge：「典籍」频道的内容接口。知识库（docs/knowledge/）、机读数据（docs/sources/data/）、逐本盘点
 * （docs/sources/books/）按需读取，不打进首屏包。
 *   GET /api/knowledge/index           书目：领域 → 书 → 知识稿、数据表、盘点（含摘要与目录）——免费
 *   GET /api/knowledge/doc?p=…          一篇知识稿或盘点全文（Markdown）——会员
 *   GET /api/knowledge/search?q=…       全文检索（行级，多个词须同在一行）——会员
 *   GET /api/knowledge/data?p=…         一个数据表原文（JSON／TSV／JSONL／TXT）——会员
 * 免费与会员的分界见 src/domain/dianji.ts 的 DIANJI_ACCESS。路径只认书目里列出的文件（防越级读取）。
 */
import type { Answer } from './almanac';
import { isMember } from './almanac';
import { verifiedUser } from './auth';
import { BOOK_FIELD, DEFAULT_FIELD, FIELDS, dianjiAllowed, type DianjiBook, type DianjiDoc, type DianjiFeature, type DianjiHit, type DianjiIndex } from '../src/domain/dianji';

/** 读文件的方式由运行环境给（开发服务器读磁盘；Worker 读静态资源）。路径相对 docs/，用「/」。 */
export interface KnowledgeFiles {
  list(): Promise<{ path: string; size: number }[]>;
  read(path: string): Promise<string>;
}

const BOOK_RE = /^B\d{3}/;
let built: Promise<{ index: DianjiIndex; allowed: Set<string> }> | null = null;

/** 去掉 Markdown 记号，留可读文字。 */
const plain = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`_]/g, '').replace(/^>\s?/gm, '').trim();

export async function buildIndex(files: KnowledgeFiles): Promise<{ index: DianjiIndex; allowed: Set<string> }> {
  const all = await files.list();
  const titles = new Map<string, string>();
  const ledgerText = all.some((f) => f.path === 'sources/BOOKS.md') ? await files.read('sources/BOOKS.md') : '';
  for (const m of ledgerText.matchAll(/^\| (B\d{3}) \|[^|]*\|[^|]*\| ([^|]+) \|/gm)) titles.set(m[1], m[2].trim());
  const books = new Map<string, DianjiBook>();
  const book = (id: string, field: string) => {
    let b = books.get(id);
    if (!b) books.set(id, (b = { id, title: '', field, summary: '', source: '', toc: [], docs: [], data: [], ledger: [] }));
    return b;
  };
  const docTitle = (path: string) => path.split('/').slice(2).join(' / ').replace(/\.[a-z]+$/, '').replace(/^B\d{3}(-| \/ )?/, '') || path;
  const loose: { field: string; doc: DianjiDoc }[] = [];
  for (const f of all) {
    const parts = f.path.split('/');
    if (parts[0] === 'knowledge' && parts.length >= 3) {
      const doc = { path: f.path, title: docTitle(f.path), size: f.size };
      const id = parts[2].match(BOOK_RE)?.[0];
      if (id) book(id, parts[1]).docs.push(doc);
      else loose.push({ field: parts[1], doc });
    } else if (parts[0] === 'sources' && parts[1] === 'data' && parts.length >= 3) {
      const id = parts[2].match(BOOK_RE)?.[0];
      if (id) {
        const b = books.get(id) ?? book(id, BOOK_FIELD[id] ?? DEFAULT_FIELD);
        b.data.push({ path: f.path, title: parts.slice(2).join('/').replace(/^B\d{3}-?/, ''), size: f.size });
      }
    }
  }
  // 数据先于知识稿出现时，领域以知识稿目录为准
  for (const f of all) {
    const parts = f.path.split('/');
    if (parts[0] === 'knowledge' && parts.length >= 3) {
      const id = parts[2].match(BOOK_RE)?.[0];
      if (id) books.get(id)!.field = parts[1];
    }
  }
  // 不带书号的脚本（如 qimen_pan.py）挂到同目录第一本书
  for (const { field, doc } of loose) [...books.values()].filter((b) => b.field === field && b.docs.length).sort((a, b) => a.id.localeCompare(b.id))[0]?.docs.push(doc);
  for (const f of all) {
    const m = f.path.match(/^sources\/books\/(B\d{3})[^/]*\.md$/);
    if (m && books.has(m[1])) books.get(m[1])!.ledger.push({ path: f.path, title: f.path.split('/').pop()!.replace(/\.md$/, ''), size: f.size });
  }
  for (const b of books.values()) {
    b.docs.sort((x, y) => x.path.localeCompare(y.path, 'zh'));
    b.data.sort((x, y) => x.path.localeCompare(y.path));
    const ledgerTitle = titles.get(b.id) ?? '';
    const top = b.docs.filter((d) => d.path.endsWith('.md') && d.path.split('/').length === 3);
    const main = top.filter((d) => ledgerTitle.includes(d.title)).sort((x, y) => x.title.length - y.title.length)[0] ?? top.sort((x, y) => x.title.length - y.title.length)[0] ?? b.ledger[0];
    if (main) {
      // 主稿排第一
      b.docs = [...b.docs.filter((d) => d === main), ...b.docs.filter((d) => d !== main)];
      const text = await files.read(main.path);
      const lines = text.split('\n');
      const h1 = plain(lines.find((l) => /^#\s/.test(l))?.replace(/^#\s*/, '') ?? '');
      const fromH1 = h1.match(/《[^》]+》/)?.[0];
      b.title = main.path.startsWith('knowledge/') ? (fromH1 ?? `《${main.title.split('-')[0]}》`) : '';
      // 头部引用块：「来源」一行另存（去掉文件哈希与本机路径），其余（用途、写法……）作摘要
      const quote = lines.slice(0, 20).filter((l) => l.startsWith('>')).map(plain);
      const src = quote.find((l) => /^来源/.test(l));
      b.source = src ? src.replace(/^来源[:：]\s*/, '').replace(/[（(]?sha256[^）)；;，,]*[）)]?/g, '').replace(/Desktop\\(Huangli\\)?(Recorded\\)?/g, '').slice(0, 200) : '';
      const rest = quote.filter((l) => l !== src && !/^(整理|分工|盘点|审定)/.test(l) && !l.includes('Claude')).map((l) => l.replace(/sha256\s*\S+/g, ''));
      const lead = rest.find((l) => /^用途/.test(l));
      const para = lines.find((l, i) => i > 0 && l.trim() && !/^[#|>]/.test(l));
      const sub = h1.split('·').slice(1).join('·').trim();
      b.summary = [sub, lead ?? rest[0] ?? plain(para ?? '')].filter(Boolean).join('。').slice(0, 300);
      b.toc = lines.filter((l) => /^##\s/.test(l)).map((l) => plain(l.replace(/^#+\s*/, ''))).slice(0, 40);
    }
    if (!b.title) b.title = ledgerTitle.split(/[／（]/)[0] || b.id;
    if (!b.source) b.source = ledgerTitle;
    if (!b.summary) b.summary = '本书只录了机读数据表，尚无整理稿。';
  }
  const order = new Map(FIELDS.map((f, i) => [f.id, i]));
  const fields = FIELDS.map((f) => ({ id: f.id, books: [...books.values()].filter((b) => b.field === f.id).sort((x, y) => x.id.localeCompare(y.id)) })).filter((f) => f.books.length);
  // 领域表外的目录也收（以后新加的领域不会丢）
  for (const b of books.values()) if (!order.has(b.field) && !fields.some((f) => f.id === b.field)) fields.push({ id: b.field, books: [...books.values()].filter((x) => x.field === b.field) });
  const allowed = new Set<string>();
  for (const b of books.values()) for (const d of [...b.docs, ...b.data, ...b.ledger]) allowed.add(d.path);
  return { index: { fields, docCount: [...books.values()].reduce((n, b) => n + b.docs.length + b.ledger.length, 0), dataCount: [...books.values()].reduce((n, b) => n + b.data.length, 0) }, allowed };
}

/** 行级检索：所有词（空格分开）同在一行即命中；附最近的标题。 */
export async function search(files: KnowledgeFiles, index: DianjiIndex, q: string, limit = 300): Promise<{ total: number; hits: DianjiHit[] }> {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  if (!terms.length) return { total: 0, hits: [] };
  const hits: DianjiHit[] = [];
  let total = 0;
  for (const f of index.fields)
    for (const b of f.books)
      for (const d of [...b.docs, ...b.ledger]) {
        if (!d.path.endsWith('.md')) continue;
        const lines = (await files.read(d.path)).split('\n');
        let heading = '';
        lines.forEach((line, i) => {
          if (/^#{1,6}\s/.test(line)) heading = plain(line.replace(/^#+\s*/, ''));
          const low = line.toLowerCase();
          if (!terms.every((t) => low.includes(t))) return;
          total++;
          if (hits.length >= limit) return;
          const text = plain(line.replace(/\|/g, ' ').replace(/\s+/g, ' '));
          const at = Math.max(0, text.toLowerCase().indexOf(terms[0]) - 50);
          hits.push({ path: d.path, title: d.title, book: `${b.id} ${b.title}`, line: i + 1, heading, text: (at ? '…' : '') + text.slice(at, at + 160) + (text.length > at + 160 ? '…' : '') });
        });
      }
  return { total, hits };
}

const memberCache = new Map<string, { at: number; member: boolean }>();
/** 会员资格：与 /api/almanac 同一口径（Supabase memberships、内部会员、三天体验）。 */
async function memberOf(authorization: string | null, env: { supabaseUrl: string; supabaseAnonKey: string; fetcher?: typeof fetch }): Promise<boolean> {
  if (!env.supabaseUrl || !env.supabaseAnonKey) return false;
  const user = await verifiedUser(authorization, env.supabaseUrl, env.fetcher);
  if (!user) return false;
  const hit = memberCache.get(user.sub);
  if (hit && Date.now() - hit.at < (hit.member ? 300_000 : 20_000)) return hit.member;
  const member = await isMember(env.supabaseUrl, env.supabaseAnonKey, authorization!, env.fetcher);
  memberCache.set(user.sub, { at: Date.now(), member });
  if (memberCache.size > 5000) memberCache.delete(memberCache.keys().next().value!);
  return member;
}

export async function handleKnowledgeRequest(
  req: { method: string; path: string; params: URLSearchParams; authorization: string | null },
  env: { files: KnowledgeFiles; supabaseUrl: string; supabaseAnonKey: string; fetcher?: typeof fetch; member?: (authorization: string | null) => Promise<boolean> },
): Promise<Answer> {
  try {
    if (req.method !== 'GET') return { status: 405, body: { error: 'method' } };
    built ??= buildIndex(env.files);
    built.catch(() => (built = null));
    const { index, allowed } = await built;
    const what = req.path.replace(/^\/api\/knowledge\/?/, '');
    const need: Record<string, DianjiFeature> = { index: 'index', doc: 'fulltext', search: 'search', data: 'data' };
    if (!need[what]) return { status: 404, body: { error: 'not-found' } };
    if (!dianjiAllowed(need[what], false)) {
      const member = env.member ? await env.member(req.authorization) : await memberOf(req.authorization, env);
      if (!member) return { status: req.authorization || env.member ? 403 : 401, body: { error: req.authorization || env.member ? 'member' : 'sign-in' } };
    }
    if (what === 'index') return { status: 200, body: index };
    if (what === 'search') {
      const q = (req.params.get('q') ?? '').slice(0, 40);
      return { status: 200, body: { q, ...(await search(env.files, index, q)) } };
    }
    const p = req.params.get('p') ?? '';
    const ok = allowed.has(p) && (what === 'doc' ? !p.startsWith('sources/data/') : p.startsWith('sources/data/'));
    if (!ok) return { status: 404, body: { error: 'not-found' } };
    return { status: 200, body: { path: p, text: await env.files.read(p) } };
  } catch {
    return { status: 500, body: { error: 'unavailable' } };
  }
}

/** 测试用：清掉已建的书目。 */
export const resetKnowledgeIndex = () => {
  built = null;
};
