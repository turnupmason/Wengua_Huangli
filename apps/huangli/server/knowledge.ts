/**
 * /api/knowledge：「典籍」频道的内容接口。知识库（docs/knowledge/）按需读取，不打进首屏包。
 *   GET /api/knowledge/index           书目：领域 → 书 → 篇（含摘要与目录）——免费
 *   GET /api/knowledge/doc?p=…          一篇全文（Markdown）——会员；每本书的第一篇免费试读（isTrialDoc）
 *   GET /api/knowledge/search?q=…       全文检索（行级，多个词须同在一行）——会员；不是会员的只给免费篇目里的，另报其余篇目里有几处
 *   GET /api/knowledge/data?p=…         工具用的机读数据（docs/sources/data/）——会员；界面不直接列出
 *   GET /api/knowledge/menglin?n=…      解梦用的《梦林玄解》，拆成小份（menglinPack.ts）
 * 发出去的文字一律先经 src/domain/dianjiClean.ts 清理（创始人 2026-12-06：内部语句不上 App）。
 * 免费与会员的分界见 src/domain/dianji.ts 的 DIANJI_ACCESS。路径只认书目里列出的文件（防越级读取）。
 */
import type { Answer } from './almanac';
import { memberOf, type AccountEnv } from './almanac';
import { verifiedUser } from './auth';
import { FIELDS, SEARCH_HINTS, SEARCH_NOTES, SEARCH_PAGE, dianjiAllowed, isTrialDoc, withoutBooks, type DianjiBook, type DianjiFeature, type DianjiIndex, type DianjiSearch } from '../src/domain/dianji';
import { HIDDEN_DOC, cleanDoc, cleanText, cleanTitle, cnOrdinal, h1Title, noteTitle } from '../src/domain/dianjiClean';
import { BOOKS } from '../src/domain/dianjiBooks';
import type { DreamSymbol } from '../src/domain/dream';
import type { MenglinData } from '../src/domain/menglin';
import { ALIASES } from './duizhao';
import { MENGLIN_PART, packMenglin } from './menglinPack';

/** 读文件的方式由运行环境给（开发服务器读磁盘；Worker 读静态资源）。路径相对 docs/，用「/」。 */
export interface KnowledgeFiles {
  list(): Promise<{ path: string; size: number }[]>;
  read(path: string): Promise<string>;
}

interface Built { index: DianjiIndex; docs: Set<string>; data: Set<string>; titles: Record<string, string> }
/** 构建时算好的书目（scripts/build-kb.ts 写 kb/built.json）；Worker 冷启动不再读原稿、逐篇清理。 */
const CN_D: Record<string, number> = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/** 「二十一」→ 21，「一百一十三」→ 113，「12」→ 12 */
export function cnInt(s: string): number {
  if (/^\d+$/.test(s)) return Number(s);
  let n = 0;
  let cur = 0;
  for (const c of s) {
    if (c === '百') (n += (cur || 1) * 100), (cur = 0);
    else if (c === '十') (n += (cur || 1) * 10), (cur = 0);
    else cur = CN_D[c] ?? 0;
  }
  return n + cur;
}
/** 分篇标题的卷次：卷首 0，「卷七」「第九期」「地集一上」取数（上下篇再分先后），「又四卷」排在正卷后；没有卷次给 Infinity。 */
export function volKey(t: string): number {
  if (/卷首/.test(t)) return 0;
  const you = /又([一二三四五六七八九十]+)卷/.exec(t);
  if (you) return 1000 + cnInt(you[1]);
  const bl = /^补录（([一二三四五])）/.exec(t);
  if (bl) return 900 + cnInt(bl[1]);
  const shx = /^([上中下])卷(（[上下]）)?/.exec(t);
  if (shx) return '上中下'.indexOf(shx[1]) + 1 + (shx[2] === '（下）' ? 0.5 : 0);
  if (/[章节]/.test(t) && !/卷|期|集/.test(t)) return Infinity; // 按章分篇的书照页码先后，不另排
  const m = /(?:卷|第|集)([〇零一二三四五六七八九十百]+|\d+)(?:期|卷)?/.exec(t);
  if (!m || /第[^期卷]*[章节部]/.test(t.slice(m.index, m.index + m[0].length + 2)) && !/卷|集/.test(m[0])) return Infinity;
  const half = /^[^（]*（下）|下[\s）]|下$/.test(t.slice(m.index + m[0].length, m.index + m[0].length + 3)) ? 0.5 : 0;
  return (/又/.test(t.slice(0, m.index + 1)) ? 1000 : 0) + cnInt(m[1]) + half;
}

export interface BuiltJson { index: DianjiIndex; docs: string[]; data: string[]; titles: Record<string, string>; bookOf: Record<string, string> }
/** Worker 用的现成资料：书目、按书分的清理后讲解稿（kb/book/Bxxx.json）、解梦表。 */
export interface Prebuilt {
  built(): Promise<BuiltJson>;
  /** 清理后的一篇讲解稿；book 为它所属的书。不缓存（Worker 内存有限）。 */
  cleaned(p: string, book: string): Promise<string>;
  /** 只读这一篇（kb/doc/<路径>.json）；/doc 用它，不读整本书（第三轮 M-09）。 */
  doc(p: string): Promise<string>;
  dreams(): Promise<DreamSymbol[]>;
  /** 《梦林玄解》拆小的一份（kb/menglin/<n>.json）。 */
  menglin(n: string): Promise<unknown>;
}
type Built2 = Built & { bookOf?: Record<string, string> };
export const builtToJson = (b: Built): BuiltJson => ({
  index: b.index,
  docs: [...b.docs],
  data: [...b.data],
  titles: b.titles,
  bookOf: Object.fromEntries(b.index.fields.flatMap((f) => f.books.flatMap((bk) => bk.docs.map((d) => [d.path, bk.id])))),
});
const BOOK_RE = /^B\d{3}/;
/** 已由新表取代、只作底稿的机读表，不进频道（B051 早期五表由 yipian-* 取代，D-0028 Q114）。 */
const HIDDEN_DATA = /^sources\/data\/B051-(shengjiang|qianzheng-tuiwei|gangrou-shishou|shishou-shigui|shier-guan-ci)\./;
let built: Promise<Built2> | null = null;
const cleaned = new Map<string, Promise<string>>();

/** 去掉 Markdown 记号，留可读文字。 */
const plain = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`_]/g, '').trim();

export async function buildIndex(files: KnowledgeFiles): Promise<Built> {
  const all = await files.list();
  const titles: Record<string, string> = Object.fromEntries(Object.entries(BOOKS).map(([id, b]) => [id, b.title]));
  const raw = new Map<string, string[]>();
  for (const f of all) {
    const parts = f.path.split('/');
    // 给读者写的书页（docs/dianji/Bxxx.md）与要义（docs/knowledge/领域/Bxxx…）
    const id = parts[0] === 'dianji' ? parts[1]?.match(BOOK_RE)?.[0] : parts[0] === 'knowledge' ? parts[2]?.match(BOOK_RE)?.[0] : undefined;
    if (!id || !BOOKS[id] || !f.path.endsWith('.md') || HIDDEN_DOC.test(f.path)) continue;
    raw.set(id, [...(raw.get(id) ?? []), f.path]);
  }
  const books: DianjiBook[] = [];
  for (const [id, info] of Object.entries(BOOKS)) {
    const paths = (raw.get(id) ?? []).sort((x, y) => x.localeCompare(y, 'zh', { numeric: true })) // 卷103 排在卷97 之后（开元占经一百二十卷）;
    if (!paths.length) continue;
    const name = (p: string) => p.split('/').pop()!.replace(/^B\d{3}-?/, '').replace(/\.md$/, '');
    const own = paths.find((p) => p === `dianji/${id}.md`);
    const tables = paths.find((p) => p === `dianji/${id}-表.md`);
    const top = paths.filter((p) => p.split('/').length === 3);
    const byLen = (x: string, y: string) => name(x).length - name(y).length;
    const kmain = top.filter((p) => info.title.includes(name(p).split('-')[0])).sort(byLen)[0] ?? top.sort(byLen)[0];
    const main = own ?? kmain ?? paths[0];
    const order = [main, ...(tables ? [tables] : []), ...(own && kmain ? [kmain] : []), ...paths.filter((x) => x !== main && x !== kmain && x !== tables)];
    // 清理后几乎没有正文的分篇不列
    const kept: { p: string; text: string; raw: string }[] = [];
    for (const p of order) {
      const raw = await files.read(p);
      const text = cleanDoc(raw, titles, p);
      if (p === main || text.replace(/\s+/g, '').length > 400) kept.push({ p, text, raw });
      cleaned.set(p, Promise.resolve(text)); // 建书目时已清过一遍，全文与检索接着用，不再清第二遍
    }
    const lines = kept[0].text.split('\n');
    // 文件名看不出篇名的分段笔记：取该篇第一个像样的章节名，再取一级标题括注里的章节名；都取不到才叫「第 N 部分」
    let n = 0;
    const used = new Set<string>();
    const docs = kept.map(({ p, text, raw }) => {
      let title = p === own ? '白话讲解' : p === tables ? '全部表格' : p === kmain ? (own ? '原书要义' : '全书要义') : cleanTitle(p, titles);
      if (!title) {
        n++;
        const t = [noteTitle(text), h1Title(raw)].find((x) => x && !used.has(x));
        title = t ?? `第 ${n} 部分`;
      }
      title = cnOrdinal(title);
      used.add(title);
      return { path: p, title };
    });
    // 按卷（期、集）的先后排：文件名按拼音排会把「卷七」排在「卷一」前（2026-12-16 逐页检查）；没有卷次的分篇按原次序跟在后面
    const lead = docs.filter((d) => /^(白话讲解|全部表格|原书要义|全书要义)$/.test(d.title));
    const rest = docs.filter((d) => !lead.includes(d));
    const keyed = rest.map((d, i) => ({ d, i, k: volKey(d.title) }));
    if (keyed.filter((x) => x.k < Infinity).length > 1) docs.splice(0, docs.length, ...lead, ...keyed.sort((x, y) => x.k - y.k || x.i - y.i).map((x) => x.d));
    books.push({
      id,
      ...info,
      toc: lines.filter((l) => /^##\s/.test(l)).map((l) => plain(l.replace(/^#+\s*/, ''))).filter(Boolean).slice(0, 40),
      docs,
    });
  }
  const fields = FIELDS.map((f) => ({ id: f.id, books: books.filter((b) => b.field === f.id) })).filter((f) => f.books.length);
  const docs = new Set<string>();
  for (const b of books) for (const d of b.docs) docs.add(d.path);
  const data = new Set(all.filter((f) => /^sources\/data\/(B\d{3}[^/]*|qiming-[^/]*)\.(json|jsonl|tsv|txt)$/.test(f.path) && !HIDDEN_DATA.test(f.path)).map((f) => f.path));
  return { index: { fields, docCount: docs.size }, docs, data, titles };
}

type DocReader = (p: string) => Promise<string>;
const cleanedDoc = (files: KnowledgeFiles, b: Built, p: string) => {
  let t = cleaned.get(p);
  if (!t) cleaned.set(p, (t = files.read(p).then((s) => cleanDoc(s, b.titles, p))));
  return t;
};

// ---------- 繁简通查 ----------
const ZI = 'sources/data/qiming-zi.json';
let variants: Promise<Map<string, string>> | null = null;
/** 字库里没有的常见异体（古书里「安牀」「上樑」常见）。 */
const VARIANT_EXTRA = [['床', '牀'], ['梁', '樑'], ['秘', '祕'], ['峰', '峯'], ['群', '羣'], ['卫', '衛', '衞'], ['铺', '鋪', '舖'], ['周', '週']];
/** 起名字库（z 简体、fan 首选繁体、fan_all 全部繁体）→ 每个字的全部写法（含自身）；只收有异写的字。 */
export function variantTable(json: string): Map<string, string> {
  const { chars } = JSON.parse(json) as { chars: Record<string, { z: string; fan: string; fan_all?: { z: string }[] }> };
  const m = new Map<string, Set<string>>();
  for (const c of Object.values(chars)) {
    const group = [c.z, c.fan, ...(c.fan_all ?? []).map((x) => x.z)];
    for (const ch of group) {
      const s = m.get(ch) ?? new Set<string>();
      for (const g of group) s.add(g);
      m.set(ch, s);
    }
  }
  // fix16 E-05：字库里没有的异体（牀、樑……）也互查，与 fanti.ts 搜索用的异体同一份
  for (const g of VARIANT_EXTRA) {
    const all = new Set(g.flatMap((ch) => [...(m.get(ch) ?? [ch])]));
    for (const ch of all) m.set(ch, all);
  }
  return new Map([...m].filter(([, s]) => s.size > 1).map(([k, s]) => [k, [...s].join('')]));
}
/** 一个检索词 → 正则：有繁简异写的字换成字符组，如「开业」→ [开開][业業]。 */
export function termPattern(term: string, v: Map<string, string>): RegExp {
  const esc = (c: string) => c.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const src = [...term].map((c) => (v.has(c) ? `[${[...v.get(c)!].map((x) => x.replace(/[\\\]^-]/g, '\\$&')).join('')}]` : esc(c))).join('');
  return new RegExp(src, 'iu');
}

/**
 * 行级检索（在清理后的文字上）：所有词（空格分开）同在一行即命中；附最近的标题。繁简互查。
 * 每次只回一页（SEARCH_PAGE 处，从 offset 起）；book／field 只筛结果，books 总按全部命中计数（给筛选框）。
 */
/** 检索结果一条的字数：手机上三行上下。 */
const HIT_CHARS = 52;
/** 一小节的正文不过这么多行的，算一段话：命中几句也只列一条。长的（逐条释义这类）一句一条。 */
const SHORT_SECTION = 12;
export async function search(
  read: DocReader,
  built0: Built,
  q: string,
  opt: { offset?: number; book?: string; field?: string; variants?: Map<string, string>; /** 不是会员：只给每部头一篇（免费）里的，其余只数个数 */ free?: boolean } = {},
): Promise<Omit<DianjiSearch, 'q'>> {
  // 查梦的（N31-1）：「梦见前男友」按「前男友」找，梦书排在前面
  const dream = /^梦/.test(q);
  const terms = q.split(/\s+/).map((t) => t.replace(/^梦[见到](?=.)/, '')).filter(Boolean).slice(0, 5);
  const offset = Math.max(0, Math.floor(opt.offset ?? 0)) || 0;
  const out: Omit<DianjiSearch, 'q'> = { total: 0, offset, hits: [], books: [], forms: [] };
  if (!terms.length) return out;
  const res = terms.map((t) => termPattern(t, opt.variants ?? new Map()));
  const forms = new Set<string>();
  // 诅咒、厌胜一类的段落：搜的不是这类词就不列（第五轮 J-14 k23：搜「七七」搜出「使对方病、疯或死」）
  const DARK = /诅咒|咒[人死]|针扎|厌胜|魇|使对方/;
  const wantDark = DARK.test(q);
  // 第九轮 T8（w5-T3）：搜「满月」「百日」多半是问宝宝，讲小孩的句子排在讲月相的前面
  const baby = /满月|滿月|百日|弥月|彌月/.test(q);
  const BABY = /小儿|小兒|婴|嬰|胎|宝宝|寶寶|孩|剃|酒|弥月|彌月|生子|产|產|出生/;
  // 先收齐命中再排：篇名、小节名里就有这个词的在前（搜「水」先给讲水火的那一节，不先给「刀落水中」，r21h-3）；
  // 其次白话正文在前，表格一行在后，诅咒、厌胜一类的段落最后（第四轮 J-16 y1、J-07 k23）；同类按书目次序
  const all: { hit: (typeof out.hits)[number]; rank: number }[] = [];
  for (const f of built0.index.fields)
    for (const b of f.books) {
      let n = 0;
      const same = terms.length === 1 && (terms[0].length > 2 || b.title.length === terms[0].length + 2) && res[0].test(b.title); // 第十轮 p26-N2：搜的就是这本书的名字，这本排第一
      const shown = (!opt.book || opt.book === b.id) && (!opt.field || opt.field === f.id);
      for (const d of b.docs) {
        const doc = await read(d.path);
        if (!res[0].test(doc)) continue;
        const paid = !!opt.free && d !== b.docs[0];
        let heading = '';
        // 小节从哪一行起、正文有几行：标题和它下面的话是一条，不拆成两三条
        let head = 0, took = -1;
        const rows = doc.split('\n'), prose = new Map<number, number>();
        rows.forEach((l, i, _, h = /^#{1,6}\s/.test(l)) => { if (h) head = i; else if (l.trim() && !/^\s*[|`]/.test(l)) prose.set(head, (prose.get(head) ?? 0) + 1); });
        head = 0;
        const kept = new Map<number, (typeof all)[number] & { title?: boolean }>();
        const flat = (l: string) => plain(l.replace(/\||<br\s*\/?>/g, ' ').replace(/^\s*([-*+>#]+|\d+[.)])\s*/, '').replace(/\s+/g, ' '));
        rows.forEach((line, i, all0) => {
          const isHead = /^#{1,6}\s/.test(line), table = line.trim().startsWith('|');
          if (isHead) { heading = plain(line.replace(/^#+\s*/, '')); head = i; }
          if (!res.every((r) => r.test(line))) return;
          if (dream && !/[梦夢]/.test(b.title + d.title + heading + line)) return; // 问梦的只列讲梦的：不把「水德星」「六蛇」算成梦见水、梦见蛇
          if (!wantDark && DARK.test(line)) return;
          if (i === took) return; // 上面「入宅总论：」那一条已经带上了
          const old = table ? undefined : kept.get(head);
          if (old && !old.title && (prose.get(head) ?? 0) <= SHORT_SECTION) return;
          let text = flat(line);
          if (/^.{1,36}[：:]$/.test(text)) { const at = all0.findIndex((l, k) => k > i && !!l.trim()), next = all0[at] ?? ''; if (!/^\s*[#|`]/.test(next)) { text += flat(next); took = at; } } // 「入宅总论：」这样只起个头的，带上下面头一条
          if (isHead) { const next = all0.slice(i + 1).find((l) => l.trim()) ?? '#'; if (!/^\s*[#|`]|页首/.test(next)) text = flat(next); } // 命中小节名：下面写它的头一句，不光秃秃一个词（盲审 s15 搜「沐浴」）
          if (!old?.title) {
            if (paid) out.locked = (out.locked ?? 0) + 1;
            else { n++; if (shown) out.total++; }
          }
          if (paid || !shown) { if (!table) kept.set(head, { title: isHead } as never); return; }
          for (const r of res) if (forms.size < 20) forms.add(line.match(r)![0]);
          // 只给搜到的那句前后两三行（2026-12-25 视觉总监 31）：从这一句的开头起，句子太长的从前面十六个字起
          const word = Math.max(0, text.search(res[0])), from = Math.max(0, word - 30), stop = text.slice(from, word).search(/[。；！？][^。；！？]*$/);
          const at = stop >= 0 ? from + stop + 1 : word <= 30 ? 0 : word - 16;
          const bare = !table && (!isHead || text.split(' ').length > 3) && !/[，。；：、？！]/.test(text);
          const one: (typeof all)[number] & { title?: boolean } = {
            rank: (DARK.test(line) ? 2 : table ? 1 : 0) + (bare ? 3 : 0) /* 光列几个词、没有一句话的排后面（盲审 s15 搜「沐浴」） */ - (res.some((r) => r.test(heading) || r.test(d.title)) ? 2 : 0) - (baby && BABY.test(line) ? 0.5 : 0) - (same ? 10 : 0) - (dream && f.id === 'minsu' ? 5 : 0),
            hit: { path: d.path, title: d.title, book: b.title, line: i + 1, heading, text: (at ? '……' + text.slice(at, at + HIT_CHARS).replace(/^[，、；：。！？）」』\s]+/, '') /* 第九轮 iOS 终版：截断处开头不留「…；」「…、」 */ : text.slice(0, HIT_CHARS)) + (text.length > at + HIT_CHARS ? '……' : ''), ...(table ? { table } : {}) },
            title: isHead,
          };
          // 先命中小节名的，换成下面那句话（小节名仍在那句话上头）
          if (old?.title) Object.assign(old, one, { rank: bare ? one.rank : Math.min(old.rank, one.rank) });
          else { all.push(one); if (!table) kept.set(head, one); }
        });
      }
      if (n) out.books.push({ id: b.id, title: b.title, field: f.id, n });
    }
  out.hits = all.sort((a, b) => a.rank - b.rank).slice(offset, offset + SEARCH_PAGE).map((x) => x.hit);
  out.forms = [...forms];
  if (!out.total && !opt.book) out.suggest = await suggestFor(read, built0, terms, opt.variants ?? new Map(), opt.free, dream ? 'minsu' : opt.field).then((x) => (/^梦[见到]./.test(q) ? x.map((c) => `梦见${c}`) : x));
  return out;
}

/** 0 处时的候选：白话→古书用词、用事别名（如 结婚↔嫁娶）、少一个词、截短的词。 */
export function suggestCandidates(terms: string[]): string[] {
  const out: string[] = [];
  const alias = [...Object.values(SEARCH_HINTS), ...Object.values(ALIASES)];
  for (const t of terms) {
    const swap = (a: string) => terms.map((x) => (x === t ? a : x)).join(' ');
    const lt = t.toLowerCase();
    for (const [w, alts] of Object.entries(SEARCH_HINTS)) if (lt.includes(w)) for (const a of alts) out.push(swap(lt.replace(w, a)));
    for (const g of alias) if (g.includes(t)) for (const a of g) if (a !== t) out.push(swap(a));
  }
  if (terms.length > 1) for (const t of terms) out.push(terms.filter((x) => x !== t).join(' '));
  // 截短只对汉字词（英文「wedding」截成「we」「ng」没有意义，第三轮 m5）；四字以上先试拆成两个词（「正月开市」→「正月 开市」，n5）
  // 第七轮 x18：民间俗忌（三娘煞、赤狗日）已有一句说明，不再截成「三娘」去配不相干的句子
  else if ([...terms[0]].length > 2 && /\p{Script=Han}/u.test(terms[0]) && !Object.keys(SEARCH_NOTES).some((w) => terms[0].includes(w))) {
    const c = [...terms[0]];
    if (c.length >= 4) out.push(`${c.slice(0, 2).join('')} ${c.slice(2).join('')}`);
    out.push(c.slice(0, 2).join(''), c.slice(-2).join(''));
  }
  // 只是把原词调了个顺序的（「入宅 先后」→「先后入宅」）不算建议（y3）；同样的字拆成更多个词的（「正月 开市」）算
  const same = (x: string) => [...x.replace(/\s+/g, '')].sort().join('');
  return [...new Set(out)].filter((x) => x && (same(x) !== same(terms.join('')) || x.split(' ').length > terms.length));
}
const KNOWN = new Set([...Object.values(SEARCH_HINTS), ...Object.values(ALIASES)].flat());
/** 只留真有结果的候选（每篇读一次，最多 4 个）；限了门类的只在那一门里找。 */
async function suggestFor(read: DocReader, built0: Built, terms: string[], v: Map<string, string>, free?: boolean, field?: string): Promise<string[]> {
  const cands = suggestCandidates(terms).slice(0, 12).map((c) => ({ c, res: c.split(' ').map((t) => termPattern(t, v)) }));
  const ok = new Set<string>();
  // 从一个词里截出来的两个字（「阿凡达」截成「阿凡」）：三部书以上都写着、或小标题里就有，才像个词；不然不提
  const whole = terms.length === 1 ? terms[0] : '', bit = (c: string) => c.length === 2 && whole.length > 2 && whole.includes(c) && !KNOWN.has(c), seen = new Map<string, Set<string>>();
  for (const f of built0.index.fields.filter((x) => !field || x.id === field))
    for (const b of f.books)
      for (const d of free ? b.docs.slice(0, 1) : b.docs) {
        const left = cands.filter((x) => !ok.has(x.c));
        if (!left.length) break;
        const doc = await read(d.path);
        for (const x of left) {
          if (!x.res[0].test(doc)) continue;
          const at = doc.split('\n').filter((l) => x.res.every((r) => r.test(l)));
          if (!at.length) continue;
          const books = seen.get(x.c) ?? new Set<string>();
          seen.set(x.c, books.add(b.id));
          if (!bit(x.c) || books.size > 2 || at.some((l) => /^#/.test(l))) ok.add(x.c);
        }
      }
  return cands.map((x) => x.c).filter((c) => ok.has(c)).slice(0, 4);
}

// ---------- 解梦：《解梦大全》下篇象征条目 ----------
const DREAM_DOC = 'knowledge/minsu/B086-解梦大全.md';
let dreams: Promise<DreamSymbol[]> | null = null;
let menglin: ReturnType<typeof menglinParts> | null = null;
/** 《梦林玄解》拆小的各份（构建时、开发服务器用）。 */
export const menglinParts = async (files: KnowledgeFiles) => packMenglin(JSON.parse(await files.read('sources/data/B102-menglin-jiemeng.json')) as MenglinData);
/** 从《解梦大全》整理稿第八节（按主题的索引）与第九节（逐条释义）建象征表；释义经 cleanText 清理。 */
export async function dreamIndex(files: KnowledgeFiles, titles: Record<string, string>): Promise<DreamSymbol[]> {
  const lines = (await files.read(DREAM_DOC)).split(/\r?\n/);
  const themeOf = new Map<string, string>();
  let theme = '';
  let i = lines.findIndex((l) => /^## 八、/.test(l));
  for (i++; i > 0 && i < lines.length && !/^## /.test(lines[i]); i++) {
    const t = lines[i].match(/^### (.+?)（/);
    if (t) theme = t[1];
    else for (const n of lines[i].split('、')) themeOf.set(n.replace(/\s*p[\d–-]+.*$/, '').trim(), theme);
  }
  const out: DreamSymbol[] = [];
  const seen = new Set<string>();
  const start = lines.findIndex((l) => /^## 九、/.test(l));
  for (const l of lines.slice(start)) {
    const m = l.match(/^- (?:\*\*)?([^*｜：]{1,24}?)(?:\*\*)?(?:｜[^：]*)?：(.+)$/);
    if (!m) continue;
    const name = m[1].replace(/^(梦见|梦到|梦中)/, '').trim();
    // 去掉编者按语：【……】、（注意：……）、（对照……）
    const text = cleanText(
      m[2]
        .replace(/【[^】]*】/g, '')
        .replace(/[（(][^（）()]*(?:注意|对照|可用|本书|译注|比较|卡片|出处|未说明|未提|整理)[^（）()]*[）)]/g, '')
        .replace(/(?:用途|流派|古代文化|对问卦)[：:][^。；]*[。；]?/g, '')
        .replace(/流派对照[：:]/g, '各派说法：'),
      titles,
    ).replace(/[；，]\s*$/, '。');
    // 整理稿里记页码、封底的行不是梦的象征（AI 用户试用发现「p187」「封底」混进象征表）
    if (/^[pP]\d|^\d|封底|封面|扉页|版权|目录|书脊|勒口|插页|附录/.test(name)) continue;
    if (!name || !text || seen.has(name)) continue;
    seen.add(name);
    out.push({ name, theme: themeOf.get(name) ?? themeOf.get(m[1].trim()) ?? '', text });
  }
  return out;
}
/** 会员资格：与 /api/almanac 同一口径与缓存（梅花易数会员或 huangli_member，server/almanac.ts）。 */
async function memberOfToken(authorization: string | null, env: AccountEnv): Promise<boolean> {
  if (!env.supabaseUrl || !env.supabaseAnonKey) return false;
  const user = await verifiedUser(authorization, env.supabaseUrl, env.fetcher);
  if (!user) return false;
  return (await memberOf(user.sub, env, authorization!)).member;
}

/**
 * 要会员的篇目先给人看开头几行（2026-12-25 视觉总监 免费 5）：只截这一小段，整篇不发到没开会员的手机上。标题、表格、说明不算。
 * 从本篇正文开始（免费 25）：分篇时开头接着上一篇的那一节（BEFORE）跳到下一个标题；体例、目录、记号这些整理说明（NOTE）不摆在最前头。整篇都是表的，取表里的字。
 */
const HEAD_CHARS = 150;
const BEFORE = /^(?:上一[章篇]|上段|上承|右上是前面|正文果无)|前一篇|上一分段/;
const NOTE = /^(?:记号|(?:月序|宫名)?约定|宫度记法|说明|注意|体例|范围|读法|术语|每节|每年：|条目共|共补|目录|[卷章]节?[^：。]{0,6}(?:目次|细目|目录|篇目表?|首题|标题|首）)|[^：。]{0,4}(?:目录|目次|细目)：|题[：:「]|卷端题|卷首标题|题下小注|卷次|署「|牌记|书名页|三栏|上栏横题|原书每|原书文字|原文（|财团法人|「?版權所有|本节以上|注：|与前|两本同印|本卷 ?\d+ ?条|本卷首|小节[题序]|读毕|另往前看|「六壬大全|（?与《|书前没有|卷[^，。]{1,6}(?:止于|开头)|宫名)|抄作|^原文：$|之「.」为「|错字|刻误|装饰纹样|无(?:方法内容|新内容|新方法|具体方法|可编程)|^空白页|^(?:著者|书名竖排|封面题|原著《|卷目：|卷首：「|自查：|全书分卷|全书内容分块|历书类：|本书题名|字注：|本范围|第.部分|另外：|无单独|全书没有择日|结论|题署、序跋|伤官、真神假神|三部分与|每条依次|据别本|通神论 ?\d+ ?篇|六亲论|占辞体例|共 ?\d+ ?[条占]|「[^」]{1,4}」是同条异说|抄本小节题|卷[上中下]经题|格数为|第二十层「|现代前言共|结构：|总数：|三传：\d|四课：第|可作参考的内容分界|可见的内容分组|张立文题字|小节题)|是今人的注|按体例用|注：「略」|页码对照|有版权著作/;
export function docHead(text: string): string {
  const take = (from: string[], skip: boolean) => {
    let out = '', over = false;
    for (const raw of from) {
      if (/^\s*#/.test(raw)) { over = false; continue; }
      const l = raw.replace(/^\s*(?:[-*+>]|\d+[.)])\s+/, '').replace(/<br\s*\/?>/g, ' '), t = l.replace(/\*\*/g, '').trim();
      if (skip && !out && (over ||= BEFORE.test(t))) continue;
      if (skip && NOTE.test(t)) continue; // 夹在中间的整理记录也不给（盲审 v21f：「装饰纹样。无方法内容。」）
      out += (out && '\n') + l;
      if (out.length >= HEAD_CHARS) break;
    }
    return out.slice(0, HEAD_CHARS);
  };
  const all = text.split('\n').filter((l) => l.trim() && !/^\s*(?:```|---|\d+[.)]?\s*$)/.test(l)), lines = all.filter((l) => !/^\s*\|/.test(l)), at = lines.findIndex((l) => /^#+\s*正文\s*$/.test(l));
  const rows = () => all.filter((l, i) => /^\s*\|/.test(l) && !/^\s*\|[\s|:-]+$/.test(l) && !/^\s*\|[\s|:-]+$/.test(all[i + 1] ?? '')).map((l) => l.split('|').map((c) => c.trim()).filter(Boolean).join('，'));
  return [take(lines.slice(at + 1), true), take(lines, true), take(rows(), false), take(lines, false)].find((x) => x.length >= 60) ?? take(lines, false);
}

export async function handleKnowledgeRequest(
  req: { method: string; path: string; params: URLSearchParams; authorization: string | null },
  env: AccountEnv & { files: KnowledgeFiles; pre?: Prebuilt; member?: (authorization: string | null) => Promise<boolean> },
): Promise<Answer> {
  try {
    if (req.method !== 'GET') return { status: 405, body: { error: 'method' } };
    built ??= env.pre ? env.pre.built().then((j) => ({ ...j, docs: new Set(j.docs), data: new Set(j.data) })) : buildIndex(env.files);
    built.catch(() => (built = null));
    const b: Built2 = await built;
    const pre = env.pre;
    const read: DocReader = pre ? (p) => pre.cleaned(p, b.bookOf?.[p] ?? '') : (p) => cleanedDoc(env.files, b, p);
    const what = req.path.replace(/^\/api\/knowledge\/?/, '');
    const need: Record<string, DianjiFeature> = { index: 'index', head: 'index', doc: 'fulltext', search: 'search', data: 'tools', dream: 'tools', menglin: 'tools' };
    if (!need[what]) return { status: 404, body: { error: 'not-found' } };
    // 免费试读：每本书的第一篇按服务器自己的书目判定。
    // 推算每项免费试 1 次（D-0021 第 26 点）：工具用的数据与解梦索引对所有人开放，次数只在用户本机记。
    // shortcut: 免费试用只在本机计次（domain/dianji.ts toolTried），直接调接口或清浏览器数据就能再用；要严格限次得按账号在服务器计次
    const trial = (what === 'doc' && isTrialDoc(b.index, req.params.get('p') ?? '')) || what === 'data' || what === 'dream' || what === 'menglin';
    let member = false;
    if (!trial && !dianjiAllowed(need[what], false)) {
      member = env.member ? await env.member(req.authorization) : await memberOfToken(req.authorization, env);
      if (!member && what !== 'search') return { status: req.authorization || env.member ? 403 : 401, body: { error: req.authorization || env.member ? 'member' : 'sign-in' } };
    }
    if (what === 'index') return { status: 200, body: b.index };
    if (what === 'search') {
      const q = (req.params.get('q') ?? '').slice(0, 40);
      // 繁简表读不到也照常检索（只是不通查）；下次再试
      variants ??= env.files.read(ZI).then(variantTable, () => {
        variants = null;
        return new Map<string, string>();
      });
      const opt = { offset: Number(req.params.get('o')) || 0, book: req.params.get('b') || undefined, field: req.params.get('f') || undefined, variants: await variants, free: !member };
      // no：这一版 App 不列的几部（flags.ts HIDDEN_BOOKS），一处也不数
      return { status: 200, body: { q, ...(await search(read, { ...b, index: withoutBooks(b.index, (req.params.get('no') ?? '').split(',').filter(Boolean)) }, q, opt)) } };
    }
    if (what === 'dream') {
      dreams ??= pre ? pre.dreams() : dreamIndex(env.files, b.titles);
      dreams.catch(() => (dreams = null));
      return { status: 200, body: { symbols: await dreams } };
    }
    if (what === 'menglin') {
      const n = req.params.get('n') ?? '';
      if (!MENGLIN_PART.test(n)) return { status: 404, body: { error: 'not-found' } };
      const part = pre ? await pre.menglin(n) : (await (menglin ??= menglinParts(env.files)))[n];
      return part ? { status: 200, body: part } : { status: 404, body: { error: 'not-found' } };
    }
    const p = req.params.get('p') ?? '';
    if (what === 'doc' && b.docs.has(p)) return { status: 200, body: { path: p, text: await (pre ? pre.doc(p) : read(p)) } };
    if (what === 'head' && b.docs.has(p)) return { status: 200, body: { path: p, text: docHead(await read(p)) } };
    if (what === 'data' && b.data.has(p)) return { status: 200, body: { path: p, text: await env.files.read(p) } };
    return { status: 404, body: { error: 'not-found' } };
  } catch (e) {
    console.error('knowledge', e); // 线上看 Cloudflare 日志
    return { status: 500, body: { error: 'unavailable' } };
  }
}

/** 测试用：清掉已建的书目与清理缓存。 */
export const resetKnowledgeIndex = () => {
  built = null;
  dreams = null;
  menglin = null;
  variants = null;
  cleaned.clear();
};
