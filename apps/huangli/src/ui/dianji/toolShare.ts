/**
 * 推算工具（合婚、解梦、起名）的分享：竖版图片（1080 宽 PNG，高随内容，版式同「把这一天告诉家人」）与复制文字。
 * 第三轮试用 n1 y1 n2：推算结果要能做成图发给家人。只画已算出的结果，不另加判断，不出内部用语。
 */
import { follow } from '../../domain/fanti';
import { BAND, PAD, footH, noWidow, paintFooter, paintLeaf, rule, sharePng } from '../../domain/shareImage';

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
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SANS = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
/** 白事素色：灰墨框、灰墨字，白底（和选日子丧事分享图同一个灰，shareImage.ts SANG）。 */
const SANG = '#4a4a46';
/** 这张图的品牌、边框、网址用什么颜色、什么底色。 */
// 2026-12-17 改版：和今日、选日子的分享图同一个墨色顶条与品牌色（原来是朱红，红在别处只用于「凶」）
export const cardInk = (x: Pick<ToolCard, 'sang'>) => (x.sang ? { ink: SANG, bg: '#fafaf8' } : { ink: '#1d2c28', bg: '#fffcf4' });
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

/** 版式同今日、选日子的分享图：一页黄历，顶条写工具名，正中大字结论，下面几条白话，底部撕页栏（2026-12-17 改版）。 */
function draw(canvas: HTMLCanvasElement, x: ToolCard) {
  canvas.width = W;
  const ctx = canvas.getContext('2d')!;
  const m = (s: string) => ctx.measureText(s).width;
  // 先量好大字、小字、每条白话各几行，图随内容加高，不在半句处截断（第四轮 E-12：合婚、解梦截成「没有…」「可能…」）
  ctx.font = `700 84px ${SERIF}`;
  // 大字折两行时，句中有逗号且两半都放得下就在逗号后断（「梦见一条蛇在水里，」「我坐船过河」）
  const half = /^(.+?[，、；：])(.+)$/.exec(x.big);
  const bigW = W - PAD * 2 - 160;
  const fit = wrapRows(m, x.big, bigW, 2);
  const big = fit.length > 1 && half && m(half[1]) <= bigW && m(half[2]) <= bigW ? [half[1], half[2]] : fit;
  ctx.font = `40px ${SANS}`;
  const sub = x.sub ? wrapRows(m, x.sub, W - PAD * 2 - 160, 3) : [];
  ctx.font = `38px ${SANS}`;
  const items = x.lines.map((line) => noWidow(wrapRows(m, line, W - PAD * 2 - 200, 10)));
  const yBig = PAD + BAND + 150;
  const yRule = yBig + (big.length - 1) * 100 + sub.length * 56 + 70;
  const top = yRule + 84;
  const need = items.reduce((n, rows) => n + rows.length * 56 + 24, 0);
  canvas.height = top + need + footH(!!x.qr) + PAD; // 不设最低高度：内容少就短，不在下面空一大块
  const h = canvas.height;
  const { ink } = cardInk(x);
  paintLeaf(ctx, h, { left: x.tool, sang: x.sang });
  ctx.textBaseline = 'alphabetic';
  const center = (s: string, y: number, font: string, color: string) => {
    ctx.textAlign = 'center';
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, W / 2, y);
  };
  let y = yBig;
  for (const r of big) {
    center(r, y, `700 84px ${SERIF}`, '#1f1c17');
    y += 100;
  }
  y -= 100 - 66;
  for (const r of sub) {
    center(r, y, `40px ${SANS}`, '#4a453c');
    y += 56;
  }
  rule(ctx, yRule);
  ctx.textAlign = 'left';
  ctx.font = `38px ${SANS}`;
  y = top;
  for (const rows of items) {
    ctx.fillStyle = '#7a5a22';
    ctx.save();
    ctx.translate(PAD + 84, y - 13);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
    ctx.fillStyle = '#1f1c17';
    for (const r of rows) {
      ctx.fillText(r, PAD + 120, y);
      y += 56;
    }
    y += 24;
  }
  paintFooter(ctx, h, { qr: x.qr?.url, caption: x.qr?.caption ?? '', note: '传统说法，只作民俗文化参考', accent: ink });
}

/** 画好后：能分享文件就调系统分享，否则下载 PNG（与选日子的分享图同一个出口，繁体设置下图上的字也转繁体）。 */
export async function shareCard(x: ToolCard) {
  return sharePng((c) => draw(c, x), `问卦黄历-${x.file}.png`);
}

/** 用户选择的是复制，失败时保留当前页面和原文。 */
export async function copyWords(text: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(follow(text));
    return '已复制，可以粘贴发给家人';
  } catch {
    return '没能复制，请检查剪贴板权限后重试。';
  }
}
