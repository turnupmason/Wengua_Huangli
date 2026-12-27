/**
 * 引用完整性全量检查（2026-12-15 全面检查）：
 * 1. 代码里给用户看的字符串中出现的每个《书名》都在 tests/fixtures/cite-registry.json 登记（收录书的别名／篇名／只引不收）；
 *    登记的书都在典籍书目里，书目每本书的正式书名也登记了。新写了书名没登记、写错书名（如《黄帝内经素问》）会在这里报出来。
 * 2. 代码里写死的典籍页链接（#/dianji/book?b=…&s=…）都打得开：书在书目里，s 是那本书某篇的标题。
 * 3. 典籍书目卡必填项不空；每本书都在台账 docs/sources/BOOKS.md 有一行。
 * 4. 选日子「每部书怎么说」的专门名单原文（全部入口）去掉书页、期号后不残留内部字样。
 * 5. 名词解释表（神煞白话）没有空项。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';
import { handleKnowledgeRequest, resetKnowledgeIndex, type KnowledgeFiles } from '../server/knowledge';
import { listQuoteOf } from '../server/almanac';
import { EVENTS } from '../server/yuxiaji';
import { BOOKS } from '../src/domain/dianjiBooks';
import { GLOSS, XIONG_GLOSS } from '../src/domain/plain';
import { parseMarkdown } from '../src/ui/dianji/Markdown';
import type { DianjiIndex } from '../src/domain/dianji';

const REG = JSON.parse(readFileSync(path.resolve('tests/fixtures/cite-registry.json'), 'utf8')) as { book: Record<string, string>; pian: Record<string, string>; ref: Record<string, string> };

/** server、src 代码里字符串字面量（不含注释）中的《书名》→ 出现位置 */
function codeTitles(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
  for (const f of [...walk('server'), ...walk('src')]) {
    const sf = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (n: ts.Node) => {
      const t = ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n) || ts.isJsxText(n) ? n.text : null;
      if (t) for (const m of t.matchAll(/《([^《》]{1,40})》/g)) out.set(m[1], [...(out.get(m[1]) ?? []), `${f}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`]);
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return out;
}

describe('书名登记', () => {
  const titles = codeTitles();
  it('代码里每个《书名》都登记了（收录书／篇名／只引不收）', () => {
    const miss = [...titles].filter(([t]) => !(t in REG.book) && !(t in REG.pian) && !(t in REG.ref)).map(([t, at]) => `《${t}》 ${at[0]}`);
    expect(miss).toEqual([]);
  });
  it('登记表里的书都在典籍书目里；书目每本书的正式书名都登记为它自己', () => {
    for (const [t, id] of Object.entries({ ...REG.book, ...REG.pian })) expect(BOOKS[id], `《${t}》→ ${id}`).toBeTruthy();
    for (const [id, b] of Object.entries(BOOKS)) expect(REG.book[/《([^》]+)》/.exec(b.title)![1]], b.title).toBe(id);
    // 同一部书不在两类里
    for (const t of Object.keys(REG.ref)) expect(t in REG.book || t in REG.pian, t).toBe(false);
  });
  it('登记表没有过时的条目（代码里已不用的书名要删掉）', () => {
    const stale = [...Object.keys(REG.book), ...Object.keys(REG.pian), ...Object.keys(REG.ref)].filter((t) => !titles.has(t) && !Object.values(BOOKS).some((b) => b.title.startsWith(`《${t}》`)));
    expect(stale).toEqual([]);
  });
});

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
    for (const d of ['knowledge', 'dianji', 'sources/data']) await walk(d);
    out.push({ path: 'sources/BOOKS.md', size: 1 });
    return out;
  },
  read: (p) => readFile(path.join(root, p), 'utf8'),
};
const call = (p: string) => handleKnowledgeRequest({ method: 'GET', path: p.split('?')[0], params: new URLSearchParams(p.split('?')[1] ?? ''), authorization: 'Bearer x' }, { files, supabaseUrl: '', supabaseAnonKey: '', member: async () => true });

describe('典籍页链接与书目', () => {
  beforeAll(() => resetKnowledgeIndex());
  it('代码里写死的 #/dianji/book 链接都打得开（书在书目里；s＝那本书某篇的标题；d＝那本书的篇）', async () => {
    const idx = (await call('/api/knowledge/index')).body as DianjiIndex;
    const books = new Map(idx.fields.flatMap((f) => f.books).map((b) => [b.id, b]));
    const src = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? src(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
    const links = src('src').flatMap((f) => [...readFileSync(f, 'utf8').replace(/\$\{encodeURIComponent\('([^']+)'\)\}/g, (_, t: string) => encodeURIComponent(t)).matchAll(/dianji\/book\?(b=B\d{3}[^"'`\s]*)/g)].map((m) => ({ at: f, q: new URLSearchParams(m[1]) })));
    expect(links.map(({ q }) => q.get('b')).sort()).toEqual(['B007', 'B018', 'B046', 'B050', 'B081', 'B081', 'B082', 'B088', 'B097']); // 痣、断掌（玉管照神局）；典籍里问许真君、皇帝看不看黄历、用神（盲测九乙）；胎神、六曜、小年（中华择吉）、搜梦；合婚、解梦页底的书名改走 bookHref（下一条查）
    for (const { at, q } of links) {
      const b = books.get(q.get('b')!);
      expect(b, `${at} ${q}`).toBeTruthy();
      const docs = q.get('d') ? b!.docs.filter((d) => d.path === q.get('d')) : b!.docs;
      expect(docs.length, `${at} ${q} d`).toBeGreaterThan(0);
      const s = q.get('s');
      if (!s) continue;
      const heads = (await Promise.all(docs.map(async (d) => ((await call(`/api/knowledge/doc?p=${encodeURIComponent(d.path)}`)).body as { text: string }).text))).flatMap((t) => parseMarkdown(t).flatMap((x) => (x.t === 'h' ? [x.text.replace(/[*`_]/g, '').trim()] : [])));
      expect(heads, `${at} s=${s}`).toContain(s);
    }
    // 典籍首页「历学会通」说明链接（DianjiView lixueNote）
    expect(books.get('B085')!.toc.some((t) => t.includes('历学会通'))).toBe(true);
  });
  it('书目卡必填项不空，书名带书名号；每本书都在台账有一行', () => {
    const ledger = readFileSync(path.join(root, 'sources/BOOKS.md'), 'utf8');
    for (const [id, b] of Object.entries(BOOKS)) {
      for (const k of ['title', 'author', 'era', 'about', 'method'] as const) expect(b[k]?.trim(), `${id} ${k}`).toBeTruthy();
      expect(b.title, id).toMatch(/^《[^《》]+》/); // 可带卷次、篇名，如《地理五诀》（卷五至卷八）、《备急千金要方》时日篇
      expect(ledger, `${id} 不在台账表格里`).toMatch(new RegExp(`^\\| ${id} \\|`, 'm'));
    }
  });
  it('台账写「未取得」「不收录」的书不在典籍书目里（状态过时会报出来）', () => {
    const ledger = readFileSync(path.join(root, 'sources/BOOKS.md'), 'utf8');
    const rows = ledger.split('\n').filter((l) => /^\| B\d{3} \|/.test(l));
    const bad = rows.filter((l) => BOOKS[l.slice(2, 6)] && /\| 未取得 \|/.test(l)).map((l) => l.slice(2, 6));
    expect(bad).toEqual([]);
  });
});

describe('选日子引文与名词解释', () => {
  it('全部入口的专门名单原文：不残留书页、期号、台账编号、「另按」', () => {
    const qs = EVENTS.filter((e) => e.listQuote).flatMap((e) => EVENTS.map((x) => [listQuoteOf(e.listQuote!, x.id), `${e.id}→${x.id}`, e.id === x.id] as const));
    expect(qs.length).toBeGreaterThan(100);
    // 修生基、安灵自己的那页说「另按《剋择讲义注解》某忌例」是对的；沿用到别的事不说
    for (const [q, at, own] of qs) expect(q, at).not.toMatch(own ? /书页|第[一二三四五六七八九十]+期|\bB\d{3}\b/ : /书页|第[一二三四五六七八九十]+期|\bB\d{3}\b|（(修生基|安灵)另按/);
  });
  it('神煞白话解释表没有空项', () => {
    for (const [k, v] of Object.entries({ ...GLOSS, ...XIONG_GLOSS })) expect(v.trim(), k).toBeTruthy();
  });
});
