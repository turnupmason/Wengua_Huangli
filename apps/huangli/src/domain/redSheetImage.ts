/**
 * 出日课客户单「竖排红单」存成图片（第五轮 G-13：勾了竖排红单，存出来的图也要是竖排红单，不是白底横排）。
 * A4 比例，从右往左一栏一栏竖排；字号取放得下的最大一档。只画已有的文字，不另加判断。
 */
import { follow } from './fanti';
import { sharePng } from './shareImage';

export interface RedBlock {
  text: string;
  /** title 标题；head 用事名；body 正文；small 落款小字。 */
  kind: 'title' | 'head' | 'body' | 'small';
}

/** 竖排红单的底色（与 pro.css .ps-red 同；第五轮 G-21：不偏橙，黑字对比 4.5 以上）。 */
export const RED_BG = '#e23b33';
const W = 1240;
const H = 1754;
const M = 90;
const PX = 2;
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SCALE: Record<RedBlock['kind'], number> = { title: 2, head: 1.25, body: 1, small: 0.72 };
/** 竖排标点：换成竖排字形（画布不会自己换）。 */
const VERT: Record<string, string> = { '，': '︐', '、': '︑', '。': '︒', '：': '︓', '；': '︔', '！': '︕', '？': '︖', '（': '︵', '）': '︶', '「': '﹁', '」': '﹂', '《': '︽', '》': '︾', '—': '︱', '–': '︱', '…': '︙', '·': '・' };
/** 一段字切成竖排的「格」：汉字一格一字直立；连着的英文、数字（委托号、电话）横躺成一格（第五轮 G-12）。 */
export const cellsOf = (s: string) => s.match(/[\x21-\x7e]+(?: [\x21-\x7e]+)*|./gu) ?? [];

type Col = { cells: string[]; kind: RedBlock['kind'] };
/** 按字号 f 排成栏：每段从新的一栏起，一栏放满再换下一栏。 */
function columns(ctx: CanvasRenderingContext2D, blocks: RedBlock[], f: number): Col[] {
  const cols: Col[] = [];
  for (const b of blocks) {
    const size = f * SCALE[b.kind];
    ctx.font = `600 ${size}px ${SERIF}`;
    let cur: string[] = [];
    let used = 0;
    for (const cell of cellsOf(b.text)) {
      const len = cell.length > 1 ? ctx.measureText(cell).width + size * 0.2 : size * 1.08;
      if (used + len > H - 2 * M && cur.length) cols.push({ cells: cur, kind: b.kind }), (cur = []), (used = 0);
      cur.push(cell);
      used += len;
    }
    if (cur.length) cols.push({ cells: cur, kind: b.kind });
  }
  return cols;
}
const colW = (kind: RedBlock['kind'], f: number) => f * SCALE[kind] * 1.55;

/** bg：底色，默认红；白事（建房安葬日课有安葬）用白底（第五轮裁决 38，G-47）。 */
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
  while (f > 16 && cols.reduce((n, c) => n + colW(c.kind, f), 0) > W - 2 * M) cols = columns(ctx, blocks, (f -= 1));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let x = W - M;
  for (const col of cols) {
    const size = f * SCALE[col.kind];
    const w = colW(col.kind, f);
    const cx = x - w / 2;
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

export async function shareRedSheet(blocks: RedBlock[], name: string, bg?: string): Promise<void> {
  await sharePng((c) => drawRedSheet(c, blocks, bg), name);
}
