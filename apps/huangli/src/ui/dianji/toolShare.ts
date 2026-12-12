/**
 * 推算工具（合婚、解梦、起名）的分享：竖版图片（1080×1440 PNG，版式同「把这一天告诉家人」）与复制文字。
 * 第三轮试用 n1 y1 n2：推算结果要能做成图发给家人。只画已算出的结果，不另加判断，不出内部用语。
 */
import { follow } from '../../domain/fanti';
import { BRAND_URL } from '../../domain/share';
import { QR_H, drawBrand, drawQr, sharePng } from '../../domain/shareImage';

export interface ToolCard {
  /** 顶上一行：工具名，如「八字合婚」。 */
  tool: string;
  /** 大字：结论或名字。 */
  big: string;
  /** 大字下一行小字。 */
  sub?: string;
  /** 几条白话。 */
  lines: string[];
  /** 下载时的文件名（不含扩展名）。 */
  file: string;
  /** 二维码（第六轮 E-33：合婚图和选日子、今日图一样带二维码，扫了打开这个工具；不带两人的生日）。 */
  qr?: { url: string; caption: string };
  /** 白事（做七排期）：素色，不用红框红字（fix14 K12，x9：发家族群用红色长辈会说不吉利）。 */
  sang?: boolean;
}

const W = 1080;
const H = 1440;
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SANS = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
const RED = '#8a2c22';
/** 白事素色：灰墨框、灰墨字，白底（和选日子丧事分享图同一个灰，shareImage.ts SANG）。 */
const SANG = '#4a4a46';
/** 这张图的品牌、边框、网址用什么颜色、什么底色。 */
export const cardInk = (x: Pick<ToolCard, 'sang'>) => (x.sang ? { ink: SANG, bg: '#fafaf8' } : { ink: RED, bg: '#f7f1e3' });
/** 不放在行首的标点（放不下时连同前一个字一起换行）。 */
const NO_HEAD = /^[，。、；：！？）」』》〉”’…]/;

/** 逐字折行，行首不留标点；超过 maxRows 行截断加省略号。 */
export function wrapRows(measure: (s: string) => number, text: string, width: number, maxRows: number): string[] {
  const rows: string[] = [];
  let cur = '';
  for (const ch of text) {
    if (measure(cur + ch) <= width) {
      cur += ch;
      continue;
    }
    // fix16 F-22：括号里的短注（「（农历冬月初六）」）不从中间断开，整段挪到下一行
    const open = cur.lastIndexOf('（');
    if (open > 0 && !cur.includes('）', open) && cur.length - open <= 8) {
      rows.push(cur.slice(0, open));
      cur = cur.slice(open) + ch;
      continue;
    }
    if (NO_HEAD.test(ch) && cur.length > 1) {
      rows.push(cur.slice(0, -1));
      cur = cur.slice(-1) + ch;
    } else {
      rows.push(cur);
      cur = ch;
    }
  }
  if (cur) rows.push(cur);
  if (rows.length > maxRows) {
    rows.length = maxRows;
    rows[maxRows - 1] = `${rows[maxRows - 1].slice(0, -1)}…`;
  }
  return rows;
}

function draw(canvas: HTMLCanvasElement, x: ToolCard) {
  canvas.width = W;
  const ctx = canvas.getContext('2d')!;
  const m = (s: string) => ctx.measureText(s).width;
  // 先量好大字、小字、每条白话各几行，图随内容加高，不在半句处截断（第四轮 E-12：合婚、解梦截成「没有…」「可能…」）
  ctx.font = `700 84px ${SERIF}`;
  const big = wrapRows(m, x.big, W - 200, 2);
  ctx.font = `40px ${SANS}`;
  const sub = x.sub ? wrapRows(m, x.sub, W - 200, 3) : [];
  ctx.font = `38px ${SANS}`;
  const items = x.lines.map((line) => wrapRows(m, line, W - 260, 10));
  const top = 410 + big.length * 100 + sub.length * 56 + 80;
  canvas.height = Math.max(H, top + items.reduce((n, rows) => n + rows.length * 56 + 20, 0) + 190 + (x.qr ? QR_H : 0));
  const h = canvas.height;
  const { ink, bg } = cardInk(x);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, h);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, h - 80);
  ctx.textBaseline = 'alphabetic';
  const center = (s: string, y: number, font: string, color: string) => {
    ctx.textAlign = 'center';
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, W / 2, y);
  };
  drawBrand(ctx, W / 2, 160, `600 56px ${SERIF}`, ink);
  ctx.fillStyle = ink;
  ctx.fillRect(W / 2 - 60, 196, 120, 3);
  center(x.tool, 290, `500 48px ${SANS}`, '#444');
  let y = 410;
  for (const r of big) {
    center(r, y, `700 84px ${SERIF}`, '#1d1d1b');
    y += 100;
  }
  for (const r of sub) {
    center(r, y, `40px ${SANS}`, '#444');
    y += 56;
  }
  ctx.fillStyle = '#d9cdb4';
  ctx.fillRect(110, y, W - 220, 2);
  y += 80;
  ctx.textAlign = 'left';
  ctx.font = `38px ${SANS}`;
  for (const rows of items) {
    ctx.fillStyle = '#2b2b28';
    ctx.fillText('·', 110, y);
    for (const r of rows) {
      ctx.fillText(r, 140, y);
      y += 56;
    }
    y += 20;
  }
  if (x.qr) drawQr(ctx, x.qr.url, W / 2, h - 190 - QR_H, x.qr.caption);
  center('传统说法，只作民俗文化参考', h - 170, `32px ${SANS}`, '#777');
  center(BRAND_URL, h - 110, `36px ${SANS}`, ink);
}

/** 画好后：能分享文件就调系统分享，否则下载 PNG（与选日子的分享图同一个出口，繁体设置下图上的字也转繁体）。 */
export async function shareCard(x: ToolCard) {
  return sharePng((c) => draw(c, x), `问卦黄历-${x.file}.png`);
}

/** 分享文字：系统分享面板；不支持时复制到剪贴板。返回给用户看的提示（空串＝已调起分享或取消）。 */
export async function shareWords(title: string, text: string): Promise<string> {
  const t = follow(text);
  try {
    if (navigator.share) {
      await navigator.share({ title, text: t });
      return '';
    }
    await navigator.clipboard.writeText(t);
    return '已复制，可以粘贴发给家人';
  } catch {
    return '';
  }
}
