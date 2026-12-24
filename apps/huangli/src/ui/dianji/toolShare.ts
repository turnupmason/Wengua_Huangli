/**
 * 推算工具（合婚、解梦、起名）的分享：竖版图片（1080 宽 PNG，高随内容，版式同「把这一天告诉家人」）与复制文字。
 * 第三轮试用 n1 y1 n2：推算结果要能做成图发给家人。只画已算出的结果，不另加判断，不出内部用语。
 */
import { follow } from '../../domain/fanti';
import { haptic } from '../../services/haptic';
import { dateLabel, shareBase } from '../../domain/calendarShare';
import { BAND, PAD, footH, inNight, isNight, noWidow, paintFooter, paintLeaf, qrOf, renderPng, rule, sharePng, wrapRows as wrapLine } from '../../domain/shareImage';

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
  /** 图底那句；不给就是 CARD_NOTE（f30-1：小儿关煞写「旧时民俗，和孩子的健康无关」）。 */
  note?: string;
}

const W = 1080;
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SANS = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
/** 白事素色：灰墨框、灰墨字，白底（和选日子丧事分享图同一个灰，shareImage.ts SANG）。 */
const SANG = '#4a4a46';
/** 这张图的品牌、边框、网址用什么颜色、什么底色。 */
// 2026-12-17 改版：和今日、选日子的分享图同一个墨色顶条与品牌色（原来是朱红，红在别处只用于「凶」）
export const cardInk = (x: Pick<ToolCard, 'sang'>) => (x.sang ? { ink: SANG, bg: '#fafaf8' } : { ink: '#1d2c28', bg: '#fffcf4' });
/** 折行，超过 maxRows 行截断加省略号（第八轮 U3：和今日、选日子的分享图同一个折行，数字、时辰、年份、括号短注不拆；末行不留孤字）。 */
export function wrapRows(measure: (s: string) => number, text: string, width: number, maxRows: number): string[] {
  const rows = noWidow(wrapLine(measure, text, width), text);
  // f30-5：倒数第二行逗号后只剩一两个字（「…（三月十三），按农｜历过世那天算」）：挪到末行，从逗号后断
  const n = rows.length, a = rows[n - 2] ?? '', k = Math.max(a.lastIndexOf('，'), a.lastIndexOf('；')), tail = a.slice(k + 1);
  if (k > 0 && tail && tail.length <= 2) {
    const b = [tail + rows[n - 1], `${tail} ${rows[n - 1]}`].find((x) => text.includes(x) && measure(x) <= width); // 断在空格上的把空格补回来
    if (b) rows.splice(n - 2, 2, a.slice(0, k + 1), b);
  }
  if (rows.length > maxRows) {
    rows.length = maxRows;
    // 第九轮 T7（z13-A11）：截断不落在英文单词、数字中间（「打c…」）
    rows[maxRows - 1] = `${rows[maxRows - 1].slice(0, -1).replace(/([^A-Za-z0-9])[A-Za-z0-9]+$/, '$1')}…`;
  }
  return rows;
}

/** 图底和复制文字末尾的那句，各处同一句（f30-5：原来图上「只作民俗文化参考」、文字「仅作参考」）。 */
export const CARD_NOTE = '传统说法，只作民俗文化参考';
/** 一条白话收尾：只有一句的不带句号，几句的末尾补上句号——图上、复制的文字里每条一个样（f30-5）。 */
export const cardLine = (s: string) => (/[。！？]/.test(s.slice(0, -1)) ? s.replace(/([^。！？…」』）》])$/, '$1。') : s.replace(/。$/, ''));
/** 连着的两个标点挤掉半个字的空（「怕。「水」」「」，」），和页面上一样；切成几段，每段前收回半个字。 */
export const squeezed = (s: string) => s.replace(/([，。、；：」』）》](?=[，。、；：！？「『（《」』）》])|[「『（《](?=[「『（《]))/g, '$1\u0000').split('\u0000');
/** 大字两行从哪个字起换行：「左耳鸣：……；右耳鸣：……」两边各带冒号的在分号后（f30-5：原来在头一个冒号后断成「左耳鸣：｜留心不顺的事；右耳鸣：大吉」）；其余在冒号后。没有返回 0。 */
export const bigCut = (big: string) => { const semi = big.indexOf('；') + 1; return semi && big.slice(0, semi).includes('：') && big.slice(semi).includes('：') ? semi : big.indexOf('：') + 1; };
/** 冒号（或上面说的分号）前后各占一行时大字用多大：84 放不下就小一号，最小 64；再放不下返回 0，照老办法（结论两行、前半截放小字）。 */
export function bigSize(measure: (s: string, size: number) => number, big: string, width: number): number {
  const i = bigCut(big);
  if (!i || i >= big.length) return 0;
  return [84, 76, 68, 64].find((s) => measure(big.slice(0, i - 1), s) <= width && measure(big.slice(i), s) <= width) ?? 0;
}

/** 版式同今日、选日子的分享图：一页黄历，顶条写工具名，正中大字结论，下面几条白话，底部撕页栏（2026-12-17 改版）。 */
function draw(canvas: HTMLCanvasElement, x: ToolCard) {
  canvas.width = W;
  const ctx = canvas.getContext('2d')!;
  const m = (s: string) => ctx.measureText(s).width;
  // 先量好大字、小字、每条白话各几行，图随内容加高，不在半句处截断（第四轮 E-12：合婚、解梦截成「没有…」「可能…」）
  const bigW = W - PAD * 2 - 160;
  // f30-5：冒号后的结论一行放不下时，字小一号，不在「多半是有／事让你…」的半句处断
  const size = bigSize((s, n) => { ctx.font = `700 ${n}px ${SERIF}`; return m(s); }, x.big, bigW) || 84, step = Math.round(size * 100 / 84);
  ctx.font = `700 ${size}px ${SERIF}`;
  // 大字折两行时，句中有逗号且两半都放得下就在逗号后断（「梦见一条蛇在水里，」「我坐船过河」）
  const fit = wrapRows(m, x.big, bigW, 2);
  // 冒号后先断（「梦见被蛇追着咬：」「多半是有件事想躲」），再看逗号、顿号
  const cuts = [...x.big.matchAll(/[：，、；]/g)].map((c) => c.index! + 1).filter((i) => m(x.big.slice(0, i - 1)) <= bigW /* 行尾的标点悬在外面 */ && m(x.big.slice(i)) <= bigW && i < x.big.length);
  const cut = cuts.find((i) => i === bigCut(x.big)) ?? cuts.find((i) => x.big[i - 1] === '：') ?? cuts.find((i) => x.big[i - 1] !== '、') /* 顿号后面不断，实在没有别的才断，断在最中间，不剩两个字单独一行（N11-新2） */ ?? cuts.sort((a, b) => Math.abs(2 * a - x.big.length) - Math.abs(2 * b - x.big.length))[0];
  // 第十一轮 p21-N7：两行还放不下的，结论（冒号后）留作大字，前半截放小字，不截成「多半是…」
  const colon = !cut && fit.at(-1)?.endsWith('…') && !x.big.endsWith('…') ? x.big.indexOf('：') : -1;
  const big = colon > 0 ? wrapRows(m, x.big.slice(colon + 1), bigW, 2) : fit.length > 1 && cut ? [x.big.slice(0, cut), x.big.slice(cut)] : fit;
  ctx.font = `40px ${SANS}`;
  const sub = [colon > 0 ? x.big.slice(0, colon) : '', x.sub ?? ''].filter(Boolean).flatMap((s) => wrapRows(m, s, W - PAD * 2 - 160, 3));
  ctx.font = `38px ${SANS}`;
  const items = x.lines.map((line) => wrapRows(m, cardLine(line), W - PAD * 2 - 200, 10)); // 末行孤字 wrapRows 里已管
  const yBig = PAD + BAND + 150;
  // 没有大字也没有小字的（f30-5：原来没大字时整张图画不出来）：不画那道虚线，几条话直接从顶条下面起
  const bare = !big.length && !sub.length;
  const yRule = bare ? PAD + BAND + 26 : yBig + (big.length - 1) * step + sub.length * 56 + 70 + (sub.length ? 12 : 0); // 小字离大字远一点（f30-5：原来贴着）
  const top = yRule + 84;
  const need = items.reduce((n, rows) => n + rows.length * 56 + 24, 0);
  canvas.height = top + need + footH(!!qrOf(x.qr?.url)) + PAD; // 不设最低高度：内容少就短，不在下面空一大块
  const h = canvas.height;
  const night = !x.sang && isNight(); // 手机用深色的，这张也出深色（r35-F）；丧事照旧素色
  const [ink, main, sub2, dot] = night ? ['#f4ecd6', '#f1eadb', '#d3cbb9', '#e0bd7a'] : [cardInk(x).ink, '#1f1c17', '#4a453c', '#7a5a22'];
  paintLeaf(ctx, h, { left: x.tool, sang: x.sang });
  ctx.textBaseline = 'alphabetic';
  const center = (s: string, y: number, font: string, color: string) => {
    ctx.textAlign = 'center';
    ctx.font = font;
    ctx.fillStyle = color;
    // 连着的标点挤紧后再居中
    const segs = squeezed(s), half = parseInt(/(\d+)px/.exec(font)![1], 10) / 2;
    let at = W / 2 - (segs.reduce((n, t) => n + m(t), 0) - half * (segs.length - 1)) / 2;
    ctx.textAlign = 'left';
    for (const t of segs) { ctx.fillText(t, at, y); at += m(t) - half; }
  };
  let y = yBig;
  for (const r of big) {
    center(r, y, `700 ${size}px ${SERIF}`, main);
    y += step;
  }
  y -= step - 78;
  for (const r of sub) {
    center(r, y, `40px ${SANS}`, sub2);
    y += 56;
  }
  if (!bare) rule(ctx, yRule);
  ctx.textAlign = 'left';
  ctx.font = `38px ${SANS}`;
  y = top;
  for (const rows of items) {
    ctx.fillStyle = dot;
    ctx.save();
    ctx.translate(PAD + 84, y - 13);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
    ctx.fillStyle = main;
    for (const r of rows) {
      // 上吉、次吉用绿字，一眼挑得出（r33e-6）
      let at = PAD + 120 - (/^[「『（《]/.test(r) ? 19 : 0); // 行首的开括号顶到左边线，和页面上一样（f30-1：合婚图上「（次吉）」折到行首缩进半个字）
      for (const seg of squeezed(r)) { for (const s of seg.split(/(上吉|次吉)/)) { ctx.fillStyle = /^[上次]吉$/.test(s) && !x.sang ? (night ? '#9cc9a5' : '#2f6b4a') : main; ctx.fillText(s, at, y); at += m(s); } at -= 19; /* 半个字（38px） */ }
      y += 56;
    }
    y += 24;
  }
  paintFooter(ctx, h, { qr: qrOf(x.qr?.url), caption: x.qr?.caption ?? '', note: x.note ?? CARD_NOTE, accent: ink });
}

/** 给测试用：直接往一张画布上画。 */
export { draw as drawToolCard };
const paint = (x: ToolCard) => (x.sang ? (c: HTMLCanvasElement) => draw(c, x) : inNight((c) => draw(c, x)));

/** 画好后：能分享文件就调系统分享，否则下载 PNG（与选日子的分享图同一个出口，繁体设置下图上的字也转繁体）。 */
export async function shareCard(x: ToolCard) {
  // 第十轮 p38-N3：没给二维码的（小六壬、眼跳、宿曜、起名、做七……）补上当前这个工具的，只带工具名，不带地址里的资料；p38-N4：说「今天」的印上是哪天
  const id = /^#\/tuisuan\/([a-z]+)/.exec(location.hash)?.[1];
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  x = { ...x, qr: x.qr ?? (id ? { url: `${shareBase()}#/tuisuan/${id}`, caption: x.sang ? '扫码打开这一页' : '扫码自己算一算' } : undefined), sub: x.sub ?? (/今天|今日/.test(`${x.big}${x.lines.join('')}`) ? dateLabel(today) : undefined) };
  return sharePng(paint(x), `问卦黄历-${x.file}.png`);
}

/** 只画不送：选日子免费预告那一天的分享图（按钮自己出预览）。 */
export const toolCardFile = (x: ToolCard) => renderPng(paint(x), follow(`问卦黄历-${x.file}.png`));

/** 用户选择的是复制，失败时保留当前页面和原文。 */
export async function copyWords(text: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(follow(text));
    haptic('ok');
    return '已复制，可以粘贴了';
  } catch {
    haptic('bad');
    return '没能复制，请检查剪贴板权限后重试。';
  }
}
