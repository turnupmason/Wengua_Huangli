/**
 * 解梦的主依据：明何栋如重辑《梦林玄解》（台账 B102，崇祯刻本三十四卷）。
 * 数据 docs/sources/data/B102-menglin-jiemeng.json 由 docs/sources/scripts/B102-梦林玄解/app_data.ts 从逐页录文与白话生成：
 *   entries 梦占各卷的梦象条目（原文已转简体，附白话、检索词、梦例）；rang 梦禳卷的化解法；zhun 书里讲哪些梦可占、哪些不必占的论说；
 *   gande 卷二十五、二十六甘德图（同一梦象按四季、二分二至、日干支分断）。
 * 这里只管在用户写的梦里找条目，排先后；显示在 ui/dianji/Tools.tsx 的解梦工具。
 */
import { STOP } from './dream';
import { toJian } from './fanti';

export type MlJx = '吉' | '凶' | '平' | '看情形';
export interface MenglinEntry {
  id: string;
  /** 条目标题（简体） */
  t: string;
  /** 书上的吉凶等语原样（简体），没有为空 */
  g: string;
  jx: MlJx;
  /** 原文：[标记, 文字]，标记是「解」「占」「注」 */
  y: [string, string][];
  bh: string;
  /** 检索词（今天的说法为主） */
  k: string[];
  li: { y: string; bh: string }[];
  /** 在书里的位置，如「卷四 人物部 帝王类」；空的是原文那一份还没取到 */
  at: string;
  /** 拆小的资料里算好的头一两句（dreamPlain.mlSoft）；有它就不再从 bh 算 */
  soft?: string;
}
/** 梦徵：历代记下的真梦（ch 是题下小注的朝代） */
export interface MenglinZheng { id: string; t: string; ch: string; y: string; bh: string; k: string[]; at: string }
/** 化解法、准不准的论说：原文＋白话 */
export interface MenglinText { id: string; t: string; y: [string, string][]; bh: string; at: string }
/** 「这个梦准不准」自查一问：no＝书里说不占，body＝身体引起的梦，yes＝书里说可占，shen＝书里说最值得记下、等后来应验。 */
export interface MenglinCheck { q: string; kind: 'no' | 'body' | 'yes' | 'shen'; say: string; src: { y: string; t: string; at: string }[] }
/** 甘德图一格：横行大类 b（天日月星……）、时令或日干支 c（春季梦、甲乙日梦……）、梦象 t（「天　青亮」，全角空格前是横行字）、等语 g、其余断语 y。 */
export interface MenglinGande { id: string; b: string; c: string; t: string; g: string; y: string; at: string }
export interface MenglinData { entries: MenglinEntry[]; zheng: MenglinZheng[]; rang: MenglinText[]; zhun: MenglinText[]; check: MenglinCheck[]; gande?: MenglinGande[] }

/** 勾选的情形 → 书里的总的说法。没勾就不下结论。 */
export function zhunVerdict(picked: MenglinCheck[]): string {
  if (!picked.length) return '';
  const k = new Set(picked.map((c) => c.kind));
  if (k.has('no')) return '照书里的说法，这个梦属于「不占」的一类，不必当真。';
  if (k.has('shen')) return '照书里的说法，这是最值得记下的一类梦：先把经过记清楚，别急着说吉凶，看后来的事对不对得上。';
  if (k.has('body')) return '照书里的说法，这多半是身体引起的梦，不是什么兆头，先把身子调理好。';
  return '照书里的说法，这个梦可以照书上的条目去看。';
}
/** 书里说不必占的（「不占」五条等）和身体引起的梦：不再解。 */
export const zhunStop = (picked: MenglinCheck[]) => picked.some((c) => c.kind === 'no' || c.kind === 'body');

// ---------- 拆小的资料（server/menglinPack.ts 拆，services/knowledge.ts 的 fetchMenglin 取） ----------
/** 原文每份多少条。 */
export const ML_PER = 60;
export const ML_JX: MlJx[] = ['吉', '凶', '平', '看情形'];
/** rows：一条一段「标题,检索词,检索词」，段间「|」；检索词和标题一样的留空。 */
export interface MlIdx { rows: string; jx: string; check: MenglinCheck[] }
export interface MlMore { rang: MenglinText[]; zhun: MenglinText[]; gande: MenglinGande[]; zheng: string }
export type MlPart = Partial<Pick<MenglinEntry, 'g' | 'li'> & Pick<MenglinZheng, 'ch'>> & { y: MenglinEntry['y'] | string; bh: string; at: string };
const rowsOf = (s: string) => s.split('|').map((x) => { const [t, ...k] = x.split(','); return { t, k: k.map((w) => w || t) }; });
export const mlEntries = (x: MlIdx): MenglinEntry[] => rowsOf(x.rows).map((r, i) => ({ id: `e${i}`, ...r, g: '', jx: ML_JX[+x.jx[i]], y: [], bh: '', li: [], at: '' }));
export const mlZheng = (s: string): MenglinZheng[] => rowsOf(s).map((r, i) => ({ id: `z${i}`, ...r, ch: '', y: '', bh: '', at: '' }));
/** 这一条的原文在哪一份（e75 → e1）。 */
export const mlPartOf = (id: string) => `${id[0]}${Math.floor(+id.slice(1) / ML_PER)}`;
/** 一份原文 → 各条编号。 */
export const mlPartIds = (n: string, l: MlPart[]) => l.map((x, i) => [`${n[0]}${+n.slice(1) * ML_PER + i}`, x] as const);

// 不是梦里东西的说法（「今天」不是梦见天，「手机」不是手）；地名等沿用《解梦大全》那边的表
// 「死去的」「过世的」这类说法在《周公解梦》那边整段盖掉（免得拆出「死」）；这本书有「去世的父母」这样的检索词，所以统一成「去世的」留着
const ML_DEAD = /死去的|过世的|過世的|已故的|死了的|去世了的/g;
const ML_STOP = [...STOP.filter((w) => !/^(死去的|去世的|过世的|已故的|已故)$/.test(w)), '今天', '昨天', '明天', '昨晚', '昨夜', '晚上', '白天', '天天', '每天', '那天', '几天', '前天', '后天', '一天', '半天', '天花板', '手机', '手表', '香蕉', '玉米', '东西', '地方', '自己', '我们', '你们', '他们', '一个', '一只', '一条', '一些', '好像', '觉得', '感觉', '然后', '后来', '突然', '梦见', '梦到', '做梦', '一直', '发梦', '高铁', '飞机', '地铁'];

/** 把停用的说法盖成空格，避免拆出单字。 */
const stop = (q: string) => ML_STOP.slice().sort((a, b) => b.length - a.length).reduce((s, w) => (w && s.includes(w) ? s.split(w).join('　'.repeat(w.length)) : s), q);
/** 书里多说「父母」不分父、母：说到父亲、妈妈的，再附一份换成「父母」的，两份都去对。 */
const blank = (q: string) => {
  const n = q.replace(/\s+/g, '').replace(ML_DEAD, '去世的');
  const p = n.replace(/父亲|母亲|爸爸|妈妈|老爸|老妈/g, '父母');
  // 2026-12-21 新用户试用：「牙齿掉了」「掉了一颗牙」就是书里的「掉牙」，原来只对上「牙齿」，大字成了「齿牙露，要打官司」
  const ya = /牙齿?(?:都|全|也|自己|突然|忽然)*[掉脱]|掉(?:了|光|下)?.{0,3}牙/.test(n) && !n.includes('掉牙') ? `　掉牙${/[血拔打]/.test(n) ? '' : '又长'}` : ''; // 没说流血、被拔的，把「齿落更生」（掉了再长，吉）也列出来，不只列吓人的几条
  return stop((p === n ? n : n + '　' + p) + ya);
};

/** 一条对上了哪些检索词（长词盖住的短词不再算）。 */
export function mlHitKeys(e: { k: string[] }, text: string): string[] {
  const got = e.k.filter((k) => k && text.includes(k));
  return got.filter((k) => !got.some((o) => o !== k && o.includes(k)));
}

/**
 * 在梦的描述里找《梦林玄解》条目：对上的检索词越长、越多越靠前；只对上一个单字的条目，若别的条目对上了两字以上的词，就不列。
 * 同分时条目标题短的（说得更概括的）在前。
 */
export function matchMenglin<T extends { k: string[]; t: string }>(all: T[], q: string, limit = 8): T[] {
  const text = blank(q);
  if (!text.replace(/　/g, '')) return [];
  const scored = all
    .map((e) => {
      const keys = mlHitKeys(e, text);
      // 对上条目的主梦象（第一个检索词）加重：「蛇在水里」先列说蛇的，再列只对上「水里」这种场景词的。
      // 推算 A1：标题里还说着梦里没写到的另一件事（「耕田雨下」的「耕田」，别的检索词「种田」也说它），不加重——「下雨」先列「阴雨」「细雨」
      const miss = [...e.t].filter((c) => !text.includes(c) && !e.k[0]?.includes(c));
      const other = e.k.slice(1).some((k) => k.length >= 2 && [...k].some((c) => miss.includes(c)) && ![...k].some((c) => e.k[0]?.includes(c)));
      const score = keys.reduce((s, k) => s + k.length * k.length + (k === e.k[0] && !other ? 4 : 0), 0);
      return { e, keys, score, long: keys.some((k) => k.length >= 2) };
    })
    .filter((x) => x.score > 0);
  // 只对上单字的条目：这个字若都落在别的条目已对上的长词里（「水里」的「水」），就不算；单独出现的（「蛇」）照算
  const covered = new Set<number>();
  for (const x of scored)
    for (const k of x.keys)
      if (k.length >= 2) for (let i = text.indexOf(k); i >= 0; i = text.indexOf(k, i + 1)) for (let j = 0; j < k.length; j++) covered.add(i + j);
  const free = (k: string) => [...text].some((c, i) => c === k && !covered.has(i));
  return scored
    .filter((x) => x.long || x.keys.some(free))
    .filter((x) => !mlContra(x.e, text))
    .sort((a, b) => b.score - a.score || b.keys.length - a.keys.length || a.e.t.length - b.e.t.length)
    .slice(0, limit)
    .map((x) => x.e);
}

/**
 * 第九轮回归（v13-B1）：条目说「无血」「不流血」，梦里却流了血——说的是反面情形，不列（「掉牙还流了好多血」头条成了「牙落无血」）。
 * 梦里自己也说「没流血」「不见血」的照列。
 */
function mlContra(e: { t: string; k: string[] }, text: string): boolean {
  const neg = [...e.t.matchAll(/[无不没]([一-鿿])/g), ...e.k.flatMap((k) => [...k.matchAll(/^[无不没]流?([一-鿿])$/g)])].map((m) => m[1]);
  return neg.some((c) => [...text].some((x, i) => x === c && !/[无不没]/.test(text.slice(Math.max(0, i - 3), i))));
}
/** 书里的字 → 今天常说的字（判断条目说的情形对不对得上，mlFit 用）。 */
const ML_SYN: Record<string, string> = { 齿: '牙', 髮: '发', 落: '掉跌', 足: '脚', 首: '头', 目: '眼', 口: '嘴', 食: '吃', 饮: '喝', 行: '走', 舟: '船', 妻: '老婆太太', 夫: '老公', 犬: '狗', 豕: '猪', 屋: '房', 宅: '房家', 绕: '缠', 遶: '缠', 水: '河江海湖', 釜: '锅', 衣: '服', 履: '鞋', 鬚: '胡' };
/** 标题里不算「情形」的字。 */
const ML_GEN = new Set([...'见梦之而于其中上下内外在有自得被无不没']);
/**
 * 第九轮回归（v13-B1 及 T1 七句）：条目标题说的情形梦里缺了几成（标题里既没出现在梦里、也没由对上的检索词说到的字）。
 * 「无血」「不流血」这种反面说的，梦里没提就不算缺（「梦见掉牙」对得上「牙落无血」）。
 */
export function mlMiss(e: { t: string; k: string[] }, q: string): number {
  const text = blank(q);
  const keys = mlHitKeys(e, text);
  // 第九轮二遍回归 N-D：标题的字在梦里的先后也要对得上——「天雨粥」（天上下粥）的「天」「雨」在「下雨天」里是倒着的（说的是下雨的天），不算对上
  const at = (c: string) => Math.min(...[c, ...(ML_SYN[c] ?? '')].flatMap((w) => [text.indexOf(w), ...keys.filter((k) => k.includes(w)).map((k) => text.indexOf(k))]).filter((i) => i >= 0), Infinity);
  const negd = new Set([...e.t.matchAll(/[无不没](.)/g)].map((m) => m[1]));
  const cs = [...e.t].filter((c) => !ML_GEN.has(c) && !negd.has(c) && /[一-鿿]/.test(c));
  if (!cs.length) return 1;
  const ps = cs.map(at).filter((i) => i < Infinity);
  // 按标题次序、在梦里位置不往回走的最长一串（最长不降子序列）才算对上
  const run = ps.map(() => 1);
  ps.forEach((p, i) => { for (let j = 0; j < i; j++) if (ps[j] <= p) run[i] = Math.max(run[i], run[j] + 1); });
  return (cs.length - Math.max(0, ...run)) / cs.length;
}
/**
 * 对得上：标题说的情形缺不到三分之一（「齿牙露」对不上「牙齿掉了」）；两个字的标题（「虺蛇」）对上了主梦象（第一个检索词）也算。
 * 「工地塌方」只沾到「地」的「汗流地下」、「漏水」只沾到「水」的「水入心」、「砸到脚」的「足在手上」都不算。
 */
export function mlFit(e: { t: string; k: string[] }, q: string): boolean {
  const m = mlMiss(e, q);
  const cs = [...e.t], last = cs[cs.length - 1];
  // 三个字的标题缺的正是末一个字（说情形的「露」），就不算
  const lost = cs.length === 3 && m > 0.3 && ![last, ...(ML_SYN[last] ?? '')].some((w) => blank(q).includes(w));
  return (m <= 1 / 3 && !lost) || ([...e.t].length <= 2 && m <= 0.5 && mlHitKeys(e, blank(q)).includes(e.k[0]));
}
/** 对得上的放前面（缺得少的先），其余照原来的先后；head：头一条对得上的，没有就不给（大字照周公书的规则）。 */
export function mlOrder<T extends { k: string[]; t: string }>(hits: T[], q: string, limit = 8): { hits: T[]; head: T | undefined } {
  const fit = hits.filter((e) => mlFit(e, q)).map((e) => ({ e, m: mlMiss(e, q) })).sort((a, b) => a.m - b.m).map((x) => x.e);
  return { hits: [...fit, ...hits.filter((e) => !fit.includes(e))].slice(0, limit), head: fit[0] };
}
/**
 * 第九轮回归（N2）：白话里的校勘语（「原文作……，有存疑字，意思不明」「（『郡』字存疑）」「缺字」「□□□」）是整理笔记，不给用户看：
 * 带这些话的括号整段去掉，带这些话的句子去掉；整段都去光了才退到只去逗号分开的那一小段。原文照书（缺字仍是 □）。
 */
// 第九轮二遍回归 rg3-N2：「舟埒是什么地方不明」「意思也不明」「谁的荣光不明」这类整理话也算
const ML_NOTE = /意思(?:也|都)?不明|，也不明|(?:什么|是谁|谁的|地名|样子)[^，。；（）]{0,8}不明(?![白朗])|结局不明|名字缺|读不大通|[字句]不明|所指不明|原文缺|标题缺|末字缺|怎么拆说不清|不全明白|存疑|缺字|缺了字|缺一字|缺两字|缺讹|拿不准|读不通|读不懂|看不清|字不清|□|原文作|原文名字|后两字缺/;
/** 按句读切开，但「」『』里引的原文不切（第九轮二遍回归 rg3-N2：引号里的原文带句号，切开后半截残句没有校勘语，漏进白话、引号也不闭合）。 */
const mlSplit = (s: string, re: RegExp) => {
  const out: string[] = [];
  let cur = '', q = 0;
  for (const ch of s) {
    cur += ch;
    if (/[「『]/.test(ch)) q++;
    else if (/[」』]/.test(ch)) q = Math.max(0, q - 1);
    else if (!q && re.test(ch)) { out.push(cur); cur = ''; }
  }
  return cur ? [...out, cur] : out;
};
export function mlPlain(b: string): string {
  if (!b || !ML_NOTE.test(b)) return b;
  const s = b.replace(/（[^（）]*）/g, (p) => (ML_NOTE.test(p) ? '' : p));
  const keep = (parts: string[]) => parts.filter((c) => !ML_NOTE.test(c) && (c.match(/「/g) ?? []).length === (c.match(/」/g) ?? []).length).join('').replace(/[；，、：]+$/, '');
  const out = keep(mlSplit(s, /[。；]/)) || keep(mlSplit(s, /[，。；]/));
  return out ? (/[。！？」]$/.test(out) ? out : `${out}。`) : '';
}
/** 整份数据的白话过一遍 mlPlain（拆小的时候）。 */
export const mlClean = (d: MenglinData): MenglinData => ({
  ...d,
  entries: d.entries.map((e) => ({ ...e, bh: mlPlain(e.bh), li: e.li.map((l) => ({ ...l, bh: mlPlain(l.bh) })) })),
  zheng: d.zheng.map((z) => ({ ...z, bh: mlPlain(z.bh) })),
  rang: d.rang.map((r) => ({ ...r, bh: mlPlain(r.bh) })),
  zhun: d.zhun.map((r) => ({ ...r, bh: mlPlain(r.bh) })),
});
/** 原文里用于页面的那几段（解、占、注），按书上的次序。 */
export const mlYuan = (e: Pick<MenglinEntry, 'y'>) => e.y.map(([, s]) => s).join('');

/** 做梦那天的时令与日干支（由页面用历法算好传进来）。季按节气：立春起春、立夏起夏…… */
export interface DreamDay { season: '春' | '夏' | '秋' | '冬'; term: string; gan: string; zhi: string }
const GANS = '甲乙丙丁戊己庚辛壬癸';
const ZHIS = '子丑寅卯辰巳午未申酉戌亥';

/** 甘德图的时令标目（简体，如「春季梦」「春分梦」「甲乙日梦」「六巳日梦」「五子日梦」）是否说的是这一天。 */
export function gandeOn(c: string, d: DreamDay): boolean {
  const m = c.replace(/梦$/, '');
  if (/^[春夏秋冬]季$/.test(m)) return m[0] === d.season;
  if (/^[春秋]分$|^[夏冬]至$/.test(m)) return m === d.term;
  let cs = m.replace(/日$/, '');
  // 「六甲日」是六十日里天干为甲的六天，「五子日」是地支为子的五天；书里己常刻作巳
  if (/^六.$/.test(cs)) return cs[1].replace('巳', '己') === d.gan;
  if (/^五.$/.test(cs)) return cs[1] === d.zhi;
  const asGan = [...cs].every((x) => GANS.includes(x) || x === '巳') && [...cs].some((x) => GANS.includes(x));
  if (asGan) return [...cs.replace(/巳/g, '己')].includes(d.gan);
  return [...cs].every((x) => ZHIS.includes(x)) && cs.includes(d.zhi);
}

/** 在梦里找甘德图的格子：格中梦象「横行字　描述」两段都写到了才算；没有横行字的整句写到才算。只取当天时令、日干支对得上的。 */
export function matchGande(all: MenglinGande[], q: string, d: DreamDay): MenglinGande[] {
  // 表里用一个字说天象（日、月、星），人们说「太阳」「月亮」「星星」
  const text = blank(q).replace(/太阳/g, '日').replace(/月亮/g, '月').replace(/星星/g, '星');
  return all.filter((g) => gandeOn(g.c, d) && g.t.split('　').filter(Boolean).every((p) => near(text, p)));
}

/** 两字以上的描述（「映水」「低黑」）：字按次序出现、相隔不远就算（「映在水里」「很低很黑」）；单字（横行的「天」「日」）要原样出现。 */
function near(text: string, p: string): boolean {
  if (p.length === 1) return text.includes(p);
  for (let i = text.indexOf(p[0]); i >= 0; i = text.indexOf(p[0], i + 1)) {
    let at = i;
    let ok = true;
    for (const c of p.slice(1)) {
      const j = text.indexOf(c, at + 1);
      if (j < 0 || j - at > 3) { ok = false; break; }
      at = j;
    }
    if (ok) return true;
  }
  return false;
}

/** 页面上的简体：转换表没收的两个字（推算 B8：「眞君」「迴倾」）。 */
const JIAN_MORE: Record<string, string> = { 眞: '真', 迴: '回' };
/** 标题、白话转简体（原文行不转，照数据原样）。 */
export const mlJian = (s: string) => toJian(s).replace(/[眞迴]/g, (c) => JIAN_MORE[c]);

const QK = /意思不明|意思不全|读不通|读不顺|存疑|拿不准|缺[一二两三四几多]*字|有缺|录文|照原文|字不清|分不清|人名看不清/;
/**
 * 推算 C1：白话里的校勘话（「有存疑字，意思不明」「缺一字」「「烦」字存疑」）不上页面——带这类话的括号整个去掉，
 * 这类分句去掉（紧挨着的「原文作「…」」也去掉）；cut 为真时原文行另注一句小字。白话数据本身不改。
 */
/** 合主线后：主线 mlPlain（只返回文字，读入时整份清一遍）保留原名；这个多返回 cut，给原文行注小字用。 */
export function mlPlainCut(bh: string): { text: string; cut: boolean } {
  let cut = false;
  // 括号里带校勘话的整个去掉（括号里可能套「」，不套括号）
  let t = bh.replace(/（[^（）]*）/g, (m) => (QK.test(m) || /^（(?:原文作|中间|前一字|首字)/.test(m) ? ((cut = true), '') : m));
  // 只在引号外的逗号、分号、句号处分句（引号里的原文不拆开）
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  for (const c of t) {
    cur += c;
    if (c === '「' || c === '『') depth++;
    else if ((c === '」' || c === '』') && depth) depth--;
    else if (!depth && '，；。'.includes(c)) { parts.push(cur); cur = ''; }
  }
  if (cur) parts.push(cur);
  // 「末了「……」一句，意思不明」：只剩「……一句」读不通，一起去掉（引原文的「原文说「……」」保留，免得前后两句接错）
  const onlyQuote = (p: string) => /^[^「」]{0,8}「[^」]*」[一两几]?句[，；]$/.test(p);
  const dropAt = parts.map((p) => QK.test(p));
  for (let i = parts.length - 2; i >= 0; i--) if (!dropAt[i] && dropAt[i + 1] && onlyQuote(parts[i])) dropAt[i] = true;
  const keep: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const drop = dropAt[i];
    if (!drop) { keep.push(p); continue; }
    cut = true;
    // 去掉的分句的标点更重（。＞；＞，）时，挪给前一句
    const rank = (c: string) => '，；。'.indexOf(c);
    const end = p.slice(-1);
    if (keep.length && rank(end) > rank(keep[keep.length - 1].slice(-1)) && rank(keep[keep.length - 1].slice(-1)) >= 0) keep[keep.length - 1] = keep[keep.length - 1].slice(0, -1) + end;
  }
  t = keep.join('').replace(/[，；]$/, '。').replace(/^[，；。]+/, '');
  return { text: mlJian(t), cut };
}
