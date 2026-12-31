/**
 * 知识稿的 Markdown 显示：标题、段落、列表、引用、表格、代码、分隔线；行内粗体、斜体、代码、链接。
 * 只生成 React 元素，不用 innerHTML（内容不当作 HTML 执行）。没有引入 Markdown 库：知识稿只用这几种写法。
 */
import { cutAfter } from '../../domain/cutAfter';
import { BODY_SAY, HARD_SAY, HEAVY, SAID, nowSay } from '../../domain/nowSay';
import { Fragment, cloneElement, isValidElement, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { Solar } from 'lunar-javascript';
import { JIAZI, dayGz } from '../../domain/ganzhi';
import { GZ_CELL, dayCells, dayName, titleMonth } from '../../domain/dianjiGz';
import { TOC_GROUPS } from '../../domain/tocGroups';
import { toJian } from '../../domain/jianti';
import { currentLang } from '../../domain/lang';
import { FoldEnd } from './FoldEnd';
import { POSITION, headShow, keepReadAt, readAt, readingPosition } from './djRead';
export { headShow, readAt, readingPosition };
import { dimBar } from '../AccountFrame';
import { Say } from '../Say';
import { useIme } from '../ime';
import { SQ_OPEN, nearSq, sqMarks, sqPad, sqPiece, squeeze, tidy, tidyBook, tidyBookWords, tuck, Zw } from '../tidy';

type Block =
  | { t: 'h'; level: number; text: string; line: number; /** 不是书里的标题：长篇没有小节，autoCut 加的 */ auto?: boolean }
  | { t: 'p'; text: string; line: number }
  | { t: 'quote'; text: string; line: number }
  | { t: 'list'; ordered: boolean; items: string[]; line: number }
  | { t: 'table'; head: string[]; rows: string[][]; line: number }
  | { t: 'code'; text: string; line: number }
  | { t: 'hr'; line: number };

const cells = (l: string) => l.trim().replace(/^\|/, '').replace(/\|$/, '').replace(/\\\|/g, '\u0001').split('|').map((c) => c.trim().replace(/\u0001/g, '|'));
const isSep = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const LIST = /^\s*([-*+]|\d+[.)])\s+/;
/** 缩进子项的记号（显示时不编号）。 */
const SUB = '\u0001';

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r/g, '').split('\n');
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    const line = i + 1;
    if (!l.trim()) {
      i++;
    } else if (l.startsWith('```')) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      i++;
      out.push({ t: 'code', text: buf.join('\n'), line });
    } else if (/^#{1,6}\s/.test(l)) {
      out.push({ t: 'h', level: l.match(/^#+/)![0].length, text: l.replace(/^#+\s*/, ''), line });
      i++;
    } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) {
      out.push({ t: 'hr', line });
      i++;
    } else if (l.trim().startsWith('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      const head = cells(l);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]));
      out.push({ t: 'table', head, rows, line });
    } else if (l.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
      out.push({ t: 'quote', text: buf.join('\n'), line });
    } else if (LIST.test(l)) {
      const ordered = /^\s*\d/.test(l);
      const items: string[] = [];
      while (i < lines.length && (LIST.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (LIST.test(lines[i])) items.push(lines[i].replace(LIST, (m) => (/^\s{2,}/.test(m) ? SUB : '')));
        else items[items.length - 1] += ` ${lines[i].trim()}`;
        i++;
      }
      out.push({ t: 'list', ordered, items, line });
    } else {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>|\s*\|)/.test(lines[i]) && !LIST.test(lines[i])) buf.push(lines[i++]);
      if (!buf.length) buf.push(lines[i++]);
      out.push({ t: 'p', text: buf.join('\n'), line });
    }
  }
  // 清掉内部说明后，篇首、篇尾会剩下光秃秃的分隔线，连着两条的也只留一条
  return out.filter((b, i) => b.t !== 'hr' || (i > 0 && i < out.length - 1 && out[i - 1].t !== 'hr'));
}

export interface MdLinks {
  /** 相对链接（已解析成 docs/ 下的路径）→ 应用内地址；null 表示不在书目中，显示为普通文字。 */
  resolve(path: string): string | null;
}

/** 把搜的词标出来：先排好版再标。原来先切开再排，排版认不出「搬家」「七月」是一个词，拆成两行，标点也收不了；带着搜索词进来的整篇都没排过。
 *  排版把一个词分在几小块里的，各块分别标，挨着的那一边不收圆角（is-from、is-to）。 */
export function highlight(node: ReactNode, words: string[]): ReactNode {
  if (!words.length) return node;
  const textOf = (x: ReactNode): string => (typeof x === 'string' || typeof x === 'number' ? String(x) : Array.isArray(x) ? x.map(textOf).join('') : isValidElement<{ children?: ReactNode }>(x) ? textOf(x.props.children) : '');
  const hits = [...textOf(node).matchAll(new RegExp(words.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/·/g, '\u2060?·')).join('|'), 'gi'))].filter((m) => m[0]).map((m) => [m.index, m.index + m[0].length]);
  if (!hits.length) return node;
  let at = 0;
  const walk = (x: ReactNode): ReactNode => {
    if (typeof x === 'string' || typeof x === 'number') {
      const t = String(x), from = at, out: ReactNode[] = [];
      let last = 0;
      at += t.length;
      for (const [a, b] of hits) {
        const i = Math.max(a - from, 0), j = Math.min(b - from, t.length);
        if (i >= j) continue;
        if (i > last) out.push(t.slice(last, i));
        out.push(<mark key={i} className={[a < from && 'is-from', b > at && 'is-to'].filter(Boolean).join(' ') || undefined}>{t.slice(i, j)}</mark>);
        last = j;
      }
      if (!out.length) return x;
      if (last < t.length) out.push(t.slice(last));
      return <>{out}</>;
    }
    if (Array.isArray(x)) return x.map((y, k) => { const z = walk(y); return isValidElement(z) && z.key === null ? <Fragment key={`m${k}`}>{z}</Fragment> : z; });
    if (!isValidElement<{ children?: ReactNode }>(x) || x.props.children === undefined) return x;
    const c = x.props.children;
    return cloneElement(x, undefined, ...(Array.isArray(c) ? c.map(walk) : [walk(c)]));
  };
  return walk(node);
}

/** 行内：`代码`、**粗体**、*斜体*、[文字](链接)。 */
/** 设计复审 g4-22、g4-26：「十二」「二十二」这类中文数字连着的不拆到两行（窄屏表格里出过「十｜二」）。 */
/** 时辰名「申时」连后面一个标点同样不拆（iPhone 上出过「申｜时」）；「时辰」「时候」「时间」「时刻」不算。 */
const SHI_RUN = /([子丑寅卯辰巳午未申酉戌亥][时時](?![辰候间間刻])[、，。；）]{0,2})/;
// 另两种也包成不拆的小块，为的是开括号顶到左边线（公共的 tidy 管不到这两种）：
// 「数字 量词（」（「18 局（阳九」：tidy 把数字、量词、括号当一块，不收这个括号；括号要是单落到行首就顶不到边）——连括号后一个字包住，括号到不了行首；
// 开括号前面隔着空格的（原文拿空格当句读：「不避孤虛 《萬年曆》二月…」）——空格归前一块，括号照句中的办（numRuns）。
// 「十二个时辰」「哪个时辰」也是一块。
// 「十月十五日」「「十二月」」整个是一块，不只包里头的「十五」「十二」。
// 「5–10」「1–4 句」是一段数，不从横线后面断开（x39f-14）。
const NUM_RUN = new RegExp(`(\\d{1,4}(?:[-–]\\d{1,4})+(?!\\d)(?:[ \u00a0][\u4e00-\u9fff](?![\u4e00-\u9fff]))?[）]?[、，。；]?|(?=「[^「」]{2,6}」)「[^「」]*?[一二三四五六七八九十廿卅]{2,}[^「」]*」[、，。；）]{0,2}|(?:十[一二]|[正二三四五六七八九十冬腊臘])月(?:初[一二三四五六七八九十]|[十廿][一二三四五六七八九]|[二三]?十)日?[、，。；）]{0,2}|(?:[一二三四五六七八九十两兩几幾半整每哪某那这這]{1,3}[个個][多半]?)?[时時]辰[、，。；）]{0,2}|[一二三四五六七八九十廿卅]{2,}(?:[个個]?月|周年)?[、，。；）]{0,2}|${SHI_RUN.source.slice(1, -1)}|\\d+(?:\\.\\d+)?[ \u00a0][\u4e00-\u9fff]{1,2}（[^\\s）]| +(?:《[^《》]{1,9}》|「[^「」]{1,6}」|[（「『《〈【〔][^\\s])[、，。；）]{0,2})`); // 连后面一个标点：WebKit 在不断行小块后面会把「、」折到下一行行首

/** 不拆的小块（「十二、」「《协纪》，」）里的括号照 tidy 的规矩收（sqMarks）。块打头是开括号、前面是字的，补的半格要放在块外面。返回［块外补的半格，块里的字］。 */
function sqIn(s: string, before: string | undefined, k: number | string, next: string): [ReactNode, ReactNode] {
  const off = before ? 1 : 0, sm = sqMarks((before ?? '') + s, false, next);
  if (!sm) return [null, s];
  return [sqPad(sm, off) && <span key={`zh${k}`} className="zw zh" />, <>{sqPiece(s.slice(0, 1), off, sm, true)}{sqPiece(s.slice(1), off + 1, sm)}</>];
}
/** 开括号前补的半格粘在前一个字上（和它、连同中间的空格 sp 包成不拆的一小块，或收进前面那个不拆的块）：单放的话，前面那块差不多占满一行时
 *  半格会掉到下一行行首，括号就顶不到左边线（同 tidy 的 tuck）。 */
function glue(out: ReactNode[], pad: ReactNode, k: number | string, sp = '') {
  const p = out[out.length - 1];
  if (!pad) { if (sp) { if (typeof p === 'string') out[out.length - 1] = p + sp; else out.push(sp); } return; }
  const t = typeof p === 'string' ? p + sp : '', m = /[^\s] *$/u.exec(t);
  if (m) out.splice(out.length - 1, 1, ...(m.index > 0 ? [t.slice(0, m.index)] : []), <span key={`g${k}`} className="alm-nw">{m[0]}{pad}</span>);
  else if (isValidElement<{ className?: string; children?: ReactNode }>(p) && p.type === 'span' && p.props.className === 'alm-nw') out[out.length - 1] = cloneElement(p, undefined, p.props.children, sp, pad);
  else out.push(...(sp ? [sp] : []), pad);
}
/** 中文数字、时辰名包成不拆的小块；紧挨在它前面的开括号一起包进去（单留在外面会孤零零落在行尾，打头时也顶不到左边线）。before、next：这段字前后的那个字。 */
function numRuns(t: string, k: number, before: string | undefined, next: string): ReactNode[] {
  if (!NUM_RUN.test(t)) return t ? [t] : [];
  const xs = t.split(NUM_RUN), out: ReactNode[] = [];
  for (let i = 0, prev = before; i < xs.length; i++) {
    let x = xs[i];
    if (i % 2) {
      const sp = /^ +/.exec(x)?.[0] ?? ''; x = x.slice(sp.length); // 括号前的空格归前一块
      const [pad, body] = sqIn(x, prev, `${k}-${i}`, xs.slice(i + 1).join('')[0] ?? next);
      glue(out, pad, `${k}-${i}`, sp);
      out.push(<span key={`n${k}-${i}`} className="alm-nw">{body}</span>);
    } else if (i + 1 < xs.length) { const open = /[（「『《〈【〔]+$/.exec(x)?.[0] ?? ''; if (open) { x = x.slice(0, -open.length); xs[i + 1] = open + xs[i + 1]; } if (x) out.push(x); }
    else if (x) out.push(x);
    if (x.trim()) prev = x.trim().slice(-1);
  }
  return out;
}
/** 折起的标题：按标点分成小块，十二个字以内的整块不拆；「（续）」这种短括号、单个的收尾标点跟着前一块，不单落一行。
 *  窄屏、大字时一整块比一行还宽（dianji.css 放开了），块里的数字、末三个字照样不拆。开括号前补的半格放在块外面、收进前一块（和 tidy 一样）：放里面会跟着括号折到下一行，括号顶不到左边线。 */
function headLine(text: string): ReactNode[] {
  const t = text.replace(/·/g, '\u2060·'); // 间隔号不落到下一行行首；复制时去掉（main.tsx）
  const m = sqMarks(t);
  const xs = cutAfter(t, /《[^》]*·/.test(t) ? '：、，；。）」〕' : '：、，；。）」〕·').flatMap((s) => s.split(/(?=（)/)).flatMap((s) => (s.length > 9 ? cutAfter(s, '》') : [s])).reduce<string[]>((a, x) => {
    const p = a[a.length - 1] ?? '';
    if (p && (/^[一二三四五六七八九十]+、$/.test(p) /* 序号不单占一行 */ || (x.length === 1 ? nearSq(x) : x[0] === '（' && x.length < 5))) a[a.length - 1] += x; else a.push(x);
    return a;
  }, []);
  let at = 0;
  return tuck(xs.flatMap((s, k) => {
    const pad = sqPad(m, at), prev = pad ? '（' : at > 0 ? t[at - 1] : undefined, next = t[at + s.length] ?? '';
    const x = s.length < 9 || /^《[^》]+》$/.test(s) ? sqPiece(s, at, m, true) : tidyBookWords(numRuns(s, k, prev, next), prev ?? false, next);
    at += s.length;
    return [pad, s.length < 13 ? <span key={k} className="alm-nw">{x}</span> : <Fragment key={k}>{x}</Fragment>];
  }));
}
/** b0、a0：这一段前后的那个字（加粗里头的一段才有）；没有就是一行的开头、结尾。 */
export const LABS = /^(?:【[^【】]{1,4}】)+(?=.)/;
export const Labs = ({ s }: { s: string }) => <>{s.slice(1, -1).split('】【').map((t) => <small key={t} className="dj-lab">{t}</small>)}</>;
function inline(text: string, base: string, links: MdLinks, b0?: string, a0 = ''): ReactNode {
  const out: ReactNode[] = [];
  // 第三十批：『…』里是原书的字句，换个颜色，和白话分得开；前面紧挨的开括号、后面紧跟的标点带在一起（隔着标签的话标点收不了，iPhone 还会把「。」单折到下一行）。表格格子里的 <br> 是换行，不照字面印出来
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*)\*|(<br\s*\/?>)|([（「〔]?『[^『』]+』[）」』》〉】〕，。、；：]*)|(问卦•黄历)/g;
  let last = 0;
  let k = 0;
  // 第 i 个字前面、后面看得见的那个字，跳过加粗、代码的记号；一行的开头（整段开头、<br> 后面）没有
  const before = (i: number) => { if (i === tags?.length) return undefined; while (i > 0 && '*`'.includes(text[i - 1])) i--; return i === 0 ? b0 : /<br\s*\/?>$/.test(text.slice(0, i)) ? undefined : text[i - 1]; };
  const after = (i: number) => { while (i < text.length && '*`['.includes(text[i])) i++; return i === text.length ? a0 : text[i] === '<' ? '' : text[i]; };
  // 一段普通的字。<br> 后面另起的一行要是开括号打头，记成行首（pq-0，样式顶到左边线）：交给 tidy 的话它只知道前面还有东西，会照句中的办
  const run = (t: string, from: number) => {
    const head = from > 0 && before(from) === undefined && t.length > 1 && SQ_OPEN.includes(t[0]) ? t[0] : '';
    if (head) out.push(<span key={`o${k}`} className="pq-l pq-0">{head}</span>);
    out.push(...numRuns(t.slice(head.length), k++, head || before(from), after(from + t.length)));
  };
  // 整块的东西（加粗、原句、代码、链接）打头是开括号、前面是字的：补的半格放在块外面、粘在前一个字上，块里就当前面已经是括号，不再补。返回块前面那个字
  // 打头的「【病机】【时令】」是整理时分的类：放成句首小签，和正文分开（2026-12-25 视觉总监 30）
  const tags = b0 === undefined ? LABS.exec(text)?.[0] : undefined;
  if (tags) { out.push(<Labs key="tags" s={tags} />); re.lastIndex = last = tags.length; }
  const lead = (s: string, i: number) => { const p = before(i); if (p === undefined || !SQ_OPEN.includes(s[0]) || nearSq(p)) return p; glue(out, <span key={`zh${k}`} className="zw zh" />, k); return '（'; };
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m[5] !== undefined && /[*\w]/.test(text[m.index - 1] ?? '')) { re.lastIndex = m.index + 1; continue; } // 「3*4*5」不是斜体
    if (m.index > last) run(text.slice(last, m.index), last);
    const s = m[1] ?? m[2] ?? m[3] ?? m[5] ?? m[7] ?? '', p = lead(s, m.index), n = after(re.lastIndex), body = () => tidyBook(s, p ?? false, n);
    if (m[1] !== undefined) out.push(<code key={k++}>{body()}</code>); // 整理者拿它排一行行的说明，里面一样有括号
    else if (m[2] !== undefined) out.push(<b key={k++} style={!m.index && base.includes('/B102') && /\p{Script=Han}/u.test(n) ? { marginInlineEnd: '0.5em' } /* 《梦林玄解》的小题后面直接接正文，原书没有标点：只空一点，不添字 */ : undefined}>{tidyBook(inline(m[2], base, links, p, n), p ?? false, n)}</b>);
    else if (m[3] !== undefined) {
      const href = m[4];
      const ext = /^https?:\/\//.test(href);
      const target = ext ? href : links.resolve(resolvePath(base, href.split('#')[0]));
      out.push(target ? <a key={k++} href={target} {...(ext ? { target: '_blank', rel: 'noreferrer noopener' } : {})}>{body()}</a> : <span key={k++} className="dj-deadlink">{body()}</span>);
    } else if (m[8]) out.push(<span key={k++} className="nobr">问卦<span className="nm-dot">•</span>黄历</span>); // 宋体里的「•」像「 · 」（盲审五 w23f）
    else if (m[6] !== undefined) out.push(<br key={k++} />);
    else if (m[7] !== undefined) out.push(<span key={k++} className={`dj-yuan${s.length > 6 && m.index > 0 && (/^(?:『[^『』]+』[。；]?)*$/.test(text.slice(re.lastIndex)) ? /[。；：？！）』]$/ /* 后面只剩原句的，几句各一行（x36m） */ : /[。；]$/.test(s) ? /[。；：？！）]$/ : /$^/).test(text.slice(0, m.index).trimEnd()) ? ' is-line' : ''}`}>{s.length < 10 ? <span className="alm-nw">{squeeze(s, p ?? false, n)}</span> : body()}</span>); // 六字以内的整块不拆，同「」
    else out.push(<em key={k++}>{body()}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) run(text.slice(last), last);
  return out;
}

/** base 为当前文件路径（相对 docs/）。 */
export function resolvePath(base: string, href: string): string {
  const parts = base.split('/').slice(0, -1);
  for (const seg of decodeURIComponent(href).split('/')) {
    if (seg === '..') parts.pop();
    else if (seg && seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

const PAGE_BLOCKS = 250;
/**
 * 大表先出前面约三屏，下面「看全部 N 行」（D-0047 第 108 条）。原来一律先出 200 行，一行十几行字的表照样几十屏。
 * 行高按字数估：手机上一行约 20 字，四个字以内的短栏占 3 字，其余几栏平分；一栏至少 5 字，有十六字以上长句的至少 8 字（和下面几种栏宽一致）。剩得不多的整张出。
 */
const TABLE_LINES = 100;
export function headRows(rows: string[][]): number {
  const len = rows.reduce<number[]>((m, r) => { r.forEach((c, j) => { m[j] = Math.max(m[j] ?? 0, c.length); }); return m; }, []);
  const short = len.filter((x) => x <= 4).length, share = (20 - 3 * short) / (len.length - short || 1);
  let [n, cut, at] = [0, rows.length, 0];
  rows.forEach((r, i) => {
    n += Math.max(1, ...r.map((c, j) => (len[j] <= 4 ? 1 : Math.ceil(c.length / Math.max(len[j] > 16 ? 8 : 5, share))))) + 0.5;
    if (cut === rows.length && n > TABLE_LINES && i >= 3) [cut, at] = [i, n];
  });
  return n - at > TABLE_LINES / 2 ? cut : rows.length;
}
/** 超过这么多段的长篇按节折叠（第三轮 J-26：《协纪》手机上约 75 屏，只能靠目录）。 */
const FOLD_BLOCKS = 150;
/** 表格合起来超过这么多行的也按节折叠（第五轮 J-07：《周公解梦》全部表格 988 条只有几十段，一口气铺开）。 */
const FOLD_ROWS = 300;
/** 字数过了这么多的也折（手机上约两万像素、二十几屏；段数不多、一段很长的，原来整篇铺开）。 */
const FOLD_CHARS = 6000;
/** 没有小节的长篇，每折三四屏的字数。 */
const CUT_CHARS = 1400;
const charsOf = (bs: Block[]) => bs.reduce((n, b) => n + blockChars(b), 0);
/** 这一篇铺开有多长：大表先只出约三屏（headRows），多的不算（《地母经》六十年一张表，整篇才七屏，不折）。 */
const tooTall = (bs: Block[]) => bs.reduce((n, b) => n + Math.min(blockChars(b), b.t === 'table' ? CUT_CHARS * 1.2 : Infinity), 0) > FOLD_CHARS;
const foldLevel = (blocks: Block[]) => [1, 2, 3, 4].find((l) => blocks.filter((b) => b.t === 'h' && b.level === l).length >= 3);

/** 折起时写什么：序号加开头半句；那一段自己带着章节号的（「三、命运探索的必备知识」）照用，不另编号。 */
function cutName(b: Block, k: number): string {
  const all = plainMd(b.t === 'table' ? b.head.filter(Boolean).join('、') : b.t === 'list' ? b.items[0] : b.t === 'hr' ? '' : b.text).replace(/(?:\n|<br)[\s\S]*/, '').replace(/^(?:[【〔［][^】〕］]*[】〕］](?!是)|[\s·—–-]|白话说明|篇旨：)+/, ''), name = /^「([^」]{2,20})」[：。（]/.exec(all)?.[1], t = name ?? all; // 「十神生克」：打头的就是小节名
  const own = /^(?:[一二三四五六七八九十]+、|\d+\. ?|第[一二三四五六七八九十]+[章节])\s*[^。；：，！？（(]{2,24}/.exec(t);
  if (own) return own[0].trim();
  let x = /^.{4,16}?(?=[。；：，！？（(]|$)/.exec(t)?.[0] ?? t.slice(0, 14);
  for (const [a, z] of ['「」', '『』', '《》', '（）', '〔〕', '【】']) if (x.split(a).length > x.split(z).length) x = x.replace(a, '');
  return `（${k < 11 ? '〇一二三四五六七八九十'[k] : `${k > 19 ? '一二三四五六七八九'[Math.floor(k / 10) - 1] : ''}十${k % 10 ? '一二三四五六七八九'[(k % 10) - 1] : ''}`}）${x}${x.length < t.length ? '……' : ''}`;
}
/**
 * 长篇里没有小标题的一长段，按段落每三四屏加一个小标题，好折起来（第四轮补件 6）。
 * 全篇没有可折的一级标题：过两折的就分；有的：一节（或节里一个小节）十屏往上的才分。行号照原文，跳转、检索不受影响。
 */
export function autoCut(blocks: Block[]): Block[] {
  if (!tooTall(blocks)) return blocks;
  const level = foldLevel(blocks), out: Block[] = [];
  for (let i = 0; i < blocks.length;) {
    const h = blocks[i], from = h.t === 'h' ? i + 1 : i;
    let to = from;
    while (to < blocks.length && blocks[to].t !== 'h') to++;
    if (h.t === 'h') out.push(h);
    const body = blocks.slice(from, to), n = charsOf(body), hl = h.t === 'h' ? h.level : 0;
    if (level ? hl > level + 1 || n <= CUT_CHARS * 3 : n <= CUT_CHARS * 1.5) out.push(...body);
    else {
      // 一整张长单子也切开（编号的不切，切了要从一重数）
      const parts = body.flatMap((b): Block[] => {
        if (b.t !== 'list' || b.ordered || blockChars(b) < CUT_CHARS * 1.5) return [b];
        const xs: Block[] = [];
        for (let j = 0, k = 0, sum = 0; j <= b.items.length; j++) {
          if (j === b.items.length || (sum >= CUT_CHARS && !b.items[j].startsWith(SUB))) { xs.push({ ...b, items: b.items.slice(k, j), line: b.line + k }); [k, sum] = [j, 0]; }
          sum += b.items[j]?.length ?? 0;
        }
        return xs;
      });
      const heads: number[] = [];
      parts.forEach((b, j) => {
        const p = parts[j - 1], lead = p?.t === 'p' && (/[：:]\**$/.test(p.text) || (/^\*\*/.test(p.text) && p.text.length <= 40)); // 「如下：」、条目名和下面的话不分开
        if (!p || (b.t !== 'hr' && !lead && charsOf(parts.slice(heads[heads.length - 1], j)) >= CUT_CHARS && charsOf(parts.slice(j)) >= CUT_CHARS / 3)) heads.push(j);
      });
      parts.forEach((b, j) => {
        const k = heads.indexOf(j);
        if (k >= 0 && heads.length > 1 && (k || !level || hl <= level)) out.push({ t: 'h', auto: true, level: level ? (hl < level ? level : level + 1) : hl ? Math.min(3, hl + 1) : 3, text: cutName(b, k + 1), line: b.line });
        out.push(b);
      });
    }
    i = Math.max(to, i + 1);
  }
  return out;
}

/**
 * 按节折叠：取出现 3 次以上的最高一级标题当「节」；每段属于哪一节（节标题所在的下标），不在任何节里的是 -1（照常显示）。
 * 比节高一级的标题（如全篇总标题）结束上一节。返回 null 表示不折叠。
 */
/** 折好以后还有一折（或折外一长段）过了 SUB_CHARS、里头又有三个以上更小的标题的：那些小标题也各自成一折。part 是各段属于哪一折，same 说哪几段是同一节。 */
function deeper(blocks: Block[], part: number[], same: number[]): number[] {
  const out = [...part];
  for (let a = 0, z = 0; a < blocks.length; a = z) {
    for (z = a + 1; z < blocks.length && part[z] === part[a] && same[z] === same[a];) z++;
    const run = blocks.slice(a, z);
    if (same[a] === a) { z = a + 1; continue; } // 一节的标题自己
    if (charsOf(run) <= SUB_CHARS) continue;
    const lv = run.flatMap((b, j) => (b.t === 'h' && part[a] !== a + j ? [b.level] : [])), l = [1, 2, 3, 4, 5, 6].find((x) => lv.filter((y) => y === x).length >= 3);
    let cur = part[a];
    if (l) run.forEach((b, j) => { if (b.t === 'h' && part[a] !== a + j && b.level <= l) cur = a + j; out[a + j] = cur; });
  }
  return out;
}

export function foldSections(blocks: Block[], min = FOLD_BLOCKS): { level: number; owner: number[] } | null {
  if (blocks.length <= min && blocks.reduce((n, b) => n + (b.t === 'table' ? b.rows.length : 0), 0) <= FOLD_ROWS && !tooTall(blocks)) return null;
  const level = foldLevel(blocks);
  if (!level) return null;
  let cur = -1;
  const owner = blocks.map((b, i) => {
    if (b.t === 'h' && b.level < level) cur = -1;
    else if (b.t === 'h' && b.level === level) cur = i;
    return cur;
  });
  const out = blocks.map(() => -1);
  return { level, owner: deeper(blocks, owner, out).map((x, i) => (owner[i] < 0 ? x : owner[i])) };
}

/** 一节里有这么多个小标题、段数过了 FOLD_BLOCKS（或表格行数过了 FOLD_ROWS、字数过了 SUB_CHARS）的，节里按小标题再折一层。 */
const SUB_HEADS = 5;
const SUB_CHARS = 6000; // 段数不多、一段很长的（《协纪》卷三十四一节三万五千像素）；这样的三个小标题就折
const SUB_SIZE = 40;
/** 一段有多少字。 */
const blockChars = (b: Block) => (b.t === 'table' ? b.rows.flat().join('') : b.t === 'list' ? b.items.join('') : b.t === 'hr' ? '' : b.text).length;
/**
 * 节里再折一层（第三十批第三轮）：《解梦大全》上篇一节 168 条、389 段，一点开十三万多像素。
 * 返回每段属于哪个小标题（小标题所在的下标）；-1 是不折的（节不大，或者是节里头一个小标题之前的话）。
 * 折哪一级：从节下面那一级往下，头一个够五个、一个平均不过四十段的；都太大就取头一个够五个的
 * （《鳌头》「丧葬山向」三级标题只有两个、四级的 132 个，原来不折，一节二十二万像素；D-0047 第 108 条）。
 */
export function foldSub(blocks: Block[], fold: { level: number; owner: number[] }, min = FOLD_BLOCKS, heads = SUB_HEADS): number[] {
  const n = new Map<number, { all: number; rows: number; chars: number; hs: number[]; auto?: number }>(); // 节 → 段数、表格行数加列表条数、字数、各级小标题数、autoCut 加的是哪一级
  blocks.forEach((b, i) => {
    const o = fold.owner[i];
    if (o < 0 || o === i) return;
    const c = n.get(o) ?? { all: 0, rows: 0, chars: 0, hs: [] };
    c.all++;
    c.chars += blockChars(b);
    if (b.t === 'h') { c.hs[b.level] = (c.hs[b.level] ?? 0) + 1; if (b.auto) c.auto = b.level; }
    if (b.t === 'table') c.rows += b.rows.length;
    else if (b.t === 'list') c.rows += b.items.length; // 《解梦大全》下篇一节九百多条都是列表，段数不多
    n.set(o, c);
  });
  const lv = new Map([...n].map(([o, c]) => {
    const ls = c.all <= min && c.rows <= FOLD_ROWS && c.chars <= SUB_CHARS ? [] : [1, 2, 3, 4, 5, 6].filter((l) => c.hs[l] >= (c.chars > SUB_CHARS ? Math.min(3, heads) : heads));
    return [o, c.auto ?? ls.find((l) => c.all / c.hs[l] <= SUB_SIZE) ?? ls[0]];
  }));
  let cur = -1;
  const sub = blocks.map((b, i) => {
    const o = fold.owner[i], l = lv.get(o);
    if (o < 0 || o === i || !l) return (cur = -1);
    if (b.t === 'h' && b.level <= l) cur = b.level === l ? i : -1;
    return cur;
  });
  return deeper(blocks, sub, fold.owner).map((x, i) => (fold.owner[i] < 0 ? -1 : x));
}

/** 本机的今天（YYYY-MM-DD）。 */
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
// 干支表有几百个链接。逐格调用 getLunar 会在不同年份间反复重算整年节气。
// 每个公历年只取一次十二节的精确时刻，仍以候选日北京时间 23:00:00 判断月支。
const MONTH_STARTS = ['小寒', '立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'];
const monthStarts = new Map<number, string[]>();
function gzMonth(date: string) {
  const year = Number(date.slice(0, 4));
  let starts = monthStarts.get(year);
  if (!starts) {
    const terms = Solar.fromYmd(year, 7, 1).getLunar().getJieQiTable();
    starts = MONTH_STARTS.map(name => terms[name].toYmdHms());
    if (monthStarts.size >= 24) monthStarts.delete(monthStarts.keys().next().value!);
    monthStarts.set(year, starts);
  }
  const m = Number(date.slice(5, 7));
  return '子丑寅卯辰巳午未申酉戌亥子'[date + ' 23:00:00' < starts[m - 1] ? m - 1 : m];
}
/** 从今天起下一个某干支日（今天就是的给今天）。 */
export function nextGzDay(gz: string, from = today(), monthZhi?: string): string {
  const n = (JIAZI.indexOf(gz) - JIAZI.indexOf(dayGz(from)) + 60) % 60;
  const at = (k: number) => new Date(Date.parse(`${from}T00:00:00Z`) + (n + 60 * k) * 86400000).toISOString().slice(0, 10);
  if (!monthZhi) return at(0);
  // fix16 E-23（k16）：按月排的吉日表，找那一行月份（节气月；交节当天按新月）里的下一个这天，最多往后找 10 年
  for (let k = 0; k < 61; k++) {
    const d = at(k);
    if (gzMonth(d) === monthZhi) return d;
  }
  return at(0);
}
/** 表首列的农历月名 → 月支（正月建寅，按节气分）。 */
const MONTH_ZHI: Record<string, string> = { 正月: '寅', 二月: '卯', 三月: '辰', 四月: '巳', 五月: '午', 六月: '未', 七月: '申', 八月: '酉', 九月: '戌', 十月: '亥', 十一月: '子', 冬月: '子', 十二月: '丑', 腊月: '丑' };
/** 吉日表里只写干支的格子：每个干支点了看下一个这天的黄历（第五轮 J-11 k16：表里干支不能点到日历）；按月排的表看那一行的月份。 */
function gzCell(c: string, il: (t: string) => ReactNode, month?: string): ReactNode {
  const mz = month ? MONTH_ZHI[month] : undefined;
  return c.split(/([\s、，,]+)/).map((x, i) => {
    if (i % 2) return <span key={i} className="dj-gz-sep">{x}</span>;
    const d = nextGzDay(x, undefined, mz);
    const md = `${d.slice(0, 4) === today().slice(0, 4) ? '' : `${d.slice(0, 4)}年`}${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
    const now = d === today(), what = now ? `今天就是${x}日` : mz ? `${month}的下一个${x}日` : `下一个${x}日`;
    return <a key={i} className="dj-gzday" href={`#/today?d=${d}&gz=${encodeURIComponent(what)}` /* 手机上看不到提示，到那页写一句（r26d-3） */} title={now ? `${what}，点开看今天的黄历` : `${what}是${md}，点开看那天的黄历`} aria-label={`${x}（${now ? what : `${what}：${md}`}）`}>{il(x)}</a>;
  });
}

/** 按月排的吉日干支表（首列是正月、二月……）：表上先说一句怎么读（第六轮 J-04 x4：《象吉通书·开张店肆》满屏干支看不懂）。 */
export const isMonthGzTable = (rows: string[][]) => rows.some((r) => /^(正|[二三四五六七八九十]|十一|十二|冬|腊)月$/.test(r[0] ?? '')) && rows.some((r) => r.slice(1).some((c) => GZ_CELL.test(c)));

/**
 * 一格里只列着几个名目的（神名「敬安」、纳音「海中金」、「诸神在地府」）：名目各自不拆，放不下整个换到下一行；栏宽自然跟着最长的那个。
 * 写成话的（有逗号、句号）、一个名目七个字以上的照常折。
 */
function names(c: string): ReactNode[] | null {
  if (/[。；：，！？<*`[\]]/.test(c)) return null;
  // 先在该断的地方插一个记号再切：后行断言老 iPhone 不认
  const xs = c.replace(/、/g, '、\u0001').replace(/（|至卷/g, '\u0001$&').replace(/([^（ 　])「/g, '$1\u0001「').replace(/^([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])(?=[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$)/, '$1\u0001').split(/([ 　]+)|\u0001/).filter(Boolean);
  if (!xs.some((x) => x.length > 1 && x.length < 7)) return null;
  const out: ReactNode[] = [];
  xs.forEach((x, k) => {
    if (!x.trim()) return void out.push(' ');
    const [pad, body] = sqIn(x, xs[k - 1]?.slice(-1).trim() || undefined, k, xs[k + 1]?.[0] ?? '');
    glue(out, pad, k);
    out.push(x.length < 7 ? <span key={k} className="dj-w">{body}</span> : <Fragment key={k}>{body}</Fragment>);
  });
  return out;
}

/**
 * 一格里几百字连成一片的，拆成一条条（第四轮补件 3）；字一个不动，只换行。
 * 「；」隔开的（一格过了一百字）一条一行；「 / 」「 ／ 」隔开的各占一行。斜杠隔开的每一项都用同一个字打头（「爻：初；宿度：…」），是一项里又分几样：只在斜杠处换行。
 * 一条打头是名目、后面空格隔开几个值的，名目加粗、自己一行；几行的值个数一样的（八节、三奇），一个字的补成两个字宽，上下对齐。
 */
export function cellLines(c: string): string[] {
  const outer = (t: string, sep: RegExp) => { // 括号、引号里的不拆
    const out: string[] = [''];
    let deep = 0;
    for (const x of t.split(sep).flatMap((p, i) => (i ? ['\u0002', p] : [p]))) {
      if (x === '\u0002') { if (deep <= 0 && out[out.length - 1].split('**').length % 2) out.push(''); else out[out.length - 1] += sep.source.includes('；') ? '；' : ' ／ '; continue; }
      out[out.length - 1] += x;
      deep += (x.match(/[（「『《〔(【]/g)?.length ?? 0) - (x.match(/[）」』》〕)】]/g)?.length ?? 0);
    }
    return out.map((p) => p.trim()).filter(Boolean);
  };
  const name = (t: string) => t.replace(/^([\u4e00-\u9fff]{2,7})[ 　]+(?=[\u4e00-\u9fff]{1,6}[ 　]+[\u4e00-\u9fff])/, '**$1**<br>').replace(/^(《[^》]+》云)(?=.{12})/, '**$1**<br>');
  const slash = outer(c, / [/／] /), key = /^([^：]{1,4})：/.exec(slash[0])?.[1];
  if (slash.length > 1 && key && slash.every((x) => x.startsWith(`${key}：`))) return slash;
  const semi = c.length >= 100 || slash.length > 1 ? outer(c, /；/) : [c];
  if (semi.length === 1 && slash.length > 1) return slash;
  if (semi.length < 3 && slash.length === 1) return [c];
  const prose = /。/.test(c); // 写成话的（有句号的）留着分号，不然一行行都断在半截；光列名目的照旧不要
  return semi.map((x, i, all) => {
    const xs = outer(x, / [/／] /), ts = xs.map((y) => y.split(/[ 　]+/));
    if (xs.length === 1) return `${name(x)}${prose && i < all.length - 1 ? '；' : ''}`;
    return ts.length > 2 && ts[0].length > 3 && ts.every((t) => t.length === ts[0].length) ? ts.map(([a, ...v]) => `**${a}** ${v.map((y) => (y.length === 1 ? `${y}　` : y)).join(' ')}`.trimEnd()).join('<br>') : xs.join('<br>');
  });
}
/** 两栏、每行都是一大段的表（《鳌头》六十年二十四山）：一行折成一条，点开看。 */
export const isRecords = (head: string[], rows: string[][]) => head.length === 2 && rows.length > 4 && rows.every((r) => (r[0] ?? '').length <= 16) && rows.map((r) => (r[1] ?? '').length).sort((a, b) => a - b)[rows.length >> 1] >= 150;
function Records({ head, rows, il, show, line, hit, all, tail }: { head: string[]; rows: string[][]; il: (t: string) => ReactNode; show: (x: ReactNode) => ReactNode; line: number; /** 搜索点进来的是第几行 */ hit?: number; /** 打印：全部摊开 */ all: boolean; tail?: ReactNode }) {
  const [open, setOpen] = useState(() => new Set([hit ?? 0]));
  return (
    <div className="dj-table-block dj-records" data-line={line}>
      <p className="dj-table-how">{tidy(`${headText(head[0]) || '名目'}一行一条，点开看${headText(head[1]) || '内容'}。`)}</p>
      {rows.map((r, j) => {
        const on = all || open.has(j);
        return (
          <details key={j} className="dj-sec" data-row={line + j + 2} open={on} onToggle={(e) => { const now = e.currentTarget.open; e.stopPropagation(); setOpen((o) => (o.has(j) === now ? o : new Set(now ? [...o, j] : [...o].filter((x) => x !== j)))); }}>
            <summary><b>{show(il(r[0]))}</b></summary>
            {on && <div className="dj-record">{cellLines(r[1] ?? '').map((x, k) => <span key={k} className="dj-line">{show(il(x))}</span>)}{hit === j && tail}</div>}
          </details>
        );
      })}
    </div>
  );
}

/** 头一节不宜一打开就摊在眼前的几篇（《择吉术》那篇头一节讲小孩走失）：从头打开时各节都收着。 */
const SHUT = ['knowledge/zeri/B083-择吉术-2-吉日与协纪.md'];

/** 「全部展开」一次最多再展开几节（第九轮 T8，v9-U3）、多少字（D-0047 第 108 条）。 */
const OPEN_BATCH = 10;
const OPEN_CHARS = 120_000;
/** 大表先出前面 cut 行，点「看全部」再出其余。表比屏宽时上方提示可以左右滑。 */
function Table({ head, rows, il, show, line, cut, onAll, gz, title = '', readRow, tail }: { /** 表上面的标题 */ title?: string; readRow?: number; head: string[]; rows: string[][]; il: (t: string) => ReactNode; /** 排好一格，标出搜的词 */ show: (x: ReactNode) => ReactNode; line: number; cut: number; onAll: () => void; gz?: boolean; /** 跟在第几行下面的一块（「复制这一行」） */ tail?: { row: number; node: ReactNode } }) {
  const shown = rows.slice(0, cut);
  const ref = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const [more, setMore] = useState(false);
  const [before, setBefore] = useState(false);
  const [tight, setTight] = useState(false);
  const [row, setRow] = useState<number | null>(readRow !== undefined && rows[readRow] ? readRow : null);
  const toggleRow = () => {
    if (row !== null) return setRow(null);
    // 同一词可能出现多次。优先读链接指定的命中行，再找本表第一处高亮。
    const table = ref.current;
    const target = table?.querySelector('tbody tr.dj-hit mark') ?? table?.querySelector('tbody mark');
    setRow(target?.closest('tr')?.sectionRowIndex ?? 0);
  };
  // 一字对照表按整列翻页，长段落仍保留相邻两屏的重叠部分。
  const compact = head.length > 5 && !!head[0] && head[0].length <= 2 && head.slice(1).every(c => c.length === 1)
    && rows.every(r => r.length === head.length && !!r[0] && r[0].length <= 2 && r.slice(1).every(c => c.length === 1));
  const page = (direction: number) => {
    const el = ref.current;
    if (!el) return;
    const first = el.querySelector('th');
    const fixed = first && getComputedStyle(first).position === 'sticky' ? first.offsetWidth : 0;
    const width = el.clientWidth - fixed;
    const cell = compact && fixed && first?.nextElementSibling?.getBoundingClientRect().width;
    // 翻页保留一列作对照。普通宽表按原有比例移动。
    const step = cell && cell < width ? Math.max(1, Math.round(width / cell) - 1) * cell : width * 0.85;
    el.scrollLeft += direction * Math.max(1, step);
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = () => {
      setBefore(el.scrollLeft > 2);
      setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };
    // 要左右滑的表各栏加宽（is-wide）、差一点的收窄（is-tight），都会改宽度：先照什么都没加的样子量，再定加哪个，前后才对得上（第四轮补件 4）
    const fit = () => {
      if (!el.clientWidth) return; // 逐行读时原表收着，量不出宽
      const was = el.className, x = el.scrollLeft, over = () => el.scrollWidth - el.clientWidth;
      el.classList.remove('is-wide', 'is-tight', 'is-still');
      let t = false;
      if (over() > 2 && over() <= Math.max(32, 6 * head.length)) { el.classList.add('is-tight'); t = over() <= 2; } // 只差一两个字宽（320 超大字）：放开最窄栏宽就排得下的，不为这一点左右滑
      if (!t) el.classList.remove('is-tight');
      const w = over() > 2;
      el.classList.toggle('is-wide', w);
      const more = w && x + el.clientWidth < el.scrollWidth - 2;
      el.className = was;
      el.scrollLeft = x;
      setTight(t);
      setWide(w);
      setMore(more);
      setBefore(w && x > 2);
    };
    fit();
    el.addEventListener('scroll', on, { passive: true });
    // 下一帧再量（第五轮 M-07：WebKit 在回调里改样式报「ResizeObserver loop completed with undelivered notifications」）
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => requestAnimationFrame(fit));
    ro?.observe(el);
    if (el.firstElementChild) ro?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', on);
      ro?.disconnect();
    };
  }, [head.length]);
  // 首列是「卷一」「正月」这类短标签时不折行（第二轮试用 n4）；首列是长句的表照常折行
  const long1 = rows.filter((r) => [...(r[0] ?? '')].length > 6), shortFirst = long1.length * 10 <= rows.length && long1.every((r) => [...r[0]].length <= 10) /* 三十几行里夹一个「五富（或说逆行）」的也算，不然往右滑看不到是哪一行（盲审七 y15m-6） */; // 走查 2026-12-20：8 字的「卷三十三、三十四」不折行时把说明栏挤成一行两三字，收到 6 字
  // 走查 2026-12-20：「卷次」「部分」这类短栏不折行、只占自己的宽，长的说明栏不再被挤成一行两三个字
  const shortCols = new Set(head.map((_, j) => j).filter((j) => rows.every((r) => [...(r[j] ?? '')].length <= 4)));
  if (shortCols.size === head.length) shortCols.clear();
  const longCols = new Set(head.map((_, j) => j).filter((j) => rows.some((r) => [...(r[j] ?? '')].length > 16)));
  // 第三十批第二轮：五到十六个字的栏里有八个字以上的格，挤到一行两个字就是四行往上（《永宁通书》运气表「戊子、戊午、戊寅、戊申」六行）：这种栏至少排三个字。所有中等栏都加宽试过，多出 165 张表要左右滑，不值
  const mid8 = new Set(head.map((_, j) => j).filter((j) => !shortCols.has(j) && !longCols.has(j) && rows.some((r) => [...(r[j] ?? '')].length >= 8)));
  // 多半是四个字以内、只有一两格写长了的栏（《协纪》「部分」一栏全是两个字，末一格「辨伪（卷内题作「辨讹」）」）：不为那一两格占宽，宽留给说明栏
  const few = new Set(head.map((_, j) => j).filter((j) => !shortCols.has(j) && !longCols.has(j) && rows.filter((r) => [...(r[j] ?? '')].length > 4).length * 4 <= rows.length));
  // 两栏都是一串干支日的（「月｜吉日｜月｜吉日」）：字多的一栏把另一栏挤到一行一个日子，两栏都留够两个日子的宽
  const dayCols = gz ? head.map((_, j) => j).filter((j) => rows.some((r) => (r[j] ?? '').length > 7 && GZ_CELL.test(r[j]))) : [];
  const days = gz && head.join('|') === '用事|吉日|宜|忌';
  // 一栏里多半的日子后面带着话（「甲子（善财童子）」）点不了的，只有干支的那一两格也不画线，免得同一栏有的能点有的不能（App 实拍 48）
  const gzOff = new Set(gz ? head.map((_, j) => j).filter((j) => { const has = rows.filter((r) => /[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/.test(r[j] ?? '')); return has.filter((r) => GZ_CELL.test(r[j])).length * 2 < has.length; }) : []);
  const isDay = gz ? dayCells(head, rows, title) : () => false, inMonth = titleMonth(title);
  const linked = (n: number, row: string[]) => !gzOff.has(n) && GZ_CELL.test(row[n] ?? '') && isDay(n, row);
  const byMonth = !!gz && isMonthGzTable(rows), monthly = byMonth && rows.some((r) => r.some((_, n) => n > 0 && linked(n, r)));
  const cell = (c: string, n: number, row: string[]) => {
    const dates = linked(n, row) ? gzCell(c, il, byMonth ? row[0] : inMonth) : null;
    const one = gz && !dates ? dayName(c) : null; // 「甲子日」「甲子海中金义建日」：一行就是一天，打头的干支点得开
    if (one) return <span className="dj-gz-run">{gzCell(one[0], (t) => show(il(t)), inMonth)}{one[1] ? <>{[one[1], one[2]].map((x) => <Fragment key={x}><Zw /><span className="dj-w">{show(il(x))}</span></Fragment>)}</> : one[2]}</span>;
    // 不排成小格的也包一层（dj-gz-run）：能点的范围靠这一层分上下（dianjiPages.css「表格里的干支日」）
    if (/^\d{3,4}(、\d{3,4})+$/.test(c)) return c.match(/\d+、?/g)!.map((x) => <span key={x} className="dj-w">{x}</span>); // 年份连着顿号，折行时顿号不单独占一行
    // 吉日栏里夹着话的（「天聋日：甲子、丙寅……；地哑日：……」）：一段一行，是干支的照样排成小格（2026-12-25 视觉总监 76）
    const bits = days && n === 1 && !dates ? c.split('；').map((x) => /^(?:([^：]{1,8}：))?(.+)$/.exec(x)!) : [];
    if (bits.some((b) => b && GZ_CELL.test(b[2]))) return bits.map((b, k) => (b && GZ_CELL.test(b[2]) ? <span key={k} className="dj-line">{b[1] && <span className="dj-day-name">{show(il(b[1]))}</span>}<span className="dj-day-grid">{gzCell(b[2], il)}</span></span> : <span key={k} className="dj-line">{show(il(b ? b[0] : ''))}</span>));
    const lines = dates ? [c] : cellLines(c);
    if (lines.length > 1) return lines.map((x, k) => <span key={k} className="dj-line">{show(il(x))}</span>);
    const text = dates ? <span className={days && n === 1 ? 'dj-day-grid' : 'dj-gz-run'}>{dates}</span> : names(c) ?? il(c);
    return show(shortFirst && n === 0 ? <span className="dj-row-label">{tidyBook(text)}</span> : text);
  };
  return (
    <div className="dj-table-block" data-line={line} data-read-row={wide ? row : null}>
      {monthly && <p className="dj-table-how">{tidy("怎么读：找你办事那个月（按节气分）那一行，看那天的干支在不在里面。点干支可以看那个月里下一个这天是几月几日。")}</p>}
      {wide && <div className="dj-swipe">
        {rows.length > 0 && <button type="button" aria-expanded={row !== null} onClick={toggleRow}>{row === null ? '逐行读' : '收起逐行读'}</button>}
        {row === null && <div className="dj-page-pair">
          <span>左右滑动</span>
          <button type="button" aria-label="向左翻表" disabled={!before} onClick={() => page(-1)}>‹</button>
          <button type="button" aria-label="向右翻表" disabled={!more} onClick={() => page(1)}>›</button>
        </div>}
      </div>}
      {wide && row !== null && <div className="dj-row-read">
        <select aria-label="选择表格行" value={row} onChange={e => setRow(Number(e.target.value))}>
          {rows.map((r, j) => <option key={j} value={j}>第 {j + 1} 行：{r[0]}</option>)}
        </select>
        <dl className={rows[row].every((c) => [...c].length <= 8) ? 'is-even' /* 都是短字：两栏对半分，不挤在左边（大屏 20） */ : undefined}>{rows[row].map((c, j) => <Fragment key={j}><dt>{show(il(head[j] || `第 ${j + 1} 列`))}</dt><dd>{cell(c, j, rows[row])}</dd></Fragment>)}</dl>
      </div>}
      {/* 逐行读着，原表收起，不把同一张表列两遍（2026-12-25 视觉总监 77） */}
      <div ref={ref} hidden={wide && row !== null} tabIndex={wide ? 0 : undefined} className={`dj-table${days ? ' is-day-list' : ''}${compact ? ' is-compact' : ''}${shortFirst ? ' is-short1' : ''}${tight ? ' is-tight' : ''}${more ? ' is-more' : ''}${before ? ' is-before' : ''}${wide ? ' is-wide' : ' is-still' /* 不用左右滑的：表头跟着停在阅读条下面 */}`}>
        <table>
          {/* 第三十批：短字栏的表头不长（七个字以内）就整行排，不跟着栏宽一两个字一折（《星历考原》「方位（地支）」折成六行） */}
          <thead><tr>{head.map((c, j) => <th key={j} scope="col" className={shortCols.has(j) ? `is-short${[...c].length <= 7 ? ' is-fit' : ''}` : longCols.has(j) ? 'is-long' : 'is-mid'}>{show(il(c))}</th>)}</tr></thead>
          <tbody>{shown.map((r, j) => <Fragment key={j}><tr data-row={line + j + 2}>{r.map((c, n) => <td key={n} className={`${shortCols.has(n) ? 'is-short' : longCols.has(n) ? 'is-long' : mid8.has(n) ? 'is-mid is-mid8' : 'is-mid'}${few.has(n) ? ' is-few' : ''}${days && c === '—' ? ' is-none' : ''}${dayCols.length === 2 && dayCols.includes(n) ? ' is-days' : ''}`}>{cell(c, n, r)}</td>)}</tr>{tail?.row === j && <tr className="dj-tail no-print"><td colSpan={head.length}>{tail.node}</td></tr>}</Fragment>)}</tbody>
        </table>
      </div>
      {rows.length > shown.length && !(wide && row !== null) && (
        <button type="button" className="dj-more-rows" onClick={() => {
          flushSync(onAll);
          // 按钮没了：焦点交给新出来的头一行，读屏、键盘接着往下
          const tr = ref.current?.querySelector<HTMLElement>(`[data-row="${line + cut + 2}"]`);
          if (tr) (tr.tabIndex = -1), tr.focus({ preventScroll: true });
        }}>看全部 {rows.length} 行</button>
      )}
    </div>
  );
}

/** 标题的可读文字（与书目里的目录同一算法，用来按章节名跳转）。 */
export const headText = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`_]/g, '').trim();
/** 第十一轮 r26-10：一段（一个小标题到下一个小标题）的可复制文字。 */
const plainMd = (s: string) => headText(s.replace(/\u0001/g, ''));
export function sectionText(blocks: Block[], from: number, to: number): string {
  return blocks.slice(from, to + 1).flatMap((b) => (b.t === 'hr' || b.t === 'h' ? [] : b.t === 'list' ? b.items.map(plainMd) : b.t === 'table' ? [b.head, ...b.rows].map((r) => r.map(plainMd).join('　')) : [b.t === 'code' ? b.text : plainMd(b.text)])).join('\n');
}
/** 表里抄一行：三栏往上的每格带上表头（「正月：十三　二月：十一」），离了表也看得懂（盲审七 y15m-7） */
const rowText = (head: string[], row: string[]) => {
  const moon = /月/.test(head[0] ?? '') && head.slice(1).every((h) => /^[正一二三四五六七八九十冬腊]+$/.test(plainMd(h)));
  return row.map((c, i) => (i > 0 && row.length > 2 && plainMd(head[i] ?? '') ? `${plainMd(head[i])}${moon ? '月' : ''}：${plainMd(c)}` : plainMd(c))).join('　');
};
/** 搜索点进来的那一行，是这一段里的哪一条；不在这一段给空。 */
export function hitText(blocks: Block[], from: number, to: number, line?: number): string {
  const b = line === undefined || line < blocks[from].line || (blocks[to + 1] && line >= blocks[to + 1].line) ? undefined : blocks.slice(from, to + 1).filter((x) => x.line <= line).pop();
  if (!b || b.t === 'hr' || b.t === 'h') return '';
  // 条目名自成一行的（「牽羊　大吉」），连名字一起抄（r26d-1）
  const up = blocks[blocks.indexOf(b) - 1], name = b.t === 'p' && up?.t === 'p' && /^\*\*/.test(up.text) && up.text.length <= 40 && !/^\*\*/.test(b.text) ? `${plainMd(up.text)}\n` : '';
  return b.t === 'list' ? plainMd(b.items[line! - b.line] ?? '') : b.t === 'table' ? rowText(b.head, b.rows[line! - b.line - 2] ?? []) : b.t === 'code' ? b.text : name + plainMd(b.text);
}
/** 解梦、医方里的「夭折」「绝嗣」不是断语，不折 */
const heavy = (path: string, s: string) => HEAVY.test(plainMd(s)) && !SAID.test(s) && !/B102|yunqi\//.test(path);
/** 整块收着：一段话里有的；表和列表一半往上是重话的（少的，列表只收那一条，表照出） */
const mostly = (path: string, b: Block) => { const rows = b.t === 'list' ? b.items : b.t === 'table' ? b.rows.map((r) => r.join(' | ')) : b.t === 'p' || b.t === 'quote' ? [b.text] : []; return rows.length > 0 && rows.filter((x) => heavy(path, x)).length * 2 >= rows.length; };
/** 收着的那一条打头有名目的（「亡神」）写出来，看得出收的是哪一条 */
const leadName = (s: string) => { const n = /^\*\*([^*]{1,16}?)[：:]?\*\*/.exec(s)?.[1] ?? ''; return HEAVY.test(n) ? '' : n; };
/** 吓人话旁边配今天的说法：同一节里同一句只配一次，那一节自己写了提醒的不配。键是第几块，列表记到第几条；孕产、小儿、克夫克妻这些写在那一节开头（item -1） */
export function nowNotes(blocks: Block[], face = false): Map<number, { item: number; say: string }[]> {
  const HEAD = [BODY_SAY, HARD_SAY], out = new Map<number, { item: number; say: string }[]>();
  for (let i = 0, end = 0; i < blocks.length; i = end) {
    for (end = i + 1; end < blocks.length && blocks[end].t !== 'h'; ) end++;
    const parts = (b: Block) => (b.t === 'list' ? b.items : b.t === 'table' ? b.rows.map((r) => r.join(' | ')) : b.t === 'hr' ? [] : [b.text]), had = new Set<string>();
    // 相书的断语：每一节头一处就写一句，从检索跳到中间的看不到书最上头那句（盲审五 w14f）
    if (face) { const k = blocks.slice(i, end).findIndex((b) => b.t !== 'h' && parts(b).some((x) => FACE.test(x))); if (k >= 0) out.set(i + k, [{ item: 0, say: FACE_SAY }]); }
    if (blocks.slice(i, end).some((b) => parts(b).some((x) => SAID.test(x)))) continue;
    // 标题里的话配在它下面第一块旁边（折着的节只画标题）
    for (let k = i; k < end; k++) parts(blocks[k]).forEach((x, item) => { const h = blocks[k].t === 'h', say = h && /胎神|[产產][图圖]|小[儿兒].{0,4}[关關]煞|[关關]煞.{0,4}小[儿兒]/.test(x) ? BODY_SAY : nowSay(x), top = HEAD.includes(say), to = top ? i + (blocks[i].t === 'h' ? 1 : 0) : h ? k + 1 : k; if (say && to < end && !had.has(say) && !(say === HARD_SAY && (face || had.has(BODY_SAY)))) had.add(say), out.set(to, [...(out.get(to) ?? []), { item: top ? -1 : item, say }]); });
  }
  return out;
}
const FACE = /死|夭|短命|淫|贱|愚|凶|孤|克[夫妻子父母]|贫|毒|绝嗣/, FACE_SAY = '古人的观念，不必当作对某个人的定论。';
/** 说得重的先收着，点开才看；检索点进来的、打印时直接打开 */
function Heavy({ line, name, open, children }: { line?: number; name: string; open: boolean; children: () => ReactNode }) {
  const [on, setOn] = useState(open);
  return <details className="dj-heavy" data-line={on ? undefined : line} open={on} onToggle={(e) => { e.stopPropagation(); setOn(e.currentTarget.open); }}><summary>{tidy(`${name ? `${name}：` : ''}旧时用语较重，点开看`)}</summary>{on && children()}</details>;
}
const Now = ({ say }: { say: string }) => <p className="dj-now" role="note">{tidy(say)}</p>;

/** 每段最后一块 → 这一段从哪一块起、小标题是什么。 */
export function sectionEnds(blocks: Block[]): Map<number, { from: number; head: string }> {
  const out = new Map<number, { from: number; head: string }>();
  let [from, head, last, vol] = [0, '', -1, ''];
  blocks.forEach((b, i) => {
    if (b.t === 'h') {
      if (last >= from) out.set(last, { from, head });
      const own = headShow(headText(b.text));
      if (!b.auto && b.level < 3) vol = /^卷[一二三四五六七八九十百]+(?=：)/.exec(own)?.[0] ?? '';
      [from, head, last] = [i + 1, b.auto ? head : b.level > 2 && vol ? `${vol}·${own}` /* 抄出去的出处带上卷次 */ : own, -1];
    }
    else if (b.t !== 'hr') last = i;
  });
  if (last >= from) out.set(last, { from, head });
  return out;
}
function CopySection({ text, cite, hit }: { text: () => string; cite: (text?: string) => string; /** 搜索点进来的那一条（表里是一行），按钮跟在它后面 */ hit?: '条' | '行' }) {
  const [said, setSaid] = useState('');
  const put = (t: string) => void import('./toolShare').then((m) => m.copyWords(`${t}\n${cite(t)}`)).then(setSaid);
  if (hit) return <p className="dj-copy no-print"><button type="button" onClick={() => put(text())}>{tidy(`复制这一${hit}，带出处`)}</button><span role="status">{said}</span></p>;
  return <p className="dj-copy no-print"><button type="button" aria-label={`复制这一段，带出处：${cite()}`} onClick={() => put(text())}>{tidy(text().length > 600 ? `复制整节（${text().length} 字），带出处` : '复制这一段，带出处')}</button><span role="status">{said}</span></p>;
}
/** 第十一轮 r26-9：原文里的记号，这一篇有哪种就说哪种。 */
// □ 不都是缺字：姓名学的书里是「半吉」的记号，年表里是「没有」，有的是说字形、填名字的空；书里自己交代过的也不再说
const BOX_ELSE = /□」?\s*(?:是认不出|为书中缺字|表示|[＝=]|为半|半吉|四框|数)|[○▲]\d*[、 ]*□|□、?▲| □ (?=[□\u4e00-\u9fff])|「□+到此」/;
export const signNote = (raw: string) => { const src = BOX_ELSE.test(raw) ? raw.replace(/□/g, '') : raw; return [/〔[^〔〕?？]+[?？]〕/.test(src) && '〔某?〕是字迹模糊、按字形认的字，不敢说一定对', (/〔[?？]〕/.test(src) || src.includes('□')) && `${[/〔[?？]〕/.test(src) && '〔?〕', src.includes('□') && '□'].filter(Boolean).join('、')} 是认不出的字`].filter(Boolean).join('；'); };
/** 繁体原文：换成简体会变的字占一成以上。 */
// 逐字比：整段换了再按位置对，碰上换完长短不一的词、扩展区的字，后面全错位，简体篇也被当成繁体（《玉匣记》白话讲解露出过「换成简体看」）
export const isFanText = (src: string) => { const s = [...src.replace(/\s/g, '').slice(0, 3000)]; return s.length > 100 && s.filter((c) => toJian(c) !== c).length > s.length * 0.05; }; // 白话里夹繁体原句的篇（《素问》各卷繁体字占一成上下）也给「换成简体看」，不再有的卷有、有的卷没有
export const JIAN_KEY = 'huangli.dj.jian';

interface Head { i: number; level: number; text: string; line: number }

/** 阅读条上的节名：「某某：甲、乙、丙」「甲；乙；丙」太长的只写头一截，全名在目录里。 */
export const barName = (s: string) => { const t = headShow(s), i = t.search(/[：；]/); return t.length > 14 && i > 1 ? t.slice(0, i) : t; };
/** 正文和目录分别滚动。用源码行号定位，折叠、改字号或换设备宽度不会改变段落顺序。 */
/** 读到百分之几：一段里按眼前走到哪算，长段落、隔着收起的节也一点点走，不停在一个数上再一跳几格。y0、y1 是这一段和下一段的上边。 */
export function readPct(line: number, next: number, length: number, y0: number, y1: number, edge: number): number {
  const f = y1 > y0 ? Math.min(1, Math.max(0, (edge - y0) / (y1 - y0))) : 0;
  const at = line + f * (Math.max(next, line) - line);
  return Math.round(100 * at / Math.max(length, at, 1));
}

function Toc({ heads, jump, root, shown, path, length, back, from, rest, glance }: { /** 不是接着上次读到的地方来的：先当看一眼，读下去一屏半才改「读到哪」 */ glance: boolean;
  /** 还有没展开的：到了页底写这一句，点了接着展开 */ rest: { say: string; go: () => void } | null;
  heads: Head[]; jump: (i: number) => void; root: RefObject<HTMLDivElement | null>;
  shown: number; path: string; length: number; back?: string; /** 从今日、选日子、推算跳进来的：回去的那一页 */ from?: { href: string; label: string } | null;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState(''), ime = useIme(filter);
  const [cur, setCur] = useState<Head>();
  const [part, setPercent] = useState(0);
  const [end, setEnd] = useState<Head | boolean>(false); // 正文末尾露出来了：都展开了才写 100%、节名写最后那一节；还有收着的写还剩几节，不说读完了。记下来「接着读」的仍是真读到的那一行
  const done = !!end && !rest, percent = done ? 100 : part, now = typeof end === 'object' && !rest ? end : cur;
  useEffect(() => { const at = done && skim.current === null && readAt(path); if (at) try { keepReadAt(path, at.line, 100); } catch { /* 存不了仍可阅读 */ } }, [done, part, path]); // 翻到底就是读完了：下次不再叫人「接着读」
  // 从目录跳走：条上给一条回原处的路；跳过来只看一眼的不改「读到哪」，滚过一屏半才算在这儿读（x36m）
  const [home, setHome] = useState<{ el: HTMLElement; top: number; line: number } | null>(null);
  const at = useRef<{ el: HTMLElement; line: number } | null>(null);
  const skim = useRef<number | null>(glance && (readAt(path) ?? readingPosition()) ? 0 : null);
  const all = useRef(false);
  all.current = done;
  const leave = () => {
    if (at.current && (skim.current === null || !home)) setHome({ ...at.current, top: at.current.el.getBoundingClientRect().top });
    skim.current = at.current || readAt(path) ? 0 : null; // 还没读过这篇的照常记
  };
  const goHome = () => {
    if (!home) return;
    skim.current = null;
    setHome(null);
    const { el, top, line } = home;
    if (!el.isConnected) return jump(heads.filter((h) => h.line <= line).pop()?.i ?? 0);
    window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: 'instant' });
    (el.tabIndex = -1), el.focus({ preventScroll: true });
  };
  const btn = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const side = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const doc = root.current;
    if (!doc) return;
    let els = doc.querySelectorAll<HTMLElement>('[data-line]');
    let frame = 0, keep = 0;
    const hash = location.hash;
    let seen = window.scrollY;
    let last = 0, lastPct = 0, lastX = 0, lastRow: number | undefined, lastCol: number | undefined;
    let activeTable: HTMLElement | null = null;
    const measure = () => {
      frame = 0;
      // 浏览器返回会先恢复上一页滚动位置，旧篇章此时还没卸载。
      if (location.hash !== hash || !doc.isConnected) return;
      const dy = Math.abs(window.scrollY - seen);
      seen = window.scrollY;
      // 以阅读条的下边为准：跟着眼前最上面那一段走（原来取屏高三分之一，节名比眼前超前两三行）
      const edge = Math.max(125, (doc.parentElement?.querySelector('.dj-reading')?.getBoundingClientRect().bottom ?? 0) + 18); // 跳过去的标题停在阅读条下 13px（超大字的节名 16px），算到了
      const box = doc.getBoundingClientRect();
      if (!activeTable && box.top > edge) { // 回到篇头以上了：阅读条写回「开头 0%」，不留着刚才读到的那一节。接着读的位置照旧记着
        at.current = null;
        if (last) { last = 0; setCur(undefined); setPercent(0); setEnd(false); }
        return;
      }
      if (box.bottom < 0 || !els.length) return;
      if (skim.current !== null && dy < innerHeight && (skim.current += dy) > innerHeight * 1.5) skim.current = null;
      // 二分查找读到的段落，在整篇展开时也不必每帧测量全部标题。
      let lo = 0, hi = els.length;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (els[mid].getBoundingClientRect().top <= edge) lo = mid;
        else hi = mid;
      }
      // 大字时表格常在屏幕下半部。主动翻表或选行时记这张表，不能只记上方的解说。
      const block = activeTable?.isConnected ? activeTable : els[lo];
      let line = Number(block.dataset.line);
      at.current = { el: block, line };
      const readRow = block.dataset.readRow === undefined ? undefined : Number(block.dataset.readRow);
      // 逐行读把列纵向排开，记录吸顶行选择器下方的第一项，换字号后仍按列定位。
      let readCol: number | undefined;
      const picker = readRow !== undefined && block.querySelector('.dj-row-read select');
      if (picker) {
        const top = picker.getBoundingClientRect().bottom;
        const col = Array.from(block.querySelectorAll('.dj-row-read dt')).findIndex(dt => dt.getBoundingClientRect().top >= top);
        if (col > 0) readCol = col;
      }
      let x = 0;
      const el = block.matches('.dj-table-block') && block.querySelector<HTMLElement>('.dj-table');
      if (el && el.hidden && readRow !== undefined) line += readRow + 2;
      else if (el) {
        if (el.scrollWidth > el.clientWidth) x = Math.min(1, Math.max(0, el.scrollLeft / (el.scrollWidth - el.clientWidth)));
        const thead = el.querySelector('thead'), th = thead?.querySelector('th')?.getBoundingClientRect(), stuck = th && th.top > thead!.getBoundingClientRect().top + 1 ? th.bottom + 1 : 0; // 表头停在阅读条下面时，从它底下那一行算起
        const top = Math.max(112, el.getBoundingClientRect().top + (thead?.offsetHeight ?? 0) + 1, stuck);
        const rows = el.querySelectorAll<HTMLElement>('[data-row]');
        const row = Array.from(rows).find(r => r.getBoundingClientRect().bottom > top) ?? rows[rows.length - 1];
        if (row) line = Number(row.dataset.row);
      }
      const tail = Number(els[els.length - 1].dataset.line);
      setEnd(!activeTable && box.top < 0 && box.bottom <= window.innerHeight && (heads.filter((h) => h.line <= tail).pop() ?? true));
      const below = els[lo + 1];
      const pct = el || activeTable ? readPct(line, line, length, 0, 0, 0) : readPct(line, below ? Number(below.dataset.line) : length, length, block.getBoundingClientRect().top, below ? below.getBoundingClientRect().top : box.bottom, edge);
      if (line === last && pct === lastPct && x === lastX && readRow === lastRow && readCol === lastCol) return;
      lastPct = pct;
      lastCol = readCol;
      lastRow = readRow;
      last = line;
      lastX = x;
      setCur(heads.filter(h => h.line <= line).pop());
      setPercent(pct);
      // 停下来半秒才算读到这儿，一路划过去的不算；收着的节只有标题，也不算（盲审七 y36f-4：划过一排标题记成 69%）
      clearTimeout(keep);
      const sec = block.closest<HTMLDetailsElement>('details.dj-sec');
      if (skim.current === null && (!sec || sec.open)) keep = window.setTimeout(() => {
        try { localStorage.setItem(POSITION, JSON.stringify({ path, line, percent: pct, x: x || undefined, readRow, readCol })); keepReadAt(path, line, all.current ? 100 : pct); } catch { /* 存储被禁用仍可阅读 */ }
      }, 500);
    };
    const update = (event?: Event) => {
      const target = event?.target;
      if (event) activeTable = target instanceof Element && doc.contains(target) ? target.closest('.dj-table-block') : null;
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      els = doc.querySelectorAll<HTMLElement>('[data-line]');
      update();
    });
    ro?.observe(doc);
    update();
    doc.addEventListener('click', update);
    doc.addEventListener('change', update);
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(keep);
      ro?.disconnect();
      doc.removeEventListener('click', update);
      doc.removeEventListener('change', update);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [heads, root, shown, path, length]);
  useEffect(() => {
    const box = open ? sheet.current : side.current;
    const el = box?.querySelector<HTMLElement>('[aria-current]');
    if (box && el && box.scrollHeight > box.clientHeight) box.scrollTop = el.offsetTop - box.clientHeight / 2;
  }, [now, open]);
  useEffect(() => {
    if (!open) return;
    close.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return shut();
      if (e.key !== 'Tab' || !sheet.current) return;
      const items = sheet.current.querySelectorAll<HTMLElement>('button, input');
      const last = items[items.length - 1];
      if (document.activeElement === (e.shiftKey ? close.current : last)) {
        e.preventDefault();
        (e.shiftKey ? last : close.current)?.focus();
      }
    };
    window.addEventListener('keydown', key);
    const lit = dimBar();
    return () => { lit(); window.removeEventListener('keydown', key); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const shut = () => {
    setOpen(false);
    btn.current?.focus({ preventScroll: true });
  };
  const term = toJian(ime.q.trim());
  const matches = term ? heads.filter(h => toJian(h.text).includes(term)) : heads;
  const list = (
    <>
    {heads.length > 8 && <Say value={filter} onValue={setFilter} skip={(t) => heads.some((h) => toJian(h.text).includes(toJian(t.trim())))} note="这里只找这一篇的标题，这句不拿去找。">{(box, help) => <><input {...box} {...ime.on} type="search" className="dj-find" aria-label="查找章节或表名" placeholder="查找章节或表名" />{help}</>}</Say>}
    {!matches.length && <p role="status">{tidy("本篇没有相符的标题。")}</p>}
    <ol>
      {matches.map((h) => (
        <li key={h.i} className={h.level > 2 ? 'is-sub' : undefined}>
          {!term && TOC_GROUPS[path]?.[h.text] && <b className="dj-group">{tidy(TOC_GROUPS[path][h.text])}</b>}
          <button type="button" aria-current={h === now ? 'location' : undefined} onClick={() => { setOpen(false); setFilter(''); leave(); jump(h.i); }}>{tidy(headShow(h.text))}</button>
        </li>
      ))}
    </ol>
    </>
  );
  return (
    <>
      <nav className="dj-reading" aria-label="阅读导航">
        {home && <a href={location.hash} aria-label="回到刚才读的地方" onClick={(e) => { e.preventDefault(); goHome(); }}>‹ 回原处</a>}
        {!home && back && <a href={back} aria-label="回到检索结果">‹ <span className="dj-bar-full">检索</span>结果</a>}
        {!home && !back && from && <a href={from.href} aria-label={`回${from.label}`} onClick={(e) => { e.preventDefault(); history.back(); }}>‹ {from.label}</a>}
        {heads.length > 1 && <button ref={btn} type="button" className="dj-menu" aria-expanded={open} onClick={() => setOpen(!open)}>目录</button>}
        <span title={now && headShow(now.text)}>{now ? squeeze(barName(now.text)) : '开头'}</span>
        {end && rest ? <button type="button" className="dj-rest" onClick={rest.go}>{tidy(rest.say)}</button> : <small aria-label={`本篇进度 ${percent}%`}>{tidy([percent, "%"])}</small>}
        <button type="button" aria-label="回到顶部" onClick={() => window.scrollTo(0, 0)}>↑</button>
      </nav>
      {heads.length > 1 && <nav ref={side} className="dj-toc" aria-label="本篇目录"><b>本篇目录</b>{list}</nav>}
      {open && (
        <>
          <div className="dj-toc-mask" onClick={shut} />
          <div ref={sheet} className="dj-toc-sheet" role="dialog" aria-modal="true" aria-label="本篇目录">
            <header><b>本篇目录</b><button ref={close} type="button" onClick={shut}>收起</button></header>
            {list}
          </div>
        </>
      )}
    </>
  );
}

/** 检索落在小节名、说明上，那一节的长表里正好有这个词打头的一行：直接落到那一行（盲审七 y15m-6：往亡在三十七行表的最末） */
export function rowLine(blocks: Block[], line: number | null, terms: string[]): number | null {
  const at = line ? blocks.reduce((k, b, i) => (b.line <= line ? i : k), -1) : -1, h = blocks.slice(0, at + 1).reduce((k, b, i) => (b.t === 'h' ? i : k), -1), top = blocks[h];
  if (h < 0 || top.t !== 'h' || blocks[at].t === 'table' || !terms.some((t) => top.text.includes(t))) return line;
  for (const b of blocks.slice(at + 1)) {
    if (b.t === 'h') break;
    const n = b.t === 'table' && b.rows.length > 12 ? b.rows.findIndex((r) => terms.includes(plainMd(r[0] ?? ''))) : -1;
    if (n >= 0) return b.line + n + 2;
  }
  return line;
}
/** gz：择日书的吉日表，只写干支的格子可点到日历。 */
export function Markdown({ src, path, links, terms = [], line: from0, section, toc, gz, back, from, cite, under }: { /** 跳进来的那一节，标题下面先放一句 */ under?: ReactNode; from?: { href: string; label: string } | null; /** 出处一句（带上小标题）；给了才有「复制这一段」 */ cite?: (head: string, text?: string) => string; src: string; path: string; links: MdLinks; terms?: string[]; line?: number | null; section?: string | null; toc?: boolean; gz?: boolean; back?: string }) {
  const fan = useMemo(() => !!toc && currentLang() === 'jian' && isFanText(src), [src, toc]);
  const [jian, setJian] = useState(() => { try { return localStorage.getItem(JIAN_KEY) === '1'; } catch { return false; } });
  const turn = fan && jian;
  const blocks = useMemo(() => autoCut(parseMarkdown(turn ? toJian(src) : src)), [src, turn]);
  const line = useMemo(() => rowLine(blocks, from0 ?? null, terms), [blocks, from0, terms.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const ends = useMemo(() => (cite ? sectionEnds(blocks) : new Map<number, { from: number; head: string }>()), [blocks, !cite]); // eslint-disable-line react-hooks/exhaustive-deps
  // 第十一轮 r26-2：从这一页点干支去看黄历再返回，展开的节、翻到的位置照原样（记在这条历史记录上，和 App 记滚动位置同一处）
  const [again] = useState(() => { const s = history.state; return s?.dj?.path === path && s.y > 0 ? (s as { y: number; dj: { open: number[]; limit: number } }) : null; });
  const resume = useMemo(() => {
    const p = line && !terms.length ? readingPosition() : null;
    return p?.path === path && p.line === line ? p : null;
  }, [path, line, terms.length]);
  const length = useMemo(() => src.trimEnd().split('\n').length, [src]);
  const heads = useMemo(() => blocks.flatMap((b, i): Head[] => (b.t === 'h' && b.level <= 3 ? [{ i, level: b.level, text: headText(b.text), line: b.line }] : [])), [blocks]);
  // 长篇分段显示；要跳到的那一行（或那一节）所在的块一定先显示出来
  const secAt = section ? heads.find((h) => h.text === section || (turn && h.text === toJian(section)))?.i ?? -1 : -1;
  const need = Math.max(line ? blocks.findIndex((b, i) => b.line <= line && (blocks[i + 1]?.line ?? Infinity) > line) + 20 : 0, secAt + 20);
  const [limit, setLimit] = useState(Math.max(PAGE_BLOCKS, need, again?.dj.limit ?? 0));
  const [goto, setGoto] = useState<number | null>(secAt >= 0 && !again ? secAt : null);
  // 长篇按节折叠（第三轮 J-26）：要跳到的那一节先打开；没有目标时打开第一节。折起的只是不显示，内容都在
  const fold = useMemo(() => foldSections(blocks), [blocks]);
  const secs = fold ? blocks.flatMap((_, i) => (fold.owner[i] === i ? [i] : [])) : [];
  const sub = useMemo(() => (fold ? foldSub(blocks, fold) : []), [blocks, fold]);
  const now = useMemo(() => nowNotes(blocks, /B082/.test(path) /* 相书只这一部 */), [blocks, path]);
  const cuts = useMemo(() => blocks.map((b) => (b.t === 'table' ? headRows(b.rows) : 0)), [blocks]);
  // 打开了的节、节里的小节、看了全部的大表，都按下标记在这一处：返回时照原样，「全部展开」一起打开
  const [open, setOpen] = useState<Set<number>>(() => {
    if (again) return new Set(again.dj.open);
    const lineAt = line ? blocks.findIndex((b, i) => b.line <= line && (blocks[i + 1]?.line ?? Infinity) > line) : -1;
    if (!fold) return new Set(lineAt >= 0 ? [lineAt] : []); // 要跳到的那张大表本来就整张出，记成打开了
    const t = lineAt >= 0 ? lineAt : secAt;
    const first = t < 0 ? sub.find((x, i) => x >= 0 && fold.owner[i] === secs[0]) ?? -1 : -1; // 头一节整节都折成小节的：第一小节也打开，不然点进来只有一列标题
    if (t < 0 && SHUT.includes(path)) return new Set();
    return new Set([t >= 0 ? fold.owner[t] : secs[0], ...(lineAt >= 0 ? [lineAt] : []), ...(t >= 0 && sub[t] >= 0 ? [sub[t]] : []), ...(first === secs[0] + 1 ? [first] : [])]); // 要跳到的那一段在节里的小节里：小节也打开
  });
  useEffect(() => {
    try { history.replaceState({ ...(history.state ?? {}), dj: { path, open: [...open], limit } }, '', location.href); } catch { /* 频率超限：这次不记 */ }
  }, [path, open, limit]);
  useEffect(() => {
    if (!again) return;
    const f = requestAnimationFrame(() => window.scrollTo({ top: again.y, behavior: 'instant' }));
    return () => cancelAnimationFrame(f);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (i: number, on: boolean) => setOpen((o) => (o.has(i) === on ? o : new Set(on ? [...o, i] : [...o].filter((x) => x !== i))));
  // 还没全打开的节：自己折着，或者里头还有折着的小节、没出全的大表
  const inner = useMemo(() => blocks.flatMap((b, i) => (sub[i] === i || (b.t === 'table' && cuts[i] < b.rows.length) ? [i] : [])), [blocks, sub, cuts]);
  const todo = secs.filter((o) => !open.has(o) || inner.some((i) => fold!.owner[i] === o && !open.has(i)));
  // 一次最多再展开这么多节，字数也封顶（《鳌头》十节一次摊开一百二十五万像素，电脑上三十多秒没反应）
  const sizes = useMemo(() => { const n = new Map<number, number>(); if (fold) blocks.forEach((b, i) => n.set(fold.owner[i], (n.get(fold.owner[i]) ?? 0) + blockChars(b))); return n; }, [blocks, fold]);
  let left = OPEN_CHARS;
  const next = todo.slice(0, OPEN_BATCH).filter((o, k) => (left -= sizes.get(o) ?? 0) >= 0 || k === 0);
  // 第三十批：「全部展开」分两拨：先摊开头两节、按钮上说一声，再摊其余。原来十节一次渲染完才动（《梦林玄解》卷十一四万多像素，电脑上半秒、手机上更久没反应）。
  // 一节一拨反而慢：每拨都把已摊开的重画一遍。
  const [queue, setQueue] = useState<number[][]>([]);
  useEffect(() => {
    if (!queue.length) return;
    // 等这一帧画出来（按钮上的「正在展开…」、上一拨）再做下一拨：光用 setTimeout 会赶在画之前连着做完
    let t = 0;
    const f = requestAnimationFrame(() => { t = window.setTimeout(() => { setOpen((o) => new Set([...o, ...queue[0]])); setQueue((q) => q.slice(1)); }, 0); });
    return () => { cancelAnimationFrame(f); clearTimeout(t); };
  }, [queue]);
  // 打印：打开着的节里，大表整张印出来
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const on = (e: Event) => flushSync(() => setPrinting(e.type === 'beforeprint')); // 等 React 自己排队就赶不上了
    window.addEventListener('beforeprint', on);
    window.addEventListener('afterprint', on);
    return () => { window.removeEventListener('beforeprint', on); window.removeEventListener('afterprint', on); };
  }, []);
  const jump = (i: number) => {
    if (fold) toggle(fold.owner[i], true), sub[i] >= 0 && toggle(sub[i], true);
    else if (i + 20 > limit) setLimit(i + PAGE_BLOCKS);
    setGoto(i);
  };
  // 到了页底还没展开的：接着展开已读完的那一节后面的一节（整节摊开）；后面都开了，再回头补前面跳过的
  // 数的是一眼看得见的：标题还收着的节。打开了、里头小节还收着的不算在内（《玉匣记》开着「居家与器用」，条上仍写还有 22 节）；整节都开过了，才轮到里头收着的
  const closed = todo.filter((o) => !open.has(o)), pool = closed.length ? closed : todo;
  const nextSec = pool.find((o) => o > Math.max(-1, ...secs.filter((x) => !pool.includes(x)))) ?? pool[0];
  const shut = fold ? [] : inner.filter((i) => i < limit && !open.has(i));
  const showMore = (i: number, all: number[]) => { setOpen((o) => new Set([...o, i, ...all])); setGoto(i); };
  const rest = todo.length ? { say: closed.length ? `还有 ${closed.length} 节没展开` : `节里还有 ${inner.filter((i) => !open.has(i)).length} 处没展开`, go: () => { const all = inner.filter((i) => fold!.owner[i] === nextSec); showMore(open.has(nextSec) ? all.find((i) => !open.has(i))! : nextSec, all); } }
    : !fold && blocks.length > limit ? { say: `还有 ${blocks.length - limit} 段没显示`, go: () => { setLimit(limit + PAGE_BLOCKS); setGoto(limit); } }
      : shut.length ? { say: `还有 ${shut.length} 张表没展开`, go: () => showMore(shut[0], []) } : null;
  const nOpen = secs.length - closed.length;
  const jianBtn = fan && <button type="button" onClick={() => { setJian(!jian); try { localStorage.setItem(JIAN_KEY, jian ? '0' : '1'); } catch { /* 存不了：只管这一次 */ } }}>{jian ? '看繁体原文' : '换成简体看'}</button>;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (goto === null || !ref.current) return;
    const el = ref.current.querySelector<HTMLElement>(`[data-line="${blocks[goto]?.line}"]`);
    el?.scrollIntoView({ block: 'start' });
    // 跳到以后上面又长出一行「复制这一段」，把这一节顶下去一截，条上还写着上一节：补齐这一截；自己划走了的不动
    if (el) setTimeout(() => { const off = el.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0); if (off > 3 && off < 80) window.scrollBy({ top: off, behavior: 'instant' }); }, 250);
    // 焦点跟到那一节，读屏不从页首重读（第四轮 L-38）
    if (el) (el.tabIndex = -1), el.focus({ preventScroll: true });
    setGoto(null);
  }, [goto, limit, blocks, open]);
  useEffect(() => {
    if (!line || !ref.current) return;
    const els = [...ref.current.querySelectorAll<HTMLElement>('[data-line]')];
    const hit = ref.current.querySelector<HTMLElement>(`[data-row="${line}"]`) ?? els.filter((e) => Number(e.dataset.line) <= line).pop();
    if (hit) {
      if (terms.length) hit.classList.add('dj-hit');
      if (again) return;
      // 第十一轮 r26-3：长列表、长段落落在标黄的那个词上，不落在开头
      const word = terms.length ? (hit.querySelectorAll('li')[line - Number(hit.dataset.line)]?.querySelector('mark') ?? hit.querySelector('mark')) : null;
      const frame = requestAnimationFrame(() => {
        // 先在表内定位行，再把表头带到阅读栏下方。直接滚到 tr 会遮掉表头。
        const table = hit.closest<HTMLElement>('.dj-table');
        if (table && hit.dataset.row) {
          const head = table.querySelector('thead')?.offsetHeight ?? 0;
          table.scrollTop += hit.getBoundingClientRect().top - table.getBoundingClientRect().top - head - table.clientTop;
          if (resume?.x) table.scrollLeft = resume.x * (table.scrollWidth - table.clientWidth);
          else if (word && word.getBoundingClientRect().right > table.getBoundingClientRect().right) table.scrollLeft += word.getBoundingClientRect().left - table.getBoundingClientRect().left - table.clientWidth / 2;
        }
        const block = table?.closest('.dj-table-block') ?? hit;
        const col = resume?.readCol && block.querySelectorAll<HTMLElement>('.dj-row-read dt')[resume.readCol];
        const picker = col && block.querySelector('select');
        if (col && picker) {
          col.style.scrollMarginTop = `calc(${getComputedStyle(picker).top} + ${picker.getBoundingClientRect().height + 10}px)`;
        }
        (col || block).scrollIntoView({ block: 'start', inline: 'nearest' });
        // 表格整张铺开、不再自带滚动框：靠下的行也要滚到眼前，不能只停在表头
        const at = col ? null : word ?? (table ? hit : null);
        if (at && at.getBoundingClientRect().bottom > innerHeight * 0.6) at.scrollIntoView({ block: at.offsetHeight > innerHeight / 2 ? 'start' : 'center', inline: 'nearest' });
        if (document.activeElement?.id === 'main') hit.focus({ preventScroll: true });
      });
      // 从检索结果点进来：焦点落在命中的那一段（第四轮 L-38）
      hit.tabIndex = -1;
      hit.focus({ preventScroll: true });
      return () => cancelAnimationFrame(frame);
    }
  }, [src, line]);
  const il = (t: string) => inline(t, path, links);
  const show = (x: ReactNode) => highlight(tidyBook(x), terms);
  const hitAt = terms.length && line ? blocks.reduce((k, b, i) => (b.line <= line ? i : k), -1) : -1;
  const here = (i: number) => !!line && blocks[i].line <= line && (blocks[i + 1]?.line ?? Infinity) > line; // 要跳到的那一行在这一块里
  const one = (b: Block, i: number): ReactNode => {
    const e = ends.get(i);
    const at = i === hitAt && cite ? [...ends].find(([to, x]) => x.from <= i && i <= to) : undefined;
    const found = at && hitText(blocks, at[1].from, at[0], line ?? undefined);
    // 按钮跟在真抄的那一条后面：列表进那一条里头，表格在那一行下面（r26h-3：原来在整张列表底下，抄的却是头一条）
    const inside = b.t === 'list' || b.t === 'table';
    // 跳过来时段头那句已滚出屏外：旁边再写一次。表格连表头一起露出来，头几行的不重写
    const own = i !== hitAt ? '' : /B082/.test(path) ? FACE_SAY : [BODY_SAY, HARD_SAY].find((x) => x === nowSay(hitText(blocks, i, i, line ?? undefined) ?? ''));
    const near = own && !(b.t === 'table' && [...now].some(([k, xs]) => k <= i && line! - blocks[k].line < 7 && xs.some((x) => x.say === own))) ? <Now say={own} /> : null;
    const copy = cite && found ? <>{near}<CopySection hit={b.t === 'table' ? '行' : '条'} text={() => found} cite={(t) => cite(at[1].head, t)} /></> : near;
    const says = now.get(i) ?? [], up = says.filter((x) => x.item < 0 || b.t === 'table' /* 表长，话写在上面 */), down = b.t === 'list' /* 列表的跟在那一条里头 */ ? [] : says.filter((x) => !up.includes(x));
    const main = mostly(path, b) ? <Heavy key={`${i}${printing}`} line={b.line} name={b.t === 'p' ? leadName(b.text) : ''} open={printing || here(i)}>{() => plain(b, i, inside ? copy : null)}</Heavy> : plain(b, i, inside ? copy : null);
    const body = says.length ? <Fragment key={i}>{up.map((x) => <Now key={x.say} say={x.say} />)}{main}{down.map((x) => <Now key={x.say} say={x.say} />)}</Fragment> : main;
    const whole = cite && e && <CopySection text={() => sectionText(blocks, e.from, i)} cite={(t) => cite(e.head, t)} />;
    return whole || copy ? <Fragment key={i}>{body}{copy && !inside && whole ? <div className="dj-copies no-print">{copy}{whole}</div> : <>{!inside && copy}{whole}</>}</Fragment> : body;
  };
  const plain = (b: Block, i: number, copy: ReactNode = null): ReactNode => {
          const at = { 'data-line': b.line };
          switch (b.t) {
            case 'h': {
              const H = `h${Math.min(6, b.level + 1)}` as 'h2';
              return <Fragment key={i}><H {...at} className={i === secAt ? 'dj-hit' : undefined}>{show(il(headShow(b.text)))}</H>{i === secAt && under}</Fragment>; // 从「出处」跳进来的那一节框出来
            }
            case 'p':
              return <p key={i} {...at}>{b.text.split('\n').map((s, j) => <Fragment key={j}>{j > 0 && <br />}{/○[夢梦].*○[夢梦]/.test(s) /* 《梦林玄解》十几条连着写的：一条一行 */ ? s.split(/(?=○[夢梦])/).map((x, k) => <span key={k} className="dj-line">{show(il(x))}</span>) : show(il(s))}</Fragment>)}</p>;
            case 'quote':
              return <blockquote key={i} {...at}>{b.text.split('\n').map((s, j) => <Fragment key={j}>{j > 0 && <br />}{show(il(s))}</Fragment>)}</blockquote>;
            case 'list': {
              const L = b.ordered ? 'ol' : 'ul', whole = mostly(path, b);
              // 缩进的子项不编号；搜索点进来的那一条记上行号，框、焦点、按钮都跟着它
              return <L key={i} {...at}>{b.items.map((s, j) => { const sub = s.startsWith(SUB), hit = i === hitAt && line === b.line + j; return <li key={j} className={sub ? 'dj-sub' : undefined} data-row={hit ? line : undefined}>{!whole && heavy(path, s) ? <Heavy key={`${hit || printing}`} name={leadName(sub ? s.slice(1) : s)} open={hit || printing}>{() => show(il(sub ? s.slice(1) : s))}</Heavy> : show(il(sub ? s.slice(1) : s))}{now.get(i)?.map((x) => x.item === j && <Now key={x.say} say={x.say} />)}{hit && copy}</li>; })}</L>;
            }
            case 'table': {
              const hit = !!line && b.line <= line && (blocks[i + 1]?.line ?? Infinity) > line; // 要跳到的那一行在这张表里：整张出
              if (isRecords(b.head, b.rows)) return <Records key={i} head={b.head} rows={b.rows} il={il} show={show} line={b.line} hit={hit && line! >= b.line + 2 ? line! - b.line - 2 : undefined} all={printing} tail={copy} />;
              return <Table key={i} head={b.head} rows={b.rows} il={il} show={show} line={b.line} readRow={hit ? resume?.readRow : undefined} cut={hit || printing || open.has(i) ? b.rows.length : cuts[i]} onAll={() => toggle(i, true)} gz={gz} title={gz ? headText(blocks.slice(0, i).reverse().flatMap((x) => (x.t === 'h' && !x.auto ? [x.text] : []))[0] ?? '') : ''} tail={copy && line ? { row: line - b.line - 2, node: copy } : undefined} />;
            }
            case 'code':
              return <pre key={i} {...at}><code>{highlight(b.text, terms)}</code></pre>;
            default:
              return <hr key={i} {...at} />;
          }
  };
  // 折起的节（和节里的小节）的标题
  const secHead = (b: Block, i: number) => { if (b.t !== 'h' || /[`*[]/.test(b.text)) return one(b, i); const H = `h${Math.min(6, b.level + 1)}` as 'h2'; return <H data-line={b.line}>{highlight(headLine(headShow(b.text)), terms)}</H>; };
  return (
    <div className={`dj-doc${toc && heads.length > 1 ? ' has-toc' : ''}`}>
      {toc && <Toc heads={heads} jump={jump} root={ref} shown={limit + open.size} path={path} length={length} back={back} from={from} rest={rest} glance={!again && !(line && [readAt(path)?.line, resume?.line].includes(line))} />}
      <div className="dj-md" ref={ref} onCopy={cite && ((e) => {
        // 自己选中几句来复制，也带上出处（第十一轮 r26-10）；短的多半是拿去查字，不加
        const t = (window.getSelection()?.toString() ?? '').replace(/\u2060/g, '').trim();
        if (t.length < 15) return;
        e.preventDefault();
        e.stopPropagation(); // main.tsx 的复制处理会把这里写的盖掉
        e.clipboardData.setData('text/plain', `${t}\n${cite('', t)}`);
      })}>
        {toc && (signNote(src) || (fan && !fold) || turn) && (
          <div className="dj-signs">
            {signNote(src) && <span>{tidy(`原文里的记号：${signNote(src)}。`)}</span>}
            {!fold && jianBtn}
            {turn && <span>{tidy('简体是逐字换的，个别字可能不准，以繁体原文为准。')}</span>}
          </div>
        )}
        {fold && (
          <p className="dj-fold-all no-print">
            <span>全篇 {secs.length} 节{nOpen > 1 && todo.length > 0 && <>，<span className="nobr">已展开 {nOpen} 节</span></> /* 点一下看得出动了：展开的在下面一屏（x36m） */}</span>
            {jianBtn}
            {/* 第九轮 T8（v9-U3）：小节多的长篇（《协纪》第二篇展开后五万多像素，WebKit 几次崩）一次只多展开 10 节 */}
            <button type="button" aria-busy={queue.length > 0} onClick={() => { if (queue.length) return; if (!todo.length) return setOpen(new Set()); setQueue([next.slice(0, 2), next.slice(2)].filter((x) => x.length).map((x) => [...x, ...inner.filter((i) => x.includes(fold.owner[i]))])); }}>{queue.length ? '正在展开…' : !todo.length ? '全部收起' : next.length < todo.length ? `${nOpen > 1 ? '再' : next.length > 1 ? '往下' : ''}展开 ${next.length} 节` : '全部展开'}</button>
          </p>
        )}
        {fold
          ? blocks.map((b, i) => {
              const o = fold.owner[i];
              if (o < 0) return one(b, i);
              if (o !== i) return null;
              const on = open.has(i);
              const group = b.t === 'h' && TOC_GROUPS[path ?? '']?.[headText(b.text)];
              return (
                <Fragment key={i}>
                {group && <p className="dj-group">{tidy(group)}</p>}
                <details className="dj-sec" open={on} onToggle={(e) => toggle(i, e.currentTarget.open)}>
                  {/* fix16 F-24：折起的小节标题只在标点后折行（「干／支」不拆开）；WebKit 的 keep-all 不认中文标点处可折，改用不折行的小段 */}
                  <summary className={i === secAt ? 'dj-hit' : undefined}>{secHead(b, i)}</summary>
                  {on && blocks.map((x, j) => {
                    if (j <= i || fold.owner[j] !== i) return null;
                    if (sub[j] < 0) return one(x, j);
                    if (sub[j] !== j) return null;
                    const son = open.has(j);
                    return (
                      <details key={j} className="dj-sec dj-sub" open={son} onToggle={(e) => { e.stopPropagation(); toggle(j, e.currentTarget.open); }}>
                        <summary className={j === secAt ? 'dj-hit' : undefined}>{secHead(x, j)}</summary>
                        {son && blocks.map((y, k) => (k > j && sub[k] === j ? one(y, k) : null))}
                      </details>
                    );
                  })}
                  {/* 长的一节底部也能收起（2026-12-14 交互自查） */}
                  {on && fold.owner.filter((o2, j) => j > i && o2 === i).length >= 8 && <FoldEnd label="收起这一节" />}
                </details>
                </Fragment>
              );
            })
          : blocks.slice(0, limit).map(one)}
        {!fold && blocks.length > limit && (
          <button type="button" className="pro-back dj-more-blocks" onClick={() => setLimit(limit + PAGE_BLOCKS)}>
            继续显示（还有 {blocks.length - limit} 段）
          </button>
        )}
      </div>
    </div>
  );
}
