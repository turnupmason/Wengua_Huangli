/**
 * 「把这一天告诉家人」的竖版分享图（1080×1440 PNG）。只用已算出的结果与现有白话，不另加判断，不出内部用语。
 */
import { tierOf, type AlmanacJudgedData, type ZiliaoHour } from './almanacShared';
import { follow } from './fanti';
import { BRAND_URL, shareClock, yiBody, dateLabel, dayShareLines, fixedDay, jiBody, noHourSay, todayShare, type DayShareOpts, type TodayShare } from './share';
import { lateHead } from './rank';
import qrcode from 'qrcode-generator';

// 链接里有中文（等级、时辰）时按 UTF-8 编进二维码
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
/** 二维码边长（像素）与下面一行字占的高度（D-0022 第 34 点，E-10：扫了打开分享的那一天）。 */
// 第六轮 E-05、E-17：二维码放大一些，微信压缩（缩到一半宽、JPEG）后也扫得出
const QR = 340;
export const QR_H = QR + 80;
// 时区随日期一起读，避免手机预览时漏看二维码下的小字。
function drawClock(ctx: CanvasRenderingContext2D, clock: string, y: number) {
  if (!clock) return;
  ctx.fillStyle = INK;
  ctx.font = `600 42px ${SANS}`;
  ctx.fillText(clock, W / 2, y, W - 180);
}
/** 在 (cx 居中, y 顶) 画二维码，下面写一行「扫码看这一天」。 */
export function drawQr(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, caption = '扫码打开这一天') {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  const cell = Math.floor(QR / (n + 8));
  const size = cell * (n + 8);
  const x0 = Math.round(cx - size / 2);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x0, y, size, size);
  ctx.fillStyle = INK;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(x0 + (c + 4) * cell, y + (r + 4) * cell, cell, cell);
  ctx.save();
  ctx.font = `30px ${SANS}`;
  ctx.fillStyle = INK2;
  ctx.textAlign = 'center';
  ctx.fillText(caption, cx, y + size + 46);
  ctx.restore();
}

export interface ShareImageContent {
  /** 用所选日的时差，避免夏令时跨季时图和文字不一致。 */
  clock: string;
  date: string;
  week: string;
  lunar: string;
  event: string;
  tier: string;
  /** 几条白话：按谁算、理由、要留意、冲煞、好时辰。 */
  lines: string[];
  url: string;
  /** 分享人自己加的一行（店名、队名电话，第四轮 E-07）。 */
  note?: string;
  /** 「平」是古书都说可以、因别的不利降下来的（第四轮 E-02：印章下写「古书说法不一」不对）。 */
  flatDown?: boolean;
  /** 交节当天只有交节以后能用、或没有能用的时辰（第五轮 F-01）：不盖「好日子」章。 */
  late?: string;
  /** 二维码里的链接（这一天的分享链接，D-0022 第 34 点）。 */
  qr?: string;
  /** 交节当天前后都没有能用的时辰（第六轮 E-30）。 */
  noHour?: string;
  /** 丧事（第六轮 E-25）：素色，不盖红章「好日子」。 */
  sang?: boolean;
  /** 日子定了的（冬至、清明、头七……，fix14 K12）：「这天是头七」，印章写「照常办」。 */
  fixed?: string;
}
/** 图上加一行字最多几个字（超出的说一声，不悄悄截，第六轮 E-34）。 */
export const NOTE_MAX = 24;

export function shareImageContent(opts: DayShareOpts & { eventLabel: string; judged: AlmanacJudgedData; hours?: ZiliaoHour[] }): ShareImageContent {
  const { date, eventLabel, judged: j, coupleLine } = opts;
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(date))!;
  // 和复制文字同一套几行（第五轮 E-31：两边说法不一）
  const s = dayShareLines(opts);
  // 第四轮 E-02、E-04、E-10、E-14：按谁算、升降等原因、要留意、冲煞都进图；图随内容加高，不截断（E-11、E-12）；第五轮 E-38：出行等带方位
  // 第六轮根因④：和复制文字同一套几行、同一顺序（胎神也在）
  const lines = [coupleLine, opts.placeLine, ...s.why, s.heed && `要留意：${s.heed}`, s.chong, s.hours, s.fang, s.taishen].filter((x): x is string => !!x);
  // 第六轮 E-30：交节当天前后都没有能用的时辰而只到「平」的，印章下直说，不写「古书都说可以」
  const noHour = noHourSay(j); // 第六轮回归新发现 6：和升降一句、「要留意」同一句
  return { clock: shareClock(date, s.hours), date: day, week, lunar: `农历${j.lunarLabel} · ${j.ganzhi}日`, event: eventLabel, tier: tierOf(j), lines, url: BRAND_URL, note: opts.note?.slice(0, NOTE_MAX), flatDown: tierOf(j) === '平' && !!j.zonghe && !j.zonghe.no.length, ...(noHour ? { noHour } : {}), ...(opts.grave ? { sang: true } : {}), ...(fixedDay(j.cautions) ? { fixed: fixedDay(j.cautions) } : {}), ...(lateHead(j.cautions) ? { late: lateHead(j.cautions) } : {}) };
}

/** 印章（第三轮 E-04）：好日子写「好日子」（「次吉」不喜庆），等级小字写在章下；「平」不用红章；凶日写「不宜」。 */
export function sealOf(tier: string, flatDown = false, _late = '', o: { noHour?: string; sang?: boolean; fixed?: string } = {}): { text: string; color: string; sub: string } {
  // fix14 K12（x9）：头七、冬至这类日子定了的，不盖「不宜」，写「照常办」，等级写明是给另外择日的
  if (o.fixed) return { text: '照常办', color: INK2, sub: `${o.fixed}；另外择日办的：${tier}` };
  // fix14 K23（k13）：印章只按等级盖（本月最好的一天印「留意」客户当成警告）；交节以后才能用这类提醒照旧在正文「要留意」里（第五轮 F-01 不丢，只说一次）
  // 第六轮 E-25：丧事发到家族群里不用「好日子」章，素色写「可以办」
  if (o.sang && (tier === '上吉' || tier === '次吉')) return { text: '可以办', color: SANG, sub: `等级：${tier}` };
  if (tier === '上吉' || tier === '次吉') return { text: '好日子', color: GREEN, sub: `等级：${tier}` };
  if (tier === '平') return { text: '可考虑', color: o.sang ? SANG : INK2, sub: o.noHour ? `等级：平（古书说可以，但${o.noHour}）` : flatDown ? '等级：平（古书都说可以，因另有不利降等）' : '等级：平（古书说法不一）' };
  return { text: '不宜', color: INK3, sub: `等级：${tier}` };
}

const W = 1080;

const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SANS = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
// 改版配色：墨黑做品牌与边框，绿只给吉、红只给凶（和页面一致）
const RED = '#b8261a';
const GREEN = '#276a3f';
const INK = '#1f1c17';
// 页面同一套：墨二、墨三（灰）、赭（提醒）
const INK2 = '#4a453c';
const INK3 = '#6e675b';
const JIN = '#7a5a22';
// 第六轮 E-25：丧事整张图素色（不暖不红）
const SANG = '#4a4a46';

/** 不能放在行首的标点、不能留在行尾的开引号（第三轮 E-02：「」」「》」甩到行首）。 */
const NO_HEAD = '，。、；：？！）」』》〉…·';
const NO_TAIL = '（「『《〈';
/** 逐字折行（中文没有空格可断），守行首行尾的禁则：行首标点挤回上一行，行尾开引号挪到下一行。 */
export function wrapRows(measure: (s: string) => number, text: string, width: number): string[] {
  const rows: string[] = [];
  let cur = '';
  for (const ch of text) {
    if (cur && measure(cur + ch) > width && !NO_HEAD.includes(ch)) {
      // 行尾是开引号、书名号：带着它换行
      let carry = '';
      while (cur.length > 1 && NO_TAIL.includes(cur[cur.length - 1])) (carry = cur[cur.length - 1] + carry), (cur = cur.slice(0, -1));
      rows.push(cur);
      cur = carry + ch;
    } else cur += ch;
  }
  if (cur) rows.push(cur);
  return rows;
}
/**
 * 品牌名「问卦•黄历」：中间的点单独画成小圆点、两边不留空（第四轮 E-05：衬线字体里 U+2022 两边留白，看着像「问卦 · 黄历」）。
 */
export function drawBrand(ctx: CanvasRenderingContext2D, cx: number, y: number, font: string, color: string) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const a = ctx.measureText('问卦').width;
  const b = ctx.measureText('黄历').width;
  const size = Number(/(\d+)px/.exec(font)?.[1] ?? 48);
  const gap = size * 0.36;
  const x0 = cx - (a + gap + b) / 2;
  ctx.fillText('问卦', x0, y);
  ctx.fillText('黄历', x0 + a + gap, y);
  ctx.beginPath();
  // 第五轮 E-06：点画大一些，免得看成细的「·」
  ctx.arc(x0 + a + gap / 2, y - size * 0.36, size * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 折行；超过 maxRows 行的截断加省略号。 */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxRows: number): string[] {
  const rows = wrapRows((x) => ctx.measureText(x).width, text, width);
  if (rows.length > maxRows) {
    rows.length = maxRows;
    rows[maxRows - 1] = rows[maxRows - 1].slice(0, -1) + '…';
  }
  return rows;
}

export function drawShareImage(canvas: HTMLCanvasElement, x: ShareImageContent) {
  canvas.width = W;
  const red = x.sang ? SANG : INK; // 品牌与边框墨色（改版）；第六轮 E-25：丧事整张图素色
  const ctx = canvas.getContext('2d')!;
  // 先量好每条折几行，图的高度随内容定：内容少不留大片空白，内容多不截断、不压页脚（第四轮 E-11、E-12）
  ctx.font = `38px ${SANS}`;
  const items = x.lines.map((line) => wrap(ctx, line, W - 240, 8));
  const offset = x.note ? 60 : 0;
  const dy = offset + (x.clock ? 64 : 0);
  const top = 880 + dy;
  const need = items.reduce((n, rows) => n + rows.length * 56 + 20, 0);
  canvas.height = Math.max(1180, top + need + 190) + (x.qr ? QR_H : 0);
  const h = canvas.height;
  ctx.fillStyle = '#f4ecd6';
  ctx.fillRect(0, 0, W, h);
  ctx.strokeStyle = red;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, h - 80);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const text = (s: string, y: number, font: string, color = INK) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, W / 2, y);
  };
  drawBrand(ctx, W / 2, 160, `600 56px ${SERIF}`, red);
  ctx.fillStyle = red;
  ctx.fillRect(W / 2 - 60, 196, 120, 3);
  text(`要办的事：${x.event}`, 300, `500 48px ${SANS}`, INK2);
  if (x.note) text(x.note, 360, `600 44px ${SANS}`, red);
  text(x.date, 430 + offset, `700 92px ${SERIF}`);
  text(`${x.week} · ${x.lunar}`, 510 + offset, `44px ${SANS}`, INK2);
  drawClock(ctx, x.clock, 574 + offset);
  // 等级印章
  const seal = sealOf(x.tier, x.flatDown, x.late, x);
  ctx.strokeStyle = seal.color;
  ctx.lineWidth = 8;
  ctx.strokeRect(W / 2 - 190, 570 + dy, 380, 170);
  text(seal.text, 695 + dy, `700 110px ${SERIF}`, seal.color);
  // fix16 F-23：等级小字长（「等级：平（古书说可以，但这天交节，前后都没有能用的时辰）」）时字号收小，不顶到边框
  ctx.font = `36px ${SANS}`;
  text(seal.sub, 790 + dy, `${Math.min(36, Math.floor((36 * (W - 240)) / ctx.measureText(seal.sub).width))}px ${SANS}`, INK2);
  ctx.textAlign = 'left';
  ctx.font = `38px ${SANS}`;
  ctx.fillStyle = INK;
  let y = top;
  for (const rows of items) {
    ctx.fillText('·', 110, y);
    for (const r of rows) {
      ctx.fillText(r, 140, y);
      y += 56;
    }
    y += 20;
  }
  ctx.textAlign = 'center';
  if (x.qr) drawQr(ctx, x.qr, W / 2, h - 190 - QR_H);
  text('传统择日为民俗文化参考', h - 170, `32px ${SANS}`, INK3); // 第四轮 O-10
  text(x.url, h - 110, `36px ${SANS}`, red);
}

// ---------------------------------------------------------------- 今日页「分享这一天」（第二轮试用 n1、n2）

export type TodayImageContent = TodayShare & { clock: string; url: string; qr?: string };
// 图上印品牌网址 wengualabs.com/huangli（D-0022 第 34 点，E-22）；二维码是这一天的链接（E-10）
export const todayImageContent = (...a: Parameters<typeof todayShare>): TodayImageContent => {
  const data = todayShare(...a);
  return { ...data, clock: shareClock(a[0].date, data.hours), url: BRAND_URL, ...(a[5]?.url ? { qr: a[5].url } : {}) };
};

/**
 * 今日卡竖图：日期、农历、总评、宜、忌、好时辰，底下印品牌网址。版式与「把这一天告诉家人」一致。
 * 内容紧跟日期往下排，图的高度随内容收（第三轮 E-03：日期和总评之间空一大块）。「时辰」用绿字（E-04：好时辰不用凶色）。
 */
export function drawTodayImage(canvas: HTMLCanvasElement, x: TodayImageContent) {
  canvas.width = W;
  const ctx = canvas.getContext('2d')!;
  ctx.font = `600 46px ${SANS}`;
  const sum = wrap(ctx, x.summary, W - 220, 6);
  ctx.font = `40px ${SANS}`;
  const rows = [
    ['宜', yiBody(x), GREEN] as const, // 第四轮 E-15：宜栏空也写一句；fix16 A15：和分享文字同一句
    jiBody(x) ? (['忌', jiBody(x), RED] as const) : null, // 第五轮 E-15：神煞名另说
    x.mine ? (['注', x.mine, JIN] as const) : null,
    x.hours ? (['时辰', x.hours.replace(/^好时辰：/, ''), GREEN] as const) : null,
    x.chongsha ? (['冲煞', x.chongsha, JIN] as const) : null,
    x.fang ? (['方位', x.fang, JIN] as const) : null, // 第四轮 E-33
    x.taishen ? (['胎神', x.taishen, JIN] as const) : null,
    x.jieTime ? (['节气', x.jieTime, JIN] as const) : null, // 第五轮 E-39
    x.jiesu ? (['节俗', x.jiesu, JIN] as const) : null,
  ]
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map(([label, body, color]) => ({ label, color, lines: wrap(ctx, body, W - 330, 8) }));
  const top = x.clock ? 584 : 520;
  const height = sum.length * 66 + 60 + rows.reduce((n, r) => n + r.lines.length * 58 + 30, 0);
  // 页脚两行约占 200px；内容多就加高，不压页脚、不截断；内容少时底下不留一大块空（第四轮 E-11：下部留白约 12%）
  canvas.height = Math.max(960, top + height + 210) + (x.qr ? QR_H : 0);
  const h = canvas.height;
  ctx.fillStyle = '#f4ecd6';
  ctx.fillRect(0, 0, W, h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, h - 80);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const text = (s: string, y: number, font: string, color = INK) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, W / 2, y);
  };
  drawBrand(ctx, W / 2, 160, `600 56px ${SERIF}`, INK);
  ctx.fillStyle = INK;
  ctx.fillRect(W / 2 - 60, 196, 120, 3);
  text(x.date, 340, `700 92px ${SERIF}`);
  text(`${x.week} · ${x.lunar}`, 420, `44px ${SANS}`, INK2);
  drawClock(ctx, x.clock, 484);
  let y = top;
  for (const r of sum) {
    text(r, y, `600 46px ${SANS}`, x.summary.startsWith('不算吉日') || (!x.good && /^(今天|这天)宜/.test(x.summary)) ? INK : x.good ? GREEN : RED);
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
    ctx.fillStyle = INK;
    for (const line of r.lines) {
      ctx.fillText(line, 220, y);
      y += 58;
    }
    y += 30;
  }
  ctx.textAlign = 'center';
  if (x.qr) drawQr(ctx, x.qr, W / 2, h - 190 - QR_H);
  text('传统择日为民俗文化参考', h - 170, `32px ${SANS}`, INK3); // 第四轮 O-10
  text(x.url, h - 110, `36px ${SANS}`, INK);
}

/**
 * 画成 PNG 文件（等字体、编码都在这里，可以慢）；没画成给 null。
 * 改版：iPhone Safari 的系统分享必须在点按当下调用，中间等了字体、编码、签链接就静默失败；
 * 所以先画好交给预览层，预览里「分享」那一下再调 deliverPng（ShareButtons SharePreview）。
 */
export async function renderPng(draw: (c: HTMLCanvasElement) => void, name: string): Promise<File | null> {
  const paint = (canvas: HTMLCanvasElement, seen?: Map<string, string>) => {
    // 繁体设置下图上的字也转繁体（量字宽同样按转后的字）
    const ctx = canvas.getContext('2d')!;
    const fill = ctx.fillText.bind(ctx);
    const measure = ctx.measureText.bind(ctx);
    ctx.fillText = (s, x, y, w) => {
      seen?.set(ctx.font, (seen.get(ctx.font) ?? '') + follow(s));
      fill(follow(s), x, y, w);
    };
    ctx.measureText = (s) => measure(follow(s));
    draw(canvas);
  };
  // 宋体按字分片下载：先空画一遍记下用到的字，把这些字的字形取来再真画（不然图上的字退成别的字体）
  const seen = new Map<string, string>();
  paint(document.createElement('canvas'), seen);
  await Promise.all([...seen].map(([font, text]) => document.fonts?.load(font, text).catch(() => [])));
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  paint(canvas);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
  return blob ? new File([blob], name, { type: 'image/png' }) : null;
}
/** 能分享文件就调系统分享（shared；取消给空），否则下载 PNG（saved，要提示一声，第四轮 E-25）。 */
export async function deliverPng(file: File): Promise<'shared' | 'saved' | 'fail' | ''> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: follow('问卦•黄历') });
      return 'shared';
    } catch (e) {
      return (e as Error)?.name === 'AbortError' ? '' : 'fail'; // 取消不算失败
    }
  }
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    return 'saved';
  } catch {
    return 'fail';
  }
}
/**
 * 全站的分享图都先出预览（第六轮回归 E-11：合婚、解梦、起名、日课单图点了直接下载）：画好后交给页面上的预览层（ShareButtons.tsx SharePreview），
 * 在预览里再点「分享」或「保存图片」。页面上没有预览层时（单测）照旧直接分享或下载。
 */
export const PREVIEW_EVENT = 'huangli:share-image';
let previewReady = false;
export const setPreviewReady = (on: boolean) => { previewReady = on; };
export async function sharePng(draw: (c: HTMLCanvasElement) => void, name: string): Promise<'shown' | 'shared' | 'saved' | 'fail' | ''> {
  const file = await renderPng(draw, name);
  if (!file) return '';
  if (previewReady) return window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: file })), 'shown';
  return deliverPng(file);
}
/** 预览：把画好的图交给预览层。 */
export const showPreview = (file: File) => (previewReady ? (window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: file })), 'shown' as const) : deliverPng(file));
/** 第六轮 E-11：选日子、今日的分享图先出预览，再选分享或保存（电脑上点了直接下载、看不到图）。 */
export const dayImageFile = (x: ShareImageContent) => renderPng((c) => drawShareImage(c, x), follow(`问卦黄历-${x.event}-${x.date}.png`));
export const todayImageFile = (x: TodayImageContent) => renderPng((c) => drawTodayImage(c, x), follow(`问卦黄历-${x.date}.png`));

// ---------------------------------------------------------------- 出日课客户单存成图片（第四轮 G-30：发微信）

export interface SheetRow { text: string; kind: 'title' | 'head' | 'body' | 'small' }
/** 客户日课表的长图：一行一段，自动折行，高度随内容。白底黑字；标题红字（plain 为造葬：不用红，第四轮 G-31）。 */
export function drawSheetImage(canvas: HTMLCanvasElement, rows: SheetRow[], plain = false) {
  const FONT: Record<SheetRow['kind'], [string, number, string]> = {
    title: [`600 60px ${SERIF}`, 100, plain ? '#222' : RED],
    head: [`600 40px ${SERIF}`, 66, '#111'],
    body: [`34px ${SERIF}`, 52, '#222'],
    small: [`26px ${SANS}`, 40, '#666'],
  };
  const ctx = canvas.getContext('2d')!;
  canvas.width = W;
  // 先量出总高度再定画布高（改画布尺寸会清掉字体等设置，量完再画）
  const lay = rows.flatMap((r) => {
    const [font, lh, color] = FONT[r.kind];
    ctx.font = font;
    return wrapRows((x) => ctx.measureText(x).width, r.text, W - 160).map((t) => ({ t, font, lh, color, center: r.kind === 'title' }));
  });
  canvas.height = 140 + lay.reduce((n, l) => n + l.lh, 0);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, canvas.height);
  ctx.textBaseline = 'top';
  let y = 80;
  for (const l of lay) {
    ctx.font = l.font;
    ctx.fillStyle = l.color;
    ctx.textAlign = l.center ? 'center' : 'left';
    ctx.fillText(l.t, l.center ? W / 2 : 80, y);
    y += l.lh;
  }
}
export async function shareSheetImage(rows: SheetRow[], name: string, plain = false): Promise<void> {
  await sharePng((c) => drawSheetImage(c, rows, plain), follow(name)); // 第五轮 E-42：繁体下档名也繁体
}
