/**
 * 出日课客户单「竖排红单」存成图片（第五轮 G-13：勾了竖排红单，存出来的图也要是竖排红单，不是白底横排）。
 * A4 比例，从右往左一栏一栏竖排；字号取放得下的最大一档。只画已有的文字，不另加判断。
 * 第六轮 G-15：换栏避头尾（句号、右括号不落栏首，左括号不留栏尾，连着的汉字数字不拆开）；每一项之间画分栏线，有盖章框。
 */
import { follow } from './fanti';
import { sharePng } from './shareImage';

export interface RedBlock {
  text: string;
  /** title 标题；head 用事名（之前画分栏线）；day 日期时辰（放大，第十轮 p17-7）；body 正文；small 落款小字；seal 盖章框（text 是框里的字）。 */
  kind: 'title' | 'head' | 'day' | 'body' | 'small' | 'seal';
}

/** 竖排红单的底色（与 pro.css .ps-red 同；第五轮 G-21：不偏橙，黑字对比 4.5 以上）。 */
export const RED_BG = '#e23b33';
const W = 1240;
const H = 1754;
const M = 90;
const PX = 2;
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SCALE: Record<RedBlock['kind'], number> = { title: 2, head: 1.25, day: 1.35, body: 1, small: 0.72, seal: 1 };
/** 竖排标点：换成竖排字形（画布不会自己换）。 */
const VERT: Record<string, string> = { '，': '︐', '、': '︑', '。': '︒', '：': '︓', '；': '︔', '！': '︕', '？': '︖', '（': '︵', '）': '︶', '「': '﹁', '」': '﹂', '《': '︽', '》': '︾', '—': '︱', '–': '︱', '…': '︙', '·': '・' };
/** 一段字切成竖排的「格」：汉字一格一字直立；连着的英文、数字（委托号、电话）横躺成一格（第五轮 G-12）。 */
export const cellsOf = (s: string) => s.match(/[\x21-\x7e]+(?: [\x21-\x7e]+)*|./gu) ?? [];
/** 不落栏首的（句读、右括号）与不留栏尾的（左括号）。 */
const NO_HEAD = new Set([...'。，、：；！？）」》…']);
const NO_TAIL = new Set([...'（「《']);
const NUM = /^[〇一二三四五六七八九十百]$/;
/** 竖排不拆到两栏的词，网页竖排（ProView nobr）、存成的图同一份：干支连「日」（「乙丑｜日」）、「月德吉｜神」「名单｜里」。 */
// 第三十批 7-4：四柱整组（「丁未年｜壬寅月」）、「这天（戊寅日）」、「煞｜东」也不拆
const GZ = '[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]';
export const KEEP = new RegExp(`(?:四柱：|年月日：)?${GZ}年 ${GZ}月 ${GZ}日(?: ${GZ}时)?|${GZ}[年月日时]?|这天(?:（[^（）]{1,8}）)?|煞[东南西北]|[〇一二三四五六七八九十百]*岁者当天宜谨慎|不宜|北京|吉神|黄道|当天|谨慎|日子|名单里?|冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]（`, 'g'); // 「冲兔（」：「冲兔」两个字不单独留在上一栏的末尾
/**
 * 不能拆开的一组格（第六轮 G-15）：左括号连着后一格；汉字数字一串连着；句读、右括号连着前一格；KEEP 里的词。
 * 返回一组组的格。
 */
export function unitsOf(cells: string[]): string[][] {
  // 短括号、书名（八格以内，如「（丁亥）」《玉匣记》）整个连在一起
  const glued = new Set<number>();
  cells.forEach((x, i) => {
    const j = x === '（' ? cells.indexOf('）', i) : x === '《' ? cells.indexOf('》', i) : -1;
    if (j > i && j - i <= 8) for (let k = i + 1; k <= j; k++) glued.add(k);
  });
  let n = 0;
  const at = cells.map((x) => (n += x.length) - x.length);
  for (const m of cells.join('').matchAll(KEEP)) at.forEach((p, i) => p > m.index && p < m.index + m[0].length && glued.add(i));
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

type Col = { cells: string[]; kind: RedBlock['kind']; first: boolean };
/** 按字号 f 排成栏：每段从新的一栏起，一栏放满再换下一栏；一组格不拆到两栏（一组比一栏还长的才拆）。 */
function columns(ctx: CanvasRenderingContext2D, blocks: RedBlock[], f: number): Col[] {
  const cols: Col[] = [];
  const room = H - 2 * M;
  for (const b of blocks) {
    const size = f * SCALE[b.kind];
    if (b.kind === 'seal') {
      cols.push({ cells: [b.text], kind: 'seal', first: true });
      continue;
    }
    ctx.font = `600 ${size}px ${SERIF}`;
    const len = (cell: string) => (cell.length > 1 ? ctx.measureText(cell).width + size * 0.2 : size * 1.08);
    let cur: string[] = [];
    let used = 0;
    let first = true;
    for (const unit of unitsOf(cellsOf(b.text))) {
      const ul = unit.reduce((n, x) => n + len(x), 0);
      if (used + ul > room && cur.length && ul <= room) cols.push({ cells: cur, kind: b.kind, first }), (cur = []), (used = 0), (first = false);
      for (const cell of unit) {
        if (used + len(cell) > room && cur.length) cols.push({ cells: cur, kind: b.kind, first }), (cur = []), (used = 0), (first = false);
        cur.push(cell);
        used += len(cell);
      }
    }
    // 末一栏只剩一个字的（「金匮黄｜道」），从前一栏带一组下来
    if (cur.length === 1 && !first) { const prev = cols[cols.length - 1].cells, us = unitsOf(prev); if (us.length > 1) cur.unshift(...prev.splice(-us.at(-1)!.length)); }
    if (cur.length) cols.push({ cells: cur, kind: b.kind, first });
  }
  return cols;
}
const colW = (kind: RedBlock['kind'], f: number) => (kind === 'seal' ? f * 3.6 : f * SCALE[kind] * 1.55);

/** 每一项前面留的空，分栏线画在正中：小字（「冲猴……」）收的那栏窄，线贴着栏边会压在字上（N39g-7）。第一项前面不画，同预览。 */
const GAP = 0.8;
const gaps = (cols: Col[]): number[] => { let n = 0; return cols.map((c) => (c.kind === 'head' && c.first && n++ ? GAP : 0)); };

/** bg：底色，默认红；白事（建房安葬日课有安葬）、勾了「不印红底」的用白底（第五轮裁决 38，G-47；第六轮 G-25）。 */
export function drawRedSheet(canvas: HTMLCanvasElement, blocks0: RedBlock[], bg = RED_BG) {
  const blocks = blocks0.map((b) => ({ ...b, text: follow(b.text) }));
  // 第六轮 L-18：按两倍像素画（2480×3508，约 300dpi 的 A4），手机上放大看字也清楚
  canvas.width = W * PX;
  canvas.height = H * PX;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(PX, PX);
  // 字号：从大往小试，所有栏的宽度合起来放得进纸宽为止（同 ProView 竖排红单的缩字）
  let f = 40;
  let cols = columns(ctx, blocks, f);
  while (f > 16 && cols.reduce((n, c) => n + colW(c.kind, f), 0) + gaps(cols).reduce((n, g) => n + g * f, 0) > W - 2 * M) cols = columns(ctx, blocks, (f -= 1));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // 白底时画一道纸边（同屏幕预览）
  if (bg !== RED_BG) (ctx.strokeStyle = bg === '#fff' ? '#999' : '#000'), ctx.strokeRect(2, 2, W - 4, H - 4);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let x = W - M;
  const gap = gaps(cols);
  for (const [i, col] of cols.entries()) {
    x -= gap[i] * f;
    const size = f * SCALE[col.kind];
    const w = colW(col.kind, f);
    const cx = x - w / 2;
    // 每一项（用事名）之前画一道分栏线，同打印版 .ps-red-item 的左线
    if (gap[i]) {
      const lx = x + (gap[i] * f) / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(40, 10, 5, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx, M - f * 0.3);
      ctx.lineTo(lx, H - M + f * 0.3);
      ctx.stroke();
      ctx.restore();
    }
    if (col.kind === 'seal') {
      // 盖章框：虚线方框，框里小字
      const side = f * 3;
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#1a0b08';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - side / 2, H - M - side, side, side);
      ctx.restore();
      ctx.font = `600 ${f * 0.6}px ${SERIF}`;
      ctx.fillText(col.cells[0], cx, H - M - side / 2);
      x -= w;
      continue;
    }
    ctx.font = `600 ${size}px ${SERIF}`;
    let y = M;
    for (const cell of col.cells) {
      if (cell.length > 1) {
        // 英文、数字一串横躺（顺时针转 90°），读时把头偏过来
        const len = ctx.measureText(cell).width;
        ctx.save();
        ctx.translate(cx, y + len / 2 + size * 0.1);
        ctx.rotate(Math.PI / 2);
        ctx.fillText(cell, 0, 0);
        ctx.restore();
        y += len + size * 0.2;
      } else {
        ctx.fillText(VERT[cell] ?? cell, cx, y + size * 0.54);
        y += size * 1.08;
      }
    }
    x -= w;
  }
}

export async function shareRedSheet(blocks: RedBlock[], name: string, bg?: string, say = ''): Promise<void> {
  await sharePng((c) => drawRedSheet(c, blocks, bg), name, say);
}
