/**
 * 「把这一天告诉家人」的竖版分享图（1080×1440 PNG）。只用已算出的结果与现有白话，不另加判断，不出内部用语。
 */
import { isGood, tierOf, type AlmanacJudgedData, type ZiliaoHour } from './almanacShared';
import { follow } from './fanti';
import { BRAND_URL, dateLabel, hoursLine, shareReasons, todayShare, type TodayShare } from './share';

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

export function shareImageContent(opts: { date: string; eventLabel: string; judged: AlmanacJudgedData; coupleLine?: string; hours?: ZiliaoHour[] }): ShareImageContent {
  const { date, eventLabel, judged: j, coupleLine } = opts;
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(date))!;
  const why = shareReasons(j);
  const lines = [coupleLine, why[0], isGood(j) ? hoursLine(opts.hours) : undefined, ...why.slice(1)].filter((x): x is string => !!x).slice(0, 4);
  return { date: day, week, lunar: `农历${j.lunarLabel} · ${j.ganzhi}日`, event: eventLabel, tier: tierOf(j), lines, url: BRAND_URL };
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
  await sharePng((c) => drawShareImage(c, x), `问卦黄历-${x.event}-${x.date}.png`);
}

// ---------------------------------------------------------------- 今日页「分享这一天」（第二轮试用 n1、n2）

export type TodayImageContent = TodayShare & { url: string };
export const todayImageContent = (...a: Parameters<typeof todayShare>): TodayImageContent => ({ ...todayShare(...a), url: BRAND_URL });

/**
 * 今日卡竖图：日期、农历、总评、宜、忌、好时辰，底下印品牌网址。版式与「把这一天告诉家人」一致。
 * 内容紧跟日期往下排，图的高度随内容收（第三轮 E-03：日期和总评之间空一大块）。「时辰」用绿字（E-04：好时辰不用凶色）。
 */
export function drawTodayImage(canvas: HTMLCanvasElement, x: TodayImageContent) {
  canvas.width = W;
  const ctx = canvas.getContext('2d')!;
  ctx.font = `600 46px ${SANS}`;
  const sum = wrap(ctx, x.summary, W - 220, 3);
  ctx.font = `40px ${SANS}`;
  const rows = [
    x.yi.length ? (['宜', `${x.yi.join('、')}${x.more ? '等' : ''}`, '#276a3f'] as const) : null,
    x.ji.length ? (['忌', x.ji.join('、'), RED] as const) : null,
    x.hours ? (['时辰', x.hours.replace(/^好时辰：/, ''), '#276a3f'] as const) : null,
  ]
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map(([label, body, color]) => ({ label, color, lines: wrap(ctx, body, W - 330, 3) }));
  const top = 520;
  const height = sum.length * 66 + 60 + rows.reduce((n, r) => n + r.lines.length * 58 + 30, 0);
  // 页脚两行约占 200px；最矮按 3:4 的一半多一点，免得只有一两行时太扁
  canvas.height = Math.min(H, Math.max(1100, top + height + 230));
  const h = canvas.height;
  ctx.fillStyle = '#f7f1e3';
  ctx.fillRect(0, 0, W, h);
  ctx.strokeStyle = RED;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, h - 80);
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
  text(x.date, 340, `700 92px ${SERIF}`);
  text(`${x.week} · ${x.lunar}`, 420, `44px ${SANS}`, '#444');
  let y = top;
  for (const r of sum) {
    text(r, y, `600 46px ${SANS}`, x.good ? '#276a3f' : RED);
    y += 66;
  }
  ctx.fillStyle = '#d9cdb4';
  ctx.fillRect(110, y - 30, W - 220, 2);
  y += 40;
  ctx.textAlign = 'left';
  for (const r of rows) {
    ctx.font = `700 44px ${SERIF}`;
    ctx.fillStyle = r.color;
    ctx.fillText(r.label, 110, y);
    ctx.font = `40px ${SANS}`;
    ctx.fillStyle = '#2b2b28';
    for (const line of r.lines) {
      ctx.fillText(line, 220, y);
      y += 58;
    }
    y += 30;
  }
  ctx.textAlign = 'center';
  text('传统择日为民俗文化参考', h - 170, `32px ${SANS}`, '#777');
  text(x.url, h - 110, `36px ${SANS}`, RED);
}

export async function shareTodayImage(x: TodayImageContent): Promise<void> {
  await sharePng((c) => drawTodayImage(c, x), `问卦黄历-${x.date}.png`);
}

async function sharePng(draw: (c: HTMLCanvasElement) => void, name: string): Promise<void> {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  // 繁体设置下图上的字也转繁体（量字宽同样按转后的字）
  const ctx = canvas.getContext('2d')!;
  const fill = ctx.fillText.bind(ctx);
  const measure = ctx.measureText.bind(ctx);
  ctx.fillText = (s, x, y, w) => fill(follow(s), x, y, w);
  ctx.measureText = (s) => measure(follow(s));
  draw(canvas);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
  if (!blob) return;
  const file = new File([blob], name, { type: 'image/png' });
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
