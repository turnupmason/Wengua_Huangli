import { Fragment, type ReactNode } from 'react';
import { sayLite } from '../domain/say';

// 中文段落的两处断行讲究（不用 text-wrap: pretty：Safari 会把整段中文排窄，2026-12-13 已去掉）：
// 一、6 字以内的书名、汉字年份整段不拆（不出「《宗｜镜》」「二〇二六｜年」）；二、句尾最后 3 个字连同后面的标点不拆，最后一行不只剩「无」「考。」。
// 只加不断行的 span，复制、读屏的文字不变。只处理纯文字；短于 min 字（默认 6；超大字号、320 宽时一行只放得下十来个字，十字上下的短句也会剩一个字）的原样返回。
// 第八轮 U2（x16）：「未时（13–15 点）」这类时辰连括号、「13–15点」钟点段也整块不拆（分享落地页好时辰拆成「未／时」）
const TOKEN = /《[^《》]{1,9}》|[〇一二三四五六七八九]{4}年|[子丑寅卯辰巳午未申酉戌亥]时（[^（）]{1,12}）|\d{1,2}–\d{1,2} ?点|(?:\d{4}年)?\d{1,2}月\d{1,2}日|[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥](?![年月日时山])|[子丑寅卯辰巳午未申酉戌亥](?:、[子丑寅卯辰巳午未申酉戌亥]){1,3}时|[正东西南北][东西南北]|出处|[初廿][一二三四五六七八九十]|十[一二三四五六七八九]|[二三]十(?![一二三四五六七八九年])|\d{1,3} ?岁者|[一二三四五六七八九十]{1,2}部古书|过大礼|宜办|[我你]家|日期|[\s\S]/gu; // 复审 g3-1、g3-43：农历日「十八」「廿七」、「81 岁者」「八部古书」「过大礼」「宜办」「我家」「你家」「日期」整块不拆 // 设计复审 g1：方位「正北」「西南」、时辰串「申、酉时」整块不拆 // 走查 2026-12-20：公历日期（「8月19｜日」）、两字干支（「丁｜亥」）、「出｜处」也整块不拆；干支后面紧跟年月日时山的不当一块（「丙午年」照旧按字收） // 汉字年份「二〇二六年」也整块不拆（2026-12-16）
const PUNCT = /^[。，、；：！？…—）」』》〉】)›\s]$/u;
const OPEN = /^[（「『《〈【(]$/u;

/** 整页的缩写（选日子页顶已讲清「年克山家」时，详情里只说短称呼）：PickView 渲染时设、卸载时清。shortcut: 模块级状态，同时开两个选日子页会串，现在没有这种页面。 */
let pageCut: ((t: string) => string) | null = null;
export const setPageCut = (f: ((t: string) => string) | null) => { pageCut = f; };
// 日期和会员状态先后到达时，固定短句会重复走整套文案规则。
// 先按本页语境处理，再按处理后的文字复用结果。只在当前页面内存中保留少量短句。
const shortLines = new Map<string, string>();
function say1(t: string) {
  const line = pageCut ? pageCut(t) : t;
  if (line.length > 64) return sayLite(line);
  const hit = shortLines.get(line);
  if (hit !== undefined) return hit;
  const result = sayLite(line);
  if (shortLines.size >= 96) shortLines.clear();
  shortLines.set(line, result);
  return result;
}

export function tidy(text: ReactNode, min = 6): ReactNode {
  if (Array.isArray(text)) { // 文字夹着链接、加粗等：只处理最后一段连着的文字（2026-12-16）
    const xs = text.filter((x) => x !== null && x !== undefined && typeof x !== 'boolean').map((x) => (typeof x === 'string' ? say1(x) : x));
    let i = xs.length;
    while (i > 0 && (typeof xs[i - 1] === 'string' || typeof xs[i - 1] === 'number')) i--;
    const tail = xs.slice(i).join('');
    if (i === 0) return tidy(tail, min);
    // 链接后面只剩一两个字（「…修造起房</a>里挑。」）：前面那一块不长（10 字以内）的，连同它一起不拆；长的不包，免得整句不折行撑出屏幕
    const real = (t: string) => t.replace(/[\p{P}\s›]/gu, '').length;
    if (tail && real(tail) < 3 && textLen(xs[i - 1]) <= 10) {
      // 前一块也短（检索里标亮的「嫁娶」）：再从更前面的文字借一两个字，凑够 3 个字
      const head = xs.slice(0, i - 1);
      const before = head.at(-1);
      let lead = '';
      if (typeof before === 'string') {
        let k = before.length, n = real(tail) + textLen(xs[i - 1]);
        while (k > 0 && n < 3) n += real(before[--k]);
        lead = before.slice(k); head[head.length - 1] = before.slice(0, k);
      }
      return <>{head.map((x, k) => <Fragment key={k}>{x}</Fragment>)}<span className="alm-nw">{lead}{xs[i - 1]}{tail}</span></>;
    }
    const end = tidy(tail, 1); // 整段只有三个字时 tidy 原样返回：照样包起来（「…</a>按事看。」）
    return <>{xs.slice(0, i).map((x, k) => <Fragment key={k}>{x}</Fragment>)}{typeof end === 'string' && end ? <span className="alm-nw">{end}</span> : end}</>;
  }
  if (typeof text !== 'string' || text.length < min) return text; // 不是纯文字的原样返回
  return tidyStr(say1(text));
}
/** 用户自己写的字（意见、备注、馆号、署名、称呼；第八轮 K4）：只管断行，不过 sayLite 改字。 */
export const tidyUser = (text: string | undefined, min = 6): ReactNode => (!text || text.length < min ? text : tidyStr(text));
function tidyStr(text: string): ReactNode { // 2026-12-17：「只提醒、等级不变」这类内部话，页面上一律不出
  const toks = text.match(TOKEN) ?? [];
  // 从句尾往前收，收够 3 个字（书名算一整块）
  let i = toks.length, n = 0;
  while (i > 0 && n < 3) { const t = toks[--i]; if (!PUNCT.test(t) && !OPEN.test(t)) n += t.length > 1 ? 3 : 1; } // 开引号、开括号不算字（「算「平」。」只有两个字）
  for (;;) {
    while (i > 0 && /^[0-9A-Za-z]$/.test(toks[i - 1])) i--; // 第二十轮 M6：数字、英文词整个带上（不出「（1｜739）」「2027｜年朝南」）
    // 第八轮 P6（x17 w9 z13 w5）：前面隔一个空格的数字、英文词、两个字以内的词也带上（「5 项平常。」「总格 16（吉）」「HO YUEN KA」整块不拆，空格不落在行尾被吞）
    if (i < 2 || toks[i - 1] !== ' ') break;
    i--;
    if (/^[0-9A-Za-z]$/.test(toks[i - 1])) continue;
    for (let k = 0; k < 2 && i > 0 && /^\p{Script=Han}$/u.test(toks[i - 1]); k++) i--;
    break;
  }
  i = wordStart(toks, i); // 2026-12-17：句尾那一块从整词开头算起，不把「适合」拆成「适｜合开工」
  while (i > 0 && OPEN.test(toks[i - 1])) i--; // 前面紧挨的开括号也跟着走，不留在上一行行尾
  if (i === 0) return text;
  const out: ReactNode[] = [];
  let buf = '';
  const head = toks.slice(0, i);
  for (let k = 0; k < head.length; k++) {
    const t = head[k];
    if (t.length === 1) { buf += t; continue; }
    // 2026-12-17：书名前紧挨的开括号、后面紧跟的标点跟书名一起不拆（不出行尾孤零零一个「（」、行首一个「，」）
    let lead = '';
    while (buf && OPEN.test(buf.slice(-1))) { lead = buf.slice(-1) + lead; buf = buf.slice(0, -1); }
    let trail = '';
    while (k + 1 < head.length && head[k + 1].length === 1 && PUNCT.test(head[k + 1]) && !/\s/.test(head[k + 1])) trail += head[++k];
    if (buf) out.push(buf);
    buf = '';
    out.push(<span key={k} className="alm-nw">{lead}{t}{trail}</span>);
  }
  if (buf) out.push(buf);
  out.push(<span key="end" className="alm-nw">{toks.slice(i).join('')}</span>);
  // 2026-12-17：外面包一层，放在弹性排版（折叠标题、按钮、标签行）里只算一块，不在「换办事｜地时区」中间多出空隙
  return <span className="tw">{out}</span>;
}

const SEG = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
/** toks[i] 若落在一个词中间（按浏览器自带的中文分词），往前退到这个词的开头；最多退 3 个字，免得整行不折。 */
function wordStart(toks: string[], i: number): number {
  if (!SEG || i <= 0 || i >= toks.length || toks[i].length > 1 || toks[i - 1].length > 1) return i;
  const from = Math.max(0, i - 4);
  const text = toks.slice(from, i + 2).join('');
  const at = toks.slice(from, i).join('').length;
  for (const sg of SEG.segment(text)) {
    if (sg.index < at && sg.index + sg.segment.length > at && sg.isWordLike) return Math.max(i - (at - sg.index), i - 3);
  }
  return i;
}
/** 一块文字（字符串、数字、元素里的文字）有多长；数不清的算很长 */
function textLen(x: ReactNode): number {
  if (typeof x === 'string' || typeof x === 'number') return String(x).length;
  if (Array.isArray(x)) return x.reduce((n: number, y) => n + textLen(y), 0);
  if (x && typeof x === 'object' && 'props' in x) return textLen((x.props as { children?: ReactNode }).children);
  return x === null || x === undefined || typeof x === 'boolean' ? 0 : Infinity;
}
