/**
 * 「把这一天告诉家人」的竖版分享图（1080×1440 PNG）。只用已算出的结果与现有白话，不另加判断，不出内部用语。
 */
import { tierOf, type AlmanacJudgedData } from './almanacShared';
import { isInternal, plainCaution, plainVotes, plainYxj } from './plain';
import { dateLabel } from './share';

export interface ShareImageContent {
  date: string;
  week: string;
  lunar: string;
  event: string;
  tier: string;
  /** 两三条白话理由。 */
  lines: string[];
  url: string;
}

export function shareImageContent(opts: { date: string; eventLabel: string; judged: AlmanacJudgedData; coupleLine?: string; url: string }): ShareImageContent {
  const { date, eventLabel, judged: j, coupleLine, url } = opts;
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(date))!;
  const why = (j.level === '忌' ? j.ji : j.reasons).map(plainYxj);
  const lines = [coupleLine, j.zonghe && plainVotes(j.zonghe), ...why, ...j.cautions.filter((c) => !isInternal(c)).map((c) => `留意：${plainCaution(c)}`)].filter((x): x is string => !!x).slice(0, 3);
  return { date: day, week, lunar: `农历${j.lunarLabel} · ${j.ganzhi}日`, event: eventLabel, tier: tierOf(j), lines, url };
}

const W = 1080;
const H = 1440;
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SANS = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
const RED = '#8a2c22';

/** 逐字折行（中文没有空格可断）；超过 maxRows 行的截断加省略号。 */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxRows: number): string[] {
  const rows: string[] = [];
  let cur = '';
  for (const ch of text) {
    if (ctx.measureText(cur + ch).width > width) {
      rows.push(cur);
      cur = ch;
    } else cur += ch;
  }
  if (cur) rows.push(cur);
  if (rows.length > maxRows) {
    rows.length = maxRows;
    rows[maxRows - 1] = rows[maxRows - 1].slice(0, -1) + '…';
  }
  return rows;
}

export function drawShareImage(canvas: HTMLCanvasElement, x: ShareImageContent) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f7f1e3';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const text = (s: string, y: number, font: string, color = '#1d1d1b') => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, W / 2, y);
  };
  text('问卦•黄历', 160, `600 56px ${SERIF}`, RED);
  ctx.fillStyle = RED;
  ctx.fillRect(W / 2 - 60, 196, 120, 3);
  text(`要办的事：${x.event}`, 300, `500 48px ${SANS}`, '#444');
  text(x.date, 430, `700 92px ${SERIF}`);
  text(`${x.week} · ${x.lunar}`, 510, `44px ${SANS}`, '#444');
  // 等级印章
  ctx.strokeStyle = RED;
  ctx.lineWidth = 8;
  ctx.strokeRect(W / 2 - 170, 580, 340, 180);
  text(x.tier, 712, `700 120px ${SERIF}`, RED);
  // 白话理由
  ctx.textAlign = 'left';
  ctx.font = `38px ${SANS}`;
  ctx.fillStyle = '#2b2b28';
  let y = 860;
  for (const line of x.lines) {
    const rows = wrap(ctx, line, W - 240, 3);
    ctx.fillText('·', 110, y);
    for (const r of rows) {
      ctx.fillText(r, 140, y);
      y += 56;
    }
    y += 20;
    if (y > H - 260) break;
  }
  ctx.textAlign = 'center';
  text('传统择日为民俗文化参考', H - 170, `32px ${SANS}`, '#777');
  text(x.url, H - 110, `36px ${SANS}`, RED);
}

/** 画好后：能分享文件就调系统分享，否则下载 PNG。 */
export async function shareDayImage(x: ShareImageContent): Promise<void> {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  drawShareImage(canvas, x);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
  if (!blob) return;
  const file = new File([blob], `问卦黄历-${x.event}-${x.date}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: '问卦•黄历' });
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
