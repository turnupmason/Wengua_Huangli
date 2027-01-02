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
import { gap, jian } from '../src/domain/dianjiPlain';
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
      const text = await shownDoc(files, titles, p);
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

/** 逐句审读定下的改句：路径⇥原句⇥改成。底稿（带页码、校勘记）不动，只改给读者看的那一份；改成空的、独占一行的整行去掉。 */
let gaiju: Promise<Map<string, [string, string, string][]>> | undefined;
export async function editedDoc(files: KnowledgeFiles, titles: Record<string, string>, p: string): Promise<string> {
  gaiju ??= files.read('knowledge/gaiju.tsv').then((t) => {
    const m = new Map<string, [string, string, string][]>();
    for (const l of t.split(/\r?\n/)) { const [f, o, n, all] = l.split('\t'); if (o) m.set(f, [...(m.get(f) ?? []), all === '末' ? [o.replace(/⏎/g, '\n'), n.replace(/⏎/g, '\n'), all] : /B096\/0[34]-/.test(f) ? [gap(o), n ?? '', all ?? ''] : [jian(gap(o)), jian(n ?? ''), all ?? '']]); } // 第四栏写「全」：同一句在这篇里每处都换；写「末」：句子是下面 shownDoc 排出来的，排完再换
    return m;
  }, () => new Map());
  let raw = await files.read(p);
  // 《八字合婚》按条编号的，条里夹着【存疑】的旁注：去掉旁注、留下那一条，号码才接得上
  if (/bazi\/B080\//.test(p)) raw = raw.replace(/^\s*\d+\. .*存疑.*$/gm, (l) => l.replace(/（[^（）]*【存疑[^】]*】[^（）]*）|【(?:[^【】]|【[^】]*】)*存疑(?:[^【】]|【[^】]*】)*】/g, ''));
  return swap(cleanDoc(raw, titles, p), ((await gaiju).get(p) ?? []).filter((v) => v[2] !== '末'));
}
/** 注文里拿「＝」当「是」用的换成字；算式（有数目、加减乘除、箭头的）照旧 */
function sayIs(t: string): string {
  return t.replace(/（＝建[+−-]\d(?:＝建[+−-]\d)*＝([\u4e00-\u9fff])）/g, '（就是建除里的「$1」）').replace(/[^，。；：|（）\n]*＝[^，。；：|（）\n]*/g, (s) => {
    if (/[\dπ＋+×÷−－→√½¼¾⅝]/.test(s)) return s;
    if (/[\u4e00-\u9fff]＝.*＝[\u4e00-\u9fff]/.test(s)) return s.split('＝').every((x) => x.trim().length < 8) ? s.replace(/\s*＝\s*/, '，也叫').replace(/\s*＝\s*/g, '、') : s.replace(/\s*＝\s*/g, '，就是'); // 「大败＝咸池＝大时」
    const [, a, b] = /^(.*?)\s*＝\s*(.*)$/.exec(s)!;
    return !b || (a && !/[\u4e00-\u9fff」』*]$/.test(a)) ? s : a && a.trim().length > 7 ? `${a}，${/^「[^」]+」$/.test(b.trim()) ? '叫' : '就是'}${b}` : a ? `${a}${a.trim().length < 5 && b.trim().length < 5 ? '就是' : '是'}${b}` : `就是${b}`;
  });
}
function swap(t: string, rows: [string, string, string][]): string {
  for (const [o, n, all] of rows) t = all === '全' ? t.replaceAll(o, n) : !n && t.includes(`\n${o}\n`) ? t.replace(`\n${o}\n`, '\n') : t.replace(o, () => n);
  return t;
}
export async function shownDoc(files: KnowledgeFiles, titles: Record<string, string>, p: string): Promise<string> {
  let t = await editedDoc(files, titles, p);
  // 《千金要方》逐卷是老药方：卷首都写明不能照着用
  if (/yunqi\/B05[12]/.test(p) && !/(?:^> |这一卷是)[^\n]*不能照着/m.test(t.slice(0, 1500))) t = t.replace(/^(\s*)\n\n/, (_, s: string) => `${s}\n> 书里的方子、扎针、艾灸和断生死的话只供了解，不能照着用；身体不舒服，请去看医生。${/商务本/.test(t) ? '文中说的「商务本」，是商务印书馆排印的《黄帝内经》。' : ''}\n\n`);
  // 标题底下又把标题写一遍的「夫妻健康：」；《八字合婚》篇末只剩题目和「/」的目录行
  t = t.replace(/^(#+ +(?:[\d一二三四五六七八九十]+[.、] ?)?([^\n]+))\n\s*\n\2：$/gm, '$1\n\n').replace(/^\| \d+ \|.*\| \/(?: [\d–]+)? \|$/gm, '');
  if (/B045-六壬大全/.test(p)) t = t.replace(/^\| 问题 \| 位置 \| 影响 \|\n(?:\|.*\n|\n(?=\|))+/m, '').replace('| 处理建议 |', '| 这里按哪种 |'); // 末尾那张是整理时的待办
  t = noCols(t, /B045-六壬大全/.test(p) ? /^(?:出处|详见|在哪)$/ : /B013\/part8/.test(p) ? /^出现次数$/ : undefined).replace(/^(?:学派|流派)：.*$/gm, '').replace(/^问卦$/gm, '');
  if (/\/B086-/.test(p)) t = t.replace(/^(- (?:\*\*)?([^：\n*]{1,8}?)(?:\*\*)?：)\2：/gm, '$1').replace(/^###(?=[^\s#])/gm, '### ');
  if (/\/B101-/.test(p)) t = t.replace(/\| ([^|\n]+) \| 近：([^|\n]+) \|/g, (m, a: string, b: string) => (a.trim() === b.trim() ? m.replace('近：', '同：') : m)); // 错字改过以后两边一样了
  if (/\/B101-/.test(p)) t = t.replace(/^\| 标题 \|\n\|-+\|\n(?:\|.*\n)+/m, ''); // 索引里都是截断的半句
  if (/yunqi\/B051\//.test(p)) t = suwen(t);
  if (/yunqi\/B05[12]/.test(p)) t = t.replace(/乾(?![坤卦山宫亥兑位元巽艮离坎震、为])/g, '干').replace(/[，；]?（「干」当作「干」）/g, '');
  if (/\/B086-/.test(p)) t = t.replace(/^要点：$/gm, '');
  if (/\/B011-/.test(p)) t = t.replace(/（(?:印|原刻作|原刻)「/g, '（刻作「').replace(/（(?:似|原刻似)「/g, '（刻似「');
  // 《象吉》康熙本全文：已写了改正的字，刻本原来刻成什么样就不再夹在句子里（底稿里留着）
  if (/\/B031-/.test(p)) t = t.replace(/（\*\*重点\*\*）/g, '').replace(/(第 \d+ 条) (?=[\u4e00-\u9fff])/g, '$1');
  // 《六壬大全》逐段录的，行文里还带着段号
  if (/liuren\/B0(?:45|89)/.test(p)) t = t.replace(/（(?:[据同与另见余]*\s?)\d{4}(?:[–-]\d{4})?(?:[、，；]\s?\d{4}(?:[–-]\d{4})?)*\s?/g, '（').replace(/[、，；]?\s?(?:另见|[同与据见])\s?\d{4}(?:[–-]\d{4})?(?!\s?[年法])/g, '').replace(/(?<=[\u4e00-\u9fff》」）])(?<!或)\s?(?<!或 )\d{4}(?:[–-]\d{4})?(?=[\s，。；、：）（／|])/g, '').replace(/（[，；、\s]*）/g, '').replace(/（[，；、]/g, '（');
  if (/liuren\/B045\/逐段\/08/.test(p)) t = t.replace(/(\| ?)(《[^》\n]+》)（([^（）\n]{1,8})）。(?! ?\|)/g, '$1$2讲$3：');
  if (/liuren\/B045/.test(p)) t = t.replace(/(?:[、，]\d{4}(?:[–-]\d{4})?)+(?=\s*\|)/g, '').replace(/\| \d{4}(?:[–-]\d{4})? (?=\|)/g, '|  ')
    .replace(/小标题：/g, '').replace(/例式([一二三四五六])引子：/g, '例$1：').replace(/([\u4e00-\u9fff]+)例式引子：/g, '$1的例子：').replace(/例式引子：/g, '例：')
    .replace(/省份「([^」]+)」（以下属/g, '$1（属').replace(/（以下为该省府州县卫所按宿分野的统计数）/g, '（按宿统计的府州县卫所数）').replace(/（原文未标省名）/g, '').replace(/陜/g, '陕')
    // 「择日用不用」一栏原来没有栏名，只写是、否
    .replace(/^(\| 神煞 \|.*\| )(?= \|$)/gm, '$1择日用不用').replace(/\| \*{0,2}是\*{0,2}(?=[（ ][^|]*\|$)/gm, '| 用').replace(/\| 择日也用(?=[（，][^|]*\|$)/gm, '| 用').replace(/\| 否(?= \|$)/gm, '| 不用')
    .replace(/例式引子（/g, '例（').replace(/([\u4e00-\u9fff]+?)?例式盘(?=[：（])/g, (_, h?: string) => `${h ?? ''}课式`).replace(/(?<=\| )例式(?=[：（])/g, '例').replace(/例式断语：/g, '断语：')
    .replace(/（排列：[^（）\n]*）/g, '').replace(/；?天盘([子丑寅卯辰巳午未申酉戌亥])[子丑寅卯辰巳午未申酉戌亥]{3}\/[^；。\n|，]*(?:，[未寅]旁标「[白贵]」)?/g, '；天盘$1加在地盘巳上，其余顺着排').replace(/[；，]?贵人位标「贵」/g, '')
    .replace(/(?<=[|。；）」\s])(歌|句)：/g, '歌诀：').replace(/(?<=[|。）」\s])注：/g, '注解：').replace(/；注：/g, '。注解：');
  if (/08-段4700/.test(p)) t = t.replace(/^(# .*)$/m, '$1\n\n四课、三传里，地支后面跟的一个字是天将的简称：贵是贵人，蛇是螣蛇，朱是朱雀，六是六合，勾是勾陈，青是青龙，空是天空，白是白虎，常是太常，玄是玄武，阴是太阴，后是天后。');
  if (/B031-开元占经/.test(p)) t = t.replace(/出处（某某曰／小注／史例）/g, '出处').replace(/（组题(?:，原无号)?）/g, '').replace(/讃/g, '赞').replace(/〈阙〉/g, '□').replace(/□是原本缺字/, '「□」是原本缺字')
    .replace(/^\| 卷 \| 小节 \| 原文「曰」 .*\n(?:\|.*(?:\n|$))+/gm, '').replace(/^(\| 项目 \| 数值 \| 出处 )\| 行 \|\n\|---\|---\|---\|---\|\n((?:\|.*\n)+)/gm, (_, h: string, r: string) => `${h}|\n|---|---|---|\n${r.replace(/\| [^|\n]* \|$/gm, '|')}`);
  if (/B088-/.test(p)) t = t.replace(/\| 取刻(?= \|)/g, '| 以刻本为准').replace(/取刻：/g, '以刻本为准：').replace(/均取刻/g, '都以刻本为准');
  // 《易经与姓名学》笔画字库里自造的四字缩写，展开成人话
  if (/B095\/08/.test(p)) t = t.replace(/（(?:缩写)?「[中晚][\u4e00-\u9fff]」）/g, '');
  if (/B095\//.test(p)) t = t.replace(/中劳晚吉/g, '中年劳累，晚年吉').replace(/中昌晚安/g, '中年昌盛，晚年平安').replace(/中([平苦劳隆吉昌])(?=晚(?:吉|年|昌|隆))/g, '中$1；').replace(/中苦(?=[；，。、 |])/g, '中年辛苦').replace(/晚(吉隆|吉荣幸|荣贵|劳多疾|吉昌)(?=[；，。、 |])/g, (_, x: string) => `晚年${({ 吉荣幸: '吉，荣幸', 劳多疾: '劳神多疾' } as Record<string, string>)[x] ?? x}`).replace(/([中晚])(隆|劳|平|昌|安|康|吉)(?![年期安心\u4e00-\u9fff]*[年期])(?=[；，。、或 |]|$)/gm, (_, a: string, b: string) => `${a}年${({ 隆: '隆昌', 劳: a === '晚' ? '劳神' : '劳累', 平: '平常', 昌: '昌盛', 安: '平安', 康: '安康', 吉: '吉' } as Record<string, string>)[b]}`);
  if (/tianwen\//.test(p)) t = t.replace(/(?<![\d\/.])(\d+) (\d+\/\d+)/g, '$1 又 $2').replace(/晋中兴徵/g, '晋中兴征').replace(/徵(?!音|羽|、|角|宫|商)/g, p.includes('/B026-') ? '徵' : '征').replace(/筭/g, '算').replace(/[鈇𫓧]锧/gu, '斧锧').replace(/王历曰/g, '玉历曰').replace(/\*\*目：/g, '**').replace(/（首行空）/g, '')
    .replace(/^(#+ )([\u4e00-\u9fff])(?=彗孛犯\2)/gm, '$1');
  // 《开元占经》备注里的校勘记号和条目互指：抄本写成什么字、哪里点了朱点，读的人用不上
  if (/tianwen\/B031-开元占经\.md/.test(p)) t = t.replace(/\| ([甲乙丙](?:、[甲乙丙])*)(?:（(卷十七?)）)? \|$/gm, (_, a: string, j?: string) => `| ${j ?? a.replace('甲', '卷一至十').replace('乙', '卷十一至二十').replace('丙', '卷二十一至三十')} |`).replace(/^\| 卷 \| 小节 \| 条数（表格行） \|\n(?:\|.*(?:\n|$))+/gm, '');
  if (/B029-/.test(p)) t = t.replace(/^(\|.*\| )(?:\d{2,3}|全书) \|$/gm, '$1 |').replace(/^(\| 基本数 \| 值 \|) 出处 \|\n\|---\|---\|---\|\n((?:\|.*\n)+)/m, (_, h: string, b: string) => `${h}\n|---|---|\n${b.replace(/\| [^|\n]*\|$/gm, '|')}`);
  if (/tianwen\/B031-/.test(p)) t = t.replace(/（(?:抄本作|抄作|原作|抄本|原文)「[^」\n]{1,10}」）/g, '').replace(/（(?:抄本夹注「脱一字」|抄本脱宿度|抄本缺宿度|抄本缺星数|抄本空缺|下空一格|重出|择日相关|同表|朱点|「死」朱笔旁补|早，朱笔旁改|「[期主说]」(?:「主」)?旁有朱点)）/g, '').replace(/（朱笔旁补「穆」）/g, '穆')
    .replace(/^(#+ )择日相关条目/gm, '$1和选日子有关的')
    .replace(/与\s?第 (\d+) 条(?!\d)/g, '与第 $1 条').replace(/与 (?=[\u4e00-\u9fff]|5c)/g, '与').replace(/卷内 第/g, '与本卷第').replace(/^(\|.*)$/gm, (l) => (/同辞|同事异宿|两说并录|重出|择日相关|同表|朱笔|朱点|下空一格|漫漶|「腊明」脱/.test(l) ? l.split('|').map((c) => {
      if (!/同辞|同事异宿|两说并录|重出|择日相关|同表|朱笔|朱点|下空一格|漫漶|「腊明」脱/.test(c)) return c;
      const s = c.trim().split(/[；;]/).filter((x) => !/朱笔|朱点|下空一格|漫漶|「腊明」脱|^(?:两说并录|同表|择日相关|月重出)$/.test(x.trim())).join('；').replace(/，两说并录/g, '').replace(/同事异宿/g, '说的是同一件事，星宿不同').replace(/(.*?)(?<!说)同辞(?:重出|作)?/g, (m: string, a: string) => (m.endsWith('作') ? `${a}说法相同，只是写作` : `${/^与|^和|^本卷/.test(a) ? a.replace(/^本卷/, '与本卷') : `与${a}`}说法相同`)).replace(/(与.*?)重出/g, '$1重复');
      return ` ${s || '—'} `; }).join('|') : l));
  if (/tianwen\/B031-开元占经\/卷(?:103|114|70|82)/.test(p)) t = t.replace(/^## 表格\s*\n(?:\s*\n|\|.*\n?|- .*\n?)*/m, '');
  if (/liuren\//.test(p)) t = t.replace(/（无(?:题注|附喻)）/g, '').replace(/（重出）/g, '');
  if (/B085-选择/.test(p)) t = t.replace(/组忌([甲乙丙])/g, '$1组忌日').replace(/＋种植总则宜项/g, '，另加种植通用的宜日').replace(/种植总则忌项/g, '种植通用的忌日').replace(/另受种植总则(?:（p\d+）)?/g, '').replace(/- 下表「种植总则宜项／忌项」即指上文。/, '- 下表说的「种植通用的宜日、忌日」就是上面这一条。').replace(/\| —，另加种植通用的宜日/g, '| 种植通用的宜日').replace(/\*\*种植总则\*\*/, '**种植通用的宜忌**');
  if (/zeri\//.test(p)) t = t.replace(/[(（]小字[:：]([^()（）\n]*)[)）]/g, '（注：$1）').replace(/舡/g, '船').replace(/杯椀/g, '杯碗').replace(/跌蹼/g, '跌扑').replace(/\| 判定写法(?= \|)/g, '| 怎么算合').replace(/本书只提名/g, '书里只提到名字').replace(/竿（应午）/g, '午（书上误印「竿」）').replace(/纳粟秦名/g, '纳粟奏名');
  // 原书的图不在这里，图号对读者没用；图里的意思都另用文字写了
  if (/\/B081-/.test(p)) t = t.replace(/（图 ?\d+(?:，[^（）]*)?）/g, '').replace(/（图 ?\d+：/g, '（').replace(/^- \*\*图 ?\d+\*\*：/gm, '- ').replace(/图 ?\d+(?:：| (?=[\u4e00-\u9fff]))/g, '');
  // 《鳌头》只说「某事 15 日」「书里按月列了表」、不说是哪几天的，没有用处；日子另在表里
  if (/\/B013\/part3/.test(p)) t = t.replace(/^- (?:\*\*[^*\n]+\*\*(?:（[^）\n]*）)? ?\d+ 日[、。])+\n/gm, '').replace(/^- [^\n。]*(?:原书|书里)按月列(?:有吉日|了表)。\n/gm, '').replace(/^(- \*\*[^*\n]+?)(\*\*(?:（[^）\n]*）)?) ?\d+ 日[，；](?:又(?=宜))?/gm, '$1$2：').replace(/^- \*\*通用 \d+ 日\*\*[；。]/gm, '- **通用**：');
  // 《协纪》年表、月表后面的补记是几次补的，号码接不上
  if (/\/B007\/(?:15-19|20-31)/.test(p)) t = t.replace(/^(\s*)\d+\. /gm, '$1- ');
  if (/\/B012-/.test(p)) t = t.replace(/^- 所忌所主：/gm, '- 忌什么：').replace(/^- 方位查：/gm, '- 在哪一方：查').replace(/^(- [^：\n]{1,10}：)读法：/gm, '$1');
  t = t.replace(/“([^”\n]*)”/g, '「$1」').replace(/‘([^’\n]*)’/g, '『$1』'); // 各篇都用「」
  if (/B011-康熙本/.test(p)) t = t.replace(/；（刻作「某」）是刻本上原来的字[^。]*(?=。)/, '').replace(/（(?:刻作|印似|刻似)[^（）]*(?:（[^（）]*）[^（）]*)?）/g, '');
  if (/\/B011-/.test(p)) t = t.replace(/([\u4e00-\u9fff）」〕]),/g, '$1，');
  if (/\/B012-/.test(p)) t = t.replace(/〔简释〕：/g, '〔简释〕').replace(/(?:（[^（）]*）〔注作「[^」]*」〕；?)+(?= \|)/g, (c) => { // 「（忌动土。）〔注作「土忌」〕；（忌登高。）〔注作「跌蹼」〕」：两样才分着写名字
    const xs = [...c.matchAll(/（([^（）]*?)。?）〔注作「([^」]*)」〕/g)];
    return `${xs.map(([, s, n]) => (xs.length > 1 ? `${n}${/^[宜忌]/.test(s) ? '' : '宜'}${s}` : s)).join('；')}。`;
  });
  if (/\/B013\/part2/.test(p)) t = t.replace(/^## 十、小儿关煞与胎产\n/m, '$&\n下面这些关煞都是旧书的说法，孩子不舒服请看医生。\n');
  if (/\/B013\/part6/.test(p)) t = t.replace(/^## 二、年月日家吉凶神.*\n/m, '$&\n表里说的祸福，都是旧书的话。\n');
  if (/\/B013\//.test(p)) t = t.replace(/注：钟按(?=《)/g, '注：').replace(/钟按(?=另?引|订|释|说明|补)|钟义明|钟氏(?!按)/g, '后来的注家').replace(/注：钟氏?按：?/g, '注：后来的注家说，').replace(/钟氏?按：/g, '后来的注家说，').replace(/钟氏?按 ?/g, '后来的注家说');
  if (/\/B079-/.test(p)) t = t.replace(/^### [左右]$/gm, '');
  if (/\/B08[13]-/.test(p)) t = t.replace(/"([^"\n]*)"/g, '「$1」');
  if (/\/B083-/.test(p)) t = t.replace(/（(?:附[^（）]*图(?:：[^（）]*)?|图(?:：[^（）]*)?)）/g, '').replace(/^## 一、宜忌条例末尾：吉凶相抵诸例\n[\s\S]*?(?=^## )/m, '').replace(/^(?=1\. \*\*天贼\*\*：协纪)/m, '## 《协纪》和通行说法不同的地方\n\n'); // 页面不配图；那一节和前面二十九条重了
  if (/fengshui\//.test(p)) t = t.replace(/湾抱/g, '弯抱');
  // 罗盘那张星度表：半角括号、逗号和「危.95」这种数据写法换成话；同一位注家认字认成了几样，统一成最多的一种
  if (/\/B090\//.test(p)) t = t.replace(/熊宗[岳嵩吕严]/g, '熊宗岩').replace(/^(- [上下]（表头) ([^）]+)）：(.*)$/gm, (_, h: string, a: string, s: string) => `${h}：${a.replace(/\((?!空)[^)]*\)/g, '').replace(/\(空\)/g, '空亡').replace(/,/g, '、')}）：${s.replace(/(^|；)([一-龥])\.\d+(?=；|。)/g, '').replace(/([一-龥])\.\d+/g, '$1宿余分')}`);
  if (/\/B082-/.test(p)) t = t.replace(/（原作「[^」]{1,3}」）/g, '');
  // 《通书大全》一类日子连着抄的「癸酉丁酉丙子」：每天之间加顿号；「甲子乙丑海中金」两个一组的不动
  if (/\/B089\//.test(p)) t = t.replace(/(?:[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]){2,}(?![金木水火土音海])/g, (m, i: number, s: string) => (m.length > 4 || (/\/07-/.test(p) && /(?:^|[；：])\s*(?:[正一二三四五六七八九十]{1,2}(?:、[一二三四五六七八九十]{1,2})?月?|春|夏|秋|冬)\s?$/.test(s.slice(Math.max(0, i - 9), i))) ? m.match(/../g)!.join('、') : m)).replace(/台本/g, '官刻通书');
  if (/\/B049-/.test(p)) t = t.replace(/(「[^」\n]{1,12}」)＝/g, '$1是指');
  if (/\/B050-/.test(p)) t = t.replace(/（注解概括）：/g, '：').replace(/注解概括：/g, '注解说：');
  if (/\/B011-|\/B101-/.test(p)) t = columns(t);
  // 《解梦灵书》上栏左边一小栏是一段段小题目连着刻的，照题目分开
  if (/\/B101-/.test(p)) t = t.replace(/(### 上栏左边的一小栏\n\n)([^\n]+)/, (_, h: string, s: string) => h + s.replace(/(?:歲置閏之法|定閏月法(?=若)|定月大小(?=廖)|定節氣(?:日時|時刻)法|歲時紀事|(?<!歲時紀事)求龍治水|求牛耕地|求得辛日|求二社日|求梅雨日|定三伏日|求臘日法|天文雜占|論(?:日(?=夫)|月(?=月)|星(?=星)|風(?=日)|雨(?=雨)|雲(?=雲)|霞(?=朝)|露(?=正)|虹霓|雷(?=正)|電(?=正)|冰(?=冰)|霜(?=初)|雪(?=正))|斷(?:甲子日|立春法))/g, '\n\n**$&**　').replace(/^(節候制度)/, '**$1**　'));
  if (/\/B031-/.test(p)) t = t.replace(/^这一卷讲的是：.*$/gm, '').replace(/^#+ 附：(?:择日、历日相关条目总清单|全段择日／历日相关条目汇总).*\n(?:(?!#).*\n)*/gm, '');
  if (/\/B095\//.test(p)) t = t.replace(/（压缩）/g, '').replace(/与通行本同/g, '和通行的《周易》一样');
  if (/\/B102-/.test(p)) t = t.replace(/〔X\?〕/g, '〔?〕');
  t = noHusk(ownHabit(p, t).replace(/^(?!\s*\|).*\S \| .* \|.*$/gm, saidRow));
  if (/\/B051\//.test(p)) t = t.replace(/(三字|五条)均不见于经文/g, '$1正文里都没有').replace(/不见于经文/g, '正文里没有').replace(/本(篇|卷)(?=[一-龥]{0,2}经文)/g, '这一$1').replace(/经文亦无/g, '正文里也没有').replace(/经文(?:无|不见)(?=[「，。（；）\n]|$)/gm, '正文里没有').replace(/当为注文用字/g, '应是注里的字').replace(/当为注文或异文用字/g, '应是注里或别的本子里的字');
  if (/\/B007-协纪辨方书/.test(p)) t = t.replace(/\(黄黑道\)/g, '（黄黑道）');
  // 末行有的照「＝」换成字以前的样子写，有的照换过以后的写：先换找得到的，换过字再补一遍
  const late: [string, string, string][] = [];
  for (const v of ((await gaiju!).get(p) ?? []).filter((x) => x[2] === '末')) { if (t.includes(v[0])) t = swap(t, [v]); else late.push(v); }
  t = sayIs(t);
  // 这两部逐叶录的原文是另外收拾的，前面那道转简体没管到
  if (/\/B101-解梦灵书-卷二|\/B011-康熙本/.test(p)) { t = t.split('\n').map((l) => jian(l)).join('\n'); for (const r of late) { r[0] = jian(r[0]); r[1] = jian(r[1]); } }
  // 「10 000 分」「91.314 375 度」：数目照平常写法连着写
  if (/\/tianwen\/|\/B079-|\/B084-/.test(p)) return swap(t, late).replace(/\d+(?:\.\d+)?(?: \d{3})+(?:\.\d+(?: \d{3})*)?(?: \d{1,2})?(?!\d)/g, (m) => m.replace(/ /g, ''));
  if (!/\/B013\/part[568]/.test(p)) return swap(t, late);
  const last: typeof late = [];
  for (const r of late) { if (t.includes(r[0])) t = swap(t, [r]); else last.push(r); }
  return swap(aoTable(t), last);
}
/** 《素问》逐条：分类用的标签、只问一声没下文的问答、把上面的引文再抄一遍的索引、简体里两边一样的「某当作某」、和原文一字不差的释文，都不给读者看 */
function suwen(t: string): string {
  const bare = (s: string) => s.replace(/[^\u3400-\u9fff]/g, '');
  // 同一句白话拆成上下两条、各带半句原文的：并成一条，原文都留着
  const half = /^- ([^『』]{4,}?)[：。]?((?:『[^』]*』)+)。?$/, said = (s: string) => bare(s.replace(/（[^）]*）/g, ''));
  const join = (s: string) => s.split('\n').reduce<string[]>((out, l) => {
    const b = half.exec(l), a = b && half.exec(out[out.length - 1] ?? '');
    if (!a || !b || /（[一二三四五六七八九十]）/.test(a[1] + b[1])) { out.push(l); return out; }
    const x = said(a[1]), y = said(b[1]), q = bare(a[2]).includes(bare(b[2])) ? a[2] : bare(b[2]).includes(bare(a[2])) ? b[2] : a[2] + b[2];
    if (x.length > 3 && y.includes(x)) out[out.length - 1] = `- ${b[1]}。${q}。`;
    else if (y.length > 3 && x.includes(y)) out[out.length - 1] = `- ${a[1]}。${q}。`;
    else out.push(l);
    return out;
  }, []).join('\n');
  return join(t
    .replace(/^(- [^『』\n]*[\u4e00-\u9fff）])(『[^』\n]*』。?)$/gm, '$1：$2')
    .replace(/^( *- )([^：\n]{1,8})：『\2（([^）\n]*)）』：见(『[^』\n]*』)。?$/gm, '$1$2：$3（见$4）。')
    .replace(/^\*\*(?:与择日、时令相关|讲到日子、时辰的)[^*]*\*\*[：:]?.*\n(?:\s*\n)?(?:\s*[-*] .*\n)*/gm, '')
    .replace(/^- 【问答】[^『]*『([^』]*)』[。，]?$/gm, (l: string, y: string) => (y.length < 24 || /(?:曰|善|奈何？|何也？)$/.test(y) ? '' : l))
    .replace(/【(?:运气|时令|病机|针刺|诊法|治则|藏象|脉象|人物书名|方药|天文历法|音义|腧穴|养生|问答|阴阳|经络|药食|灸|时日|地理|先兆|农事|其他|病候)】/g, '')
    .replace(/「([^」]{1,4})」(?:据商务本|商务本)?(?:当作|作)「\1」[；，]?/g, '').replace(/（[；，、]*）/g, '').replace(/（[；，、]/g, '（').replace(/[；，、]）/g, '）')
    .replace(/^- ([^『』]+?)：?『([^』]*)』(。?)$/gm, (l: string, a: string, y: string, e: string) => (bare(a) === bare(y) ? `- 『${y}』${e}` : l)));
}
/** 照刻本一面一面录的（每面上下两栏）：上栏接上栏、下栏接下栏，断在页边的话接成一句 */
function columns(t: string): string {
  if ((t.match(/^\*\*[上下]栏\*\*/gm) ?? []).length < 8) return t;
  const head: string[] = [], col: Record<string, string[]> = { 上: [], 左: [], 下: [] };
  let at = '', done = '';
  const flush = () => { for (const k of ['上', '左', '下']) if (col[k].length) { done += `\n\n### ${k === '左' ? '上栏左边的一小栏' : `${k}栏`}\n\n${col[k].join('\n')}\n`; col[k] = []; } };
  for (const l of t.split('\n')) {
    const m = /^\*\*([上下])栏\*\*(?:<br>)?(.*)$/.exec(l);
    if (m) {
      at = m[1];
      // 《解梦灵书》上栏右边、左边又各是一篇，同一面里写成「右段……左段……」：左边的另接成一栏，不插进右边的句子
      const [right, ...left] = m[2].split(/(?:<br>)?左段[\s\u3000]*/);
      for (const [k, s] of [[at, right], ...(left.length ? [['左', left.join('')]] : [])]) {
      const a = col[k], rest = s.replace(/^右段(?:<br>|[\s\u3000]*)/, '');
      while (a.length && !a[a.length - 1].trim()) a.pop();
      const last = a[a.length - 1];
      if (last && rest && !/^[|#]/.test(last) && !/[。！？〇○]$|<br>$/.test(last.replace(/（接下一[面页叶]）$/, '').trim())) a[a.length - 1] = last.replace(/（接下一[面页叶]）$/, '') + rest;
      else { if (last) a[a.length - 1] = last.replace(/（接下一[面页叶]）$/, ''); a.push('', rest); }
      }
    } else if (at && /^#{3,} /.test(l)) continue; // 「第二叶 正面」一类，一面一个的题目
    else if (/^#{1,2} /.test(l)) { flush(); at = ''; done += `\n${l}`; }
    else if (at) col[at].push(l.replace(/^(?:右段|左段)(?:<br>|[\s\u3000]*)/, ''));
    else if (done) done += `\n${l}`; else head.push(l);
  }
  flush();
  return `${head.join('\n')}${done}`.replace(/两栏各是各的文章，一栏的话接到下一面的同一栏/, '两栏各是各的文章；这里把各面的上栏接在一起、下栏接在一起，分开排').replace(/（接下一[面页叶]）/g, '').replace(/\n{3,}/g, '\n\n');
}
/** 表里整理时自用的栏（页、能否推算）：连表头整栏不给读者看 */
/** 《鳌头》几张大表录得像程序的数据（「正:7,21」「年×月→宫」「造作是吉(」）：换成书面的写法 */
const AO_KIND: [RegExp, string][] = [
  [/^(?:各月|月：|大小月：)?农历日$/, '农历日子'], [/^年×月→日$|^按年月查日子$/, '按年、月查日子'], [/^年×月→中宫$/, '按年、月查中宫'], [/^年×月：中宫星$/, '按年、月查中宫的星'],
  [/^年×月→宫$|^按年月查落在哪一宫$/, '按年、月查落在哪一宫'], [/^年×?月：方$/, '按年、月查方位'], [/^年×月$/, '按年、月查'], [/^年：方\(岁起顺数\)$/, '按年查方位，从岁支顺数'],
  [/^年：山／方$/, '按年查山和方位'], [/^年：日／方$/, '按年查日和方位'], [/^(年|月|日干|日支)：处所$/, '按$1查在什么地方'], [/^日支：宿$/, '按日支查宿'], [/^月相×宿$/, '按月相查宿'],
  [/^日干：日支$/, '按日干查日支'], [/^日干→时$/, '按日干查时辰'], [/^年→月日时$/, '按年查月、日、时'], [/^年干→日$/, '按年干查日'], [/^月\(三合\)(日[支干])$/, '按月的三合查$1'],
];
const nong = (n: string) => (+n <= 10 ? '初' : +n < 20 ? '十' : +n === 20 ? '二十' : +n < 30 ? '廿' : '三十') + (+n % 10 ? '一二三四五六七八九'[(+n % 10) - 1] : +n === 10 ? '十' : '');
function aoTable(t: string): string {
  return t.split('\n').map((l) => {
    const c = l.split('|');
    if (c.length > 6 && /^ \d+ $/.test(c[1])) {
      const kind = c[3].trim(), M = '(?:正|十[一二]?|[二三四五六七八九])';
      if (/月/.test(kind)) c[5] = c[5].replace(new RegExp(`(^ ?|[；:])(${M}):`, 'g'), /农历日$/.test(kind) ? '$1$2月' : '$1$2月：');
      if (/农历日$/.test(kind)) c[5] = c[5].replace(/\d+/g, nong).replace(/,/g, '、').replace(/入(?=[初十二廿三])/g, '入、');
      if (/^每节后/.test(kind)) c[5] = c[5].replace(/:(\d+)/g, '后第 $1 天');
      const k = AO_KIND.find(([re]) => re.test(kind)); if (k) c[3] = ` ${kind.replace(...k)} `;
      l = c.join('|');
    }
    return l.replace(/(造作|埋葬|嫁娶|婚姻|开门放水|行船|起工修筑坟墓)是([吉凶])/g, '$1$2').replace(/\(([^()\n]*[\u4e00-\u9fff][^()\n]*)\)/g, '（$1）')
      .replace(/(?<=[\u4e00-\u9fff）」]) ?([,;:]) ?/g, (_, x: string) => ({ ',': '，', ';': '；', ':': '：' })[x]!).replace(/(正六十一|二七十二|三八|四九|五十)(?=：顺)/g, (m) => ({ 正六十一: '正、六、十一月', 二七十二: '二、七、十二月', 三八: '三、八月', 四九: '四、九月', 五十: '五、十月' })[m]!);
  }).join('\n');
}
function noCols(t: string, own = /^(?:页|能否推算|详见|在哪|影响)$/): string {
  let drop: number[] | null = null;
  return t.split('\n').map((l) => {
    if (!/^\s*\|.*\|\s*$/.test(l)) { drop = null; return l; }
    const c = l.trim().slice(1, -1).split('|');
    drop ??= c.flatMap((x, i) => (own.test(x.trim()) ? [i] : []));
    if (!drop.length || c.length < 3) return l;
    return `|${c.filter((_, i) => !drop!.includes(i)).join('|')}|`;
  }).join('\n');
}
/** 几本笔记各有一套整理时的写法，统一换成读者看得懂的：B007 的今人注标签、B081 的竖线与等号、几本的「×3」 */
function ownHabit(p: string, t: string): string {
  if (/\/B007\//.test(p)) t = t
    .replace(/^(#+ )(?:编者按语|主要按语|按语)\s*[／/]\s*裁[决定]汇总$/gm, '$1按语小结')
    .replace(/^(#+ )(?:今人注|总论白话) · /gm, (_, h: string) => `${h}今人注：`).replace(/^(#+ .*)【白话】/gm, '$1')
    .replace(/^(#+ .*?)（(?:前|后)半：?([^）]*)）/gm, (_, h: string, x: string) => (x ? `${h}（${x}）` : h)).replace(/^(#+ .*)$/gm, (h) => h.replace(/ · (?=按语|今按|现代注|总论)/g, '：').replace(/ · /g, '、'))
    .replace(/^\s*- (?:〔今人[^〕]*〕：?|今人|现代)?(?:【白话(?:释意)?】)?：?(?:要点：)?(?:复述|重列)[^。\n]*。?$/gm, '')
    .replace(/^(\s*- )全页(?:为)?白话(?:释意与提示)?。/gm, '$1')
    .replace(/^(\s*- (?:注（今人注释）：)?)(?:刘注要点：\s*(?:【注释[①-⑳]?】|【白话】)?|〔今人(?:注释|提示|白话)?[①-⑳]*〕：?(?:要点：|注：)?|(?:今人|现代)(?:注)?(?:【注释】|【白话(?:释意)?】|注释|释意)(?:要点)?：?(?:要点：)?|【白话(?:释意)?】：?(?:要点：|注意：)?)\s*/gm, '$1〔今人注〕')
    .replace(/按\/注：(?:按：)?/g, '按：').replace(/（(?:最?重要裁决|裁决|重要|关键裁决)）/g, '').replace(/（(?:评注)?观点）/g, '')
    .replace(/【白话(?:释意)?】：?(?:要点：)?(?=[^\n])/g, '').replace(/(?<=\S)〔今人(?:注释|提示|白话)〕：?/g, '');
  if (/\/B081-/.test(p)) t = t.replace(/^\s*(?:- )?(?:规则行?：|结构化：)?`[^`\n]*\|[^`\n]*`$/gm, '').replace(/^\s*- 结构化：$/gm, '').replace(/^(\d+\. \*\*[^*\n]+\*\*)\| ?/gm, '$1：').replace(/ = (?=「)/g, '，叫');
  if (/\/qiming\//.test(p)) t = t.replace(/（仅供参考）|——仅供参考$|，\*\*仅供参考\*\*（第[一二三四五六七八九十]+批结论）/gm, '');
  if (/\/zeri\//.test(p)) t = t.replace(/(?<=[\u4e00-\u9fff])\s*×([2346])(?=[（；，。\s]|$)/gm, (_, n: string) => `（轮${{ 2: '两', 3: '三', 4: '四', 6: '六' }[n]}遍）`);
  return t;
}
/** 笔记里「名 | 按什么看 | 怎么排 | 宜 | 忌」这种竖线行，连成一句话给读者看 */
export function saidRow(line: string): string {
  const m = /^(\s*(?:- )?)(?:规则行?：\s*)?`?([^`]+?)`?$/.exec(line), f = m?.[2].split('|').map((x) => x.trim()) ?? [];
  if (!m) return line.replace(/^(\s*(?:- )?)规则(?:（[^）]*）)?：/, '$1').replace(/`[^`]*\|[^`]*`/g, saidRow).replace(/。[；]/g, '。');
  if (f.length < 4 || f.length > 7) return line;
  const has = (x?: string) => !!x && !/^(?:(?:宜|忌)：)?(?:[—\-–]|无)?$|^\d+$/.test(x), to = f[1].split(/\s*→\s*/);
  const tag = (x: string, k: string) => (/^(?:宜|忌|主|同|大?[吉凶]|所在|按|用|见)/.test(x) ? x : `${k}：${x}`);
  const say = [`${f[0]}：${has(f[1] = f[1].replace(/^依据：/, '')) ? (to[1] ? `由${to[0]}看${to[1]}，` : `按${f[1]}看，`) : ''}${f[2]}`, ...(f[4] ? [has(f[3]) && tag(f[3], '宜'), has(f[4]) && tag(f[4], '忌')] : [has(f[3]) && f[3]]), ...f.slice(5).filter(has)];
  return `${m[1]}${say.filter(Boolean).map((x) => String(x).replace(/[。；]$/, '')).join('。')}。`;
}
/** 底下什么都没有的小标题不显示（从后往前看，连着空的一起去掉） */
function noHusk(t: string): string {
  const out: string[] = [];
  let next = 1; // 后一行有字的：标题记级别，正文记 0，篇末记 1
  for (const l of t.split('\n').reverse()) {
    const d = /^#+(?=\s)/.exec(l)?.[0].length ?? 0;
    if (d > 1 && next && next <= d) continue;
    if (l.trim()) next = d;
    out.push(l);
  }
  return out.reverse().join('\n');
}
type DocReader = (p: string) => Promise<string>;
const cleanedDoc = (files: KnowledgeFiles, b: Built, p: string) => {
  let t = cleaned.get(p);
  if (!t) cleaned.set(p, (t = shownDoc(files, b.titles, p)));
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
          if (!wantDark && DARK.test(line)) return;
          if (i === took) return; // 上面「入宅总论：」那一条已经带上了
          const old = table ? undefined : kept.get(head);
          if (old && !old.title && (prose.get(head) ?? 0) <= SHORT_SECTION) return;
          let text = flat(line);
          if (/^.{1,36}[：:]$/.test(text)) { const at = all0.findIndex((l, k) => k > i && !!l.trim()), next = all0[at] ?? ''; if (!/^\s*[#|`]/.test(next)) { text += flat(next); took = at; } } // 「入宅总论：」这样只起个头的，带上下面头一条
          if (!old?.title) {
            if (paid) out.locked = (out.locked ?? 0) + 1;
            else { n++; if (shown) out.total++; }
          }
          if (paid || !shown) { if (!table) kept.set(head, { title: isHead } as never); return; }
          for (const r of res) if (forms.size < 20) forms.add(line.match(r)![0]);
          // 只给搜到的那句前后两三行（2026-12-25 视觉总监 31）：从这一句的开头起，句子太长的从前面十六个字起
          const word = Math.max(0, text.search(res[0])), from = Math.max(0, word - 30), stop = text.slice(from, word).search(/[。；！？][^。；！？]*$/);
          const at = stop >= 0 ? from + stop + 1 : word <= 30 ? 0 : word - 16;
          const one: (typeof all)[number] & { title?: boolean } = {
            rank: (DARK.test(line) ? 2 : table ? 1 : 0) - (res.some((r) => r.test(heading) || r.test(d.title)) ? 2 : 0) - (baby && BABY.test(line) ? 0.5 : 0) - (same ? 10 : 0) - (dream && f.id === 'minsu' ? 5 : 0),
            hit: { path: d.path, title: d.title, book: b.title, line: i + 1, heading, text: (at ? '…' + text.slice(at, at + HIT_CHARS).replace(/^[，、；：。！？）」』\s]+/, '') /* 第九轮 iOS 终版：截断处开头不留「…；」「…、」 */ : text.slice(0, HIT_CHARS)) + (text.length > at + HIT_CHARS ? '…' : ''), ...(table ? { table } : {}) },
            title: isHead,
          };
          // 先命中小节名的，换成下面那句话（小节名仍在那句话上头）
          if (old?.title) Object.assign(old, one, { rank: Math.min(old.rank, one.rank) });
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
    const name = m[1].replace(/^(梦见|梦到|梦中)/, '').replace(/（第二条）$/, '').trim(); // 同名的第二条并掉
    // 去掉编者按语：【……】、（注意：……）、（对照……）
    const text = cleanText(
      m[2]
        .replace(/【[^】]*】/g, '')
        .replace(/[（(][^（）()]*(?:注意|对照|可用|本书|译注|比较|卡片|出处|未说明|未提|整理)[^（）()]*[）)]/g, '')
        .replace(/(?:用途|流派|古代文化|对问卦)[：:][^。；]*[。；]?/g, '')
        .replace(/流派对照[：:]/g, '各派说法：'),
      titles,
    ).replace(/[；，]\s*$/, '。').replace(/(?<=[^。！？」）\s])$/, '。');
    // 整理稿里记页码、封底的行不是梦的象征（AI 用户试用发现「p187」「封底」混进象征表）
    if (/^[pP]\d|^\d|封底|封面|扉页|版权|目录|书脊|勒口|插页|附录/.test(name)) continue;
    if (!name || !text || seen.has(name) || name.includes('、')) continue;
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
const NOTE = /^(?:记号|(?:月序|宫名)?约定|宫度记法|说明|注意|体例|范围|读法|术语|每节|每年：|条目共|共补|目录|[卷章]节?[^：。]{0,6}(?:目次|细目|目录|篇目表?|首题|标题|首）)|[^：。]{0,4}(?:目录|目次|细目)：|题[：:「]|卷端题|卷首标题|题下小注|卷次|署「|牌记|书名页|三栏|上栏横题|原书每|原书文字|原文（|财团法人|「?版權所有|本节以上|注：|与前|两本同印|本卷 ?\d+ ?条|本卷首|小节[题序]|读毕|另往前看|「六壬大全|（?与《|书前没有|卷[^，。]{1,6}(?:止于|开头)|宫名)|抄作|^原文：$|之「.」为「|错字|刻误/;
export function docHead(text: string): string {
  const take = (from: string[], skip: boolean) => {
    let out = '', over = false;
    for (const raw of from) {
      if (/^\s*#/.test(raw)) { over = false; continue; }
      const l = raw.replace(/^\s*(?:[-*+>]|\d+[.)])\s+/, '').replace(/<br\s*\/?>/g, ' '), t = l.replace(/\*\*/g, '').trim();
      if (skip && !out && (over ||= BEFORE.test(t))) continue;
      if (skip && !out && NOTE.test(t)) continue;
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
