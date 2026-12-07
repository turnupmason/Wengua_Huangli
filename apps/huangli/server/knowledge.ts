/**
 * /api/knowledge：「典籍」频道的内容接口。知识库（docs/knowledge/）按需读取，不打进首屏包。
 *   GET /api/knowledge/index           书目：领域 → 书 → 篇（含摘要与目录）——免费
 *   GET /api/knowledge/doc?p=…          一篇全文（Markdown）——会员
 *   GET /api/knowledge/search?q=…       全文检索（行级，多个词须同在一行）——会员
 *   GET /api/knowledge/data?p=…         工具用的机读数据（docs/sources/data/）——会员；界面不直接列出
 * 发出去的文字一律先经 src/domain/dianjiClean.ts 清理（创始人 2026-12-06：内部语句不上 App）。
 * 免费与会员的分界见 src/domain/dianji.ts 的 DIANJI_ACCESS。路径只认书目里列出的文件（防越级读取）。
 */
import type { Answer } from './almanac';
import { isMember } from './almanac';
import { verifiedUser } from './auth';
import { FIELDS, dianjiAllowed, type DianjiBook, type DianjiFeature, type DianjiHit, type DianjiIndex } from '../src/domain/dianji';
import { HIDDEN_DOC, cleanDoc, cleanText, cleanTitle } from '../src/domain/dianjiClean';

/** 读文件的方式由运行环境给（开发服务器读磁盘；Worker 读静态资源）。路径相对 docs/，用「/」。 */
export interface KnowledgeFiles {
  list(): Promise<{ path: string; size: number }[]>;
  read(path: string): Promise<string>;
}

interface Built { index: DianjiIndex; docs: Set<string>; data: Set<string>; titles: Record<string, string> }
const BOOK_RE = /^B\d{3}/;
let built: Promise<Built> | null = null;
const cleaned = new Map<string, Promise<string>>();

/** 去掉 Markdown 记号，留可读文字。 */
const plain = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`_]/g, '').trim();
const h1Of = (text: string) => plain(text.split('\n').find((l) => /^#\s/.test(l))?.replace(/^#\s*/, '') ?? '');

export async function buildIndex(files: KnowledgeFiles): Promise<Built> {
  const all = await files.list();
  const ledger = new Map<string, string>();
  const ledgerText = all.some((f) => f.path === 'sources/BOOKS.md') ? await files.read('sources/BOOKS.md') : '';
  for (const m of ledgerText.matchAll(/^\| (B\d{3}) \|[^|]*\|[^|]*\| ([^|]+) \|/gm)) ledger.set(m[1], m[2].trim().split(/[／（]/)[0]);
  const books = new Map<string, DianjiBook & { raw: string[] }>();
  for (const f of all) {
    const parts = f.path.split('/');
    const id = parts[2]?.match(BOOK_RE)?.[0];
    if (parts[0] !== 'knowledge' || !id || !f.path.endsWith('.md') || HIDDEN_DOC.test(f.path)) continue;
    let b = books.get(id);
    if (!b) books.set(id, (b = { id, title: '', field: parts[1], summary: '', toc: [], docs: [], raw: [] }));
    b.raw.push(f.path);
  }
  // 书名：主稿一级标题里的《》，否则用台账书名
  const titles: Record<string, string> = {};
  const mainOf = new Map<string, string>();
  const name = (p: string) => p.split('/')[2].replace(/^B\d{3}-?/, '').replace(/\.md$/, '');
  for (const b of books.values()) {
    b.raw.sort((x, y) => x.localeCompare(y, 'zh'));
    const top = b.raw.filter((p) => p.split('/').length === 3);
    const lt = ledger.get(b.id) ?? '';
    const byLen = (x: string, y: string) => name(x).length - name(y).length;
    const main = top.filter((p) => lt.includes(name(p))).sort(byLen)[0] ?? top.sort(byLen)[0] ?? b.raw[0];
    mainOf.set(b.id, main);
    b.title = h1Of(await files.read(main)).match(/《[^》]+》/)?.[0] ?? (lt ? (lt.startsWith('《') ? lt : `《${lt}》`) : `《${name(main).split('-')[0]}》`);
    titles[b.id] = b.title;
  }
  for (const b of books.values()) {
    const main = mainOf.get(b.id)!;
    const text = await files.read(main);
    const lines = cleanDoc(text, titles).split('\n');
    b.toc = lines.filter((l) => /^##\s/.test(l)).map((l) => plain(l.replace(/^#+\s*/, ''))).filter(Boolean).slice(0, 40);
    const sub = cleanText(h1Of(text).split('·').slice(1).join('·'), titles);
    const para = cleanText(plain(lines.find((l, i) => i > 0 && l.trim() && !/^[#|>`]/.test(l) && !/^\s*([-*+]|\d+[.)])\s/.test(l)) ?? ''), titles);
    b.summary = [sub, para].filter(Boolean).join('。').slice(0, 200) || (b.toc.length ? `内容：${b.toc.slice(0, 6).join('、')}` : '');
    b.docs = [main, ...b.raw.filter((p) => p !== main)].map((p) => ({
      path: p,
      title: p === main ? '全书要义' : cleanTitle(p.split('/').slice(2).join('/').replace(/^B\d{3}(-| \/ |\/)?/, ''), titles) || '分篇',
    }));
  }
  const fields = FIELDS.map((f) => ({
    id: f.id,
    books: [...books.values()]
      .filter((b) => b.field === f.id)
      .sort((x, y) => x.id.localeCompare(y.id))
      .map(({ raw: _raw, ...b }) => b),
  })).filter((f) => f.books.length);
  const docs = new Set<string>();
  for (const f of fields) for (const b of f.books) for (const d of b.docs) docs.add(d.path);
  const data = new Set(all.filter((f) => /^sources\/data\/B\d{3}[^/]*\.(json|jsonl|tsv|txt)$/.test(f.path)).map((f) => f.path));
  return { index: { fields, docCount: docs.size }, docs, data, titles };
}

const cleanedDoc = (files: KnowledgeFiles, b: Built, p: string) => {
  let t = cleaned.get(p);
  if (!t) cleaned.set(p, (t = files.read(p).then((s) => cleanDoc(s, b.titles))));
  return t;
};

/** 行级检索（在清理后的文字上）：所有词（空格分开）同在一行即命中；附最近的标题。 */
export async function search(files: KnowledgeFiles, built0: Built, q: string, limit = 300): Promise<{ total: number; hits: DianjiHit[] }> {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  if (!terms.length) return { total: 0, hits: [] };
  const hits: DianjiHit[] = [];
  let total = 0;
  for (const f of built0.index.fields)
    for (const b of f.books)
      for (const d of b.docs) {
        const lines = (await cleanedDoc(files, built0, d.path)).split('\n');
        let heading = '';
        lines.forEach((line, i) => {
          if (/^#{1,6}\s/.test(line)) heading = plain(line.replace(/^#+\s*/, ''));
          const low = line.toLowerCase();
          if (!terms.every((t) => low.includes(t))) return;
          total++;
          if (hits.length >= limit) return;
          const text = plain(line.replace(/\|/g, ' ').replace(/^\s*([-*+>#]+|\d+[.)])\s*/, '').replace(/\s+/g, ' '));
          const at = Math.max(0, text.toLowerCase().indexOf(terms[0]) - 50);
          hits.push({ path: d.path, title: d.title, book: b.title, line: i + 1, heading, text: (at ? '…' : '') + text.slice(at, at + 160) + (text.length > at + 160 ? '…' : '') });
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
    const b = await built;
    const what = req.path.replace(/^\/api\/knowledge\/?/, '');
    const need: Record<string, DianjiFeature> = { index: 'index', doc: 'fulltext', search: 'search', data: 'tools' };
    if (!need[what]) return { status: 404, body: { error: 'not-found' } };
    if (!dianjiAllowed(need[what], false)) {
      const member = env.member ? await env.member(req.authorization) : await memberOf(req.authorization, env);
      if (!member) return { status: req.authorization || env.member ? 403 : 401, body: { error: req.authorization || env.member ? 'member' : 'sign-in' } };
    }
    if (what === 'index') return { status: 200, body: b.index };
    if (what === 'search') {
      const q = (req.params.get('q') ?? '').slice(0, 40);
      return { status: 200, body: { q, ...(await search(env.files, b, q)) } };
    }
    const p = req.params.get('p') ?? '';
    if (what === 'doc' && b.docs.has(p)) return { status: 200, body: { path: p, text: await cleanedDoc(env.files, b, p) } };
    if (what === 'data' && b.data.has(p)) return { status: 200, body: { path: p, text: await env.files.read(p) } };
    return { status: 404, body: { error: 'not-found' } };
  } catch {
    return { status: 500, body: { error: 'unavailable' } };
  }
}

/** 测试用：清掉已建的书目与清理缓存。 */
export const resetKnowledgeIndex = () => {
  built = null;
  cleaned.clear();
};
