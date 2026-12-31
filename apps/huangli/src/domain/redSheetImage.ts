/**
 * 出日课客户单「竖排红单」存成图片（第五轮 G-13：勾了竖排红单，存出来的图也要是竖排红单，不是白底横排）。
 * A4 比例，从右往左一栏一栏竖排；字号取放得下的最大一档。只画已有的文字，不另加判断。
 * 第六轮 G-15：换栏避头尾（句号、右括号不落栏首，左括号不留栏尾，连着的汉字数字不拆开）；每一项之间画分栏线，有盖章框。
 */
import { follow } from './lang';
import { sharePng } from './shareImage';

export interface RedBlock {
  text: string;
  /** title 标题；to 致谁；head 用事名（之前画分栏线）；day 日期时辰（放大，第十轮 p17-7）；body 正文；note 抬头其余、馆址电话；small 小字；seal 盖章框（text 是框里的字）。 */
  kind: 'title' | 'to' | 'head' | 'day' | 'body' | 'note' | 'small' | 'seal';
  /** 落款靠栏底（第三十三批 4，同单子） */
  end?: boolean;
  /** 接在前一段同一栏后面（放不下才另起一栏） */
  join?: boolean;
  /** 件数多、字太小时，紧跟前一段往下写，写满再换栏（同单子上的排法；盲审二 s07m-13） */
  flow?: boolean;
  /** 这一段前面画分栏线（家用版的落款，同单子） */
  line?: boolean;
}

/** 竖排红单的底色（与 pro.css .ps-red 同；第五轮 G-21：不偏橙，黑字对比 4.5 以上）。 */
export const RED_BG = '#e23b33';
const W = 1240;
const H = 1754;
const M = 90;
const PX = 2;
/** 盖章处四周离字至少这么远：4.5 毫米（画布 1240 点＝210 毫米），真章盖得下、印泥蹭不到字。 */
const AIR = 27;
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SCALE: Record<RedBlock['kind'], number> = { title: 2, to: 1.08, head: 1.25, day: 1.35, body: 1, note: 0.83, small: 0.72, seal: 1 };
/** 单子上的墨线、盖章处：深棕，压在红纸上不跳 */
const INK = 'rgba(40, 10, 5, 0.6)';
/** 竖排标点：换成竖排字形（画布不会自己换）。 */
const VERT: Record<string, string> = { '，': '︐', '、': '︑', '。': '︒', '：': '︓', '；': '︔', '！': '︕', '？': '︖', '（': '︵', '）': '︶', '「': '﹁', '」': '﹂', '《': '︽', '》': '︾', '—': '︱', '–': '︱', '…': '︙', '·': '・' };
/** 一段字切成竖排的「格」：汉字一格一字直立；连着的英文、数字（委托号、电话）横躺成一格（第五轮 G-12）。 */
/** 表情一个占一格：国旗、肤色、全家福（几个头用 U+200D 连着）不拆开，也不横躺（盲审五 w29m-3）。 */
export const cellsOf = (s: string) => s.match(/[\x21-\x7e]+(?: [\x21-\x7e]+)*|[\u{1F1E6}-\u{1F1FF}]{2}|.(?:[\uFE0F\u{1F3FB}-\u{1F3FF}]|\u200D.)*/gu) ?? [];
const lies = (cell: string) => cell.length > 1 && /^[\x21-\x7e]/.test(cell);
/** 不落栏首的（句读、右括号）与不留栏尾的（左括号）。 */
const NO_HEAD = new Set([...'。，、：；！？）」》…']);
const NO_TAIL = new Set([...'（「《']);
const NUM = /^[〇一二三四五六七八九十百]$/;
/** 竖排不拆到两栏的词，网页竖排（ProView nobr）、存成的图同一份：干支连「日」（「乙丑｜日」）、「月德吉｜神」「名单｜里」。 */
// 第三十批 7-4：四柱整组（「丁未年｜壬寅月」）、「这天（戊寅日）」、「煞｜东」也不拆
const GZ = '[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]';
const WHOLE = `(?:四柱：|年月日：)?${GZ}年 ${GZ}月 ${GZ}日(?: ${GZ}时)?|${GZ}[年月日时]?|(?:列了)?这天(?:（[^（）]{1,8}）)?|煞[东南西北]|师傅意见|[〇一二三四五六七八九十百]*岁者当天宜谨慎|不宜|北京|吉神|黄道|当天|谨慎|日子|名单里?|(?:农历)?闰?[正二三四五六七八九十冬腊]{1,2}月[初十廿三][一二三四五六七八九十]|冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]（`; // 「冲兔（」：「冲兔」两个字不单独留在上一栏的末尾
/** 繁体界面那几样先转了繁体才排：同一套词照繁体再认一遍（盲审四 v16m-5：「農曆｜十二月十六」拆成两栏）。 */
const FAN = Object.fromEntries(['农農', '历曆', '闰閏', '腊臘', '这這', '东東', '师師', '见見', '岁歲', '当當', '谨謹', '黄黃', '单單', '里裡', '冲沖', '龙龍', '马馬', '鸡雞', '猪豬'].map((x) => [...x]));
export const KEEP = new RegExp(`${WHOLE}|${[...WHOLE].map((x) => FAN[x] ?? x).join('')}`, 'g');
/**
 * 不能拆开的一组格（第六轮 G-15）：左括号连着后一格；汉字数字一串连着；句读、右括号连着前一格；KEEP 里的词。
 * 返回一组组的格。
 */
/** 「午时（十一至十三点，中午）」整个不拆到两栏（第七轮 y09m-6）；繁体同。 */
export const HOUR_ONE = /[子丑寅卯辰巳午未申酉戌亥][时時]（[^（）]{1,14}）/g;
export function unitsOf(cells: string[]): string[][] {
  // 短括号、书名（八格以内，如「（丁亥）」《玉匣记》）整个连在一起
  const glued = new Set<number>();
  cells.forEach((x, i) => {
    const j = x === '（' ? cells.indexOf('）', i) : x === '《' ? cells.indexOf('》', i) : -1;
    if (j > i && j - i <= 8) for (let k = i + 1; k <= j; k++) glued.add(k);
  });
  let n = 0;
  const at = cells.map((x) => (n += x.length) - x.length);
  for (const m of [KEEP, HOUR_ONE].flatMap((re) => [...cells.join('').matchAll(re)])) at.forEach((p, i) => p > m.index && p < m.index + m[0].length && glued.add(i));
  const out: string[][] = [];
  let cur: string[] = [];
  for (let i = 0; i < cells.length; i++) {
    const x = cells[i];
    const prev = cells[i - 1];
    const join = cur.length > 0 && (glued.has(i) || NO_HEAD.has(x) || NO_TAIL.has(prev) || (NUM.test(x) && NUM.test(prev)));
    if (!join && cur.length) out.push(cur), (cur = []);
    cur.push(x);
  }
  if (cur.length) out.push(cur);
  return out;
}

type Kind = RedBlock['kind'];
type Seg = { cells: string[]; kind: Kind };
/** piece：一件事、落款的头一栏（前面留空、画分栏线）；end：靠栏底。 */
type Col = { segs: Seg[]; piece: boolean; end: boolean };
const ROOM = H - 2 * M;
const fontOf = (kind: Kind, f: number) => `${/title|to|head|day/.test(kind) ? 600 : 400} ${f * SCALE[kind]}px ${SERIF}`;
/** 一格的长：汉字一格一字；英文、数字一串横躺，两头各让一点。 */
const cellLen = (ctx: CanvasRenderingContext2D, cell: string, size: number) => (lies(cell) ? ctx.measureText(cell).width + size * 0.2 : size * 1.08);
const segLen = (ctx: CanvasRenderingContext2D, { cells, kind }: Seg, f: number) => {
  if (kind === 'seal') return f * 3;
  ctx.font = fontOf(kind, f);
  return cells.reduce((n, x) => n + cellLen(ctx, x, f * SCALE[kind]), 0);
};
/** 同一栏的几段之间空一格；盖章处上面空足。 */
const gapOf = (x: Seg, f: number) => (x.kind === 'seal' ? Math.max(f, AIR) : f);
/** 一栏的长。 */
const colLen = (ctx: CanvasRenderingContext2D, segs: Seg[], f: number) => segs.reduce((n, x, i) => n + (i ? gapOf(x, f) : 0) + segLen(ctx, x, f), 0);
/** 按字号 f 排成栏：每段从新的一栏起（接着排的除外），一栏放满再换下一栏；一组格不拆到两栏（一组比一栏还长的才拆）。 */
function columns(ctx: CanvasRenderingContext2D, blocks: RedBlock[], f: number, tight = false): Col[] {
  const cols: Col[] = [];
  for (const { text, kind, end = false, join, flow, line } of blocks) {
    const size = f * SCALE[kind];
    const last = cols[cols.length - 1], whole: Seg = { cells: kind === 'seal' ? [text] : cellsOf(text), kind };
    if (join && last && colLen(ctx, [...last.segs, whole], f) <= ROOM) { last.segs.push(whole); continue; }
    let into = tight && flow && last ? last : undefined;
    const put = (cells: string[]) => { if (into) into.segs.push({ cells, kind }), (into = undefined); else cols.push({ segs: [{ cells, kind }], piece: first && (line || (end ? !last?.end : kind === 'head')), end }); };
    let cur: string[] = [];
    let used = into ? colLen(ctx, into.segs, f) + f : 0;
    let first = true;
    if (kind === 'seal') { put(whole.cells); continue; }
    ctx.font = fontOf(kind, f);
    const len = (cell: string) => cellLen(ctx, cell, size);
    for (const unit of unitsOf(whole.cells)) {
      const ul = unit.reduce((n, x) => n + len(x), 0);
      if (used + ul > ROOM && !cur.length && into) (into = undefined), (used = 0);
      if (used + ul > ROOM && cur.length && ul <= ROOM) put(cur), (cur = []), (used = 0), (first = false);
      for (const cell of unit) {
        if (used + len(cell) > ROOM && cur.length) put(cur), (cur = []), (used = 0), (first = false);
        cur.push(cell);
        used += len(cell);
      }
    }
    // 末一栏只剩三两个字的（「金匮黄｜道」「参｜考。」），从前一栏带几组下来
    if (cur.length < 4 && !first) { const prev = cols[cols.length - 1].segs.at(-1)!.cells; while (cur.length < 8) { const us = unitsOf(prev); if (us.length < 2 || prev.length < 16 && cur.length > 1) break; cur.unshift(...prev.splice(-us.at(-1)!.length)); } }
    if (cur.length) put(cur);
  }
  return cols;
}
const colW = (col: Col, f: number) => Math.max(...col.segs.map(({ kind }) => (kind === 'seal' ? f * 3 + 2 * AIR : f * SCALE[kind] * 1.55)));

/** 每一件（和落款）前面至少留的空，分栏线画在正中：小字（「冲猴……」）收的那栏窄，线贴着栏边会压在字上（N39g-7）。第一件前面不画线，同预览。 */
const GAP = 0.8;
/** 所有栏连同件与件之间的空，占多宽。 */
const wide = (cols: Col[], f: number) => cols.reduce((n, c) => n + colW(c, f), 0) + Math.max(0, cols.filter((c) => c.piece).length - 1) * GAP * f;

/** bg：底色，默认红；白事（建房安葬日课有安葬）、勾了「不印红底」的用白底（第五轮裁决 38，G-47；第六轮 G-25）。 */
export function drawRedSheet(canvas: HTMLCanvasElement, blocks0: RedBlock[], bg = RED_BG) {
  const blocks = blocks0.map((b) => ({ ...b, text: follow(b.text) }));
  // 第六轮 L-18：按两倍像素画（2480×3508，约 300dpi 的 A4），手机上放大看字也清楚
  canvas.width = W * PX;
  canvas.height = H * PX;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(PX, PX);
  // 字号：从大往小试，所有栏的宽度合起来放得进纸宽为止（同 ProView 竖排红单的缩字）
  const fit = (tight: boolean) => {
    let f = 40, cols = columns(ctx, blocks, f, tight);
    while (f > 16 && wide(cols, f) > W - 2 * M) cols = columns(ctx, blocks, (f -= 1), tight);
    return { f, cols };
  };
  let { f, cols } = fit(false); // 五件事一段一栏时字小、下半张空着，改成接着往下写
  if (f < 26) { const t = fit(true); if (t.f > f) ({ f, cols } = t); }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // 文武线框，同单子（pro.css .ps-red::before）
  ctx.strokeStyle = INK;
  for (const [at, thick] of [[36, 2.5], [44, 1]]) (ctx.lineWidth = thick), ctx.strokeRect(at, at, W - 2 * at, H - 2 * at);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let x = W - M;
  let n = 0;
  // 余下的纸面均分在各件之间，不全留在左边
  const spare = Math.max(0, W - 2 * M - wide(cols, f)) / Math.max(1, cols.filter((c) => c.piece).length);
  for (const col of cols) {
    if (col.piece) {
      const gap = spare + (n ? GAP * f : 0);
      // 每一件之前画一道分栏线，同打印版 .ps-red-item 的左线
      if (n++) {
        ctx.strokeStyle = 'rgba(40, 10, 5, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - gap / 2, M - f * 0.3);
        ctx.lineTo(x - gap / 2, H - M + f * 0.3);
        ctx.stroke();
      }
      x -= gap;
    }
    const w = colW(col, f), cx = x - w / 2;
    let y = col.end ? H - M - colLen(ctx, col.segs, f) : M;
    for (const [i, seg] of col.segs.entries()) {
      const { cells, kind } = seg;
      if (i) y += gapOf(seg, f);
      const size = f * SCALE[kind];
      if (kind === 'seal') {
        // 盖章处：一方细线框，中间浅浅一个「印」
        const side = f * 3;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - side / 2, y, side, side);
        ctx.font = fontOf('head', f);
        ctx.fillStyle = 'rgba(40, 10, 5, 0.45)';
        ctx.fillText(cells[0], cx, y + side / 2);
        y += side;
        continue;
      }
      ctx.font = fontOf(kind, f);
      ctx.fillStyle = '#000';
      for (const cell of cells) {
        const len = cellLen(ctx, cell, size);
        if (lies(cell)) {
          // 英文、数字一串横躺（顺时针转 90°），读时把头偏过来
          ctx.save();
          ctx.translate(cx, y + len / 2);
          ctx.rotate(Math.PI / 2);
          ctx.fillText(cell, 0, 0);
          ctx.restore();
        } else ctx.fillText(VERT[cell] ?? cell, cx, y + size * 0.54);
        y += len;
      }
    }
    x -= w;
  }
}

export async function shareRedSheet(blocks: RedBlock[], name: string, bg?: string, say = ''): Promise<void> {
  await sharePng((c) => drawRedSheet(c, blocks, bg), name, say, (x) => x, blocks.map((b) => b.text).join('。')); // 字在 drawRedSheet 里整句转过了；一个字一个字画时再转，客人的名字就保不住
}
