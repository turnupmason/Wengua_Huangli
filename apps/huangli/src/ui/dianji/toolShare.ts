/**
 * 推算工具（合婚、解梦、起名）的分享：竖版图片（1080×1440 PNG，版式同「把这一天告诉家人」）与复制文字。
 * 第三轮试用 n1 y1 n2：推算结果要能做成图发给家人。只画已算出的结果，不另加判断，不出内部用语。
 */
import { follow } from '../../domain/fanti';
import { BRAND_URL } from '../../domain/share';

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
}

const W = 1080;
const H = 1440;
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SANS = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
const RED = '#8a2c22';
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
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f7f1e3';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.textBaseline = 'alphabetic';
  const center = (s: string, y: number, font: string, color: string) => {
    ctx.textAlign = 'center';
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, W / 2, y);
  };
  center('问卦•黄历', 160, `600 56px ${SERIF}`, RED);
  ctx.fillStyle = RED;
  ctx.fillRect(W / 2 - 60, 196, 120, 3);
  center(x.tool, 290, `500 48px ${SANS}`, '#444');
  ctx.font = `700 84px ${SERIF}`;
  let y = 410;
  for (const r of wrapRows((s) => ctx.measureText(s).width, x.big, W - 200, 2)) {
    center(r, y, `700 84px ${SERIF}`, '#1d1d1b');
    y += 100;
  }
  if (x.sub) {
    ctx.font = `40px ${SANS}`;
    for (const r of wrapRows((s) => ctx.measureText(s).width, x.sub, W - 200, 2)) {
      center(r, y, `40px ${SANS}`, '#444');
      y += 56;
    }
  }
  ctx.fillStyle = '#d9cdb4';
  ctx.fillRect(110, y, W - 220, 2);
  y += 80;
  ctx.textAlign = 'left';
  ctx.font = `38px ${SANS}`;
  for (const line of x.lines) {
    const rows = wrapRows((s) => ctx.measureText(s).width, line, W - 260, 3);
    if (y + (rows.length - 1) * 56 > H - 230) break; // 放不下的整条不画，不压页脚
    ctx.fillStyle = '#2b2b28';
    ctx.fillText('·', 110, y);
    for (const r of rows) {
      ctx.fillText(r, 140, y);
      y += 56;
    }
    y += 20;
  }
  center('传统说法，只作民俗文化参考', H - 170, `32px ${SANS}`, '#777');
  center(BRAND_URL, H - 110, `36px ${SANS}`, RED);
}

/** 画好后：能分享文件就调系统分享，否则下载 PNG。繁体设置下图上的字也转繁体。 */
export async function shareCard(x: ToolCard): Promise<void> {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const fill = ctx.fillText.bind(ctx);
  const measure = ctx.measureText.bind(ctx);
  ctx.fillText = (s, a, b, w) => fill(follow(s), a, b, w);
  ctx.measureText = (s) => measure(follow(s));
  draw(canvas, x);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
  if (!blob) return;
  const file = new File([blob], `问卦黄历-${x.file}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: follow('问卦•黄历') });
    } catch {
      /* 用户取消 */
    }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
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
